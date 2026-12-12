/**
 * @file Commits explicit YouTube choices and protects reopened views from stale retries.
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
 * @returns The most recent retryable write failure, including an unsaved one.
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
 * A write can fail or be superseded by a more recent user choice.
 */
type WriteFailure = typeof SITE_RESULT.FAILED | typeof SITE_RESULT.SUPERSEDED;

/**
 * Persists a deliberate YouTube choice after confirming any required access.
 *
 * @param enabled Desired hiding preference.
 * @param retry Failed choice represented by the view, if retrying a write.
 *
 * @returns Result of the preference operation, independent of registration errors.
 */
export const saveYouTubePreference = (
    enabled: boolean,
    retry?: YouTubePreferenceFailure,
): Promise<YouTubeActionResult> => {
    const operation = pendingChoice.then(async () => {
        let outcome: WriteFailure = SITE_RESULT.FAILED;
        let attempted: YouTubePreferenceFailure | undefined;
        try {
            await persistSettings({ hideAskYouTube: enabled }, async (current) => {
                const previous = current.hideAskYouTube;
                if (retry) {
                    const failure = await readFailure();
                    if (retry.enabled !== enabled
                        || failure?.enabled !== enabled
                        || failure.previous !== retry.previous
                        || previous !== retry.previous) {
                        outcome = SITE_RESULT.SUPERSEDED;
                        throw new Error('The YouTube preference retry no longer matches the stored choice.');
                    }
                }
                if (enabled && !await readOptionalSiteAccess(OPTIONAL_SITE.YOUTUBE)) {
                    throw new Error('YouTube access is required to enable hiding.');
                }
                attempted = { enabled, previous };
                return { [failureKey]: null };
            });
        } catch {
            if (attempted) {
                unsavedFailure = attempted;
                await chrome.storage.local.set({ [failureKey]: attempted }).then(() => {
                    unsavedFailure = undefined;
                }, (error: unknown) => {
                    console.debug('Could not persist the YouTube preference failure:', error);
                });
            }
            return outcome;
        }

        unsavedFailure = undefined;
        await reconcileOptionalSite(OPTIONAL_SITE.YOUTUBE).catch((error: unknown) => {
            console.debug('Could not reconcile the saved YouTube preference:', error);
        });
        return SITE_RESULT.APPLIED;
    });
    pendingChoice = operation.catch(() => {});
    return operation;
};
