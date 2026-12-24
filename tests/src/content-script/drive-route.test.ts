/**
 * @file Verifies the routes shared by Drive toolbars and row actions.
 */

import { describe, expect, it } from 'vitest';

import { getDriveRoute } from '../../../src/content-script/drive-route';

describe('getDriveRoute', () => {
    it.each([
        ['/drive/home', 'home'],
        ['/drive/u/3/home/', 'home'],
        ['/drive/my-drive/', 'files'],
        ['/drive/u/1/folders/abc', 'files'],
        ['/drive/recent', 'section'],
        ['/drive/u/0/shared-with-me', 'section'],
        ['/drive/starred/', 'section'],
        ['/drive/search', 'search'],
        ['/drive/u/2/search/', 'search'],
        ['/drive/search/extra', 'section'],
        ['/drive/folders/', 'section'],
        ['/drive/home/extra', 'section'],
        ['/file/d/abc/view', null],
    ])('classifies %s', (pathname, route) => {
        expect(getDriveRoute({ hostname: 'drive.google.com', pathname })).toBe(route);
    });

    it('ignores a matching path on another host', () => {
        expect(getDriveRoute({ hostname: 'docs.google.com', pathname: '/drive/home' })).toBeNull();
    });
});
