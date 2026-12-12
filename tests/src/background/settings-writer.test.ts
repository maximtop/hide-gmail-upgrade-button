/**
 * @file Settings persistence through the background writer.
 */

import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { persistSettings } from '../../../src/background/settings-writer';
import { loadSettings } from '../../../src/common/settings';

const getMock = vi.fn();
const setMock = vi.fn();
let stored: Record<string, unknown>;

describe('persistSettings', () => {
    beforeEach(() => {
        stored = {};
        getMock.mockReset().mockImplementation(async () => structuredClone(stored));
        setMock.mockReset().mockImplementation(async (items: Record<string, unknown>) => {
            stored = { ...stored, ...structuredClone(items) };
        });
        vi.stubGlobal('chrome', {
            storage: { local: { get: getMock, set: setMock } },
        });
    });

    it.each([true, false])('persists the migrated file moves choice (%s) on a Gemini update', async (hideGemini) => {
        stored = { settings: { hideUpgrade: false, hideGemini } };
        const settings = {
            hideUpgrade: false,
            hideGemini: !hideGemini,
            hideFileMoves: hideGemini,
            hideAskYouTube: true,
        };

        await expect(persistSettings({ hideGemini: !hideGemini })).resolves.toEqual(settings);
        expect(stored).toEqual({ settings });
        await expect(loadSettings()).resolves.toEqual(settings);
    });

    it('merges a patch into the saved settings without changing other preferences', async () => {
        stored = {
            settings: {

                hideUpgrade: false,
                hideGemini: true,
                hideFileMoves: false,
                hideAskYouTube: false,
            },
        };
        const settings = {

            hideUpgrade: false,
            hideGemini: false,
            hideFileMoves: false,
            hideAskYouTube: false,
        };

        await expect(persistSettings({ hideGemini: false })).resolves.toEqual(settings);
        expect(stored).toEqual({ settings });
    });
});
