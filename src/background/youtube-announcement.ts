/**
 * @file Serializes YouTube discovery and synchronizes its toolbar badge.
 */

import {
    MESSAGE_TYPE,
    YOUTUBE_ANNOUNCEMENT_DURATION_MS,
    YOUTUBE_ANNOUNCEMENT_STATE,
    YOUTUBE_ANNOUNCEMENT_STORAGE_KEY,
} from '../common/constants';

import type { YouTubeMessage } from '../common/messages';

/**
 * A first opening keeps its original timestamp through updates and browser restarts.
 */
type Announcement = typeof YOUTUBE_ANNOUNCEMENT_STATE[keyof typeof YOUTUBE_ANNOUNCEMENT_STATE] | number;

// Keep the toolbar text short enough to fit the browser's badge.
const BADGE_TEXT = 'NEW';

let operationQueue: Promise<unknown> = Promise.resolve();

/**
 * Schedules a badge or marker operation after the preceding one settles.
 *
 * @param operation Transition to run.
 *
 * @returns The transition result.
 */
const enqueue = <T>(operation: () => Promise<T>): Promise<T> => {
    const result = operationQueue.then(operation);
    operationQueue = result.catch(() => {});
    return result;
};

/**
 * @returns The stored marker, if this installation has reached the feature.
 */
const readAnnouncement = async (): Promise<Announcement | undefined> => {
    const stored = await chrome.storage.local.get(YOUTUBE_ANNOUNCEMENT_STORAGE_KEY);
    return stored[YOUTUBE_ANNOUNCEMENT_STORAGE_KEY] as Announcement | undefined;
};

/**
 * @param state Discovery state to persist.
 */
const writeAnnouncement = async (state: Announcement): Promise<void> => {
    await chrome.storage.local.set({ [YOUTUBE_ANNOUNCEMENT_STORAGE_KEY]: state });
};

/**
 * @param state Discovery state represented by the badge.
 */
const setBadge = async (state: Announcement | undefined): Promise<void> => {
    const text = state === YOUTUBE_ANNOUNCEMENT_STATE.PENDING ? BADGE_TEXT : '';
    await chrome.action.setBadgeText({ text });
};

/**
 * Starts discovery on the first update that includes YouTube features.
 * Fresh installations discover the feature in onboarding.
 *
 * @param details Extension install or update details.
 */
export const initializeYouTubeAnnouncement = (details: chrome.runtime.InstalledDetails): Promise<void> => {
    return enqueue(async () => {
        const current = await readAnnouncement();
        if (details.reason === 'install') {
            await writeAnnouncement(YOUTUBE_ANNOUNCEMENT_STATE.FINISHED);
            await setBadge(YOUTUBE_ANNOUNCEMENT_STATE.FINISHED);
        } else if (details.reason === 'update' && current === undefined) {
            await writeAnnouncement(YOUTUBE_ANNOUNCEMENT_STATE.PENDING);
            await setBadge(YOUTUBE_ANNOUNCEMENT_STATE.PENDING);
        } else {
            await setBadge(current);
        }
    });
};

/**
 * Restores the badge after browser startup using the persisted marker.
 */
export const restoreYouTubeAnnouncementBadge = (): Promise<void> => {
    return enqueue(async () => {
        await setBadge(await readAnnouncement());
    });
};

/**
 * Decides announcement visibility once for the popup that just opened.
 * Expiration affects subsequent openings and leaves earlier popups intact.
 *
 * @param openedAtMs Wall-clock time captured at popup initialization.
 *
 * @returns Whether the new instance should show the announcement.
 */
export const openYouTubeAnnouncement = (openedAtMs: number): Promise<boolean> => {
    return enqueue(async () => {
        const current = await readAnnouncement();
        if (current === YOUTUBE_ANNOUNCEMENT_STATE.PENDING) {
            await writeAnnouncement(openedAtMs);
            await setBadge(openedAtMs);
            return true;
        }
        if (typeof current === 'number') {
            if (openedAtMs - current < YOUTUBE_ANNOUNCEMENT_DURATION_MS) {
                return true;
            }
            await writeAnnouncement(YOUTUBE_ANNOUNCEMENT_STATE.FINISHED);
        }
        return false;
    });
};

/**
 * Retires discovery permanently and tells any views still showing it to remove it.
 */
export const finishYouTubeAnnouncement = (): Promise<void> => {
    return enqueue(async () => {
        const current = await readAnnouncement();
        if (current !== YOUTUBE_ANNOUNCEMENT_STATE.FINISHED) {
            await writeAnnouncement(YOUTUBE_ANNOUNCEMENT_STATE.FINISHED);
        }
        // An earlier popup may still be showing the announcement after another popup expires it.
        await chrome.runtime.sendMessage<YouTubeMessage>({
            type: MESSAGE_TYPE.YOUTUBE_ANNOUNCEMENT_FINISHED,
        }).catch(() => {});
        await setBadge(YOUTUBE_ANNOUNCEMENT_STATE.FINISHED);
    });
};
