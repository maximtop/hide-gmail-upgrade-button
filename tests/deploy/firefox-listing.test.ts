// @vitest-environment node

/**
 * @file Listing texts of a release and of AMO, compared with simulated archives and responses.
 */

import AdmZip from 'adm-zip';
import {
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    comparableText,
    describeDifferences,
    findDifferences,
    listLanguages,
    matchLanguages,
    readListing,
    readReleaseTexts,
} from '../../scripts/deploy/firefox-listing';

import type { ListingTexts } from '../../scripts/deploy/firefox-listing';

const DESCRIPTIONS = 'docs/store/STORE_DESCRIPTIONS.md';
const messages = (summary: string): string => {
    return JSON.stringify({ name: { message: 'Name' }, description: { message: summary } });
};
const sourceFiles = {
    [DESCRIPTIONS]: '## English (en)\n**Shared** text\n## French (fr)\n- Partagé',
    'src/_locales/en/messages.json': messages('Summary'),
    'src/_locales/fr/messages.json': messages('Résumé'),
};
const pack = (files: Record<string, string>): Buffer => {
    const zip = new AdmZip();
    Object.entries(files).forEach(([name, value]) => {
        zip.addFile(name, Buffer.from(value));
    });
    return zip.toBuffer();
};
const json = (value: unknown): Response => {
    return new Response(JSON.stringify(value));
};
const link = (address: string): string => {
    return `<a href="https://prod.outgoing.example.test/v1/0a1b/https%3A//${address}" rel="nofollow">`
        + `https://${address}</a>`;
};

describe('readReleaseTexts', () => {
    it('reads plain-text descriptions and the package summaries', () => {
        expect(readReleaseTexts(pack(sourceFiles))).toEqual({
            summary: { en: 'Summary', fr: 'Résumé' },
            description: { en: 'Shared text', fr: '• Partagé' },
        });
    });
    it('applies the overrides of Firefox and not those of another store', () => {
        const { description } = readReleaseTexts(pack({
            ...sourceFiles,
            'docs/store/overrides/chrome.md': '## English (en)\nChrome text',
            'docs/store/overrides/firefox.md': '## French (fr)\nTexte pour Firefox',
        }));
        expect(description).toEqual({ en: 'Shared text', fr: 'Texte pour Firefox' });
    });
    it('refuses an archive without descriptions', () => {
        expect(() => readReleaseTexts(pack({ ...sourceFiles, [DESCRIPTIONS]: '' })))
            .toThrow('No language sections');
        expect(() => readReleaseTexts(pack({ 'package.json': '{}' }))).toThrow('No language sections');
    });
    it.each([
        ['an empty summary', messages('')],
        ['no summary', '{}'],
        ['no catalog', null],
    ])('refuses a locale with %s', (_, catalog) => {
        const { 'src/_locales/fr/messages.json': french, ...files } = sourceFiles;
        expect(french).toBeDefined();
        const source = pack(catalog === null ? files : { ...files, 'src/_locales/fr/messages.json': catalog });
        expect(() => readReleaseTexts(source)).toThrow('no summary in src/_locales/fr/messages.json');
    });
});

describe('readListing', () => {
    it('asks for the texts as they were submitted, in every language', async () => {
        const texts = { summary: { 'en-US': 'Summary' }, description: { 'en-US': 'Text' } };
        const request = vi.fn<typeof fetch>().mockResolvedValue(json({ slug: 'fixture', ...texts }));
        expect(await readListing('fixture@test', 'jwt', request)).toEqual(texts);
        const [url, init] = request.mock.calls[0] ?? [];
        expect(url).toBe('https://addons.mozilla.org/api/v5/addons/addon/fixture%40test/?show_source=true');
        expect(init?.method).toBeUndefined();
        expect(init?.headers).toEqual({ Authorization: 'JWT jwt' });
    });
    it.each([
        ['no listing', new Response(null, { status: 404 })],
        ['no summary', json({ summary: null, description: { 'en-US': 'Text' } })],
        ['no description', json({ summary: { 'en-US': 'Summary' }, description: null })],
    ])('refuses a response with %s', async (_, response) => {
        const request = vi.fn<typeof fetch>().mockResolvedValue(response);
        await expect(readListing('fixture', 'jwt', request)).rejects.toThrow('no listing texts');
    });
    it.each([401, 403, 429, 500, 503])('reports HTTP %d instead of comparing', async (status) => {
        const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status }));
        await expect(readListing('fixture', 'jwt', request)).rejects.toThrow(`HTTP ${String(status)}`);
    });
});

describe('matchLanguages', () => {
    const release: ListingTexts = {
        summary: Object.fromEntries(
            ['en', 'es', 'es_419', 'nb', 'sv', 'pt_BR', 'fr', 'ar'].map((locale) => [locale, `summary ${locale}`]),
        ),
        description: Object.fromEntries(
            ['en', 'es', 'es_419', 'nb', 'sv', 'pt_BR', 'fr', 'ar'].map((locale) => [locale, `text ${locale}`]),
        ),
    };
    const listed = (...languages: string[]): Record<string, string> => {
        return Object.fromEntries(languages.map((language) => [language, 'old']));
    };

    it.each([
        ['en-US', 'en'],
        ['es-ES', 'es'],
        ['es-AR', 'es_419'],
        ['es-CL', 'es_419'],
        ['es-MX', 'es_419'],
        ['nb-NO', 'nb'],
        ['sv-SE', 'sv'],
        ['pt-BR', 'pt_BR'],
        ['fr', 'fr'],
    ])('gives %s the text of %s', (language, locale) => {
        const { expected } = matchLanguages(
            { summary: listed(language), description: listed(language) },
            release,
        );
        expect(expected).toEqual({
            summary: { [language]: `summary ${locale}` },
            description: { [language]: `text ${locale}` },
        });
    });
    it('names the languages found on one side only and expects no text for them', () => {
        const languages = listed('fr', 'en-US', 'eu', 'ast');
        const matched = matchLanguages({ summary: languages, description: languages }, release);
        expect(Object.keys(matched.expected.description)).toEqual(['fr', 'en-US']);
        expect(matched.withoutText).toEqual(['ast', 'eu']);
        expect(matched.notListed).toEqual(['ar', 'es', 'es_419', 'nb', 'pt_BR', 'sv']);
    });
    it('does not add a language to the field that lacks it', () => {
        const { expected, notListed } = matchLanguages(
            { summary: listed('en-US'), description: listed('en-US', 'fr') },
            release,
        );
        expect(Object.keys(expected.summary)).toEqual(['en-US']);
        expect(Object.keys(expected.description)).toEqual(['en-US', 'fr']);
        expect(notListed).not.toContain('fr');
    });
});

describe('comparableText', () => {
    it('ignores the links AMO makes from addresses', () => {
        expect(comparableText(`Policy: ${link('github.com/fixture/PRIVACY.md')}.`))
            .toBe('Policy: https://github.com/fixture/PRIVACY.md.');
    });
    it('ignores escaped HTML, invisible characters, line ending styles and outer whitespace', () => {
        const submitted = 'Drive & "More" <b>\nمتن\u200Cباز\u200F\u00AD\n';
        const rendered = 'Drive &amp; "More" &lt;b&gt;\r\nمتنباز';
        expect(comparableText(rendered)).toBe('Drive & "More" <b>\nمتنباز');
        expect(comparableText(submitted)).toBe(comparableText(rendered));
    });
    it('keeps everything else', () => {
        const text = '• First line\n\n<abbr>AI</abbr>\u00A0actions';
        expect(comparableText(text)).toBe(text);
    });
});

describe('findDifferences', () => {
    const expected: ListingTexts = {
        summary: { 'en-US': 'Summary', fr: 'Résumé' },
        description: { 'en-US': 'See https://example.test/a', fr: 'Texte' },
    };

    it('finds nothing when AMO only renders the same texts differently', () => {
        expect(findDifferences({
            summary: { 'en-US': 'Summary', fr: 'Résumé', eu: 'Laburpena' },
            description: { 'en-US': `See ${link('example.test/a')}`, fr: 'Texte\r\n' },
        }, expected)).toEqual({});
    });
    it('returns only the fields and languages that differ, with the release text', () => {
        expect(findDifferences({
            summary: { 'en-US': 'Summary', fr: 'Résumé' },
            description: { 'en-US': 'See https://example.test/a', fr: 'Ancien texte' },
        }, expected)).toEqual({ description: { fr: 'Texte' } });
    });
    it('notices an emptied text and a language that vanished', () => {
        expect(findDifferences({
            summary: { 'en-US': '', fr: 'Résumé' },
            description: { 'en-US': 'See https://example.test/a' },
        }, expected)).toEqual({ summary: { 'en-US': 'Summary' }, description: { fr: 'Texte' } });
    });
});

describe('listLanguages', () => {
    it('names every field with its languages', () => {
        expect(listLanguages({ summary: { fa: '…' }, description: { cs: '…', de: '…' } }))
            .toBe('summary: fa; description: cs, de');
        expect(listLanguages({})).toBe('');
    });
});

describe('describeDifferences', () => {
    it('shows removed and added lines per text and leaves out the common ones', () => {
        const listing: ListingTexts = {
            summary: { fr: 'Ancien résumé' },
            description: { fr: `Titre\nAncien\nVoir ${link('example.test/a')}`, de: 'Alt' },
        };
        expect(describeDifferences(listing, {
            summary: { fr: 'Résumé' },
            description: { fr: 'Titre\nNouveau\nVoir https://example.test/a\nFin' },
        })).toBe([
            'summary fr',
            '- Ancien résumé',
            '+ Résumé',
            '',
            'description fr',
            '- Ancien',
            '+ Nouveau',
            '+ Fin',
        ].join('\n'));
    });
});
