/**
 * @file Tests for localized store descriptions and their plain-text conversion.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {

    afterAll,
    describe,
    expect,
    it,
} from 'vitest';

import { STORE_TARGETS, Store } from '../../scripts/deploy/constants';
import { convertMarkdownToPlainText, extractLanguageSections, findUnsafeAddresses } from '../../scripts/store/convert';
import { generateStoreDescriptions, resolveDescriptions } from '../../scripts/store/convert-descriptions';
import { OPTIONAL_SITES } from '../../src/common/optional-sites';

describe('convertMarkdownToPlainText', () => {
    it('strips headings, emphasis and code markers', () => {
        const result = convertMarkdownToPlainText('#### Key **features** with `code`');

        expect(result).toBe('Key features with code');
    });

    it('turns list markers into bullets', () => {
        const result = convertMarkdownToPlainText('- first\n- second\n1. third');

        expect(result).toBe('• first\n• second\n• third');
    });

    it('drops rules and collapses excessive blank lines', () => {
        const result = convertMarkdownToPlainText('a\n\n\n\n---\nb\n====');

        expect(result).not.toContain('---');
        expect(result).not.toContain('====');
        expect(result).not.toContain('\n\n\n');
    });
});

describe('extractLanguageSections', () => {
    it('splits a document into locale sections', () => {
        const doc = '# Title\nintro\n\n## English (en)\nhello\n\n## Russian (ru)\nпривет\n';

        const sections = extractLanguageSections(doc);

        expect(Object.keys(sections).sort()).toEqual(['en', 'ru']);
        expect(sections.en).toBe('hello');
        expect(sections.ru).toBe('привет');
    });
});

describe('findUnsafeAddresses', () => {
    it.each([
        ['a full-width colon', '访问 www.example.com：需要', 'www.example.com：'],
        ['a full-width slash', 'example.com／path', 'example.com／'],
        ['a full-width question mark', 'example.com？', 'example.com？'],
        ['a full-width number sign', 'example.com＃top', 'example.com＃'],
        ['a full-width at sign', 'example.com＠host', 'example.com＠'],
        ['a sign that normalizes to several characters', 'example.com℀', 'example.com℀'],
        ['a word without a space before the colon', 'www.example.com网站：需要', 'www.example.com网站：'],
        ['a scheme', 'https://example.com：需要', 'example.com：'],
        ['capital letters', 'WWW.EXAMPLE.COM：需要', 'WWW.EXAMPLE.COM：'],
        ['a name that is not ASCII', 'https://例子.中国：需要', '例子.中国：'],
        ['a full-width dot', 'https://example．com：需要', 'example．com：'],
    ])('finds %s', (_, text, address) => {
        expect(findUnsafeAddresses(text)).toEqual([address]);
    });

    it('finds every address', () => {
        expect(findUnsafeAddresses('a.example.com：one\nb.example.com, c.example.com：two'))
            .toEqual(['a.example.com：', 'c.example.com：']);
    });

    it.each([
        ['a space after the name', '访问 www.example.com 网站：需要'],
        ['an ASCII colon', 'www.example.com: needed'],
        ['punctuation that is not a delimiter', 'mail.example.com、www.example.com،‏ docs.example.com。'],
        ['a colon in the path', 'https://example.com/path：需要'],
        ['a colon after a dot in the path', 'https://example.com/blob/master/PRIVACY.md：需要'],
        ['a colon in the query', 'example.com?a.example.com：需要'],
        ['a colon before the address', '隐私权政策：https://example.com/privacy'],
        ['no address', '隐私：无需账号'],
    ])('accepts %s', (_, text) => {
        expect(findUnsafeAddresses(text)).toEqual([]);
    });
});

describe('resolveDescriptions', () => {
    const files: Record<string, string> = {
        'STORE_DESCRIPTIONS.md': '## English (en)\n**Shared**\n## French (fr)\nPartagé',
        'overrides/firefox.md': '## English (en)\n- Firefox only',
    };
    const readFrom = (source: Record<string, string | undefined>) => {
        return (name: string): string | null => {
            return source[name] ?? null;
        };
    };

    it('replaces the overridden locales of the requested store only', () => {
        expect(resolveDescriptions(readFrom(files), Store.Firefox)).toEqual({ en: '• Firefox only', fr: 'Partagé' });
        expect(resolveDescriptions(readFrom(files), Store.Chrome)).toEqual({ en: 'Shared', fr: 'Partagé' });
        expect(resolveDescriptions(readFrom(files))).toEqual({ en: 'Shared', fr: 'Partagé' });
    });

    it('returns a published text with an unsafe address, so that the other texts can be sent', () => {
        const readFile = readFrom({ 'STORE_DESCRIPTIONS.md': '## Chinese (zh_CN)\nwww.example.com：需要' });
        expect(resolveDescriptions(readFile, Store.Firefox)).toEqual({ zh_CN: 'www.example.com：需要' });
    });

    it.each([
        ['STORE_DESCRIPTIONS.md', undefined, 'No language sections found in STORE_DESCRIPTIONS.md'],
        ['STORE_DESCRIPTIONS.md', 'No headings', 'No language sections found in STORE_DESCRIPTIONS.md'],
        ['overrides/firefox.md', '', 'No language sections found in overrides/firefox.md'],
        ['overrides/firefox.md', '## Basque (eu)\nTestua', 'Unknown locale eu in overrides/firefox.md'],
        ['overrides/firefox.md', '## French (fr)\n', 'Empty description for fr in firefox'],
    ])('rejects %s with content %j', (file, content, message) => {
        const readFile = readFrom({ ...files, [file]: content });
        expect(() => resolveDescriptions(readFile, Store.Firefox)).toThrow(message);
    });
});

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'store-descriptions-'));
afterAll(() => fs.rmSync(temp, { recursive: true, force: true }));

describe('generateStoreDescriptions', () => {
    const source = path.join(temp, 'source');
    const output = path.join(temp, 'output');
    const overrides = path.join(source, 'overrides');

    fs.mkdirSync(overrides, { recursive: true });
    fs.writeFileSync(path.join(source, 'STORE_DESCRIPTIONS.md'), '## English (en)\nShared\n## French (fr)\nPartagé');

    it('replaces only the requested store and locale and restores the default on removal', () => {
        const file = path.join(overrides, 'firefox.md');
        fs.writeFileSync(file, '## English (en)\n**Firefox** only');
        generateStoreDescriptions(source, output);

        const read = (name: string): string => {
            return fs.readFileSync(path.join(output, name), 'utf8');
        };

        expect(read('en.txt')).toBe('Shared\n');
        expect(read('chrome/en.txt')).toBe('Shared\n');
        expect(read('edge/en.txt')).toBe('Shared\n');
        expect(read('firefox/en.txt')).toBe('Firefox only\n');
        expect(read('firefox/fr.txt')).toBe('Partagé\n');

        fs.unlinkSync(file);
        generateStoreDescriptions(source, output);
        expect(read('firefox/en.txt')).toBe('Shared\n');
    });

    it.each([
        ['## English (en)\n', 'Empty description'],
        ['## Unknown (xx)\nExample', 'Unknown locale xx'],
        ['Missing heading', 'No language sections'],
        [
            '## English (en)\nwww.example.com：a b.example.com：c\n## French (fr)\nwww.example.com：requis',
            'Put a space after the site name. en: www.example.com：, b.example.com：; fr: www.example.com：',
        ],
    ])('rejects an invalid override %s', (markdown, message) => {
        const file = path.join(overrides, 'edge.md');
        fs.writeFileSync(file, markdown);
        try {
            expect(() => generateStoreDescriptions(source, output)).toThrow(message);
        } finally {
            fs.unlinkSync(file);
        }
    });
});

describe('real store descriptions', () => {
    const output = path.join(temp, 'listings');
    const locales = fs.readdirSync(path.join(import.meta.dirname, '../../src/_locales')).sort();

    generateStoreDescriptions(path.join(import.meta.dirname, '../../docs/store'), output);

    it.each(STORE_TARGETS)('%s provides a description for every supported locale', (store) => {
        expect(fs.readdirSync(path.join(output, store)).sort()).toEqual(locales.map((locale) => `${locale}.txt`));
    });

    it.each(locales)('%s includes the required disclosures and meets the project limits', (locale) => {
        for (const store of STORE_TARGETS) {
            const plain = fs.readFileSync(path.join(output, store, `${locale}.txt`), 'utf8').trim();

            for (const { origin } of Object.values(OPTIONAL_SITES)) {
                expect(plain, store).toContain(new URL(origin).hostname);
            }
            expect(plain, store).toContain('https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md');
            expect(plain.length, store).toBeGreaterThan(500);
            expect(plain.length, store).toBeLessThanOrEqual(10000);
            expect(plain, store).not.toMatch(/^#{1,6}\s/m);
            expect(plain, store).not.toContain('**');
        }
    });

    it.each(locales)('%s calls the switches what the popup calls them', (locale) => {
        const catalog = JSON.parse(
            fs.readFileSync(path.join(import.meta.dirname, '../../src/_locales', locale, 'messages.json'), 'utf8'),
        ) as Record<string, { message: string }>;

        for (const store of STORE_TARGETS) {
            const plain = fs.readFileSync(path.join(output, store, `${locale}.txt`), 'utf8');

            for (const label of ['popup_hide_buttons', 'popup_calendar']) {
                expect(plain, store).toContain(catalog[label]?.message);
            }
        }
    });

    it.each(locales)('Chrome %s omits the six-brand list flagged as Yellow Argon', (locale) => {
        const plain = fs.readFileSync(path.join(output, Store.Chrome, `${locale}.txt`), 'utf8');

        // Allow for translated conjunctions and punctuation between adjacent product names.
        expect(plain).not.toMatch(/Gmail.{1,8}Google Drive.{1,8}Google Docs.{1,8}Google Calendar.{1,8}Gemini.{1,8}YouTube/i);
    });
});
