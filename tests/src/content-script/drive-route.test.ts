/**
 * @file Verifies how Drive pages are classified for the toolbars.
 */

import { describe, expect, it } from 'vitest';

import { getDriveRoute } from '../../../src/content-script/drive-route';

describe('getDriveRoute', () => {
    it.each([
        ['/drive/my-drive/', 'files'],
        ['/drive/u/1/folders/abc', 'files'],
        ['/drive/home', 'other'],
        ['/drive/u/3/home/', 'other'],
        ['/drive/recent', 'other'],
        ['/drive/u/0/shared-with-me', 'other'],
        ['/drive/starred/', 'other'],
        ['/drive/search', 'other'],
        ['/drive/folders/', 'other'],
        ['/file/d/abc/view', null],
    ])('classifies %s', (pathname, route) => {
        expect(getDriveRoute({ hostname: 'drive.google.com', pathname })).toBe(route);
    });

    it('ignores a matching path on another host', () => {
        expect(getDriveRoute({ hostname: 'docs.google.com', pathname: '/drive/home' })).toBeNull();
    });
});
