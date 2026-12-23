/**
 * @file Shared route classification for Drive toolbars and file rows.
 */

import { DRIVE_FILES_PATH_PATTERN, DRIVE_HOME_PATH_PATTERN, DRIVE_HOSTNAME } from '../common/constants';

/**
 * Home supports selection actions. My Drive and folders also have prompt chips.
 * Both views support Catch up in file rows.
 */
export type DriveRoute = 'home' | 'files' | null;

/**
 * Classifies a page for the Drive controls.
 *
 * @param page Current hostname and path.
 *
 * @returns Supported view, or null outside the supported Drive routes.
 */
export const getDriveRoute = (page: Pick<Location, 'hostname' | 'pathname'>): DriveRoute => {
    const { hostname, pathname } = page;
    if (hostname !== DRIVE_HOSTNAME) {
        return null;
    }
    if (DRIVE_HOME_PATH_PATTERN.test(pathname)) {
        return 'home';
    }
    return DRIVE_FILES_PATH_PATTERN.test(pathname) ? 'files' : null;
};
