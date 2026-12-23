/**
 * @file Onboarding page opened after installation and from the popup: shows what the extension hides,
 * offers Google Calendar and YouTube, and tells how to pin the extension where the browser leaves that to the user.
 *
 * All copy is static and localized synchronously; the page is not painted without it.
 * The two switches, the drawn Ask YouTube button and the pinning section
 * depend on the browser, so they stay hidden with their layout preserved until
 * their state is applied, and then follow changes made elsewhere (the popup,
 * the browser's extension settings, the toolbar).
 */

import { getButtonReportUrl } from '../common/button-report';
import { createCalendarAccess } from '../common/optional-site-access';
import { enableTransitions, localizePage } from '../common/page-setup';
import { connectSiteSwitch } from '../common/site-switch';
import { createYouTubeViewState } from '../common/youtube-view-state';

import type { SiteView, SiteViewState } from '../common/site-switch';

/**
 * Class of the entrance, during which the drawn buttons get cut one after another.
 */
const INTRO_CLASS = 'is-intro';

/**
 * Missing where the browser puts the button on the toolbar itself.
 */
const pinSection = document.getElementById('pin');
const pinHeading = document.getElementById('pin-heading') as HTMLElement;
const pinDone = document.getElementById('pin-done') as HTMLElement;
const pinHow = document.getElementById('pin-how') as HTMLElement;
const askYouTube = document.getElementById('ask-youtube') as HTMLElement;

/**
 * Connects one of the two settings, which are built alike.
 *
 * @param elementId DOM id of the switch.
 * @param hintKey Message key of the tooltip shown until access is granted.
 * @param createView Starts watching the site.
 * @param onState Updates the page beyond the row.
 *
 * @returns Handle of the site.
 */
const connectSetting = (
    elementId: string,
    hintKey: string,
    createView: (render: (state: SiteViewState) => void) => SiteView,
    onState?: (state: SiteViewState) => void,
): SiteView => {
    const input = document.getElementById(elementId) as HTMLInputElement;
    return connectSiteSwitch({
        input,
        status: document.getElementById(`${elementId}-status`) as HTMLElement,
        hinted: [input, ...input.labels ?? []],
        hintKey,
    }, createView, onState);
};

/**
 * Renders whether the extension icon is pinned to the toolbar and reveals the section.
 *
 * @param pinned Whether the action icon is on the toolbar.
 */
const renderPinned = (pinned: boolean): void => {
    pinHeading.hidden = pinned;
    pinHow.hidden = pinned;
    pinDone.hidden = !pinned;
    pinSection?.removeAttribute('data-pending');
};

/**
 * Reads the toolbar state. The instructions are the safe fallback when it
 * cannot be read: they are correct for an unpinned icon and harmless for a
 * pinned one.
 */
const refreshPinned = async (): Promise<void> => {
    if (!pinSection) {
        return;
    }
    try {
        const { isOnToolbar } = await chrome.action.getUserSettings();
        renderPinned(isOnToolbar);
    } catch {
        renderPinned(false);
    }
};

localizePage();
document.getElementById('report-link')?.setAttribute('href', getButtonReportUrl());

const calendar = connectSetting('calendar-access', 'onboarding_calendar_text', createCalendarAccess);
const youTube = connectSetting('hide-ask-youtube', 'youtube_explanation', createYouTubeViewState, (state) => {
    if (!askYouTube.hasAttribute('data-pending')) {
        // Only the first state joins the entrance; a later one cuts the button at once.
        document.body.classList.remove(INTRO_CLASS);
    }
    askYouTube.classList.toggle('is-hidden', state.enabled);
    askYouTube.removeAttribute('data-pending');
});
void Promise.allSettled([calendar.ready, youTube.ready, refreshPinned()]).then(enableTransitions);

// `onUserSettingsChanged` exists only in newer browsers (Chrome 130,
// Firefox 142); returning to the tab re-checks everywhere else.
chrome.action.onUserSettingsChanged?.addListener(() => {
    void refreshPinned();
});
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        void refreshPinned();
    }
});
