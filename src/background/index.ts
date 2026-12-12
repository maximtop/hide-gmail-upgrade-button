/**
 * @file Background lifecycle, optional site maintenance and settings messages.
 */

import {
    MESSAGE_TYPE,
    ONBOARDING_PAGE_FILE,
    OPTIONAL_SITE,
    POPUP_PAGE_FILE,
    SITE_RESULT,
} from '../common/constants';
import { requestOptionalSiteAccess } from '../common/optional-site-access';
import { OPTIONAL_SITES } from '../common/optional-sites';
import { subscribeToSettings } from '../common/settings';

import { injectIntoOpenTabs } from './inject-open-tabs';
import { openOnboardingOnInstall } from './onboarding';
import { reconcileOptionalSite } from './optional-site-support';
import { persistSettings } from './settings-writer';
import {
    finishYouTubeAnnouncement,
    initializeYouTubeAnnouncement,
    openYouTubeAnnouncement,
    restoreYouTubeAnnouncementBadge,
} from './youtube-announcement';
import {
    readYouTubePreferenceFailure,
    saveSettingsWithYouTubePreference,
    saveYouTubePreference,
} from './youtube-preference';

import type {
    ExtensionMessage,
    OptionalSite,
    SaveSettingsResponse,
    YouTubeActionResult,
    YouTubePreferenceFailureResponse,
} from '../common/messages';

const optionalSites = Object.values(OPTIONAL_SITE);

let pendingYouTubeRequest: Promise<YouTubeActionResult> | undefined;

/**
 * Starts the permission request synchronously and keeps its result in the
 * worker so closing the initiating popup cannot discard the preference.
 *
 * @returns Result shared by simultaneous requests from packaged views.
 */
const requestYouTubeEnable = (): Promise<YouTubeActionResult> => {
    if (!pendingYouTubeRequest) {
        pendingYouTubeRequest = requestOptionalSiteAccess(OPTIONAL_SITE.YOUTUBE).then((result) => {
            return result === SITE_RESULT.GRANTED ? saveYouTubePreference(true) : result;
        }).finally(() => {
            pendingYouTubeRequest = undefined;
        });
    }
    return pendingYouTubeRequest;
};

/**
 * Keeps the message channel open for a worker operation.
 *
 * @param operation Pending result.
 * @param sendResponse Browser-provided reply callback.
 * @param failure Reply when the operation rejects.
 *
 * @returns The synchronous signal to keep the response channel open.
 */
const respond = <T>(operation: Promise<T>, sendResponse: (response: T) => void, failure: T): true => {
    void operation.then(sendResponse, () => {
        sendResponse(failure);
    });
    return true;
};

/**
 * Runs a site's reconciliation and logs unresolved background work.
 *
 * @param site Optional integration to reconcile.
 * @param options Lifecycle work to repeat if registration is already aligned.
 * @param options.refresh Refresh the registration and existing tabs.
 * @param options.restore Record cleanup needed after a browser revocation.
 */
const schedule = (site: OptionalSite, options?: { refresh?: boolean; restore?: boolean }): void => {
    reconcileOptionalSite(site, options).catch((error: unknown) => {
        console.debug(`Could not reconcile optional ${site} support:`, error);
    });
};

/**
 * Schedules the optional sites named by a browser permission event.
 *
 * @param permissions Origins changed by the event.
 * @param restore Whether the event removed access and may require restoration.
 */
const schedulePermissionChange = (permissions: chrome.permissions.Permissions, restore: boolean): void => {
    for (const site of optionalSites) {
        if (permissions.origins?.includes(OPTIONAL_SITES[site].origin)) {
            schedule(site, restore ? { restore: true } : undefined);
        }
    }
};

chrome.runtime.onInstalled.addListener((details) => {
    initializeYouTubeAnnouncement(details).catch((error: unknown) => {
        console.debug('Could not initialize the YouTube announcement:', error);
    });
    injectIntoOpenTabs().catch((error: unknown) => {
        console.debug('Injection into open tabs failed:', error);
    });
    openOnboardingOnInstall(details).catch((error: unknown) => {
        console.debug('Could not open the onboarding page:', error);
    });
    for (const site of optionalSites) {
        schedule(site, { refresh: details.reason === 'update' });
    }
});

chrome.runtime.onStartup.addListener(() => {
    restoreYouTubeAnnouncementBadge().catch((error: unknown) => {
        console.debug('Could not restore the YouTube announcement badge:', error);
    });
    for (const site of optionalSites) {
        schedule(site);
    }
});

chrome.permissions.onAdded.addListener((permissions) => {
    schedulePermissionChange(permissions, false);
});

chrome.permissions.onRemoved.addListener((permissions) => {
    schedulePermissionChange(permissions, true);
});

subscribeToSettings((next, previous) => {
    if (next.hideAskYouTube !== previous.hideAskYouTube) {
        schedule(OPTIONAL_SITE.YOUTUBE);
    }
});

chrome.runtime.onMessage.addListener((
    message: ExtensionMessage | null | undefined,
    sender,
    sendResponse: (response: SaveSettingsResponse | YouTubeActionResult | YouTubePreferenceFailureResponse
        | { ok: boolean } | boolean) => void,
) => {
    if (sender.id !== chrome.runtime.id) {
        return false;
    }

    const fromPackagedView = sender.url === chrome.runtime.getURL(POPUP_PAGE_FILE)
        || sender.url === chrome.runtime.getURL(ONBOARDING_PAGE_FILE);

    if (message?.type === MESSAGE_TYPE.SAVE_SETTINGS) {
        if (Object.hasOwn(message.patch, 'hideAskYouTube')) {
            const { hideAskYouTube } = message.patch;
            if (!fromPackagedView || typeof hideAskYouTube !== 'boolean') {
                return false;
            }
            return respond(saveSettingsWithYouTubePreference({ ...message.patch, hideAskYouTube }), sendResponse, {
                ok: false,
            });
        }
        const save = persistSettings(message.patch).then((settings): SaveSettingsResponse => ({ ok: true, settings }));
        return respond(save, sendResponse, { ok: false });
    }

    if (!fromPackagedView) {
        return false;
    }

    switch (message?.type) {
        case MESSAGE_TYPE.RECONCILE_OPTIONAL_SITE: {
            if (!optionalSites.includes(message.site)) {
                return false;
            }
            const options = message.retry ? { refresh: true } : undefined;
            return respond(reconcileOptionalSite(message.site, options).then(() => ({ ok: true })), sendResponse, {
                ok: false,
            });
        }
        case MESSAGE_TYPE.REQUEST_YOUTUBE_ENABLE: {
            if (!sender.url?.startsWith('chrome-extension://')) {
                return false;
            }
            return respond(requestYouTubeEnable(), sendResponse, SITE_RESULT.FAILED);
        }
        case MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE: {
            if (typeof message.enabled !== 'boolean') {
                return false;
            }
            return respond(saveYouTubePreference(message.enabled, message.retry), sendResponse, SITE_RESULT.FAILED);
        }
        case MESSAGE_TYPE.READ_YOUTUBE_PREFERENCE_FAILURE: {
            const read = readYouTubePreferenceFailure().then<YouTubePreferenceFailureResponse>((failure) => ({
                ok: true,
                failure,
            }));
            return respond(read, sendResponse, { ok: false });
        }
        case MESSAGE_TYPE.OPEN_YOUTUBE_ANNOUNCEMENT:
            if (!Number.isFinite(message.openedAtMs) || message.openedAtMs < 0) {
                return false;
            }
            return respond(openYouTubeAnnouncement(message.openedAtMs), sendResponse, false);
        case MESSAGE_TYPE.FINISH_YOUTUBE_ANNOUNCEMENT:
            return respond(finishYouTubeAnnouncement().then(() => ({ ok: true })), sendResponse, { ok: false });
        default:
            return false;
    }
});
