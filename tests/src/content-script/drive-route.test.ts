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
        ['/drive/folders/', null],
        ['/drive/u/0/shared-with-me', null],
        ['/drive/home/extra', null],
    ])('classifies %s', (pathname, route) => {
        expect(getDriveRoute({ hostname: 'drive.google.com', pathname })).toBe(route);
    });

    it('ignores a matching path on another host', () => {
        expect(getDriveRoute({ hostname: 'docs.google.com', pathname: '/drive/home' })).toBeNull();
    });
});
