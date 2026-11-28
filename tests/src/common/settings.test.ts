import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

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
        });
        expect(validateSettings({ hideGemini: false, hideFileMoves: true })).toEqual({
            hideUpgrade: DEFAULT_SETTINGS.hideUpgrade,
            hideGemini: false,
            hideFileMoves: true,
        });
    });

    it('rejects non-boolean field values', () => {
        expect(validateSettings({ hideUpgrade: 'yes', hideGemini: 1, hideFileMoves: 'no' })).toEqual(DEFAULT_SETTINGS);
    });

    it('drops unknown fields', () => {
        const result = validateSettings({ hideUpgrade: false, legacyField: true });

        expect(result).toEqual({
            hideUpgrade: false,
            hideGemini: DEFAULT_SETTINGS.hideGemini,
            hideFileMoves: DEFAULT_SETTINGS.hideFileMoves,
        });
        expect('legacyField' in result).toBe(false);
    });

    it('defaults hide all three buttons', () => {
        expect(DEFAULT_SETTINGS).toEqual({ hideUpgrade: true, hideGemini: true, hideFileMoves: true });
    });

    it.each([true, false])(
        'gives settings saved before Suggest file moves existed the saved Gemini choice (%s)',
        (hideGemini) => {
            expect(validateSettings({ hideUpgrade: false, hideGemini })).toEqual({
                hideUpgrade: false,
                hideGemini,
                hideFileMoves: hideGemini,
            });
        },
    );
});

describe('settings storage adapter', () => {
    const getMock = vi.fn();
    const setMock = vi.fn();
    const addListenerMock = vi.fn();
    const removeListenerMock = vi.fn();

    beforeEach(() => {
        getMock.mockReset().mockResolvedValue({});
        setMock.mockReset().mockResolvedValue(undefined);
        addListenerMock.mockReset();
        removeListenerMock.mockReset();
        vi.stubGlobal('chrome', {
            storage: {
                local: { get: getMock, set: setMock },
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

        await expect(loadSettings()).resolves.toEqual({ hideUpgrade: false, hideGemini: true, hideFileMoves: true });
    });

    it('saveSettings merges the patch onto the currently stored settings, keeping the other fields', async () => {
        getMock.mockResolvedValue({ settings: { hideUpgrade: false, hideGemini: true, hideFileMoves: true } });

        const result = await saveSettings({ hideGemini: false });

        expect(result).toEqual({ hideUpgrade: false, hideGemini: false, hideFileMoves: true });
        expect(setMock).toHaveBeenCalledWith({
            settings: { hideUpgrade: false, hideGemini: false, hideFileMoves: true },
        });
    });

    describe('with settings saved before Suggest file moves existed', () => {
        let stored: Record<string, unknown>;

        beforeEach(() => {
            stored = { settings: { hideUpgrade: true, hideGemini: false } };
            getMock.mockImplementation(async () => structuredClone(stored));
            setMock.mockImplementation(async (items: Record<string, unknown>) => {
                stored = { ...stored, ...structuredClone(items) };
            });
        });

        it('keeps both saved choices and starts file moves from the saved Gemini choice', async () => {
            await expect(loadSettings()).resolves.toEqual({
                hideUpgrade: true,
                hideGemini: false,
                hideFileMoves: false,
            });
        });

        it('initializes file moves once: a later Gemini change leaves it alone', async () => {
            await saveSettings({ hideGemini: true });

            expect(stored).toEqual({ settings: { hideUpgrade: true, hideGemini: true, hideFileMoves: false } });
            await expect(loadSettings()).resolves.toEqual({
                hideUpgrade: true,
                hideGemini: true,
                hideFileMoves: false,
            });
        });
    });

    it('saveSettings keeps every change of quick successive saves of different fields', async () => {
        let stored: Record<string, unknown> = {};
        getMock.mockImplementation(async () => {
            const snapshot = structuredClone(stored);
            await new Promise((resolve) => {
                setTimeout(resolve, 5);
            });
            return snapshot;
        });
        setMock.mockImplementation(async (items: Record<string, unknown>) => {
            stored = { ...stored, ...structuredClone(items) };
        });

        const results = await Promise.all([
            saveSettings({ hideUpgrade: false }),
            saveSettings({ hideGemini: false }),
            saveSettings({ hideFileMoves: false }),
        ]);

        expect(stored).toEqual({ settings: { hideUpgrade: false, hideGemini: false, hideFileMoves: false } });
        expect(results[2]).toEqual({ hideUpgrade: false, hideGemini: false, hideFileMoves: false });
    });

    it('saveSettings still runs after a previous save failed', async () => {
        setMock.mockRejectedValueOnce(new Error('quota exceeded'));

        await expect(saveSettings({ hideUpgrade: false })).rejects.toThrow('quota exceeded');
        await expect(saveSettings({ hideGemini: false })).resolves.toEqual({
            hideUpgrade: true,
            hideGemini: false,
            hideFileMoves: true,
        });
    });

    it('subscribeToSettings reports the new value, validated, for a local settings change', () => {
        const onChange = vi.fn();
        subscribeToSettings(onChange);
        const listener = addListenerMock.mock.calls[0]?.[0] as (
            changes: Record<string, chrome.storage.StorageChange>,
            area: string,
        ) => void;

        listener({ settings: { newValue: { hideUpgrade: false, hideGemini: 'not-a-boolean' } } }, 'local');

        expect(onChange).toHaveBeenCalledWith({ hideUpgrade: false, hideGemini: true, hideFileMoves: true });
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
