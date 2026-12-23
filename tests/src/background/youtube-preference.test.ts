/**
 * @file YouTube preference, failed writes and access confirmation tests.
 */

import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { deferred } from '../deferred';

import type * as YouTubePreference from '../../../src/background/youtube-preference';

const reconcileOptionalSite = vi.hoisted(() => vi.fn());

vi.mock('../../../src/background/optional-site-support', () => {
    return { reconcileOptionalSite };
});

const contains = vi.fn();
const get = vi.fn();
const set = vi.fn();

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
        vi.stubGlobal('chrome', {
            permissions: { contains },
            storage: { local: { get, set } },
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

    it('remembers a failed write for a restarted worker until the choice is saved', async () => {
        const { saveYouTubePreference } = preference;
        set.mockRejectedValueOnce(new Error('write failed'));
        await expect(saveYouTubePreference(true)).resolves.toBe('failed');
        expect(reconcileOptionalSite).not.toHaveBeenCalled();

        vi.resetModules();
        const reopened = await import('../../../src/background/youtube-preference');
        const failure = await reopened.readYouTubePreferenceFailure();
        expect(failure).toEqual({ enabled: true });
        contains.mockResolvedValueOnce(false);
        await expect(reopened.saveYouTubePreference(true)).resolves.toBe('failed');
        expect(stored.settings).toEqual({ hideAskYouTube: false, hideGemini: false });
        await expect(reopened.readYouTubePreferenceFailure()).resolves.toEqual(failure);

        await expect(reopened.saveYouTubePreference(true)).resolves.toBe('applied');
        expect(stored.settings).toMatchObject({ hideAskYouTube: true, hideGemini: false });
        expect(reconcileOptionalSite).toHaveBeenCalledExactlyOnceWith('youtube');
        await expect(reopened.readYouTubePreferenceFailure()).resolves.toBeNull();
    });

    it('retains a failed disable in memory if the failure cannot be written, and saves it later', async () => {
        const { saveYouTubePreference, readYouTubePreferenceFailure } = preference;
        stored.settings = { hideAskYouTube: true };
        set.mockRejectedValueOnce(new Error('write failed')).mockRejectedValueOnce(new Error('record failed'));
        await expect(saveYouTubePreference(false)).resolves.toBe('failed');

        await expect(readYouTubePreferenceFailure()).resolves.toEqual({ enabled: false });
        expect(stored.settings).toEqual({ hideAskYouTube: true });

        contains.mockResolvedValue(false);
        await expect(saveYouTubePreference(false)).resolves.toBe('applied');
        expect(stored.settings).toMatchObject({ hideAskYouTube: false });
        expect(contains).not.toHaveBeenCalled();
        await expect(readYouTubePreferenceFailure()).resolves.toBeNull();
    });

    it('repeats unfinished work in open tabs when the same choice is saved again', async () => {
        const { saveYouTubePreference } = preference;
        stored.settings = { hideAskYouTube: true };

        await expect(saveYouTubePreference(true)).resolves.toBe('applied');

        expect(reconcileOptionalSite).toHaveBeenCalledExactlyOnceWith('youtube');
    });

    it('keeps a new view and the next choice waiting until a failed write is recorded', async () => {
        const { saveYouTubePreference, readYouTubePreferenceFailure } = preference;
        const recorded = deferred<void>();
        set.mockRejectedValueOnce(new Error('write failed')).mockImplementationOnce(async (items: object) => {
            await recorded.promise;
            stored = { ...stored, ...items };
        });

        const failed = saveYouTubePreference(true);
        const read = readYouTubePreferenceFailure();
        const repeated = saveYouTubePreference(true);
        await new Promise((resolve) => {
            setTimeout(resolve, 0);
        });
        // The failed write and its record: the next choice must not be overtaken by the latter.
        expect(set).toHaveBeenCalledTimes(2);

        recorded.resolve();
        await expect(failed).resolves.toBe('failed');
        await expect(read).resolves.toEqual({ enabled: true });
        await expect(repeated).resolves.toBe('applied');
        await expect(readYouTubePreferenceFailure()).resolves.toBeNull();
    });

    it('keeps neither a new view nor the next choice waiting for an open tab', async () => {
        const { saveYouTubePreference, readYouTubePreferenceFailure } = preference;
        const tab = deferred<void>();
        reconcileOptionalSite.mockReturnValueOnce(tab.promise);
        const result = vi.fn();
        const first = saveYouTubePreference(true).then(result);

        await expect(readYouTubePreferenceFailure()).resolves.toBeNull();
        expect(stored.settings).toMatchObject({ hideAskYouTube: true });
        await expect(saveYouTubePreference(false)).resolves.toBe('applied');
        expect(stored.settings).toMatchObject({ hideAskYouTube: false });

        // The view that asked for the change still learns when the tabs are done.
        expect(result).not.toHaveBeenCalled();
        tab.resolve();
        await first;
        expect(result).toHaveBeenCalledExactlyOnceWith('applied');
    });

    it('leaves a reconciled-write failure with registration handling after committing the current choice', async () => {
        const { saveYouTubePreference, readYouTubePreferenceFailure } = preference;
        reconcileOptionalSite.mockRejectedValueOnce(new Error('registration failed'));

        await expect(saveYouTubePreference(true)).resolves.toBe('applied');

        expect(stored.settings).toMatchObject({ hideAskYouTube: true });
        await expect(readYouTubePreferenceFailure()).resolves.toBeNull();
    });
});
