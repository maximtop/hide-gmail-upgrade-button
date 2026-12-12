/**
 * @file YouTube gesture routing and extension view exchange tests.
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
    finishYouTubeAnnouncement,
    openYouTubeAnnouncement,
    readYouTubePreferenceFailure,
    retryYouTubePreference,
    setYouTubeHiding,
    subscribeToYouTubeAnnouncementFinished,
} from '../../../src/common/youtube-access';

const getURL = vi.fn();
const sendMessage = vi.fn();
const request = vi.fn();
const contains = vi.fn();
const addListener = vi.fn();
const removeListener = vi.fn();
const youtube = { origins: ['https://www.youtube.com/*'] };

describe('YouTube access from a view', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        getURL.mockReturnValue('chrome-extension://local-id/');
        sendMessage.mockResolvedValue('applied');
        request.mockResolvedValue(true);
        contains.mockResolvedValue(true);
        vi.stubGlobal('chrome', {
            runtime: {
                id: 'local-id',
                getURL,
                sendMessage,
                onMessage: { addListener, removeListener },
            },
            permissions: { contains, request },
        });
    });

    it('sends the Chromium gesture message before yielding', async () => {
        const result = setYouTubeHiding(true, false);

        expect(sendMessage).toHaveBeenCalledExactlyOnceWith({ type: MESSAGE_TYPE.REQUEST_YOUTUBE_ENABLE });
        expect(request).not.toHaveBeenCalled();
        await expect(result).resolves.toBe('applied');
    });

    it('requests exactly the YouTube grant before yielding in Firefox and writes only after confirmation', async () => {
        getURL.mockReturnValue('moz-extension://local-id/');
        const result = setYouTubeHiding(true, false);

        expect(request).toHaveBeenCalledExactlyOnceWith(youtube);
        expect(sendMessage).not.toHaveBeenCalled();
        await expect(result).resolves.toBe('applied');
        expect(contains).toHaveBeenCalledExactlyOnceWith(youtube);
        expect(sendMessage).toHaveBeenCalledExactlyOnceWith({
            type: MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE,
            enabled: true,
        });
    });

    it('a dismissed prompt followed by an external grant preserves explicit off', async () => {
        getURL.mockReturnValue('moz-extension://local-id/');
        request.mockResolvedValue(false);
        contains.mockResolvedValue(true);

        await expect(setYouTubeHiding(true, false)).resolves.toBe('declined');
        expect(sendMessage).not.toHaveBeenCalled();
    });

    it('separates definite decline, request exceptions and rejected confirmation reads', async () => {
        getURL.mockReturnValue('moz-extension://local-id/');
        request.mockRejectedValueOnce(new Error('request error')).mockResolvedValueOnce(true);
        contains.mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('confirmation error'));

        await expect(setYouTubeHiding(true, false)).resolves.toBe('failed');
        await expect(setYouTubeHiding(true, false)).resolves.toBe('failed');
        expect(sendMessage).not.toHaveBeenCalled();
    });

    it('retries retained access without prompting and disables without removing the browser grant', async () => {
        getURL.mockReturnValue('moz-extension://local-id/');
        await expect(setYouTubeHiding(true, true)).resolves.toBe('applied');
        await expect(setYouTubeHiding(false, true)).resolves.toBe('applied');

        expect(request).not.toHaveBeenCalled();
        expect(sendMessage.mock.calls).toEqual([
            [{ type: MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE, enabled: true }],
            [{ type: MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE, enabled: false }],
        ]);
    });

    it('reads a pending write and retries that exact choice with no new permission request', async () => {
        const failure = { enabled: true, previous: false };
        sendMessage.mockResolvedValueOnce({ ok: true, failure }).mockResolvedValueOnce('superseded');

        await expect(readYouTubePreferenceFailure()).resolves.toEqual(failure);
        await expect(retryYouTubePreference(failure)).resolves.toBe('superseded');
        expect(sendMessage.mock.calls).toEqual([
            [{ type: MESSAGE_TYPE.READ_YOUTUBE_PREFERENCE_FAILURE }],
            [{ type: MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE, enabled: true, retry: failure }],
        ]);
        expect(request).not.toHaveBeenCalled();
    });

    it('rejects an unconfirmed failure read while accepting a confirmed missing record', async () => {
        sendMessage.mockResolvedValueOnce({ ok: false }).mockResolvedValueOnce(undefined)
            .mockResolvedValueOnce({ ok: true, failure: null });

        await expect(readYouTubePreferenceFailure()).rejects.toThrow('Could not read the YouTube preference failure.');
        await expect(readYouTubePreferenceFailure()).rejects.toThrow('Could not read the YouTube preference failure.');
        await expect(readYouTubePreferenceFailure()).resolves.toBeNull();
    });

    it('reports worker failures without confirming a choice', async () => {
        sendMessage.mockRejectedValueOnce(new Error('view disconnected')).mockResolvedValueOnce(undefined);

        await expect(setYouTubeHiding(true, false)).resolves.toBe('failed');
        await expect(retryYouTubePreference({ enabled: false, previous: true })).resolves.toBe('failed');
    });

    it('asks for the per-open decision and sends explicit dismissals to the worker', async () => {
        sendMessage.mockResolvedValueOnce(true).mockResolvedValueOnce({ ok: true });

        await expect(openYouTubeAnnouncement(15_000)).resolves.toBe(true);
        await expect(finishYouTubeAnnouncement()).resolves.toBe(true);
        expect(sendMessage.mock.calls).toEqual([
            [{ type: MESSAGE_TYPE.OPEN_YOUTUBE_ANNOUNCEMENT, openedAtMs: 15_000 }],
            [{ type: MESSAGE_TYPE.FINISH_YOUTUBE_ANNOUNCEMENT }],
        ]);
    });

    it('subscribes only to explicit finish broadcasts from this extension and disposes the listener', () => {
        const finish = vi.fn();
        const unsubscribe = subscribeToYouTubeAnnouncementFinished(finish);
        const listener = addListener.mock.calls[0]?.[0];

        listener({ type: MESSAGE_TYPE.YOUTUBE_ANNOUNCEMENT_FINISHED }, { id: 'other-id' });
        listener({ type: MESSAGE_TYPE.FINISH_YOUTUBE_ANNOUNCEMENT }, { id: 'local-id' });
        expect(finish).not.toHaveBeenCalled();
        listener({ type: MESSAGE_TYPE.YOUTUBE_ANNOUNCEMENT_FINISHED }, { id: 'local-id' });
        expect(finish).toHaveBeenCalledOnce();

        unsubscribe();
        expect(removeListener).toHaveBeenCalledExactlyOnceWith(listener);
    });
});
