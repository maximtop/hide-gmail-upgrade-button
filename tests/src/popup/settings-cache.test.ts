/**
 * @file The popup's synchronous copies of the settings.
 *
 * @vitest-environment happy-dom
 */

import {
    beforeEach,
    describe,
    expect,
    it,
} from 'vitest';

import { DEFAULT_SETTINGS } from '../../../src/common/settings';
import {
    readCachedSettings,
    readLastChoice,
    writeCachedSettings,
    writeLastChoice,
} from '../../../src/popup/settings-cache';

describe('settings cache', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it('returns null when nothing is cached', () => {
        expect(readCachedSettings()).toBeNull();
    });

    it('round-trips settings', () => {
        const settings = {
            hideUpgrade: false,
            hideGemini: true,
            hideFileMoves: false,
            hideAskYouTube: false,
        };

        writeCachedSettings(settings);

        expect(readCachedSettings()).toEqual(settings);
    });

    it('returns null for a corrupted cache entry', () => {
        localStorage.setItem('settings-cache', '{broken');

        expect(readCachedSettings()).toBeNull();
    });

    it('validates cached values, falling back to defaults per field', () => {
        localStorage.setItem('settings-cache', JSON.stringify({ hideUpgrade: 'yes' }));

        expect(readCachedSettings()).toEqual(DEFAULT_SETTINGS);
    });
});

describe('last choice', () => {
    const choice = { ...DEFAULT_SETTINGS, hideGemini: false };

    beforeEach(() => {
        localStorage.clear();
    });

    it('is kept apart from the cached settings until it is forgotten', () => {
        expect(readLastChoice()).toBeNull();

        writeLastChoice(choice);
        writeCachedSettings(DEFAULT_SETTINGS);
        expect(readLastChoice()).toEqual(choice);

        writeLastChoice(null);
        expect(readLastChoice()).toBeNull();
        expect(readCachedSettings()).toEqual(DEFAULT_SETTINGS);
    });

    it('returns null for a corrupted entry', () => {
        localStorage.setItem('last-choice', '{broken');

        expect(readLastChoice()).toBeNull();
    });
});
