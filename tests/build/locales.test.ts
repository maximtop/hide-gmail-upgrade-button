/**
 * @file Tests for the extension's localized message catalogs and build naming.
 */

import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { overrideMessages, updateLocalesName } from '../../scripts/build/helpers';
import { CHANNEL_ENVS } from '../../scripts/constants';

const messages = {
    name: { message: 'Hide Upgrade Button for Gmail', description: 'Extension name.' },
    description: { message: 'Hides the Upgrade button', description: 'Short description.' },
};

describe('updateLocalesName', () => {
    it('dev: appends a suffix to the name and keeps other keys intact', () => {
        const result = JSON.parse(updateLocalesName(JSON.stringify(messages), CHANNEL_ENVS.DEV));

        expect(result.name.message.startsWith(messages.name.message)).toBe(true);
        expect(result.name.message).toMatch(/\(Dev\)$/);
        expect(result.description).toEqual(messages.description);
    });

    it('release: leaves messages unchanged', () => {
        const result = JSON.parse(updateLocalesName(JSON.stringify(messages), CHANNEL_ENVS.RELEASE));

        expect(result).toEqual(messages);
    });
});

describe('overrideMessages', () => {
    it('replaces the given entries, adds new ones and keeps the rest', () => {
        const name = { message: 'Short name' };
        const extra = { message: 'Only here' };

        const result = JSON.parse(overrideMessages(JSON.stringify(messages), JSON.stringify({ name, extra })));

        expect(result).toEqual({ name, description: messages.description, extra });
    });
});

describe('locale files', () => {
    const localesDir = path.join(import.meta.dirname, '../../src/_locales');
    const locales = fs.readdirSync(localesDir);

    it('ships a consistent title and valid localized summaries in all 40 catalogs', () => {
        const titles = new Set<string>();

        expect(locales).toHaveLength(40);
        expect(locales).toContain('en');

        for (const locale of locales) {
            const filePath = path.join(localesDir, locale, 'messages.json');
            const catalog = JSON.parse(updateLocalesName(fs.readFileSync(filePath, 'utf-8'), CHANNEL_ENVS.RELEASE));
            const title = catalog.name.message;
            const summary = catalog.description.message;

            titles.add(title);
            expect(title.trim().length, locale).toBeGreaterThan(0);
            expect(title.length, locale).toBeLessThanOrEqual(45);
            expect(summary.length, locale).toBeLessThanOrEqual(132);
            expect(summary, locale).toContain('YouTube');
        }
        expect(titles.size).toBe(1);
    });

    it('declare their own language tag and text direction for the pages they localize', () => {
        const rtlLocales = ['ar', 'fa', 'he'];

        for (const locale of locales) {
            const filePath = path.join(localesDir, locale, 'messages.json');
            const catalog = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
            expect(catalog.locale_code.message).toBe(locale.replace('_', '-'));
            expect(catalog.locale_dir.message).toBe(rtlLocales.includes(locale) ? 'rtl' : 'ltr');
        }
    });

    it('all locales have the same keys, including required name and description', () => {
        const keySets = locales.map((locale) => {
            const filePath = path.join(localesDir, locale, 'messages.json');
            return Object.keys(JSON.parse(fs.readFileSync(filePath, 'utf-8'))).sort();
        });

        for (const keys of keySets) {
            expect(keys).toEqual(keySets[0]);
            expect(keys).toContain('name');
            expect(keys).toContain('description');
        }
    });

    it.each(locales)('%s has no empty translations', (locale) => {
        const filePath = path.join(localesDir, locale, 'messages.json');
        const catalog = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as Record<string, { message: string }>;

        for (const [key, value] of Object.entries(catalog)) {
            expect(value.message.trim(), key).not.toBe('');
        }
    });

    it.each(locales)('%s calls the hidden buttons what Google calls them', (locale) => {
        const filePath = path.join(localesDir, locale, 'messages.json');
        const catalog = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        const read = (key: string): string => {
            // German joins an English name to the next word with hyphens.
            return catalog[key].message.replaceAll('-', ' ');
        };

        expect(read('popup_toggle_label')).toContain('Upgrade');
        expect(read('popup_toggle_gemini_label')).toContain('Ask Gemini');
        expect(read('popup_toggle_file_moves_label')).toContain('Suggest file moves');
        expect(read('popup_toggle_youtube_label')).toContain('Ask YouTube');
        expect(read('popup_gemini_menu')).toContain('Gemini');
    });

    it.each(locales)('%s tells what each optional access is for', (locale) => {
        const filePath = path.join(localesDir, locale, 'messages.json');
        const catalog = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        const calendar = catalog.onboarding_calendar_text.message;
        const youTube = catalog.youtube_explanation.message;

        expect(calendar).toContain('Upgrade');
        expect(calendar).toContain('calendar.google.com');
        expect(youTube).toContain('Ask YouTube');
        expect(youTube.replace('Ask YouTube', '')).toContain('Ask');
    });

    it.each(locales)('%s names the extension to pin', (locale) => {
        const filePath = path.join(localesDir, locale, 'messages.json');
        const catalog = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

        expect(catalog.onboarding_pin_text.message).toContain('Hide Upgrade Button');
    });
});
