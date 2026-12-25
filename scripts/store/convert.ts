/**
 * @file Conversion of the store description markdown into the plain text
 * store description fields accept (they render no markdown), extraction
 * of per-language sections from the single source-of-truth document, and a
 * search for addresses that a store cannot turn into links.
 */

/**
 * An address with everything that a store may read as part of it: the text up to the next space.
 * The scheme or `www.` also finds names that are not ASCII.
 */
const ADDRESS_PATTERN = /(?:https?:\/\/|www\.|(?:[a-z0-9-]+\.)+[a-z]{2,})\S*/gi;

/**
 * Parts of an address around the site name: the scheme and everything from the path on.
 */
const AROUND_SITE_NAME_PATTERN = /^https?:\/\/|[/?#].*$/gi;

/**
 * Characters that separate the parts of an address.
 */
const ADDRESS_DELIMITER_PATTERN = /[/?#@:]/;

/**
 * Converts markdown to store-ready plain text: headings become plain lines,
 * emphasis markers are stripped, list markers become bullet characters.
 *
 * @param markdown Markdown source.
 *
 * @returns Plain text with preserved line structure.
 */
export const convertMarkdownToPlainText = (markdown: string): string => {
    return markdown
        .replace(/^#{1,6}\s+(.+)$/gm, '$1')
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/\*(.+?)\*/g, '$1')
        .replace(/`(.+?)`/g, '$1')
        .replace(/^[-*]\s+/gm, '• ')
        .replace(/^\d+\.\s+/gm, '• ')
        .replace(/^-{3,}$/gm, '')
        .replace(/^={3,}$/gm, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
};

/**
 * Splits the source document into language sections. A section starts with
 * a `## <Language> (<code>)` heading and runs until the next one.
 *
 * @param content Full markdown document.
 *
 * @returns Map of locale code to the section's markdown body.
 */
export const extractLanguageSections = (content: string): Record<string, string> => {
    const sections: Record<string, string> = {};
    const headingPattern = /^## .+ \(([a-zA-Z0-9_]{2,6})\)$/gm;

    const matches = Array.from(content.matchAll(headingPattern));
    matches.forEach((match, index) => {
        const code = match[1];
        const start = (match.index ?? 0) + match[0].length;
        const end = index + 1 < matches.length ? matches[index + 1]?.index : content.length;
        if (code) {
            sections[code] = content.slice(start, end).trim();
        }
    });

    return sections;
};

/**
 * Finds site names that run into a character such as the full-width colon, which Unicode
 * normalization (NFKC) turns into an address delimiter. Python refuses to parse such an address, so
 * a store that makes links from site names can fail on the whole text. A word between the name and
 * the character does not help without a space after the name.
 *
 * @param text Plain-text description.
 *
 * @returns Each site name up to and including the character. A path is not checked: such a
 * character is harmless there.
 */
export const findUnsafeAddresses = (text: string): string[] => {
    return Array.from(text.matchAll(ADDRESS_PATTERN)).flatMap(([address]) => {
        const characters = Array.from(address.replace(AROUND_SITE_NAME_PATTERN, ''));
        const unsafe = characters.findIndex((character) => {
            return !ADDRESS_DELIMITER_PATTERN.test(character)
                && ADDRESS_DELIMITER_PATTERN.test(character.normalize('NFKC'));
        });
        return unsafe === -1 ? [] : [characters.slice(0, unsafe + 1).join('')];
    });
};
