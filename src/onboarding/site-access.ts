/**
 * @file Asks for the required sites on the onboarding page of a browser that grants none at install (Safari).
 *
 * Until they are granted the extension hides nothing, so the page says that it
 * works only when the browser confirms access. The page does not touch the open
 * tabs: on a grant both Safari and the background run the packaged script there,
 * and the script ignores the second run. Bundled after the page's own script, and
 * only into builds that need it.
 */

import { REQUIRED_URL_PATTERNS } from '../common/constants';

const section = document.getElementById('site-access') as HTMLElement;
const grantedLine = document.getElementById('site-access-granted') as HTMLElement;
const requestPart = document.getElementById('site-access-request') as HTMLElement;
const allowButton = document.getElementById('allow-sites') as HTMLButtonElement;
const status = document.getElementById('allow-sites-status') as HTMLElement;

let revision = 0;
let isAsking = false;

/**
 * Shows either that the extension works or the request, and reveals the section.
 *
 * @param granted Whether the browser gives access to every required site.
 * @param declined Whether the user has just refused it.
 */
const render = (granted: boolean, declined = false): void => {
    grantedLine.hidden = !granted;
    requestPart.hidden = granted;
    status.textContent = declined ? chrome.i18n.getMessage('access_declined') : '';
    section.removeAttribute('data-pending');
};

/**
 * Reads the current access. The request is the safe answer when it cannot be
 * read: with access already given, pressing the button only confirms it.
 *
 * @returns Whether the browser gives access to every required site.
 */
const readAccess = async (): Promise<boolean> => {
    return chrome.permissions.contains({ origins: [...REQUIRED_URL_PATTERNS] }).catch(() => false);
};

/**
 * Follows access changed elsewhere: in the toolbar menu or in the settings.
 * The newest read wins, and a press has its own outcome.
 */
const refresh = async (): Promise<void> => {
    revision += 1;
    const current = revision;
    const granted = await readAccess();
    if (current === revision && !isAsking) {
        render(granted);
    }
};

/**
 * Asks for the sites. Must run within the user's gesture.
 */
const askForAccess = async (): Promise<void> => {
    if (isAsking) {
        return;
    }
    isAsking = true;
    status.textContent = '';
    try {
        await chrome.permissions.request({ origins: [...REQUIRED_URL_PATTERNS] });
    } catch {
        // The browser may have changed access before reporting an error.
    }
    const granted = await readAccess();
    revision += 1;
    isAsking = false;
    render(granted, !granted);
    if (granted) {
        // The pressed button is gone; the focus moves to what replaced it.
        grantedLine.focus();
    }
};

allowButton.addEventListener('click', () => {
    void askForAccess();
});
chrome.permissions.onAdded.addListener(() => {
    void refresh();
});
chrome.permissions.onRemoved.addListener(() => {
    void refresh();
});
// Access given for a day may have ended while the page was in the background.
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        void refresh();
    }
});
void refresh();
