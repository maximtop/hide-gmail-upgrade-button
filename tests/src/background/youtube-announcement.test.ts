/**
 * @file Lifetime of the NEW badge that announces YouTube hiding after an update.
 */

import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import type * as YouTubeAnnouncement from '../../../src/background/youtube-announcement';

const get = vi.fn();
const set = vi.fn();
const setBadgeText = vi.fn();

describe('YouTube announcement', () => {
    let marker: 'pending' | 'finished' | number | undefined;
    let badge: string;
    let announcement: typeof YouTubeAnnouncement;

    /**
     * The browser forgets the badge when the extension or the browser restarts.
     */
    const restart = async (): Promise<void> => {
        badge = '';
        vi.resetModules();
        announcement = await import('../../../src/background/youtube-announcement');
    };

    beforeEach(async () => {
        vi.resetAllMocks();
        marker = undefined;
        get.mockImplementation(async () => ({ youtubeAnnouncement: marker }));
        set.mockImplementation(async (value: { youtubeAnnouncement: typeof marker }) => {
            marker = value.youtubeAnnouncement;
        });
        setBadgeText.mockImplementation(async ({ text }: { text: string }) => {
            badge = text;
        });
        vi.stubGlobal('chrome', { storage: { local: { get, set } }, action: { setBadgeText } });
        await restart();
    });

    it('marks the icon after the first update, and keeps the mark over restarts and further updates', async () => {
        await announcement.initializeYouTubeAnnouncement({ reason: 'update', previousVersion: '0.1.0' });
        expect(badge).toBe('NEW');

        await restart();
        await announcement.restoreYouTubeAnnouncementBadge();
        expect(badge).toBe('NEW');

        await restart();
        await announcement.initializeYouTubeAnnouncement({ reason: 'update', previousVersion: '0.7.0' });
        expect(badge).toBe('NEW');
    });

    it('ends for good when the popup is opened', async () => {
        await announcement.initializeYouTubeAnnouncement({ reason: 'update', previousVersion: '0.1.0' });

        await announcement.finishYouTubeAnnouncement();
        expect(badge).toBe('');
        expect(marker).toBe('finished');

        await restart();
        await announcement.initializeYouTubeAnnouncement({ reason: 'update', previousVersion: '0.7.0' });
        await announcement.restoreYouTubeAnnouncementBadge();
        expect(badge).toBe('');
    });

    it('does not start on a fresh installation', async () => {
        await announcement.initializeYouTubeAnnouncement({ reason: 'install' });
        await announcement.restoreYouTubeAnnouncementBadge();

        expect(badge).toBe('');
        expect(marker).toBe('finished');
    });

    it('does not start when only the browser was updated', async () => {
        await announcement.initializeYouTubeAnnouncement({ reason: 'chrome_update' });

        expect(badge).toBe('');
        expect(marker).toBeUndefined();
    });

    it('treats the time left by an older version as the end and does not keep it', async () => {
        marker = 1_700_000_000_000;

        await announcement.initializeYouTubeAnnouncement({ reason: 'update', previousVersion: '0.7.0' });
        await announcement.restoreYouTubeAnnouncementBadge();

        expect(badge).toBe('');
        expect(marker).toBe('finished');
    });

    it('writes nothing when a popup opens without an announcement', async () => {
        marker = 'finished';

        await announcement.finishYouTubeAnnouncement();

        expect(set).not.toHaveBeenCalled();
        expect(setBadgeText).not.toHaveBeenCalled();
    });

    it('ends even if the popup is opened while the update is still being recorded', async () => {
        const started = announcement.initializeYouTubeAnnouncement({ reason: 'update', previousVersion: '0.1.0' });
        const finished = announcement.finishYouTubeAnnouncement();
        await Promise.all([started, finished]);

        expect(badge).toBe('');
        expect(marker).toBe('finished');
    });

    it('does not let a failed step block the next one', async () => {
        set.mockRejectedValueOnce(new Error('storage unavailable'));

        await expect(announcement.initializeYouTubeAnnouncement({ reason: 'update' })).rejects.toThrow();
        await announcement.initializeYouTubeAnnouncement({ reason: 'update' });

        expect(badge).toBe('NEW');
    });
});
