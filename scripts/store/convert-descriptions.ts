/**
 * @file Generate shared and store-specific plain text with `pnpm store:descriptions`.
 */

import fs from 'node:fs';
import path from 'node:path';

import { STORE_DESCRIPTIONS_DIRECTORY, STORE_TARGETS } from '../deploy/constants';

import { convertMarkdownToPlainText, extractLanguageSections, findUnsafeAddresses } from './convert';

import type { StoreTarget } from '../deploy/constants';

const SHARED_DESCRIPTIONS = 'STORE_DESCRIPTIONS.md';

/**
 * Resolves the plain-text descriptions of one store. An override replaces the
 * entire description for its locale.
 *
 * @param readFile Returns a file of the descriptions directory, or null when it does not exist.
 * @param store Store whose overrides apply; the shared copy when omitted.
 *
 * @returns Map of locale code to plain text.
 *
 * @throws Error for missing language sections, empty descriptions or unknown override locales.
 */
export const resolveDescriptions = (
    readFile: (name: string) => string | null,
    store?: StoreTarget,
): Record<string, string> => {
    const extract = (name: string, markdown: string | null): Record<string, string> => {
        const sections = extractLanguageSections(markdown ?? '');
        if (Object.keys(sections).length === 0) {
            throw new Error(`No language sections found in ${name}`);
        }
        return sections;
    };

    const shared = extract(SHARED_DESCRIPTIONS, readFile(SHARED_DESCRIPTIONS));
    const overridesName = `overrides/${store}.md`;
    const overridesMarkdown = store ? readFile(overridesName) : null;
    const overrides = overridesMarkdown === null ? {} : extract(overridesName, overridesMarkdown);
    for (const locale of Object.keys(overrides)) {
        if (!Object.hasOwn(shared, locale)) {
            throw new Error(`Unknown locale ${locale} in ${overridesName}`);
        }
    }

    const descriptions: Record<string, string> = {};
    for (const [locale, markdown] of Object.entries({ ...shared, ...overrides })) {
        const text = convertMarkdownToPlainText(markdown);
        if (!text) {
            throw new Error(`Empty description for ${locale} in ${store ?? 'the shared copy'}`);
        }
        descriptions[locale] = text;
    }
    return descriptions;
};

/**
 * Writes one complete locale set per store. The flat output keeps the shared
 * copy available. Addresses are checked here and not in `resolveDescriptions`,
 * which also reads the texts of published releases: one bad text there must
 * not keep the others from the store.
 *
 * @param sourceDir Directory containing STORE_DESCRIPTIONS.md and optional overrides.
 * @param outputDir Destination for the plain-text files.
 *
 * @throws Error for missing language sections, empty descriptions, unknown override locales or
 * addresses that a store cannot turn into links.
 */
export const generateStoreDescriptions = (sourceDir: string, outputDir: string): void => {
    const readFile = (name: string): string | null => {
        const file = path.join(sourceDir, name);
        return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
    };

    const write = (directory: string, descriptions: Record<string, string>): void => {
        const unsafe = Object.entries(descriptions).flatMap(([locale, text]) => {
            const addresses = findUnsafeAddresses(text);
            return addresses.length ? [`${locale}: ${addresses.join(', ')}`] : [];
        });
        if (unsafe.length) {
            throw new Error(`Put a space after the site name. ${unsafe.join('; ')}`);
        }
        fs.mkdirSync(directory, { recursive: true });
        for (const [locale, text] of Object.entries(descriptions)) {
            fs.writeFileSync(path.join(directory, `${locale}.txt`), `${text}\n`);
        }
    };

    write(outputDir, resolveDescriptions(readFile));
    for (const store of STORE_TARGETS) {
        write(path.join(outputDir, store), resolveDescriptions(readFile, store));
    }
};

if (import.meta.main) {
    const root = path.resolve(import.meta.dirname, '../..');
    generateStoreDescriptions(
        path.join(root, STORE_DESCRIPTIONS_DIRECTORY),
        path.join(root, 'build/store-descriptions'),
    );
}
