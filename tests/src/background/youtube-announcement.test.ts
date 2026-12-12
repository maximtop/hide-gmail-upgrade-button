/**
 * @file YouTube discovery lifetime and toolbar badge tests.
 */

import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { MESSAGE_TYPE } from '../../../src/common/constants';

import type * as YouTubeAnnouncement from '../../../src/background/youtube-announcement';

const get = vi.fn();
const set = vi.fn();
const setBadgeText = vi.fn();
const sendMessage = vi.fn();

describe('YouTube discovery lifecycle', () => {
    let marker: 'pending' | 'finished' | number | undefined;
    let announcement: typeof YouTubeAnnouncement;

    beforeEach(async () => {
        vi.resetModules();
        vi.resetAllMocks();
        marker = undefined;
        get.mockImplementation(async () => ({ youtubeAnnouncement: marker }));
        set.mockImplementation(async (value: { youtubeAnnouncement: typeof marker }) => {
            marker = value.youtubeAnnouncement;
        });
        sendMessage.mockResolvedValue(undefined);
        vi.stubGlobal('chrome', {
            storage: { local: { get, set } },
            action: { setBadgeText },
            i18n: { getMessage: () => 'NOUVEAU' },
            runtime: { sendMessage },
        });
        announcement = await import('../../../src/background/youtube-announcement');
    });

    it('uses NEW on a skipped update and restores it on startup in a non-English locale', async () => {
        const { initializeYouTubeAnnouncement, restoreYouTubeAnnouncementBadge } = announcement;

        await initializeYouTubeAnnouncement({ reason: 'update', previousVersion: '0.1.0' });
        expect(marker).toBe('pending');
        expect(setBadgeText).toHaveBeenLastCalledWith({ text: 'NEW' });

        setBadgeText.mockClear();
        await restoreYouTubeAnnouncementBadge();
        expect(setBadgeText).toHaveBeenCalledExactlyOnceWith({ text: 'NEW' });
    });

    it('keeps discovery finished on fresh install and on later updates', async () => {
        const {
            initializeYouTubeAnnouncement,
            restoreYouTubeAnnouncementBadge,
            openYouTubeAnnouncement,
        } = announcement;

        await initializeYouTubeAnnouncement({ reason: 'install' });
        await initializeYouTubeAnnouncement({ reason: 'update', previousVersion: '0.5.0' });
        await restoreYouTubeAnnouncementBadge();

        expect(marker).toBe('finished');
        expect(setBadgeText.mock.calls).toEqual([[{ text: '' }], [{ text: '' }], [{ text: '' }]]);
        await expect(openYouTubeAnnouncement(0)).resolves.toBe(false);
        expect(sendMessage).not.toHaveBeenCalled();
    });

    it(
        'opens inside the same absolute window at 0, 15 and 29.999 seconds and hides on reopen at 30 and 35',
        async () => {
            const {
                initializeYouTubeAnnouncement,
                openYouTubeAnnouncement,
                restoreYouTubeAnnouncementBadge,
            } = announcement;

            await initializeYouTubeAnnouncement({ reason: 'update', previousVersion: '0.4.0' });
            await expect(openYouTubeAnnouncement(0)).resolves.toBe(true);
            await expect(openYouTubeAnnouncement(15_000)).resolves.toBe(true);
            await expect(openYouTubeAnnouncement(29_999)).resolves.toBe(true);
            expect(marker).toBe(0);
            expect(setBadgeText).toHaveBeenLastCalledWith({ text: '' });

            await restoreYouTubeAnnouncementBadge();
            expect(setBadgeText).toHaveBeenLastCalledWith({ text: '' });
            await expect(openYouTubeAnnouncement(30_000)).resolves.toBe(false);
            await expect(openYouTubeAnnouncement(35_000)).resolves.toBe(false);
            await expect(openYouTubeAnnouncement(1)).resolves.toBe(false);
            expect(marker).toBe('finished');
            expect(sendMessage).not.toHaveBeenCalled();
        },
    );

    it('broadcasts an explicit finish after saving, even if another popup expired the window', async () => {
        const { initializeYouTubeAnnouncement, openYouTubeAnnouncement, finishYouTubeAnnouncement } = announcement;

        await initializeYouTubeAnnouncement({ reason: 'update' });
        await expect(openYouTubeAnnouncement(15_000)).resolves.toBe(true);
        await expect(openYouTubeAnnouncement(45_000)).resolves.toBe(false);
        sendMessage.mockImplementation(async () => {
            expect(marker).toBe('finished');
        });

        await finishYouTubeAnnouncement();
        expect(sendMessage).toHaveBeenCalledExactlyOnceWith({ type: MESSAGE_TYPE.YOUTUBE_ANNOUNCEMENT_FINISHED });
    });
});
