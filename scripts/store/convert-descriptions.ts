/**
 * @file Generate shared and store-specific plain text with `pnpm store:descriptions`.
 */

import fs from 'node:fs';
import path from 'node:path';

import { STORE_TARGETS } from '../deploy/constants';

import { convertMarkdownToPlainText, extractLanguageSections } from './convert';

/**
 * Writes one complete locale set per store. An override replaces the entire
 * description for that locale. The flat output keeps the shared copy available.
 *
 * @param sourceDir Directory containing STORE_DESCRIPTIONS.md and optional overrides.
 * @param outputDir Destination for the plain-text files.
 *
 * @throws Error for missing language sections, empty descriptions or unknown override locales.
 */
export const generateStoreDescriptions = (sourceDir: string, outputDir: string): void => {
    const read = (file: string): Record<string, string> => {
        const sections = extractLanguageSections(fs.readFileSync(file, 'utf8'));
        if (Object.keys(sections).length === 0) {
            throw new Error(`No language sections found in ${file}`);
        }
        return sections;
    };

    const write = (directory: string, sections: Record<string, string>): void => {
        fs.mkdirSync(directory, { recursive: true });
        for (const [locale, markdown] of Object.entries(sections)) {
            const text = convertMarkdownToPlainText(markdown);
            if (!text) {
                throw new Error(`Empty description for ${locale} in ${directory}`);
            }
            fs.writeFileSync(path.join(directory, `${locale}.txt`), `${text}\n`);
        }
    };

    const shared = read(path.join(sourceDir, 'STORE_DESCRIPTIONS.md'));
    write(outputDir, shared);
    for (const store of STORE_TARGETS) {
        const file = path.join(sourceDir, 'overrides', `${store}.md`);
        const overrides = fs.existsSync(file) ? read(file) : {};
        for (const locale of Object.keys(overrides)) {
            if (!Object.hasOwn(shared, locale)) {
                throw new Error(`Unknown locale ${locale} in ${file}`);
            }
        }
        write(path.join(outputDir, store), { ...shared, ...overrides });
    }
};

if (import.meta.main) {
    const root = path.resolve(import.meta.dirname, '../..');
    generateStoreDescriptions(path.join(root, 'docs/store'), path.join(root, 'build/store-descriptions'));
}
