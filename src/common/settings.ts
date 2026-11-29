/**
 * @file Typed extension settings: contract, safe defaults, validation and a
 * storage adapter over `chrome.storage.local`.
 *
 * The adapter is the single read/write point for settings — popup and
 * content script never touch raw storage keys directly, and change
 * propagation relies on `chrome.storage.onChanged`, so there is no separate
 * messaging layer to keep in sync.
 */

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
}

/**
 * Safe defaults: the extension hides every button out of the box — that is
 * its single purpose; the user can switch each off in the popup.
 */
export const DEFAULT_SETTINGS: Settings = {
    hideUpgrade: true,
    hideGemini: true,
    hideFileMoves: true,
};

const STORAGE_KEY = 'settings';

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
    };
};

/**
 * Loads settings from local storage.
 *
 * @returns Validated settings, defaults when nothing is stored.
 */
export const loadSettings = async (): Promise<Settings> => {
    const stored = await chrome.storage.local.get(STORAGE_KEY);
    return validateSettings(stored[STORAGE_KEY]);
};

let pendingSave: Promise<unknown> = Promise.resolve();

/**
 * Merges a partial update into the stored settings and persists the result.
 *
 * Saves run one after another: each read-merge-write starts only after the
 * previous one has written, so quick successive edits of different fields
 * never overwrite each other with a stale read.
 *
 * @param patch Fields to change.
 *
 * @returns The complete settings that were persisted.
 */
export const saveSettings = (patch: Partial<Settings>): Promise<Settings> => {
    const write = async (): Promise<Settings> => {
        const current = await loadSettings();
        const next: Settings = { ...current, ...patch };
        await chrome.storage.local.set({ [STORAGE_KEY]: next });
        return next;
    };

    const result = pendingSave.then(write);
    pendingSave = result.catch(() => undefined);
    return result;
};

/**
 * Subscribes to settings changes made anywhere in the extension.
 *
 * @param onChange Called with the new validated settings.
 *
 * @returns Unsubscribe function.
 */
export const subscribeToSettings = (onChange: (settings: Settings) => void): () => void => {
    const listener = (
        changes: Record<string, chrome.storage.StorageChange>,
        area: string,
    ): void => {
        if (area === 'local' && changes[STORAGE_KEY]) {
            onChange(validateSettings(changes[STORAGE_KEY].newValue));
        }
    };

    chrome.storage.onChanged.addListener(listener);
    return () => {
        chrome.storage.onChanged.removeListener(listener);
    };
};
