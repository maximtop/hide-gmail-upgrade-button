/**
 * @file Puts the packaged markup of an extension page into the test document.
 */

import fs from 'node:fs';
import path from 'node:path';

/**
 * Replaces the document with a freshly opened page, before its script runs.
 *
 * @param entry Entrypoint directory in `src`.
 */
export const renderPage = (entry: 'popup' | 'onboarding'): void => {
    const html = fs.readFileSync(path.join(import.meta.dirname, '../../src', entry, 'index.html'), 'utf-8');
    const page = new DOMParser().parseFromString(html, 'text/html');
    document.head.innerHTML = page.head.innerHTML;
    document.body.className = page.body.className;
    document.body.innerHTML = page.body.innerHTML;
};
