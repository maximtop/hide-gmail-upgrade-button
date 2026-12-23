/**
 * @file Puts the packaged markup of an extension page into the test document.
 */

import fs from 'node:fs';
import path from 'node:path';

/**
 * Parts of the onboarding page that a build leaves out without their value.
 * The real values are checked on built pages; here only their presence matters.
 */
const CHROMIUM_PARTS = ['toolbar', 'storeListingUrl'];

const CONDITION_PATTERN = /<% if \((\w+)\) \{ %>(.*?)(?:<% \} else \{ %>(.*?))?<% \} %>/gs;

/**
 * Replaces the document with a freshly opened page, before its script runs.
 *
 * @param entry Entrypoint directory in `src`.
 * @param parts Template values the build provides, by name. Those of Chromium by default.
 */
export const renderPage = (entry: 'popup' | 'onboarding', parts: readonly string[] = CHROMIUM_PARTS): void => {
    const template = fs.readFileSync(path.join(import.meta.dirname, '../../src', entry, 'index.html'), 'utf-8');
    const html = template.replace(CONDITION_PATTERN, (_, name: string, present: string, absent = '') => {
        return parts.includes(name) ? present : absent;
    });
    const page = new DOMParser().parseFromString(html, 'text/html');
    document.head.innerHTML = page.head.innerHTML;
    document.body.className = page.body.className;
    document.body.innerHTML = page.body.innerHTML;
};
