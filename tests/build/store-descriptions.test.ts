/**
 * @file Tests for localized store descriptions and their plain-text conversion.
 */

import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { convertMarkdownToPlainText, extractLanguageSections } from '../../scripts/store/convert';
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

describe('real store descriptions', () => {
    const source = fs.readFileSync(
        path.join(import.meta.dirname, '../../docs/store/STORE_DESCRIPTIONS.md'),
        'utf-8',
    );
    const sections = extractLanguageSections(source);

    it('provides a description for every supported locale', () => {
        const locales = fs.readdirSync(path.join(import.meta.dirname, '../../src/_locales')).sort();

        expect(Object.keys(sections).sort()).toEqual(locales);
    });

    it.each(Object.keys(sections))('%s discloses optional sites and links to the privacy policy', (locale) => {
        const plain = convertMarkdownToPlainText(sections[locale]!);

        for (const { origin } of Object.values(OPTIONAL_SITES)) {
            expect(plain).toContain(new URL(origin).hostname);
        }
        expect(plain).toContain('https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md');
    });

    it.each(Object.keys(sections))('%s meets store limits after conversion to plain text', (locale) => {
        const plain = convertMarkdownToPlainText(sections[locale]!);

        expect(plain.length).toBeGreaterThan(500);
        expect(plain.length).toBeLessThanOrEqual(10000);
        expect(plain).not.toMatch(/^#{1,6}\s/m);
        expect(plain).not.toContain('**');
    });
});
