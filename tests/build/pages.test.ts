/**
 * @file The popup and the onboarding page as a build ships them.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

import rspack from '@rspack/core';
import { Window } from 'happy-dom';
import {
    afterAll,
    beforeAll,
    describe,
    expect,
    it,
} from 'vitest';

import { createRspackConfig } from '../../rspack.config';
import { ArchivePlugin } from '../../scripts/build/archive-plugin';
import {
    ALL_BROWSER_TARGETS,
    BROWSER_TARGETS,
    CHANNEL_ENVS,
    STORE_LISTING_URLS,
} from '../../scripts/constants';
import { ONBOARDING_PAGE_FILE } from '../../src/common/constants';

import type { BrowserTarget } from '../../scripts/constants';

const BUILD_TIMEOUT_MS = 60_000;

/**
 * Limits quoted in App Store Connect rejections (error 90862). Apple does not document them.
 */
const APP_STORE_NAME_LIMIT = 40;

const APP_STORE_SUMMARY_LIMIT = 112;

const buildsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'extension-pages-'));

beforeAll(async () => {
    const compiler = rspack(ALL_BROWSER_TARGETS.map((browser) => {
        const config = createRspackConfig(browser, CHANNEL_ENVS.RELEASE);
        return {
            ...config,
            output: { ...config.output, path: path.join(buildsDir, browser) },
            plugins: (config.plugins ?? []).filter((plugin) => !(plugin instanceof ArchivePlugin)),
        };
    }));
    const stats = await promisify(compiler.run.bind(compiler))();
    await promisify(compiler.close.bind(compiler))();
    expect(stats?.toJson({ all: false, errors: true }).errors).toEqual([]);
}, BUILD_TIMEOUT_MS);

afterAll(() => {
    fs.rmSync(buildsDir, { recursive: true });
});

const readPage = (browser: BrowserTarget, file: string) => {
    const html = fs.readFileSync(path.join(buildsDir, browser, file), 'utf-8');
    return new new Window().DOMParser().parseFromString(html, 'text/html');
};

const readCatalogs = (browser: BrowserTarget) => {
    const localesDir = path.join(buildsDir, browser, '_locales');
    return fs.readdirSync(localesDir).map((locale) => {
        const catalog = fs.readFileSync(path.join(localesDir, locale, 'messages.json'), 'utf-8');
        return { locale, messages: JSON.parse(catalog) as Record<string, { message: string } | undefined> };
    });
};

describe.each(ALL_BROWSER_TARGETS)('pages of the %s build', (browser) => {
    it.each(['popup.html', ONBOARDING_PAGE_FILE])('%s finds its styles, scripts and drawings', (file) => {
        const page = readPage(browser, file);

        const files = Array.from(page.querySelectorAll('link, script'), (element) => {
            return element.getAttribute('href') ?? element.getAttribute('src') ?? '';
        });
        expect(files).toHaveLength(2);
        expect(files.filter((name) => !fs.existsSync(path.join(buildsDir, browser, name)))).toEqual([]);

        const drawings = Array.from(page.querySelectorAll('use'), (use) => use.getAttribute('href') ?? '');
        expect(drawings.filter((id) => !page.querySelector(`symbol${id}`))).toEqual([]);
    });

    it('every icon named in the manifest is in the package', () => {
        const manifest = JSON.parse(fs.readFileSync(path.join(buildsDir, browser, 'manifest.json'), 'utf-8'));
        const icons = Object.values<string>(manifest.icons);

        expect(icons.filter((name) => !fs.existsSync(path.join(buildsDir, browser, name)))).toEqual([]);
    });

    it('every text on the pages is in the catalogs', () => {
        const keys = ['popup.html', ONBOARDING_PAGE_FILE].flatMap((file) => {
            return Array.from(readPage(browser, file).querySelectorAll('[data-i18n]'), (element) => {
                return element.getAttribute('data-i18n') ?? '';
            });
        });

        expect(keys.length).toBeGreaterThan(0);
        for (const { locale, messages } of readCatalogs(browser)) {
            expect(keys.filter((key) => !messages[key]?.message), locale).toEqual([]);
        }
    });
});

describe.each([
    [BROWSER_TARGETS.CHROME, '#pin-chromium'],
    [BROWSER_TARGETS.EDGE, '#pin-chromium'],
    [BROWSER_TARGETS.FIREFOX, '#pin-firefox'],
])('the onboarding page of the %s build', (browser, pin) => {
    it('draws the toolbar of this browser, leads to its store and says that the extension works', () => {
        const page = readPage(browser, ONBOARDING_PAGE_FILE);

        expect(page.querySelector('.ring use')?.getAttribute('href')).toBe(pin);
        expect(STORE_LISTING_URLS[browser]).toMatch(/^https:/);
        expect(page.querySelector('[data-i18n="onboarding_rate_link"]')?.getAttribute('href'))
            .toBe(STORE_LISTING_URLS[browser]);
        expect(page.querySelector('.lede')?.getAttribute('data-i18n')).toBe('onboarding_intro');
        expect(page.querySelector('#site-access')).toBeNull();
    });
});

describe('the safari build', () => {
    it('asks for the sites instead of telling to pin the icon or to rate the extension', () => {
        const page = readPage(BROWSER_TARGETS.SAFARI, ONBOARDING_PAGE_FILE);

        expect(page.querySelector('#site-access')?.hasAttribute('data-pending')).toBe(true);
        expect(page.querySelector('#site-access-granted')?.hasAttribute('hidden')).toBe(true);
        expect(page.querySelector('#pin')).toBeNull();
        expect(page.querySelector('[data-i18n="onboarding_rate_link"]')).toBeNull();
        expect(page.body.textContent).not.toContain('<%');
    });

    it('fits the name and the summary into the limits of App Store Connect in every language', () => {
        const catalogs = readCatalogs(BROWSER_TARGETS.SAFARI);

        expect(catalogs).toHaveLength(40);
        for (const { locale, messages } of catalogs) {
            expect(messages.name?.message.length, locale).toBeLessThanOrEqual(APP_STORE_NAME_LIMIT);
            expect(messages.description?.message.length, locale).toBeLessThanOrEqual(APP_STORE_SUMMARY_LIMIT);
            expect(messages.description?.message, locale).toContain('YouTube');
            expect(messages.onboarding_access_text?.message, locale).toContain('Gmail');
        }
    });
});
