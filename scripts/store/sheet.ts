/**
 * @file The sheet that `assets.ts` lets Chrome draw: `pictures.html` with the texts of one language, the built popup
 * and the sizes of the pictures in it.
 */

import fs from 'node:fs';
import path from 'node:path';

import captions from './screenshot-captions.json';

/**
 * Size of one screenshot.
 */
export const SCREENSHOT = { width: 1280, height: 800 };

/**
 * Size of the small promotional tile.
 */
export const SMALL_TILE = { width: 440, height: 280 };

/**
 * Size of the marquee promotional tile.
 */
export const MARQUEE_TILE = { width: 1400, height: 560 };

/**
 * Screenshot locale code.
 */
export type Locale = keyof typeof captions;

/**
 * Chooses the languages to draw.
 *
 * @param requested Locale codes from the command line.
 *
 * @returns The requested languages, or all of them when none is named.
 *
 * @throws Error that lists the codes without captions.
 */
export const selectLocales = (requested: readonly string[]): Locale[] => {
    const unknown = requested.filter((code) => !Object.hasOwn(captions, code));
    if (unknown.length > 0) {
        throw new Error(`Unknown languages: ${unknown.join(', ')}. Use the folder names in src/_locales.`);
    }
    return (Object.keys(captions) as Locale[]).filter((locale) => {
        return requested.length === 0 || requested.includes(locale);
    });
};

/**
 * Fills the sheet of one language.
 *
 * @param locale Language of the captions.
 * @param messages Texts of the extension in this language, by key.
 * @param popup Markup of the built popup.
 *
 * @returns Markup of the page. It belongs next to the files of the build.
 */
export const createSheet = (locale: Locale, messages: Record<string, string>, popup: string): string => {
    const template = fs.readFileSync(path.join(import.meta.dirname, 'pictures.html'), 'utf8');
    // Escaped, no text can end the script early.
    const data = JSON.stringify({ captions: captions[locale], messages, popup }).replaceAll('<', '\\u003c');
    const sizes = Object.entries({
        screenshot: SCREENSHOT,
        'small-tile': SMALL_TILE,
        'marquee-tile': MARQUEE_TILE,
    }).map(([name, { width, height }]) => `--${name}-width: ${width}px; --${name}-height: ${height}px;`);
    return template.replace('<head>', () => {
        return `<head><style>:root { ${sizes.join(' ')} }</style><script>window.picture = ${data};</script>`;
    });
};
