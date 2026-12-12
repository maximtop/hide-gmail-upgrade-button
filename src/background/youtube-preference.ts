/**
 * @file Commits explicit YouTube choices and protects reopened views from stale retries.
 */

import { OPTIONAL_SITE, SITE_RESULT, YOUTUBE_PREFERENCE_FAILURE_STORAGE_KEY } from '../common/constants';
import { readOptionalSiteAccess } from '../common/optional-site-access';

import { reconcileOptionalSite } from './optional-site-support';
import { persistSettings } from './settings-writer';

import type { SaveSettingsResponse, YouTubeActionResult, YouTubePreferenceFailure } from '../common/messages';
import type { Settings } from '../common/settings';

const failureKey = YOUTUBE_PREFERENCE_FAILURE_STORAGE_KEY;

/**
 * Settings patch that contains a definite YouTube choice.
 */
type YouTubeSettingsPatch = Partial<Settings> & Pick<Settings, 'hideAskYouTube'>;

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
 * Applies a YouTube choice, optionally together with other settings from the same patch.
 *
 * @param patch Requested changes, including the YouTube choice.
 * @param retry Failed choice represented by the view, if retrying.
 *
 * @returns The settings on success, or the reason the choice could not be applied.
 */
const commitChoice = (
    patch: YouTubeSettingsPatch,
    retry?: YouTubePreferenceFailure,
): Promise<Settings | WriteFailure> => {
    const enabled = patch.hideAskYouTube;
    const operation = pendingChoice.then(async () => {
        let outcome: WriteFailure = SITE_RESULT.FAILED;
        let attempted: YouTubePreferenceFailure | undefined;
        let settings: Settings;
        try {
            settings = await persistSettings(patch, async (current) => {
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
        return settings;
    });
    pendingChoice = operation.catch(() => {});
    return operation;
};

/**
 * Persists a deliberate YouTube preference after confirming any required access.
 *
 * @param enabled Desired YouTube preference.
 * @param retry Failure represented in the view, if retrying a write.
 *
 * @returns Result of the preference operation, independent of registration errors.
 */
export const saveYouTubePreference = async (
    enabled: boolean,
    retry?: YouTubePreferenceFailure,
): Promise<YouTubeActionResult> => {
    const result = await commitChoice({ hideAskYouTube: enabled }, retry);
    return typeof result === 'string' ? result : SITE_RESULT.APPLIED;
};

/**
 * Preserves a multi-setting patch as one write while applying the YouTube access rules.
 *
 * @param patch Requested settings that include a YouTube preference.
 *
 * @returns Write status and complete settings when applied.
 */
export const saveSettingsWithYouTubePreference = async (patch: YouTubeSettingsPatch): Promise<SaveSettingsResponse> => {
    const result = await commitChoice(patch);
    return typeof result === 'string' ? { ok: false } : { ok: true, settings: result };
};
