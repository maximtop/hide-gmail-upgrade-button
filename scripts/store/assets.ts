/**
 * @file Draws the pictures of the store pages with `pnpm store:assets`: four screenshots for every language and
 * two promotional tiles for all of them. Chrome renders `pictures.html` with the popup of the release build in it,
 * so the pictures always show the real popup. They contain no personal information.
 *
 * Sizes follow the Chrome Web Store: screenshots 1280x800, small tile 440x280, marquee 1400x560. Edge and AMO
 * accept the same screenshots.
 *
 * `pnpm store:assets en de` draws only the given languages.
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

import sharp from 'sharp';

import captions from './screenshot-captions.json';

const ROOT_DIR = path.resolve(import.meta.dirname, '../..');

const BUILD_DIR = path.join(ROOT_DIR, 'build/release/chrome');

const OUTPUT_DIR = path.join(ROOT_DIR, 'assets/store');

/**
 * Where Chrome usually is. `CHROME_PATH` names any other Chrome or Chromium.
 */
const CHROME_PATHS = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];

const SCREENSHOT = { width: 1280, height: 800 };

const SCREENSHOT_COUNT = 4;

const SMALL_TILE = { width: 440, height: 280 };

const MARQUEE_TILE = { width: 1400, height: 560 };

/**
 * Language whose sheet the shared tiles are cut from.
 */
const TILES_LOCALE = 'en';

const SHEET = {
    width: MARQUEE_TILE.width,
    height: SCREENSHOT_COUNT * SCREENSHOT.height + SMALL_TILE.height + MARQUEE_TILE.height,
};

/**
 * How many copies of Chrome draw at the same time.
 */
const WORKERS = Math.max(1, Math.floor(os.availableParallelism() / 2));

/**
 * Time the page may spend on its own work before the picture is taken. Chrome
 * skips through it instead of waiting.
 */
const VIRTUAL_TIME_MS = 3000;

/**
 * Screenshot locale code.
 */
type Locale = keyof typeof captions;

/**
 * Finds the browser that draws the pictures.
 *
 * @returns Path of its executable.
 *
 * @throws Error when there is none.
 */
const findChrome = (): string => {
    const chrome = process.env.CHROME_PATH ?? CHROME_PATHS.find((file) => fs.existsSync(file));
    if (!chrome) {
        throw new Error('Chrome not found. Set CHROME_PATH to its executable.');
    }
    return chrome;
};

/**
 * Writes the sheet of one language next to the files of the build.
 *
 * @param directory Copy of the build.
 * @param locale Language of the captions and the popup.
 *
 * @returns Path of the page.
 */
const writeSheet = (directory: string, locale: Locale): string => {
    const catalog = JSON.parse(
        fs.readFileSync(path.join(directory, '_locales', locale, 'messages.json'), 'utf8'),
    ) as Record<string, { message: string }>;
    const picture = {
        captions: captions[locale],
        messages: Object.fromEntries(Object.entries(catalog).map(([key, { message }]) => [key, message])),
        popup: fs.readFileSync(path.join(directory, 'popup.html'), 'utf8'),
    };
    const template = fs.readFileSync(path.join(import.meta.dirname, 'pictures.html'), 'utf8');
    const page = path.join(directory, `${locale}.html`);
    // Escaped, no text can end the script early.
    const data = JSON.stringify(picture).replaceAll('<', '\\u003c');
    fs.writeFileSync(page, template.replace('<head>', () => `<head><script>window.picture = ${data};</script>`));
    return page;
};

/**
 * Lets Chrome draw a page.
 *
 * @param chrome Path of the browser.
 * @param page Path of the page.
 *
 * @returns Path of the picture next to the page.
 */
const draw = async (chrome: string, page: string): Promise<string> => {
    const picture = `${page}.png`;
    await promisify(execFile)(chrome, [
        '--headless',
        // A profile of its own: the user's browser stays untouched.
        `--user-data-dir=${page}.profile`,
        '--no-first-run',
        '--use-mock-keychain',
        '--hide-scrollbars',
        // Without transitions nothing is caught halfway.
        '--force-prefers-reduced-motion',
        `--window-size=${SHEET.width},${SHEET.height}`,
        `--virtual-time-budget=${VIRTUAL_TIME_MS}`,
        `--screenshot=${picture}`,
        pathToFileURL(page).href,
    ]);
    return picture;
};

/**
 * Cuts one picture out of a sheet.
 *
 * @param sheet Path of the sheet.
 * @param top Where the picture starts.
 * @param size Its size.
 * @param size.width Width in pixels.
 * @param size.height Height in pixels.
 * @param file Path of the result in the output directory.
 */
const cut = async (
    sheet: string,
    top: number,
    size: { width: number; height: number },
    file: string,
): Promise<void> => {
    const output = path.join(OUTPUT_DIR, file);
    fs.mkdirSync(path.dirname(output), { recursive: true });
    await sharp(sheet)
        .extract({ left: 0, top, ...size })
        .removeAlpha()
        .png({ compressionLevel: 9 })
        .toFile(output);
};

/**
 * Draws everything.
 */
const main = async (): Promise<void> => {
    const chrome = findChrome();
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'store-assets-'));
    try {
        fs.cpSync(BUILD_DIR, directory, { recursive: true });
        const requested = process.argv.slice(2);
        const locales = (Object.keys(captions) as Locale[]).filter((locale) => {
            return requested.length === 0 || requested.includes(locale);
        });
        await Promise.all(Array.from({ length: WORKERS }, async () => {
            for (let locale = locales.shift(); locale; locale = locales.shift()) {
                const sheet = await draw(chrome, writeSheet(directory, locale));
                for (let index = 0; index < SCREENSHOT_COUNT; index += 1) {
                    const file = `screenshots/${locale}/screenshot-${index + 1}.png`;
                    await cut(sheet, index * SCREENSHOT.height, SCREENSHOT, file);
                }
                if (locale === TILES_LOCALE) {
                    const top = SCREENSHOT_COUNT * SCREENSHOT.height;
                    await cut(sheet, top, SMALL_TILE, 'small-promo-tile.png');
                    await cut(sheet, top + SMALL_TILE.height, MARQUEE_TILE, 'marquee-promo-tile.png');
                }
                console.log(`drawn: ${locale}`);
            }
        }));
    } finally {
        fs.rmSync(directory, { recursive: true, force: true });
    }
};

main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
});
