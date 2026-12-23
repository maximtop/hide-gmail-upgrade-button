/**
 * @file Setup shared by the popup and the onboarding page: localized texts and the first animated frame.
 */

/**
 * Applies the browser's catalog to the elements marked with `data-i18n` (text),
 * `data-i18n-aria-label` (accessible name) and `data-i18n-title` (tooltip).
 *
 * The language and direction come from the catalog that served the strings, not
 * from the browser UI language: a UI language without a catalog falls back to
 * English and must not be mirrored.
 */
export const localizePage = (): void => {
    document.documentElement.lang = chrome.i18n.getMessage('locale_code');
    document.documentElement.dir = chrome.i18n.getMessage('locale_dir');

    for (const element of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
        element.textContent = chrome.i18n.getMessage(element.dataset.i18n as string);
    }
    for (const element of document.querySelectorAll<HTMLElement>('[data-i18n-aria-label]')) {
        element.setAttribute('aria-label', chrome.i18n.getMessage(element.dataset.i18nAriaLabel as string));
    }
    for (const element of document.querySelectorAll<HTMLElement>('[data-i18n-title]')) {
        element.title = chrome.i18n.getMessage(element.dataset.i18nTitle as string);
    }
};

/**
 * Turns transitions on after one complete visible frame, so no control can
 * animate from its markup default to its initial state.
 */
export const enableTransitions = (): void => {
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            document.body.classList.add('interactive');
        });
    });
};
