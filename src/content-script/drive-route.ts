/**
 * @file Shared route classification for Drive toolbars and file rows.
 */

import {
    DRIVE_FILES_PATH_PATTERN,
    DRIVE_HOME_PATH_PATTERN,
    DRIVE_HOSTNAME,
    DRIVE_SEARCH_PATH_PATTERN,
    DRIVE_SECTION_PATH_PREFIX,
} from '../common/constants';

/**
 * Every view supports the Gemini selection action. My Drive and folders (`files`) also have
 * prompt chips. Catch up is hidden there, on Home and in the search results, not in the other sections.
 */
export type DriveRoute = 'home' | 'files' | 'search' | 'section' | null;

/**
 * Classifies a page for the Drive controls.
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
    if (DRIVE_HOME_PATH_PATTERN.test(pathname)) {
        return 'home';
    }
    if (DRIVE_FILES_PATH_PATTERN.test(pathname)) {
        return 'files';
    }
    if (DRIVE_SEARCH_PATH_PATTERN.test(pathname)) {
        return 'search';
    }
    return pathname.startsWith(DRIVE_SECTION_PATH_PREFIX) ? 'section' : null;
};
