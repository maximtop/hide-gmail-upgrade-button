/**
 * @file Serializes local settings updates from all extension contexts.
 */

import { loadSettings, SETTINGS_STORAGE_KEY } from '../common/settings';

import type { Settings } from '../common/settings';

let pendingSave: Promise<unknown> = Promise.resolve();

/**
 * Reads the latest settings, merges a patch, and persists the result. Each
 * update starts once the previous write settles, so concurrent edits keep
 * unrelated preferences and a failed write does not block later updates.
 *
 * @param patch Fields to change.
 * @param prepare Checks the write against the current settings and supplies
 * any companion local storage entries that must be saved in the same call.
 *
 * @returns The complete settings that were persisted.
 */
export const persistSettings = (
    patch: Partial<Settings>,
    prepare?: (current: Settings) => Promise<Record<string, unknown>>,
): Promise<Settings> => {
    const result = pendingSave.then(async () => {
        const current = await loadSettings();
        const next = { ...current, ...patch };
        const companionEntries = prepare ? await prepare(current) : {};
        await chrome.storage.local.set({ ...companionEntries, [SETTINGS_STORAGE_KEY]: next });
        return next;
    });
    pendingSave = result.catch(() => undefined);
    return result;
};
