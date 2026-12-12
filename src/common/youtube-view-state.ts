/**
 * @file Coordinates confirmed YouTube state and retries for an open extension view.
 */

import {
    MESSAGE_TYPE,
    OPTIONAL_SITE,
    SITE_RESULT,
    YOUTUBE_PREFERENCE_FAILURE_STORAGE_KEY,
} from './constants';
import {
    readOptionalSiteAccess,
    readOptionalSiteFailure,
    subscribeToOptionalSiteAccess,
} from './optional-site-access';
import { OPTIONAL_SITE_FAILURE_KEYS } from './optional-sites';
import { loadSettings, SETTINGS_STORAGE_KEY } from './settings';
import {
    readYouTubePreferenceFailure,
    retryYouTubePreference,
    setYouTubeHiding,
} from './youtube-access';

import type {
    OkResponse,
    ReconcileOptionalSiteMessage,
    YouTubeActionResult,
    YouTubePreferenceFailure,
} from './messages';

/**
 * YouTube control state shared by the popup and onboarding.
 */
export interface YouTubeViewState {
    /**
     * Confirmed grant, or undefined when the browser cannot confirm it.
     */
    hasAccess: boolean | undefined;

    /**
     * Effective hiding, or undefined when access or preference is unavailable.
     */
    enabled: boolean | undefined;

    /**
     * Whether a change or retry is in progress.
     */
    pending: boolean;

    /**
     * Localized status key, if there is a decline or failure to report.
     */
    feedback: 'youtube_access_declined' | 'youtube_access_failed' | null;

    /**
     * Whether there is a retry that can be performed without a permission prompt.
     */
    retryAvailable: boolean;
}

/**
 * YouTube actions available to an extension view.
 */
interface YouTubeViewActions {
    /**
     * Apply a deliberate enable or disable gesture.
     */
    setEnabled: (enabled: boolean) => Promise<void>;

    /**
     * Re-check unavailable state or retry the recorded failed operation.
     */
    retry: () => Promise<void>;
}

/**
 * Reads and watches authoritative YouTube state for the lifetime of this view.
 * A control's preference and permission are read together even when the popup
 * can use a synchronous settings cache for its other controls.
 *
 * @param render Applies the latest accepted state to this view.
 *
 * @returns The actions available to the view.
 */
export const createYouTubeViewState = (render: (state: YouTubeViewState) => void): YouTubeViewActions => {
    let hasAccess: boolean | undefined;
    let savedPreference: boolean | undefined;
    let pending = false;
    let readFailed = false;
    let preferenceFailure: YouTubePreferenceFailure | null = null;
    let siteFailure = false;
    let actionFeedback: {
        key: NonNullable<YouTubeViewState['feedback']>;
        previousAccess: boolean | undefined;
        previousPreference: boolean | undefined;
    } | undefined;
    let latestRefresh: Promise<void> | undefined;

    const retryablePreference = (): YouTubePreferenceFailure | null => {
        if (preferenceFailure?.enabled && !hasAccess) {
            return null;
        }
        return preferenceFailure;
    };

    const publish = (): void => {
        let feedback: YouTubeViewState['feedback'] = null;
        if (!pending) {
            feedback = readFailed || preferenceFailure || siteFailure
                ? 'youtube_access_failed'
                : actionFeedback?.key ?? null;
        }

        render({
            hasAccess,
            enabled: hasAccess === undefined || savedPreference === undefined
                ? undefined
                : hasAccess && savedPreference,
            pending,
            feedback,
            retryAvailable: readFailed || retryablePreference() !== null || siteFailure,
        });
    };

    const refresh = (): Promise<void> => {
        const snapshot = Promise.allSettled([
            loadSettings(),
            readOptionalSiteAccess(OPTIONAL_SITE.YOUTUBE),
            readYouTubePreferenceFailure(),
            readOptionalSiteFailure(OPTIONAL_SITE.YOUTUBE),
        ]);
        const current: Promise<void> = snapshot.then(([settings, access, failure, site]): Promise<void> | undefined => {
            if (latestRefresh !== current) {
                return latestRefresh;
            }

            hasAccess = access.status === 'fulfilled' ? access.value : undefined;
            savedPreference = settings.status === 'fulfilled' ? settings.value.hideAskYouTube : undefined;
            if (failure.status === 'fulfilled') {
                preferenceFailure = failure.value;
            }
            if (preferenceFailure?.previous !== savedPreference) {
                preferenceFailure = null;
            }
            if (site.status === 'fulfilled') {
                siteFailure = site.value;
            }
            readFailed = settings.status === 'rejected'
                || access.status === 'rejected'
                || failure.status === 'rejected'
                || site.status === 'rejected';
            // A changed grant or preference supersedes the old gesture. A
            // recorded failure takes over feedback until the worker clears it.
            if (actionFeedback && (
                actionFeedback.previousAccess !== hasAccess
                || actionFeedback.previousPreference !== savedPreference
                || (actionFeedback.key === 'youtube_access_failed' && (preferenceFailure || siteFailure))
            )) {
                actionFeedback = undefined;
            }
            publish();
            return undefined;
        });
        latestRefresh = current;
        return current;
    };

    const run = async (operation: () => Promise<YouTubeActionResult>): Promise<void> => {
        if (pending) {
            return;
        }
        const previousAccess = hasAccess;
        const previousPreference = savedPreference;
        pending = true;
        publish();
        // Calling the operation before the first await preserves the browser's user gesture.
        const result = await operation().catch((): YouTubeActionResult => SITE_RESULT.FAILED);
        actionFeedback = undefined;
        if (result === SITE_RESULT.DECLINED || result === SITE_RESULT.FAILED) {
            actionFeedback = {
                key: result === SITE_RESULT.DECLINED ? 'youtube_access_declined' : 'youtube_access_failed',
                previousAccess,
                previousPreference,
            };
        }
        await refresh();
        pending = false;
        publish();
    };

    subscribeToOptionalSiteAccess(OPTIONAL_SITE.YOUTUBE, () => {
        void refresh();
    });
    chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && (
            SETTINGS_STORAGE_KEY in changes
            || YOUTUBE_PREFERENCE_FAILURE_STORAGE_KEY in changes
            || OPTIONAL_SITE_FAILURE_KEYS[OPTIONAL_SITE.YOUTUBE] in changes
        )) {
            void refresh();
        }
    });
    void refresh();

    return {
        async setEnabled(next) {
            if (hasAccess !== undefined && savedPreference !== undefined) {
                await run(() => setYouTubeHiding(next, hasAccess === true));
            }
        },
        async retry() {
            const failure = retryablePreference();
            if (failure) {
                await run(() => retryYouTubePreference(failure));
            } else if (siteFailure) {
                await run(async () => {
                    const response = await chrome.runtime.sendMessage<
                        ReconcileOptionalSiteMessage, OkResponse | undefined
                    >({ type: MESSAGE_TYPE.RECONCILE_OPTIONAL_SITE, site: OPTIONAL_SITE.YOUTUBE, retry: true });
                    return response?.ok ? SITE_RESULT.APPLIED : SITE_RESULT.FAILED;
                });
            } else if (readFailed) {
                await run(() => Promise.resolve(SITE_RESULT.APPLIED));
            }
        },
    };
};
