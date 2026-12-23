/**
 * @file Synchronous popup-local copies of the settings: the last known ones and the choice to bring back.
 *
 * `chrome.storage` is async, so the popup first renders from the
 * `localStorage` cache (synchronous, same extension origin) and reconciles
 * with the real storage before it is revealed. The cache is refreshed on
 * every load and save and stands in when the storage cannot be read.
 */

import { validateSettings } from '../common/settings';

import type { Settings } from '../common/settings';

const CACHE_KEY = 'settings-cache';

const LAST_CHOICE_KEY = 'last-choice';

/**
 * Reads one of the copies.
 *
 * @param key Entry of `localStorage`.
 *
 * @returns Validated settings, or null when there is no usable copy.
 */
const read = (key: string): Settings | null => {
    try {
        const raw = localStorage.getItem(key);
        if (raw === null) {
            return null;
        }
        return validateSettings(JSON.parse(raw));
    } catch {
        return null;
    }
};

/**
 * Stores one of the copies, or removes it.
 *
 * @param key Entry of `localStorage`.
 * @param settings Settings to store, or null to remove the copy.
 */
const write = (key: string, settings: Settings | null): void => {
    try {
        if (settings) {
            localStorage.setItem(key, JSON.stringify(settings));
        } else {
            localStorage.removeItem(key);
        }
    } catch {
        // The copies are best-effort; the popup still works without them.
    }
};

/**
 * Reads the cached settings synchronously.
 *
 * @returns Validated settings, or null when there is no usable cache.
 */
export const readCachedSettings = (): Settings | null => {
    return read(CACHE_KEY);
};

/**
 * Stores settings into the synchronous cache.
 *
 * @param settings Settings to cache.
 */
export const writeCachedSettings = (settings: Settings): void => {
    write(CACHE_KEY, settings);
};

/**
 * Reads the choice that was in force before the common switch showed every button.
 *
 * @returns Validated settings, or null when there is nothing to bring back.
 */
export const readLastChoice = (): Settings | null => {
    return read(LAST_CHOICE_KEY);
};

/**
 * Remembers the choice for the next press of the common switch, or forgets it.
 *
 * @param settings Choice to bring back, or null once a button is hidden again.
 */
export const writeLastChoice = (settings: Settings | null): void => {
    write(LAST_CHOICE_KEY, settings);
};
