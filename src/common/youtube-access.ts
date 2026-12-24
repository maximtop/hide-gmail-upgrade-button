/**
 * @file Client actions for the optional YouTube grant, preference and discovery.
 */

import { MESSAGE_TYPE, OPTIONAL_SITE, SITE_RESULT } from './constants';
import { requestOptionalSiteAccess } from './optional-site-access';

import type {
    YouTubeActionResult,
    YouTubeMessage,
    YouTubePreferenceFailure,
    YouTubePreferenceFailureResponse,
} from './messages';

/**
 * @param message Preference action to send before yielding to the browser.
 *
 * @returns A confirmed action result, or a failure when the worker did not answer.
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
 * enable without an existing grant.
 *
 * Only Chromium lets the worker ask: it carries the gesture over with the
 * message, and the choice survives the popup closing under the prompt.
 * Firefox and Safari 26 or earlier drop the gesture, so their view asks itself.
 *
 * @param enabled Desired hiding preference.
 * @param hasAccess Most recent permission state confirmed by this view.
 *
 * @returns The disposition of the action.
 */
export const setYouTubeHiding = async (enabled: boolean, hasAccess: boolean): Promise<YouTubeActionResult> => {
    if (enabled && !hasAccess) {
        if (chrome.runtime.getURL('').startsWith('chrome-extension://')) {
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
 * @returns The unsaved choice when one exists.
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
 * Tells the worker that the popup was opened, so the toolbar icon loses its NEW badge.
 */
export const finishYouTubeAnnouncement = async (): Promise<void> => {
    await chrome.runtime.sendMessage<YouTubeMessage>({ type: MESSAGE_TYPE.FINISH_YOUTUBE_ANNOUNCEMENT });
};
