/**
 * @file Classifies Drive pages by the toolbars they can show.
 */

import {
    DRIVE_FILES_PATH_PATTERN,
    DRIVE_HOSTNAME,
    DRIVE_ROUTE,
    DRIVE_SECTION_PATH_PREFIX,
} from '../common/constants';

/**
 * Every view supports the Gemini selection action. My Drive and folders also have prompt chips.
 * Null stands for a page outside the sections of Drive.
 */
export type DriveRoute = typeof DRIVE_ROUTE[keyof typeof DRIVE_ROUTE] | null;

/**
 * Classifies a page for the Drive toolbars.
 *
 * @param page Current hostname and path.
 *
 * @returns Current view, or null outside the sections of Drive.
 */
export const getDriveRoute = (page: Pick<Location, 'hostname' | 'pathname'>): DriveRoute => {
    const { hostname, pathname } = page;
    if (hostname !== DRIVE_HOSTNAME) {
        return null;
    }
    if (DRIVE_FILES_PATH_PATTERN.test(pathname)) {
        return DRIVE_ROUTE.FILES;
    }
    return pathname.startsWith(DRIVE_SECTION_PATH_PREFIX) ? DRIVE_ROUTE.OTHER : null;
};
