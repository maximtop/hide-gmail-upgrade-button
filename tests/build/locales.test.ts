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

    it.each(locales)('%s identifies the affected services and actions in the popup', (locale) => {
        const filePath = path.join(localesDir, locale, 'messages.json');
        const catalog = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        expect(catalog.popup_calendar_with_access.message).not.toBe(catalog.popup_calendar.message);
        expect(catalog.popup_details.message).not.toBe(catalog.popup_collapse.message);
        expect(catalog.popup_slides.message).toBeTruthy();
        expect(catalog.popup_button_gemini.message).toBe('Gemini');
        expect(catalog.popup_gemini_header.message).toContain('Ask Gemini');
        for (const action of ['Ask Gemini', 'Catch me up', 'Catch up']) {
            expect(catalog.popup_gemini_drive.message).toContain(action);
        }
        expect(catalog.popup_gemini_sheets.message).toContain('Ask Gemini');
        expect(catalog.popup_gemini_sheets.message).toContain('Analyze with Gemini');
        for (const key of ['popup_gemini_docs', 'popup_gemini_sheets']) {
            // The Gemini menu is listed next to the actions that have Gemini in their names.
            const menu = catalog[key].message.replace(/Ask Gemini|Analyze with Gemini/g, '');
            expect(menu, key).toContain('Gemini');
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

        expect(Object.keys(catalog)).toEqual(expect.arrayContaining(keys));
    });

    it.each(locales)('%s names both hidden buttons in the enabled onboarding explanation', (locale) => {
        const filePath = path.join(localesDir, locale, 'messages.json');
        const catalog = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        const explanation = catalog.onboarding_youtube_text_on?.message;

        expect(explanation).toContain('Ask YouTube');
        expect(explanation.replace('Ask YouTube', '')).toContain('Ask');
        expect(explanation).not.toBe(catalog.youtube_explanation.message);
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

        expect(count.placeholders.hidden.content).toBe('$1');
        expect(count.placeholders.total.content).toBe('$2');
        expect(substitute(3, 4).match(/\d/g)?.sort()).toEqual(['3', '4']);
        expect(substitute(4, 4).match(/\d/g)?.sort()).toEqual(['4', '4']);
    });
});
