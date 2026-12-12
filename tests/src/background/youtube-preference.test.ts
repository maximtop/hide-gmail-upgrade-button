/**
 * @file YouTube preference, retry and access confirmation tests.
 */

import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import type * as YouTubePreference from '../../../src/background/youtube-preference';

const reconcileOptionalSite = vi.hoisted(() => vi.fn());

vi.mock('../../../src/background/optional-site-support', () => {
    return { reconcileOptionalSite };
});

const contains = vi.fn();
const get = vi.fn();
const set = vi.fn();
const remove = vi.fn();

describe('YouTube preference writer', () => {
    let stored: Record<string, unknown>;
    let preference: typeof YouTubePreference;

    beforeEach(async () => {
        vi.resetModules();
        vi.resetAllMocks();
        stored = { settings: { hideAskYouTube: false, hideGemini: false } };
        reconcileOptionalSite.mockResolvedValue(undefined);
        contains.mockResolvedValue(true);
        get.mockImplementation(async (key: string) => ({ [key]: stored[key] }));
        set.mockImplementation(async (items: Record<string, unknown>) => {
            stored = { ...stored, ...structuredClone(items) };
        });
        remove.mockImplementation(async (key: string) => {
            delete stored[key];
        });
        vi.stubGlobal('chrome', {
            permissions: { contains },
            storage: { local: { get, set, remove } },
        });
        preference = await import('../../../src/background/youtube-preference');
    });

    it('unconfirmed access fails without a preference write or optimistic UI', async () => {
        const { saveYouTubePreference, readYouTubePreferenceFailure } = preference;
        contains.mockRejectedValueOnce(new Error('browser error')).mockResolvedValueOnce(false);

        await expect(saveYouTubePreference(true)).resolves.toBe('failed');
        await expect(saveYouTubePreference(true)).resolves.toBe('failed');

        expect(set).not.toHaveBeenCalled();
        expect(reconcileOptionalSite).not.toHaveBeenCalled();
        expect(stored.settings).toEqual({ hideAskYouTube: false, hideGemini: false });
        await expect(readYouTubePreferenceFailure()).resolves.toBeNull();
    });

    it('reopening after a failed write offers a retry for the original choice', async () => {
        const { saveYouTubePreference } = preference;
        set.mockRejectedValueOnce(new Error('write failed'));
        await expect(saveYouTubePreference(true)).resolves.toBe('failed');
        expect(reconcileOptionalSite).not.toHaveBeenCalled();

        vi.resetModules();
        const reopened = await import('../../../src/background/youtube-preference');
        const failure = await reopened.readYouTubePreferenceFailure();
        expect(failure).toEqual({ enabled: true, previous: false });
        contains.mockResolvedValueOnce(false);
        await expect(reopened.saveYouTubePreference(true, failure!)).resolves.toBe('failed');
        expect(stored.settings).toEqual({ hideAskYouTube: false, hideGemini: false });
        await expect(reopened.readYouTubePreferenceFailure()).resolves.toEqual(failure);

        await expect(reopened.saveYouTubePreference(true, failure!)).resolves.toBe('applied');
        expect(stored.settings).toMatchObject({ hideAskYouTube: true, hideGemini: false });
        expect(reconcileOptionalSite).toHaveBeenCalledExactlyOnceWith('youtube');
        await expect(reopened.readYouTubePreferenceFailure()).resolves.toBeNull();
    });

    it('retains a failed disable in memory if the failure cannot be written and retries after revocation', async () => {
        const { saveYouTubePreference, readYouTubePreferenceFailure } = preference;
        stored.settings = { hideAskYouTube: true };
        set.mockRejectedValueOnce(new Error('write failed')).mockRejectedValueOnce(new Error('record failed'));
        await expect(saveYouTubePreference(false)).resolves.toBe('failed');

        const failure = await readYouTubePreferenceFailure();
        expect(failure).toEqual({ enabled: false, previous: true });
        expect(stored.settings).toEqual({ hideAskYouTube: true });

        contains.mockResolvedValue(false);
        await expect(saveYouTubePreference(false, failure!)).resolves.toBe('applied');
        expect(stored.settings).toMatchObject({ hideAskYouTube: false });
        expect(contains).not.toHaveBeenCalled();
        await expect(readYouTubePreferenceFailure()).resolves.toBeNull();
    });

    it('a newer choice supersedes a stale retry even if the previous value is unchanged', async () => {
        const { saveYouTubePreference, readYouTubePreferenceFailure } = preference;
        set.mockRejectedValueOnce(new Error('write failed'));
        await expect(saveYouTubePreference(true)).resolves.toBe('failed');
        const failure = await readYouTubePreferenceFailure();

        const newChoice = saveYouTubePreference(false);
        const stale = saveYouTubePreference(true, failure!);
        await expect(newChoice).resolves.toBe('applied');
        await expect(stale).resolves.toBe('superseded');

        expect(stored.settings).toMatchObject({ hideAskYouTube: false });
        expect(reconcileOptionalSite).toHaveBeenCalledExactlyOnceWith('youtube');
        await expect(readYouTubePreferenceFailure()).resolves.toBeNull();
    });

    it('saves a mixed patch atomically with the same permission checks as a single YouTube choice', async () => {
        const { saveSettingsWithYouTubePreference } = preference;
        const mixedPatch = { hideAskYouTube: true, hideGemini: true };
        contains.mockResolvedValueOnce(false);
        await expect(saveSettingsWithYouTubePreference(mixedPatch)).resolves.toEqual({ ok: false });
        expect(stored.settings).toEqual({ hideAskYouTube: false, hideGemini: false });

        set.mockRejectedValueOnce(new Error('write failed'));
        await expect(saveSettingsWithYouTubePreference(mixedPatch)).resolves.toEqual({ ok: false });
        expect(stored.settings).toEqual({ hideAskYouTube: false, hideGemini: false });

        await expect(saveSettingsWithYouTubePreference(mixedPatch)).resolves.toMatchObject({
            ok: true,
            settings: mixedPatch,
        });
        expect(stored.settings).toMatchObject(mixedPatch);
    });

    it('leaves a reconciled-write failure with registration handling after committing the current choice', async () => {
        const { saveYouTubePreference, readYouTubePreferenceFailure } = preference;
        reconcileOptionalSite.mockRejectedValueOnce(new Error('registration failed'));

        await expect(saveYouTubePreference(true)).resolves.toBe('applied');

        expect(stored.settings).toMatchObject({ hideAskYouTube: true });
        await expect(readYouTubePreferenceFailure()).resolves.toBeNull();
    });
});
