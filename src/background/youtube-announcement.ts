/**
 * @file Marks the toolbar icon as NEW after the update that brought YouTube hiding, until the popup is opened.
 */

import { YOUTUBE_ANNOUNCEMENT_STATE, YOUTUBE_ANNOUNCEMENT_STORAGE_KEY } from '../common/constants';

/**
 * Persisted marker of the announcement.
 */
type Announcement = typeof YOUTUBE_ANNOUNCEMENT_STATE[keyof typeof YOUTUBE_ANNOUNCEMENT_STATE];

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
const readAnnouncement = async (): Promise<unknown> => {
    const stored = await chrome.storage.local.get(YOUTUBE_ANNOUNCEMENT_STORAGE_KEY);
    return stored[YOUTUBE_ANNOUNCEMENT_STORAGE_KEY];
};

/**
 * Persists the marker and shows it on the toolbar icon.
 *
 * @param state Marker to store.
 */
const applyAnnouncement = async (state: Announcement): Promise<void> => {
    await chrome.storage.local.set({ [YOUTUBE_ANNOUNCEMENT_STORAGE_KEY]: state });
    await chrome.action.setBadgeText({ text: state === YOUTUBE_ANNOUNCEMENT_STATE.PENDING ? BADGE_TEXT : '' });
};

/**
 * Starts the announcement on the first update that includes YouTube hiding.
 * Fresh installations meet it on the onboarding page.
 *
 * @param details Extension install or update details.
 */
export const initializeYouTubeAnnouncement = (details: chrome.runtime.InstalledDetails): Promise<void> => {
    return enqueue(async () => {
        const current = await readAnnouncement();
        // Versions 0.6 and 0.7 stored the time at which the announcement was over.
        if (details.reason === 'install' || typeof current === 'number') {
            await applyAnnouncement(YOUTUBE_ANNOUNCEMENT_STATE.FINISHED);
        } else if (current === YOUTUBE_ANNOUNCEMENT_STATE.PENDING
            || (details.reason === 'update' && current === undefined)) {
            // A later update also ends here: it reloads the extension, which clears the badge.
            await applyAnnouncement(YOUTUBE_ANNOUNCEMENT_STATE.PENDING);
        }
    });
};

/**
 * Puts the badge back after a browser start: the browser does not keep it.
 */
export const restoreYouTubeAnnouncementBadge = (): Promise<void> => {
    return enqueue(async () => {
        if (await readAnnouncement() === YOUTUBE_ANNOUNCEMENT_STATE.PENDING) {
            await chrome.action.setBadgeText({ text: BADGE_TEXT });
        }
    });
};

/**
 * Ends the announcement for good: the popup shows the YouTube row.
 */
export const finishYouTubeAnnouncement = (): Promise<void> => {
    return enqueue(async () => {
        if (await readAnnouncement() === YOUTUBE_ANNOUNCEMENT_STATE.PENDING) {
            await applyAnnouncement(YOUTUBE_ANNOUNCEMENT_STATE.FINISHED);
        }
    });
};
