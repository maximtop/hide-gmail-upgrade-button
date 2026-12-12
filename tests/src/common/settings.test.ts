/**
 * @file Settings validation and extension settings adapter tests.
 */

import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { MESSAGE_TYPE } from '../../../src/common/constants';
import {
    DEFAULT_SETTINGS,
    loadSettings,
    saveSettings,
    subscribeToSettings,
    validateSettings,
} from '../../../src/common/settings';

describe('validateSettings', () => {
    it('returns defaults for missing or malformed storage values', () => {
        expect(validateSettings(undefined)).toEqual(DEFAULT_SETTINGS);
        expect(validateSettings(null)).toEqual(DEFAULT_SETTINGS);
        expect(validateSettings('broken')).toEqual(DEFAULT_SETTINGS);
        expect(validateSettings(42)).toEqual(DEFAULT_SETTINGS);
    });

    it('keeps valid fields and fills the rest with defaults', () => {
        expect(validateSettings({ hideUpgrade: false, hideFileMoves: false })).toEqual({
            hideUpgrade: false,
            hideGemini: DEFAULT_SETTINGS.hideGemini,
            hideFileMoves: false,
            hideAskYouTube: true,
        });
        expect(validateSettings({ hideGemini: false, hideFileMoves: true })).toEqual({
            hideUpgrade: DEFAULT_SETTINGS.hideUpgrade,
            hideGemini: false,
            hideFileMoves: true,
            hideAskYouTube: true,
        });
    });

    it('rejects non-boolean field values', () => {
        expect(validateSettings({
            hideUpgrade: 'yes',
            hideGemini: 1,
            hideFileMoves: 'no',
            hideAskYouTube: 'no',
        })).toEqual(DEFAULT_SETTINGS);
    });

    it('drops unknown fields', () => {
        const result = validateSettings({ hideUpgrade: false, legacyField: true });

        expect(result).toEqual({
            hideUpgrade: false,
            hideGemini: DEFAULT_SETTINGS.hideGemini,
            hideFileMoves: DEFAULT_SETTINGS.hideFileMoves,
            hideAskYouTube: true,
        });
        expect('legacyField' in result).toBe(false);
    });

    it.each([true, false])(
        'gives settings saved before Suggest file moves existed the saved Gemini choice (%s)',
        (hideGemini) => {
            expect(validateSettings({ hideUpgrade: false, hideGemini })).toEqual({
                hideUpgrade: false,
                hideGemini,
                hideFileMoves: hideGemini,
                hideAskYouTube: true,
            });
        },
    );
});

describe('settings storage adapter', () => {
    const getMock = vi.fn();
    const sendMessageMock = vi.fn();
    const addListenerMock = vi.fn();
    const removeListenerMock = vi.fn();

    beforeEach(() => {
        getMock.mockReset().mockResolvedValue({});
        sendMessageMock.mockReset();
        addListenerMock.mockReset();
        removeListenerMock.mockReset();
        vi.stubGlobal('chrome', {
            runtime: { sendMessage: sendMessageMock },
            storage: {
                local: { get: getMock },
                onChanged: { addListener: addListenerMock, removeListener: removeListenerMock },
            },
        });
    });

    it('loadSettings reads the settings key and falls back to defaults when nothing is stored', async () => {
        await expect(loadSettings()).resolves.toEqual(DEFAULT_SETTINGS);

        expect(getMock).toHaveBeenCalledWith('settings');
    });

    it('loadSettings validates whatever was actually stored', async () => {
        getMock.mockResolvedValue({ settings: { hideUpgrade: false, legacyField: true } });

        await expect(loadSettings()).resolves.toEqual({
            hideUpgrade: false,
            hideGemini: true,
            hideFileMoves: true,
            hideAskYouTube: true,
        });
    });

    it('defaults YouTube on independently of Gemini when migrating', async () => {
        getMock.mockResolvedValue({ settings: { hideUpgrade: true, hideGemini: false } });

        await expect(loadSettings()).resolves.toEqual({
            hideUpgrade: true,
            hideGemini: false,
            hideFileMoves: false,
            hideAskYouTube: true,
        });
    });

    it('preserves a saved YouTube preference', async () => {
        getMock.mockResolvedValue({ settings: { hideGemini: true, hideAskYouTube: false } });

        await expect(loadSettings()).resolves.toMatchObject({ hideGemini: true, hideAskYouTube: false });
    });

    it('saveSettings sends a patch and returns the settings persisted by the worker', async () => {
        const settings = {
            hideUpgrade: false,
            hideGemini: false,
            hideFileMoves: true,
            hideAskYouTube: false,
        };
        sendMessageMock.mockResolvedValue({ ok: true, settings });

        await expect(saveSettings({ hideGemini: false })).resolves.toEqual(settings);
        expect(sendMessageMock).toHaveBeenCalledWith({
            type: MESSAGE_TYPE.SAVE_SETTINGS,
            patch: { hideGemini: false },
        });
    });

    it.each([{ ok: false }, undefined])('saveSettings rejects when the write is not confirmed (%s)', async (reply) => {
        sendMessageMock.mockResolvedValue(reply);

        await expect(saveSettings({ hideGemini: false })).rejects.toThrow('Could not save settings.');
    });

    it('subscribeToSettings validates the new and previous values for a local settings change', () => {
        const onChange = vi.fn();
        subscribeToSettings(onChange);
        const listener = addListenerMock.mock.calls[0]?.[0] as (
            changes: Record<string, chrome.storage.StorageChange>,
            area: string,
        ) => void;

        listener({
            settings: {
                oldValue: { hideGemini: false, hideAskYouTube: false },
                newValue: { hideUpgrade: false, hideGemini: 'not-a-boolean' },
            },
        }, 'local');

        expect(onChange).toHaveBeenCalledWith(
            {

                hideUpgrade: false,
                hideGemini: true,
                hideFileMoves: true,
                hideAskYouTube: true,
            },
            {

                hideUpgrade: true,
                hideGemini: false,
                hideFileMoves: false,
                hideAskYouTube: false,
            },
        );
    });

    it.each([
        {
            caseName: 'a non-local storage area',
            area: 'sync',
            changes: { settings: { newValue: { hideUpgrade: false } } },
        },
        { caseName: 'an unrelated storage key', area: 'local', changes: { otherKey: { newValue: 1 } } },
    ])('ignores $caseName', ({ area, changes }) => {
        const onChange = vi.fn();
        subscribeToSettings(onChange);
        const listener = addListenerMock.mock.calls[0]?.[0] as (
            changes: Record<string, chrome.storage.StorageChange>,
            area: string,
        ) => void;

        listener(changes, area);

        expect(onChange).not.toHaveBeenCalled();
    });

    it('unsubscribe removes exactly the registered listener', () => {
        const unsubscribe = subscribeToSettings(vi.fn());
        const listener = addListenerMock.mock.calls[0]?.[0];

        unsubscribe();

        expect(removeListenerMock).toHaveBeenCalledWith(listener);
    });
});
