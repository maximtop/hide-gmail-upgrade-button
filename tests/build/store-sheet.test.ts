/**
 * @file Tests for the page that the store pictures are cut from.
 */

import fs from 'node:fs';
import path from 'node:path';

import { Window } from 'happy-dom';
import {
    afterEach,
    describe,
    expect,
    it,
} from 'vitest';

import captions from '../../scripts/store/screenshot-captions.json';
import { createSheet, selectLocales } from '../../scripts/store/sheet';

import type { Locale } from '../../scripts/store/sheet';

const ALL_LOCALES = Object.keys(captions) as Locale[];

const POPUP = '<html><head></head><body class="ready"><main></main></body></html>';

const windows: Window[] = [];

afterEach(async () => {
    await Promise.all(windows.splice(0).map((window) => window.happyDOM.close()));
});

/**
 * Opens the sheet of one language and runs its script.
 *
 * @param locale Language of the sheet.
 *
 * @returns Document after the script.
 */
const openSheet = (locale: Locale) => {
    const file = path.join(import.meta.dirname, '../../src/_locales', locale, 'messages.json');
    const catalog = JSON.parse(fs.readFileSync(file, 'utf-8')) as Record<string, { message: string }>;
    const messages = Object.fromEntries(Object.entries(catalog).map(([key, { message }]) => [key, message]));
    const window = new Window({
        settings: {
            enableJavaScriptEvaluation: true,
            suppressInsecureJavaScriptEnvironmentWarning: true,
            disableCSSFileLoading: true,
            handleDisabledFileLoadingAsSuccess: true,
        },
    });
    windows.push(window);
    window.document.write(createSheet(locale, messages, POPUP));
    return window.document;
};

const readCaptions = (locale: Locale) => {
    return Array.from(openSheet(locale).querySelectorAll('.shot .band'), (band) => {
        return Array.from(band.children, (line) => line.textContent);
    });
};

describe('selectLocales', () => {
    it('chooses every language when none is named', () => {
        expect(selectLocales([])).toEqual(ALL_LOCALES);
    });

    it('chooses only the named languages', () => {
        expect(selectLocales(['pt_BR', 'en'])).toEqual(['en', 'pt_BR']);
    });

    it('rejects unknown codes together and names each of them', () => {
        expect(() => selectLocales(['en', 'pt-BR', 'xx'])).toThrow(/pt-BR, xx/);
    });
});

describe('createSheet', () => {
    it.each<[Locale, string[][]]>([
        ['en', [
            ['Hide the Upgrade button', 'In Gmail, Google Drive, Docs, Sheets and Slides'],
            ['Hide the Ask YouTube button', 'Only if you allow access to YouTube'],
            ['Hide the Ask Gemini button', 'Drive: Ask Gemini, Suggest file moves, Catch up'],
            ['A switch for every button', 'No analytics, no network requests'],
        ]],
        ['fr', [
            ['Masquez le bouton Upgrade', 'Dans Gmail, Google Drive, Docs, Sheets et Slides'],
            ['Masquez le bouton Ask YouTube', 'Sur YouTube, uniquement avec votre accord'],
            ['Masquez le bouton Ask Gemini', 'Drive\u00a0: Ask Gemini, Suggest file moves, Catch up'],
            ['Un interrupteur par bouton', expect.stringMatching(/[^.]$/)],
        ]],
        ['zh_CN', [
            ['隐藏 Upgrade 按钮', '适用于 Gmail、Google 云端硬盘、文档、表格和幻灯片'],
            ['隐藏 Ask YouTube 按钮', '经您允许，才会在 YouTube 中生效'],
            ['隐藏 Ask Gemini 按钮', '云端硬盘：Ask Gemini, Suggest file moves, Catch up'],
            ['每个按钮一个开关', expect.stringMatching(/[^。]$/)],
        ]],
    ])('writes the heading and the second line of every screenshot in %s', (locale, expected) => {
        expect(readCaptions(locale)).toEqual(expected);
    });

    it.each(ALL_LOCALES)('names each button and fills every line in %s', (locale) => {
        const lines = readCaptions(locale);

        expect(lines.map(([heading]) => heading)).toEqual([
            expect.stringContaining('Upgrade'),
            expect.stringContaining('Ask YouTube'),
            expect.stringContaining('Ask Gemini'),
            captions[locale].choose[0],
        ]);
        expect(lines.map(([, note]) => note?.trim())).not.toContain('');
    });

    it.each<Locale>(['ar', 'fa', 'he'])('keeps the service, the colon and the buttons together in %s', (locale) => {
        const page = openSheet(locale);

        expect(page.querySelector('main')?.getAttribute('dir')).toBe('rtl');
        expect(Array.from(page.querySelectorAll('.note bdi'), (phrase) => phrase.textContent))
            .toEqual(['Drive: Ask Gemini, Suggest file moves, Catch up']);
    });

    it('shows the same page after as before, without the buttons', () => {
        const halves = Array.from(openSheet('en').querySelectorAll('.halves'));
        const readWords = (page: { textContent: string } | null | undefined) => {
            return page?.textContent.split(/\s+/).filter(Boolean) ?? [];
        };

        expect(halves).toHaveLength(3);
        for (const { children: [before, after] } of halves) {
            expect(before?.querySelectorAll('.google-button').length).toBeGreaterThan(0);
            expect(after?.querySelectorAll('.google-button')).toHaveLength(0);

            before?.querySelectorAll('.google-button').forEach((button) => button.remove());
            expect(readWords(after?.querySelector('.page'))).toEqual(readWords(before?.querySelector('.page')));
        }
    });
});
