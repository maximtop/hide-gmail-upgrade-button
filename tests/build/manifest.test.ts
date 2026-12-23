/**
 * @file Browser-specific manifest output and optional host boundaries.
 */

import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { updateManifest } from '../../scripts/build/helpers';
import {
    ALL_BROWSER_TARGETS,
    BROWSER_TARGETS,
    CHROMIUM_STRICT_MIN_VERSION,
    FIREFOX_STRICT_MIN_VERSION,
    SAFARI_STRICT_MIN_VERSION,
} from '../../scripts/constants';
import { CONTENT_SCRIPT_FILE, PREHIDE_STYLESHEET_FILE, REQUIRED_URL_PATTERNS } from '../../src/common/constants';
import { OPTIONAL_SITES } from '../../src/common/optional-sites';

const VERSION = '1.2.3';

const manifest = fs.readFileSync(path.join(import.meta.dirname, '../../src/manifest.json'), 'utf-8');
const requiredHosts = new Set([
    'https://mail.google.com/*',
    'https://drive.google.com/*',
    'https://docs.google.com/*',
]);
const optionalHosts = new Set(['https://calendar.google.com/*', 'https://www.youtube.com/*']);

describe.each(ALL_BROWSER_TARGETS)('updateManifest for %s', (browser) => {
    const result = JSON.parse(updateManifest(manifest, { browser, version: VERSION }));

    it('sets the MV3 version and browser-specific background', () => {
        expect(result.manifest_version).toBe(3);
        expect(result.default_locale).toBe('en');
        expect(result.version).toBe(VERSION);

        if (browser === BROWSER_TARGETS.FIREFOX) {
            expect(result.background).toEqual({ scripts: ['background.js'] });
            expect(result.browser_specific_settings.gecko.id).toContain('@');
            expect(result.browser_specific_settings.gecko.strict_min_version).toBe(FIREFOX_STRICT_MIN_VERSION);
            expect(result.minimum_chrome_version).toBeUndefined();
        } else if (browser === BROWSER_TARGETS.SAFARI) {
            expect(result.background).toEqual({ scripts: ['background.js'] });
            expect(result.browser_specific_settings).toEqual({
                safari: { strict_min_version: SAFARI_STRICT_MIN_VERSION },
            });
            // Apple's packager makes the app icon from the largest one.
            expect(Object.keys(result.icons).map(Number)).toContain(512);
            expect(result.minimum_chrome_version).toBeUndefined();
        } else {
            expect(result.background).toEqual({ service_worker: 'background.js' });
            expect(result.minimum_chrome_version).toBe(CHROMIUM_STRICT_MIN_VERSION);
            // The Drive action selector relies on :has().
            expect(Number(result.minimum_chrome_version)).toBeGreaterThanOrEqual(105);
            expect(result.browser_specific_settings).toBeUndefined();
        }
    });

    it('matches the origins used for open tabs and dynamic registration', () => {
        const origins = Object.values(OPTIONAL_SITES).map(({ origin }) => origin);
        expect(new Set(result.host_permissions)).toEqual(new Set(REQUIRED_URL_PATTERNS));
        expect(new Set(result.optional_host_permissions)).toEqual(new Set(origins));
    });

    it('keeps Calendar and YouTube optional and limits static injection to required hosts', () => {
        expect(new Set(result.permissions)).toEqual(new Set(['storage', 'scripting']));
        expect(new Set(result.optional_host_permissions)).toEqual(optionalHosts);
        expect(new Set(result.host_permissions)).toEqual(requiredHosts);
        expect(result.content_scripts).toHaveLength(1);
        const [script] = result.content_scripts;
        expect(new Set(script.matches)).toEqual(requiredHosts);
        expect(script).toMatchObject({
            js: [CONTENT_SCRIPT_FILE],
            css: [PREHIDE_STYLESHEET_FILE],
            run_at: 'document_start',
        });
    });
});
