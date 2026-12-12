/**
 * @file Typed extension settings with local storage reads and change
 * notifications. All writes go through the background worker.
 */

import { MESSAGE_TYPE } from './constants';

import type { SaveSettingsMessage, SaveSettingsResponse } from './messages';

/**
 * User-facing settings of the extension.
 */
export interface Settings {
    /**
     * Whether the Upgrade button is hidden: in the Gmail, Drive, Docs and
     * Calendar headers, plus the subscription promo banner in Docs.
     */
    hideUpgrade: boolean;

    /**
     * Whether the Ask Gemini buttons are hidden: the header button in Gmail,
     * Drive and Docs, the chip in the My Drive toolbar and the action of the
     * My Drive selection toolbar.
     */
    hideGemini: boolean;

    /**
     * Whether the Suggest file moves chip in the My Drive toolbar is hidden.
     */
    hideFileMoves: boolean;

    /**
     * Whether Ask YouTube and Ask below videos are hidden when YouTube access is granted.
     */
    hideAskYouTube: boolean;
}

/**
 * Default hiding preferences. Optional sites still require browser access.
 */
export const DEFAULT_SETTINGS: Settings = {
    hideUpgrade: true,
    hideGemini: true,
    hideFileMoves: true,
    hideAskYouTube: true,
};

/**
 * Local storage entry shared by the settings reader and background writer.
 */
export const SETTINGS_STORAGE_KEY = 'settings';

/**
 * Validates a raw storage value into a complete settings object: unknown
 * shapes and missing or non-boolean fields fall back to defaults, extra
 * fields are dropped.
 *
 * `hideFileMoves` arrived after `hideGemini`, so settings saved before it
 * existed start it from the saved Gemini choice. The next save persists the
 * field, so that happens once.
 *
 * @param raw Value read from storage, of unknown shape.
 *
 * @returns Complete, valid settings.
 */
export const validateSettings = (raw: unknown): Settings => {
    const source = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
    const hideGemini = typeof source.hideGemini === 'boolean' ? source.hideGemini : DEFAULT_SETTINGS.hideGemini;

    return {
        hideUpgrade: typeof source.hideUpgrade === 'boolean' ? source.hideUpgrade : DEFAULT_SETTINGS.hideUpgrade,
        hideGemini,
        hideFileMoves: typeof source.hideFileMoves === 'boolean' ? source.hideFileMoves : hideGemini,
        hideAskYouTube: typeof source.hideAskYouTube === 'boolean'
            ? source.hideAskYouTube
            : DEFAULT_SETTINGS.hideAskYouTube,
    };
};

/**
 * Loads settings from local storage.
 *
 * @returns Validated settings, defaults when nothing is stored.
 */
export const loadSettings = async (): Promise<Settings> => {
    const stored = await chrome.storage.local.get(SETTINGS_STORAGE_KEY);
    return validateSettings(stored[SETTINGS_STORAGE_KEY]);
};

/**
 * Sends a partial update to the background worker, which serializes writes
 * from all extension views.
 *
 * @param patch Fields to change.
 *
 * @returns The complete settings that were persisted.
 *
 * @throws If the write is not confirmed by the worker.
 */
export const saveSettings = async (patch: Partial<Settings>): Promise<Settings> => {
    const response = await chrome.runtime.sendMessage<SaveSettingsMessage, SaveSettingsResponse | undefined>({
        type: MESSAGE_TYPE.SAVE_SETTINGS,
        patch,
    });
    if (!response?.ok) {
        throw new Error('Could not save settings.');
    }
    return response.settings;
};

/**
 * Subscribes to settings changes made anywhere in the extension.
 *
 * @param onChange Called with the validated new and previous settings.
 *
 * @returns Unsubscribe function.
 */
export const subscribeToSettings = (onChange: (next: Settings, previous: Settings) => void): () => void => {
    const listener = (
        changes: Record<string, chrome.storage.StorageChange>,
        area: string,
    ): void => {
        const change = changes[SETTINGS_STORAGE_KEY];
        if (area === 'local' && change) {
            onChange(validateSettings(change.newValue), validateSettings(change.oldValue));
        }
    };

    chrome.storage.onChanged.addListener(listener);
    return () => {
        chrome.storage.onChanged.removeListener(listener);
    };
};
