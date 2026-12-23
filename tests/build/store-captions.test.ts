/**
 * @file Tests for the localized captions of the store pictures.
 */

import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import captions from '../../scripts/store/screenshot-captions.json';

describe('captions of the store pictures', () => {
    it('cover exactly the same locales as src/_locales', () => {
        const locales = fs.readdirSync(path.join(import.meta.dirname, '../../src/_locales')).sort();

        expect(Object.keys(captions).sort()).toEqual(locales);
    });

    it.each(Object.entries(captions))('%s has a text for every place in the pictures', (_locale, pictures) => {
        const counts = Object.fromEntries(Object.entries(pictures).map(([name, lines]) => [name, lines.length]));

        expect(counts).toEqual({
            hide: 2,
            choose: 2,
            places: 2,
            private: 4,
        });
        expect(Object.values(pictures).flat().every((line) => line.trim() !== '')).toBe(true);
    });

    it.each(Object.entries(captions))('%s names the button that the first heading draws', (_locale, { hide }) => {
        expect(hide[0]?.split('Upgrade')).toHaveLength(2);
    });
});
