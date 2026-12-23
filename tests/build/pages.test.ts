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

const BUILD_TIMEOUT_MS = 60_000;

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

describe.each(ALL_BROWSER_TARGETS)('pages of the %s build', (browser) => {
    const readPage = (file: string) => {
        const html = fs.readFileSync(path.join(buildsDir, browser, file), 'utf-8');
        return new new Window().DOMParser().parseFromString(html, 'text/html');
    };

    it.each(['popup.html', ONBOARDING_PAGE_FILE])('%s finds its styles, scripts and drawings', (file) => {
        const page = readPage(file);

        const files = Array.from(page.querySelectorAll('link, script'), (element) => {
            return element.getAttribute('href') ?? element.getAttribute('src') ?? '';
        });
        expect(files).toHaveLength(2);
        expect(files.filter((name) => !fs.existsSync(path.join(buildsDir, browser, name)))).toEqual([]);

        const drawings = Array.from(page.querySelectorAll('use'), (use) => use.getAttribute('href') ?? '');
        expect(drawings.filter((id) => !page.querySelector(`symbol${id}`))).toEqual([]);
    });

    it('the onboarding page draws the toolbar of this browser and leads to its store', () => {
        const page = readPage(ONBOARDING_PAGE_FILE);
        const toolbar = browser === BROWSER_TARGETS.FIREFOX ? 'firefox' : 'chromium';

        expect(page.querySelector('.ring use')?.getAttribute('href')).toBe(`#pin-${toolbar}`);
        expect(page.querySelector('[data-i18n="onboarding_rate_link"]')?.getAttribute('href'))
            .toBe(STORE_LISTING_URLS[browser]);
    });
});
