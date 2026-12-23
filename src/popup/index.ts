/**
 * @file Popup: a row per Google button with its own switch and a list of where it is hidden, one switch
 * for all of them, and the optional access to Google Calendar and YouTube.
 *
 * The popup is revealed at once, when the settings and both accesses are known.
 */

import { getButtonReportUrl } from '../common/button-report';
import { ONBOARDING_PAGE_FILE } from '../common/constants';
import { createCalendarAccess } from '../common/optional-site-access';
import { enableTransitions, localizePage } from '../common/page-setup';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../common/settings';
import { connectSiteSwitch, ignorePressesWhileBusy, setBusy } from '../common/site-switch';
import { finishYouTubeAnnouncement } from '../common/youtube-access';
import { createYouTubeViewState } from '../common/youtube-view-state';

import { createChoiceWriter } from './choice-writer';
import {
    readCachedSettings,
    readLastChoice,
    writeCachedSettings,
    writeLastChoice,
} from './settings-cache';

import type { Settings } from '../common/settings';

/**
 * Finds a checkbox of the popup.
 *
 * @param elementId DOM id of the checkbox.
 *
 * @returns The checkbox.
 */
const getInput = (elementId: string): HTMLInputElement => {
    return document.getElementById(elementId) as HTMLInputElement;
};

/**
 * Switches of the buttons that need no access beyond the required sites.
 */
const SWITCHES = {
    hideUpgrade: getInput('hide-upgrade'),
    hideGemini: getInput('hide-gemini'),
    hideFileMoves: getInput('hide-file-moves'),
};

/**
 * What the common switch leaves behind when it is off.
 */
const NOTHING_HIDDEN: Settings = {
    hideUpgrade: false,
    hideGemini: false,
    hideFileMoves: false,
    hideAskYouTube: false,
};

const youTubeSwitch = getInput('hide-ask-youtube');

const calendarTick = getInput('calendar-access');

const commonSwitch = getInput('hide-all');

/**
 * Whether YouTube takes part in the common switch: it never asks for access.
 */
let hasYouTubeAccess = false;

/**
 * Reads the choice that the rows show.
 *
 * @returns Which buttons are hidden.
 */
const readChoice = (): Settings => {
    return {
        hideUpgrade: SWITCHES.hideUpgrade.checked,
        hideGemini: SWITCHES.hideGemini.checked,
        hideFileMoves: SWITCHES.hideFileMoves.checked,
        hideAskYouTube: youTubeSwitch.checked,
    };
};

/**
 * Draws every button in line with its switch. The common switch is on while
 * anything is hidden.
 */
const renderButtons = (): void => {
    for (const input of [...Object.values(SWITCHES), youTubeSwitch]) {
        input.closest('li')?.classList.toggle('is-hidden', input.checked);
    }
    commonSwitch.checked = Object.values(readChoice()).includes(true);
};

/**
 * Shows a choice for the buttons that need no optional access.
 *
 * @param settings Choice to show.
 */
const renderSettings = (settings: Settings): void => {
    SWITCHES.hideUpgrade.checked = settings.hideUpgrade;
    SWITCHES.hideGemini.checked = settings.hideGemini;
    SWITCHES.hideFileMoves.checked = settings.hideFileMoves;
    renderButtons();
};

/**
 * Keeps the saved settings for the next opening. Once a button is hidden
 * again, the choice from before the common switch was off no longer matters.
 *
 * @param settings Settings in the storage. A newer press may already be on its way there.
 */
const rememberSaved = (settings: Settings): void => {
    writeCachedSettings(settings);
    if ((['hideUpgrade', 'hideGemini', 'hideFileMoves'] as const).some((key) => {
        return settings[key] && SWITCHES[key].checked;
    })) {
        writeLastChoice(null);
    }
};

const persistChoices = createChoiceWriter({
    save: async (patch) => {
        rememberSaved(await saveSettings(patch));
    },
    load: () => loadSettings().catch(readCachedSettings),
    onRecovered: (settings) => {
        renderSettings(settings);
        writeCachedSettings(settings);
    },
});

/**
 * Lists the sites next to what is hidden there, in the words of the page's language.
 *
 * @param hasCalendar Whether the extension works in Google Calendar.
 */
const renderSites = (hasCalendar: boolean): void => {
    const list = new Intl.ListFormat(chrome.i18n.getMessage('locale_code'), { style: 'narrow', type: 'conjunction' });
    for (const element of document.querySelectorAll<HTMLElement>('[data-sites]')) {
        const { sites = '', optionalSite } = element.dataset;
        const names = sites.split(' ');
        if (hasCalendar && optionalSite) {
            names.push(optionalSite);
        }
        const parts = list.formatToParts(names.map((name) => chrome.i18n.getMessage(`popup_${name}`)));
        element.replaceChildren(...parts.map(({ type, value }) => {
            if (type === 'literal') {
                return value;
            }
            // Latin names keep their order in a list that runs from right to left.
            const site = document.createElement('bdi');
            site.textContent = value;
            return site;
        }));
    }
};

const calendar = connectSiteSwitch({
    input: calendarTick,
    status: document.getElementById('calendar-access-status') as HTMLElement,
    hinted: [calendarTick, calendarTick.closest('label') as HTMLElement],
    hintKey: 'onboarding_calendar_text',
}, createCalendarAccess, (state) => {
    renderSites(state.enabled);
});

const youTube = connectSiteSwitch({
    input: youTubeSwitch,
    status: document.getElementById('hide-ask-youtube-status') as HTMLElement,
    hinted: [youTubeSwitch],
    hintKey: 'youtube_explanation',
}, createYouTubeViewState, (state) => {
    hasYouTubeAccess = state.hasAccess === true;
    // Its press would be lost on the YouTube row until that change is over.
    setBusy(commonSwitch, state.pending);
    renderButtons();
    if (state.enabled && !state.pending && !state.feedback) {
        writeLastChoice(null);
    }
});

/**
 * Finds what the common switch hides when nothing is hidden: the same buttons
 * as before it was switched off, otherwise every button.
 *
 * @returns Choice to apply. Its YouTube part counts only with access.
 */
const getChoiceToHide = (): Settings => {
    const last = readLastChoice();
    if (last) {
        const choice = { ...last, hideAskYouTube: last.hideAskYouTube && hasYouTubeAccess };
        if (Object.values(choice).includes(true)) {
            return choice;
        }
    }
    return DEFAULT_SETTINGS;
};

/**
 * Shows every button, or hides them again.
 */
const toggleAll = (): void => {
    let next = NOTHING_HIDDEN;
    if (commonSwitch.checked) {
        next = getChoiceToHide();
    } else {
        // An earlier choice is still there when only a part of the last press has worked.
        writeLastChoice(readLastChoice() ?? readChoice());
    }

    renderSettings(next);
    const { hideAskYouTube, ...patch } = next;
    void persistChoices(patch);
    if (hasYouTubeAccess) {
        // Even when its row does not move: after a failure it may differ from the saved choice.
        void youTube.change(hideAskYouTube);
    }
};

/**
 * Synchronous part of startup: localized texts, cached choice and listeners.
 */
const initSync = (): void => {
    localizePage();
    document.getElementById('onboarding-link')?.setAttribute('href', chrome.runtime.getURL(ONBOARDING_PAGE_FILE));
    document.getElementById('report-link')?.setAttribute('href', getButtonReportUrl());

    renderSites(false);
    renderSettings(readCachedSettings() ?? DEFAULT_SETTINGS);

    for (const [settingKey, input] of Object.entries(SWITCHES)) {
        input.addEventListener('change', () => {
            renderButtons();
            void persistChoices({ [settingKey]: input.checked });
        });
    }
    ignorePressesWhileBusy(commonSwitch);
    commonSwitch.addEventListener('change', toggleAll);

    for (const arrow of document.querySelectorAll('[aria-controls]')) {
        const list = document.getElementById(arrow.getAttribute('aria-controls') as string) as HTMLElement;
        arrow.addEventListener('click', () => {
            list.hidden = !list.hidden;
            arrow.setAttribute('aria-expanded', String(!list.hidden));
        });
    }
};

/**
 * Applies the stored choice over the cached one once both accesses are known, then reveals the popup.
 */
const reveal = async (): Promise<void> => {
    const [settings] = await Promise.allSettled([loadSettings(), calendar.ready, youTube.ready]);
    if (settings.status === 'fulfilled') {
        renderSettings(settings.value);
        rememberSaved(settings.value);
    }
    document.body.classList.add('ready');
    enableTransitions();
};

initSync();
void reveal();
finishYouTubeAnnouncement().catch((error: unknown) => {
    console.debug('Could not finish the YouTube announcement:', error);
});
