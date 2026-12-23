/**
 * @file Commits explicit YouTube choices and remembers a rejected write for the next opened view.
 */

import { OPTIONAL_SITE, SITE_RESULT, YOUTUBE_PREFERENCE_FAILURE_STORAGE_KEY } from '../common/constants';
import { readOptionalSiteAccess } from '../common/optional-site-access';

import { reconcileOptionalSite } from './optional-site-support';
import { persistSettings } from './settings-writer';

import type { YouTubeActionResult, YouTubePreferenceFailure } from '../common/messages';

const failureKey = YOUTUBE_PREFERENCE_FAILURE_STORAGE_KEY;

let pendingChoice: Promise<unknown> = Promise.resolve();
let unsavedFailure: YouTubePreferenceFailure | undefined;

/**
 * @returns The most recent write failure, including an unsaved one.
 */
const readFailure = async (): Promise<YouTubePreferenceFailure | null> => {
    if (unsavedFailure) {
        return unsavedFailure;
    }
    const stored = await chrome.storage.local.get(failureKey);
    return (stored[failureKey] as YouTubePreferenceFailure | null | undefined) ?? null;
};

/**
 * Reads the unresolved choice after earlier writes have settled.
 *
 * @returns The failed choice, or null after it has been superseded or applied.
 */
export const readYouTubePreferenceFailure = async (): Promise<YouTubePreferenceFailure | null> => {
    await pendingChoice;
    return readFailure();
};

/**
 * Writes the choice, or the record of its failure.
 *
 * @param enabled Desired hiding preference.
 *
 * @returns Whether the choice was saved.
 */
const writeChoice = async (enabled: boolean): Promise<boolean> => {
    let attempted: YouTubePreferenceFailure | undefined;
    try {
        await persistSettings({ hideAskYouTube: enabled }, async () => {
            if (enabled && !await readOptionalSiteAccess(OPTIONAL_SITE.YOUTUBE)) {
                throw new Error('YouTube access is required to enable hiding.');
            }
            attempted = { enabled };
            return { [failureKey]: null };
        });
        unsavedFailure = undefined;
        return true;
    } catch {
        if (attempted) {
            unsavedFailure = attempted;
            await chrome.storage.local.set({ [failureKey]: attempted }).then(() => {
                unsavedFailure = undefined;
            }, (error: unknown) => {
                console.debug('Could not persist the YouTube preference failure:', error);
            });
        }
        return false;
    }
};

/**
 * Persists a deliberate YouTube choice after confirming any required access.
 * Saving the current choice again also repeats unfinished work in open tabs.
 *
 * @param enabled Desired hiding preference.
 *
 * @returns Result of the preference operation, independent of registration errors.
 */
export const saveYouTubePreference = async (enabled: boolean): Promise<YouTubeActionResult> => {
    const write = pendingChoice.then(() => writeChoice(enabled));
    // Only the write is waited for: an open tab may take long to answer, and a view cannot open before that.
    pendingChoice = write;
    if (!await write) {
        return SITE_RESULT.FAILED;
    }
    await reconcileOptionalSite(OPTIONAL_SITE.YOUTUBE).catch((error: unknown) => {
        console.debug('Could not reconcile the saved YouTube preference:', error);
    });
    return SITE_RESULT.APPLIED;
};
