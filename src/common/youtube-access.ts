/**
 * @file Client actions for the optional YouTube grant, preference and discovery.
 */

import { MESSAGE_TYPE, OPTIONAL_SITE, SITE_RESULT } from './constants';
import { requestOptionalSiteAccess } from './optional-site-access';

import type {
    OkResponse,
    YouTubeActionResult,
    YouTubeMessage,
    YouTubePreferenceFailure,
    YouTubePreferenceFailureResponse,
} from './messages';

/**
 * @param message Preference action to send before yielding to the browser.
 *
 * @returns A confirmed action result or a retryable transport failure.
 */
const sendAction = async (message: YouTubeMessage): Promise<YouTubeActionResult> => {
    try {
        const result = await chrome.runtime.sendMessage<YouTubeMessage, YouTubeActionResult | undefined>(message);
        return result ?? SITE_RESULT.FAILED;
    } catch {
        return SITE_RESULT.FAILED;
    }
};

/**
 * Changes YouTube hiding directly from a user gesture, prompting only for an
 * enable without an existing grant. Firefox must request from the initiating view.
 *
 * @param enabled Desired hiding preference.
 * @param hasAccess Most recent permission state confirmed by this view.
 *
 * @returns The disposition of the action.
 */
export const setYouTubeHiding = async (enabled: boolean, hasAccess: boolean): Promise<YouTubeActionResult> => {
    if (enabled && !hasAccess) {
        if (!chrome.runtime.getURL('').startsWith('moz-extension://')) {
            return sendAction({ type: MESSAGE_TYPE.REQUEST_YOUTUBE_ENABLE });
        }
        const result = await requestOptionalSiteAccess(OPTIONAL_SITE.YOUTUBE);
        if (result !== SITE_RESULT.GRANTED) {
            return result;
        }
    }
    return sendAction({ type: MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE, enabled });
};

/**
 * Reads the last unresolved write from the worker, including any in-memory failure.
 *
 * @returns The retryable choice when one exists.
 *
 * @throws If the worker could not confirm the failure state.
 */
export const readYouTubePreferenceFailure = async (): Promise<YouTubePreferenceFailure | null> => {
    const response = await chrome.runtime.sendMessage<YouTubeMessage, YouTubePreferenceFailureResponse | undefined>({
        type: MESSAGE_TYPE.READ_YOUTUBE_PREFERENCE_FAILURE,
    });
    if (!response?.ok) {
        throw new Error('Could not read the YouTube preference failure.');
    }
    return response.failure;
};

/**
 * Retries the observed write using current access without raising a new prompt.
 *
 * @param failure Choice and previous value shown in the view.
 *
 * @returns The write result or a superseded outcome when the choice is stale.
 */
export const retryYouTubePreference = (failure: YouTubePreferenceFailure): Promise<YouTubeActionResult> => {
    return sendAction({ type: MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE, enabled: failure.enabled, retry: failure });
};

/**
 * Reads the popup's announcement visibility decision for this opening.
 *
 * @param openedAtMs Time captured at popup initialization.
 *
 * @returns Whether this instance should show the announcement.
 */
export const openYouTubeAnnouncement = async (openedAtMs: number): Promise<boolean> => {
    return chrome.runtime.sendMessage<YouTubeMessage, boolean>({
        type: MESSAGE_TYPE.OPEN_YOUTUBE_ANNOUNCEMENT,
        openedAtMs,
    });
};

/**
 * Permanently dismisses discovery.
 *
 * @returns Whether the worker confirmed the dismissal.
 */
export const finishYouTubeAnnouncement = async (): Promise<boolean> => {
    const response = await chrome.runtime.sendMessage<YouTubeMessage, OkResponse | undefined>({
        type: MESSAGE_TYPE.FINISH_YOUTUBE_ANNOUNCEMENT,
    });
    return response?.ok === true;
};

/**
 * Observes explicit dismissal or activation while the current view remains open.
 *
 * @param onFinish Called after the announcement is retired.
 *
 * @returns A function that removes the listener.
 */
export const subscribeToYouTubeAnnouncementFinished = (onFinish: () => void): (() => void) => {
    const listener = (message: YouTubeMessage | null | undefined, sender: chrome.runtime.MessageSender): void => {
        if (message?.type === MESSAGE_TYPE.YOUTUBE_ANNOUNCEMENT_FINISHED && sender.id === chrome.runtime.id) {
            onFinish();
        }
    };
    chrome.runtime.onMessage.addListener(listener);
    return () => {
        chrome.runtime.onMessage.removeListener(listener);
    };
};
