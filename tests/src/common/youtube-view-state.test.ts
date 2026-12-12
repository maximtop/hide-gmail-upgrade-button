/**
 * @file Shared YouTube preference and permission behavior for extension views.
 */

import { expect, it, vi } from 'vitest';

import { MESSAGE_TYPE, YOUTUBE_URL_PATTERN } from '../../../src/common/constants';
import { SETTINGS_STORAGE_KEY } from '../../../src/common/settings';
import { createYouTubeViewState } from '../../../src/common/youtube-view-state';

it('recovers an unavailable initial snapshot and never asks for access while doing so', async () => {
    const contains = vi.fn()
        .mockRejectedValueOnce(new Error('permission state unavailable'))
        .mockResolvedValue(true);
    const sendMessage = vi.fn().mockResolvedValue({ ok: true, failure: null });
    const render = vi.fn();

    vi.stubGlobal('chrome', {
        runtime: { sendMessage },
        permissions: {
            contains,
            onAdded: { addListener: vi.fn() },
            onRemoved: { addListener: vi.fn() },
        },
        storage: {
            local: { get: vi.fn().mockResolvedValue({}) },
            onChanged: { addListener: vi.fn() },
        },
    });

    try {
        const controls = createYouTubeViewState(render);
        await vi.waitFor(() => {
            expect(render).toHaveBeenLastCalledWith({
                hasAccess: undefined,
                enabled: undefined,
                pending: false,
                feedback: 'youtube_access_failed',
                retryAvailable: true,
            });
        });

        await controls.retry();

        expect(render).toHaveBeenLastCalledWith({
            hasAccess: true,
            enabled: true,
            pending: false,
            feedback: null,
            retryAvailable: false,
        });
        expect(contains.mock.calls).toEqual(Array.from({ length: 2 }, () => [{ origins: [YOUTUBE_URL_PATTERN] }]));
        expect(sendMessage.mock.calls).toEqual([
            [{ type: MESSAGE_TYPE.READ_YOUTUBE_PREFERENCE_FAILURE }],
            [{ type: MESSAGE_TYPE.READ_YOUTUBE_PREFERENCE_FAILURE }],
        ]);
    } finally {
        vi.unstubAllGlobals();
    }
});

it.each(['revocation', 'settings change'] as const)('clears stale state when a read after %s fails', async (change) => {
    const contains = vi.fn().mockResolvedValue(true);
    const request = vi.fn();
    const getSettings = vi.fn().mockResolvedValue({});
    const onRemoved = vi.fn<(listener: (permissions: chrome.permissions.Permissions) => void) => void>();
    const onChanged = vi.fn<(listener: Parameters<typeof chrome.storage.onChanged.addListener>[0]) => void>();
    const sendMessage = vi.fn().mockResolvedValue({ ok: true, failure: null });
    const render = vi.fn();

    vi.stubGlobal('chrome', {
        runtime: { sendMessage },
        permissions: {
            contains,
            request,
            onAdded: { addListener: vi.fn() },
            onRemoved: { addListener: onRemoved },
        },
        storage: {
            local: { get: (key: string) => (key === SETTINGS_STORAGE_KEY ? getSettings() : Promise.resolve({})) },
            onChanged: { addListener: onChanged },
        },
    });

    try {
        const controls = createYouTubeViewState(render);
        await vi.waitFor(() => {
            expect(render).toHaveBeenLastCalledWith(expect.objectContaining({ hasAccess: true, enabled: true }));
        });

        if (change === 'revocation') {
            contains.mockRejectedValueOnce(new Error('permission state unavailable')).mockResolvedValue(false);
            onRemoved.mock.calls[0]![0]({ origins: [YOUTUBE_URL_PATTERN] });
        } else {
            getSettings.mockRejectedValueOnce(new Error('settings unavailable'))
                .mockResolvedValue({ [SETTINGS_STORAGE_KEY]: { hideAskYouTube: false } });
            onChanged.mock.calls[0]![0]({ [SETTINGS_STORAGE_KEY]: {} }, 'local');
        }

        const hasAccess = change === 'revocation' ? undefined : true;
        await vi.waitFor(() => {
            expect(render).toHaveBeenLastCalledWith({
                hasAccess,
                enabled: undefined,
                pending: false,
                feedback: 'youtube_access_failed',
                retryAvailable: true,
            });
        });

        await controls.setEnabled(true);
        await controls.retry();

        expect(render).toHaveBeenLastCalledWith({
            hasAccess: hasAccess ?? false,
            enabled: false,
            pending: false,
            feedback: null,
            retryAvailable: false,
        });
        expect(request).not.toHaveBeenCalled();
        expect(sendMessage.mock.calls).toEqual(Array.from({ length: 3 }, () => [
            { type: MESSAGE_TYPE.READ_YOUTUBE_PREFERENCE_FAILURE },
        ]));
    } finally {
        vi.unstubAllGlobals();
    }
});
