/**
 * @file Tests for the extension's localized message catalogs and build naming.
 */

import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { updateLocalesName } from '../../scripts/build/helpers';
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

describe('locale files', () => {
    const localesDir = path.join(import.meta.dirname, '../../src/_locales');
    const locales = fs.readdirSync(localesDir);

    it('ships the same approved title and valid localized summaries in all 40 catalogs', () => {
        const title = 'Hide Upgrade Button for Gmail, Drive & More';
        const englishSummary = 'Hide the Ask YouTube button next to search and Ask below videos. '
            + 'Hide Upgrade and Ask Gemini in Gmail, Drive and Docs.';

        expect(locales).toHaveLength(40);
        expect(locales).toContain('en');
        expect(title.length).toBeLessThanOrEqual(45);

        for (const locale of locales) {
            const filePath = path.join(localesDir, locale, 'messages.json');
            const catalog = JSON.parse(updateLocalesName(fs.readFileSync(filePath, 'utf-8'), CHANNEL_ENVS.RELEASE));
            const summary = catalog.description.message;

            expect(catalog.name.message, locale).toBe(title);
            expect(summary.trim().length, locale).toBeGreaterThan(0);
            expect(summary.length, locale).toBeLessThanOrEqual(132);
            expect(summary, locale).toContain('YouTube');
            if (locale === 'en') {
                expect(summary).toBe(englishSummary);
            }
        }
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

    it.each(locales)('%s provides the YouTube controls, hints and announcement', (locale) => {
        const filePath = path.join(localesDir, locale, 'messages.json');
        const catalog = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        const keys = [
            'popup_button_ask_youtube',
            'popup_button_ask_youtube_scope',
            'popup_button_ask_youtube_permission',
            'youtube_access_declined',
            'youtube_access_failed',
            'youtube_retry',
            'youtube_enable',
            'youtube_enabled',
            'youtube_explanation',
            'youtube_announcement_title',
            'youtube_announcement_badge',
            'youtube_announcement_dismiss',
        ];

        for (const key of keys) {
            expect(catalog[key]?.message.trim(), key).toBeTruthy();
        }
    });

    it.each(locales)('%s names both hidden buttons in the enabled onboarding explanation', (locale) => {
        const filePath = path.join(localesDir, locale, 'messages.json');
        const catalog = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        const explanation = catalog.onboarding_youtube_text_on?.message;

        expect(explanation).toContain('Ask YouTube');
        expect(explanation.replace('Ask YouTube', '')).toContain('Ask');
        expect(explanation).not.toBe(catalog.youtube_explanation.message);

        if (locale === 'en') {
            expect(explanation)
                .toBe('The Ask YouTube button next to search and the Ask button below videos are hidden.');
            expect(catalog.youtube_explanation.message)
                .toBe('Allow access to YouTube to hide Ask YouTube next to search and Ask below videos.');
        }
    });

    it.each(locales)('%s substitutes both the hidden count and the total', (locale) => {
        const filePath = path.join(localesDir, locale, 'messages.json');
        const catalog = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        const count = catalog.popup_buttons_count;
        const substitute = (hidden: number, total: number): string => {
            const values = [hidden, total];
            return count.message.replace(/\$(\w+)\$/g, (_placeholder: string, name: string) => {
                const { content } = count.placeholders[name.toLowerCase()];
                return String(values[Number(content.slice(1)) - 1]);
            });
        };

        expect(count.placeholders.total.example).toBe('4');
        expect(substitute(3, 4).match(/\d/g)?.sort()).toEqual(['3', '4']);
        expect(substitute(4, 4).match(/\d/g)?.sort()).toEqual(['4', '4']);
        if (locale === 'en') {
            expect(substitute(3, 4)).toBe('3 of 4 hidden');
            expect(substitute(4, 4)).toBe('4 of 4 hidden');
        }
    });
});
