/**
 * @file Coordinates the YouTube switch of an open extension view with the grant and the saved choice.
 */

import { OPTIONAL_SITE, SITE_RESULT, YOUTUBE_PREFERENCE_FAILURE_STORAGE_KEY } from './constants';
import {
    readOptionalSiteAccess,
    readOptionalSiteFailure,
    subscribeToOptionalSiteAccess,
} from './optional-site-access';
import { OPTIONAL_SITE_FAILURE_KEYS } from './optional-sites';
import { loadSettings, SETTINGS_STORAGE_KEY } from './settings';
import { readYouTubePreferenceFailure, setYouTubeHiding } from './youtube-access';

import type { YouTubeActionResult, YouTubePreferenceFailure } from './messages';
import type { SiteView, SiteViewState } from './site-switch';

/**
 * Reads and watches the YouTube state for the lifetime of this view.
 *
 * A failed change leaves the switch in its previous position with a line
 * under it, so pressing the switch again repeats the change.
 *
 * @param render Applies the latest accepted state to this view.
 *
 * @returns Handle of YouTube hiding in this view.
 */
export const createYouTubeViewState = (render: (state: SiteViewState) => void): SiteView => {
    let hasAccess: boolean | undefined;
    let savedPreference: boolean | undefined;
    let pending = false;
    let requested: boolean | undefined;
    let preferenceFailure: YouTubePreferenceFailure | null = null;
    let siteFailure = false;
    let actionFeedback: {
        key: NonNullable<SiteViewState['feedback']>;
        previousAccess: boolean | undefined;
        previousPreference: boolean | undefined;
    } | undefined;
    let latestRefresh: Promise<void> | undefined;

    const isKnown = (): boolean => {
        return hasAccess !== undefined && savedPreference !== undefined;
    };

    const publish = (): void => {
        const hiding = hasAccess === true && savedPreference === true;
        // Without access nothing is hidden, whatever has failed before.
        const isUnsaved = hasAccess === true && preferenceFailure !== null && preferenceFailure.enabled !== hiding;
        // The choice is saved, but the open tabs may still be in the previous state.
        const isUnfinished = hasAccess === true && siteFailure && !isUnsaved;

        let feedback: SiteViewState['feedback'] = null;
        if (!pending) {
            feedback = !isKnown() || isUnsaved || isUnfinished
                ? 'youtube_access_failed'
                : actionFeedback?.key ?? null;
        }

        render({
            enabled: requested ?? (isUnfinished ? !hiding : hiding),
            hasAccess,
            pending,
            feedback,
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
            if (site.status === 'fulfilled') {
                siteFailure = site.value;
            }
            // A changed grant or preference supersedes the outcome of the old press.
            if (actionFeedback && (
                actionFeedback.previousAccess !== hasAccess
                || actionFeedback.previousPreference !== savedPreference
            )) {
                actionFeedback = undefined;
            }
            publish();
            return undefined;
        });
        latestRefresh = current;
        return current;
    };

    const change = async (enabled: boolean): Promise<void> => {
        if (pending) {
            return;
        }
        const previousAccess = hasAccess;
        const previousPreference = savedPreference;
        // Without a prompt the switch follows the press at once. While the browser asks, it stays off.
        requested = enabled && !hasAccess ? undefined : enabled;
        pending = true;
        actionFeedback = undefined;
        publish();
        // Calling the operation before the first await preserves the browser's user gesture.
        // An unknown state is only read again: the switch could not show what the press would change.
        const result: YouTubeActionResult = isKnown()
            ? await setYouTubeHiding(enabled, hasAccess === true).catch(() => SITE_RESULT.FAILED)
            : SITE_RESULT.APPLIED;
        if (result !== SITE_RESULT.APPLIED) {
            actionFeedback = {
                key: result === SITE_RESULT.DECLINED ? 'access_declined' : 'youtube_access_failed',
                previousAccess,
                previousPreference,
            };
        }
        await refresh();
        pending = false;
        requested = undefined;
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

    return { ready: refresh(), change };
};
