/**
 * @file Firefox Add-ons listing texts: read them from a release and from AMO and find the ones that differ.
 * Repository specifics live in ./constants.
 */

import { diff } from 'node:util';

import AdmZip from 'adm-zip';

import { resolveDescriptions } from '../store/convert-descriptions';

import {
    AMO_LANGUAGE_CATALOGS,
    LOCALES_DIRECTORY,
    Store,
    STORE_DESCRIPTIONS_DIRECTORY,
} from './constants';
import { readAmo } from './firefox';

/**
 * Asks AMO for the descriptions as they were submitted. AMO serves them only to the authors of the
 * add-on; everyone else gets rendered Markdown.
 */
const SUBMITTED_TEXT_QUERY = '?show_source=true';

/**
 * Listing fields that follow the release, named as in the AMO API.
 */
const LISTING_FIELDS = ['summary', 'description'] as const;

/**
 * One listing field that follows the release.
 */
type ListingField = typeof LISTING_FIELDS[number];

/**
 * Texts of one field: by AMO language in a listing, by locale catalog in a release.
 */
export type LocalizedTexts = Record<string, string>;

/**
 * Texts of every field that follows the release.
 */
export type ListingTexts = Record<ListingField, LocalizedTexts>;

/**
 * Release texts matched to the languages of a listing.
 */
export interface MatchedTexts {
    /**
     * Texts the listing should have, for every language it already has.
     */
    expected: ListingTexts;

    /**
     * Languages of the listing without a release text.
     */
    withoutText: string[];

    /**
     * Locales of the release that the listing does not have.
     */
    notListed: string[];
}

/**
 * Name the locale catalog that serves an AMO language.
 *
 * @param language AMO language code.
 *
 * @returns Locale code as in the repository.
 */
const catalogOf = (language: string): string => {
    return AMO_LANGUAGE_CATALOGS[language] ?? language.replace('-', '_');
};

/**
 * Read the listing texts of a release from its source archive.
 *
 * @param source Source ZIP of the release.
 *
 * @returns Texts by locale catalog.
 *
 * @throws If the archive lacks a description or a summary.
 */
export const readReleaseTexts = (source: Buffer): ListingTexts => {
    const zip = new AdmZip(source);
    const readFile = (name: string): string | null => {
        return zip.getEntry(name) ? zip.readAsText(name) : null;
    };
    const description = resolveDescriptions(
        (name) => readFile(`${STORE_DESCRIPTIONS_DIRECTORY}/${name}`),
        Store.Firefox,
    );
    const summary: LocalizedTexts = {};
    for (const catalog of Object.keys(description)) {
        const file = `${LOCALES_DIRECTORY}/${catalog}/messages.json`;
        const messages = JSON.parse(readFile(file) ?? '{}') as { description?: { message?: string } };
        const text = messages.description?.message;
        if (!text) {
            throw new Error(`Source archive has no summary in ${file}`);
        }
        summary[catalog] = text;
    }
    return { summary, description };
};

/**
 * Read the listing texts AMO has now.
 *
 * @param id AMO listing identifier.
 * @param token Short-lived bearer token.
 * @param request Injectable transport for behavioral tests.
 *
 * @returns Texts by AMO language.
 *
 * @throws If AMO does not return them.
 */
export const readListing = async (id: string, token: string, request = fetch): Promise<ListingTexts> => {
    const listing = await readAmo<Record<ListingField, LocalizedTexts | null>>(
        id,
        SUBMITTED_TEXT_QUERY,
        token,
        request,
    );
    if (!listing?.summary || !listing.description) {
        throw new Error('AMO returned no listing texts');
    }
    return { summary: listing.summary, description: listing.description };
};

/**
 * Match the release texts to the languages the listing already has. New languages are never added.
 *
 * @param listing Texts AMO has now.
 * @param release Texts of the release.
 *
 * @returns Expected listing texts and the languages found on one side only.
 */
export const matchLanguages = (listing: ListingTexts, release: ListingTexts): MatchedTexts => {
    const select = (field: ListingField): LocalizedTexts => {
        return Object.fromEntries(Object.keys(listing[field]).flatMap((language) => {
            const text = release[field][catalogOf(language)];
            return text ? [[language, text]] : [];
        }));
    };
    const languages = [...new Set(LISTING_FIELDS.flatMap((field) => Object.keys(listing[field])))].sort();
    const listed = languages.map(catalogOf);
    const catalogs = Object.keys(release.description).sort();
    return {
        expected: { summary: select('summary'), description: select('description') },
        withoutText: languages.filter((language) => !catalogs.includes(catalogOf(language))),
        notListed: catalogs.filter((catalog) => !listed.includes(catalog)),
    };
};

/**
 * Bring a text to the form in which copies from AMO and from the release are compared. In rendered
 * texts AMO wraps addresses in links, escapes HTML and drops invisible characters, such as the
 * joiners in Persian, so none of these counts as a difference.
 *
 * @param text Text from either side.
 *
 * @returns Comparable text.
 */
export const comparableText = (text: string): string => {
    return text
        .replace(/<\/?a\b[^>]*>/g, '')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
        .replace(/\p{Cf}/gu, '')
        .replace(/\r\n/g, '\n')
        .trim();
};

/**
 * Pick the texts AMO does not have yet. A language that vanished from the listing counts as different.
 *
 * @param listing Texts AMO has now.
 * @param expected Texts it should have.
 *
 * @returns Expected texts that differ, without the fields that match completely.
 */
export const findDifferences = (listing: ListingTexts, expected: ListingTexts): Partial<ListingTexts> => {
    const differences: Partial<ListingTexts> = {};
    for (const field of LISTING_FIELDS) {
        const texts = Object.entries(expected[field]).filter(([language, text]) => {
            return comparableText(listing[field][language] ?? '') !== comparableText(text);
        });
        if (texts.length) {
            differences[field] = Object.fromEntries(texts);
        }
    }
    return differences;
};

/**
 * Name the fields and languages of a set of texts.
 *
 * @param texts Texts to name.
 *
 * @returns One line, such as `summary: fa; description: cs, de`.
 */
export const listLanguages = (texts: Partial<ListingTexts>): string => {
    return Object.entries(texts)
        .map(([field, localized]) => `${field}: ${Object.keys(localized).join(', ')}`)
        .join('; ');
};

/**
 * Show line by line how the texts on AMO will change.
 *
 * @param listing Texts AMO has now.
 * @param differences Texts that will replace them.
 *
 * @returns A block per text: `-` marks a line that disappears, `+` a line that appears.
 */
export const describeDifferences = (listing: ListingTexts, differences: Partial<ListingTexts>): string => {
    return LISTING_FIELDS.flatMap((field) => {
        return Object.entries(differences[field] ?? {}).map(([language, text]) => {
            const current = comparableText(listing[field][language] ?? '').split('\n');
            const lines = diff(current, comparableText(text).split('\n'))
                .filter(([operation]) => operation !== 0)
                // `diff` marks a line found only in its first argument with 1.
                .map(([operation, line]) => `${operation === 1 ? '-' : '+'} ${line}`);
            return [`${field} ${language}`, ...lines].join('\n');
        });
    }).join('\n\n');
};
