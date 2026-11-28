/**
 * @file Popup: a "Buttons to hide" row that opens a checkbox per button,
 * plus optional Google Calendar access.
 *
 * Rendering avoids visible initialization transitions: the popup stays hidden
 * while its one authoritative async snapshot is loaded, then reveals the
 * resolved controls without transitions. Animations are armed only after the
 * first visible frame. Each checkbox saves on its own as soon as it changes;
 * open supported tabs pick setting changes up live via storage subscription.
 */

import { getButtonReportUrl } from '../common/button-report';
import { changeCalendarAccess, readCalendarAccess, subscribeToCalendarAccess } from '../common/calendar-access';
import { ONBOARDING_PAGE_FILE } from '../common/constants';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../common/settings';

import { readCachedSettings, writeCachedSettings } from './settings-cache';

import type { Settings } from '../common/settings';

/**
 * Sets the localized text of an element.
 *
 * @param elementId DOM id of the element.
 * @param messageKey Key in `_locales` messages.
 */
const localize = (elementId: string, messageKey: string): void => {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = chrome.i18n.getMessage(messageKey);
    }
};

/**
 * Returns the checkbox controlling a settings field.
 *
 * @param elementId DOM id of the checkbox.
 *
 * @returns The checkbox, or null when missing.
 */
const getToggle = (elementId: string): HTMLInputElement | null => {
    const element = document.getElementById(elementId);
    return element instanceof HTMLInputElement ? element : null;
};

/**
 * A hideable button as listed in the popup.
 */
interface ButtonChoice {
    /**
     * DOM id of its checkbox; the label and scope ids derive from it.
     */
    elementId: string;

    /**
     * Settings field the checkbox controls.
     */
    settingKey: keyof Settings;

    /**
     * Message key of the button name.
     */
    nameKey: string;

    /**
     * Message key of where the button appears.
     */
    scopeKey: string;
}

const BUTTON_CHOICES: readonly ButtonChoice[] = [
    {
        elementId: 'hide-upgrade',
        settingKey: 'hideUpgrade',
        nameKey: 'popup_button_upgrade',
        scopeKey: 'popup_button_upgrade_scope',
    },
    {
        elementId: 'hide-gemini',
        settingKey: 'hideGemini',
        nameKey: 'popup_button_gemini',
        scopeKey: 'popup_button_gemini_scope',
    },
    {
        elementId: 'hide-file-moves',
        settingKey: 'hideFileMoves',
        nameKey: 'popup_button_file_moves',
        scopeKey: 'popup_button_file_moves_scope',
    },
];

const MAIN_VIEW_ID = 'main-view';

const BUTTONS_VIEW_ID = 'buttons-view';

const BUTTONS_OPEN_ID = 'buttons-open';

const BUTTONS_BACK_ID = 'buttons-back';

let currentSettings: Settings = DEFAULT_SETTINGS;

const CALENDAR_ACCESS_TOGGLE_ID = 'calendar-access';

const CALENDAR_ACCESS_ROW_ID = 'calendar-access-row';

/**
 * Reveals the fully resolved popup without transitions, then arms animations
 * after one complete visible frame so no control can animate from its markup
 * default to its authoritative initial state.
 */
const revealPopup = (): void => {
    document.body.classList.add('ready');
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            document.body.classList.add('interactive');
        });
    });
};

/**
 * Renders the authoritative Calendar permission state and reveals its row.
 *
 * @param enabled Whether Calendar access is granted.
 */
const renderCalendarAccess = (enabled: boolean): void => {
    const toggle = getToggle(CALENDAR_ACCESS_TOGGLE_ID);
    const row = document.getElementById(CALENDAR_ACCESS_ROW_ID);
    if (!toggle || !row) {
        return;
    }

    toggle.checked = enabled;
    toggle.disabled = false;
    row.removeAttribute('data-pending');
};

/**
 * Requests or removes Calendar host access after a direct checkbox gesture,
 * then re-renders from the browser's authoritative permission state.
 *
 * @param toggle Calendar permission checkbox.
 */
const updateCalendarAccess = async (toggle: HTMLInputElement): Promise<void> => {
    const requestedEnabled = toggle.checked;
    toggle.toggleAttribute('disabled', true);
    renderCalendarAccess(await changeCalendarAccess(requestedEnabled));
};

/**
 * Renders the "N of 3 hidden" count of the Buttons to hide row.
 *
 * @param settings Settings to count.
 */
const renderHiddenCount = (settings: Settings): void => {
    const count = document.getElementById('buttons-count');
    if (!count) {
        return;
    }
    const numbers = new Intl.NumberFormat(chrome.i18n.getMessage('locale_code'));
    const hidden = BUTTON_CHOICES.filter(({ settingKey }) => settings[settingKey]).length;
    count.textContent = chrome.i18n.getMessage('popup_buttons_count', [
        numbers.format(hidden),
        numbers.format(BUTTON_CHOICES.length),
    ]);
};

/**
 * Applies a settings object to the checkboxes and the hidden count.
 *
 * @param settings Settings to render.
 */
const renderSettings = (settings: Settings): void => {
    currentSettings = settings;
    for (const { elementId, settingKey } of BUTTON_CHOICES) {
        const toggle = getToggle(elementId);
        if (toggle) {
            toggle.checked = settings[settingKey];
        }
    }
    renderHiddenCount(settings);
};

/**
 * Saves one checkbox on its own and counts it right away; saves queue up in
 * {@link saveSettings}, so quick edits of several checkboxes all persist.
 *
 * @param settingKey Field the checkbox controls.
 * @param checked Whether the button is now hidden.
 */
const saveChoice = (settingKey: keyof Settings, checked: boolean): void => {
    currentSettings = { ...currentSettings, [settingKey]: checked };
    renderHiddenCount(currentSettings);
    void saveSettings({ [settingKey]: checked }).then(writeCachedSettings);
};

/**
 * Switches between the main view and the Buttons to hide view, moving focus
 * into the opened view's entry point.
 *
 * @param showButtons Whether to show the Buttons to hide view.
 */
const showButtonsView = (showButtons: boolean): void => {
    document.getElementById(MAIN_VIEW_ID)?.toggleAttribute('hidden', showButtons);
    document.getElementById(BUTTONS_VIEW_ID)?.toggleAttribute('hidden', !showButtons);
    document.getElementById(showButtons ? BUTTONS_BACK_ID : BUTTONS_OPEN_ID)?.focus();
};

/**
 * Checks whether the Buttons to hide view is open.
 *
 * @returns Whether the view is shown.
 */
const isButtonsViewOpen = (): boolean => {
    return document.getElementById(BUTTONS_VIEW_ID)?.hasAttribute('hidden') === false;
};

/**
 * Localizes the Buttons to hide row and view: the row previews every button
 * name as a localized list.
 */
const localizeButtons = (): void => {
    localize('buttons-open-label', 'popup_buttons_label');
    localize('buttons-title', 'popup_buttons_label');
    localize('buttons-hint', 'popup_buttons_hint');
    localize('buttons-back-label', 'popup_back');

    const names = BUTTON_CHOICES.map(({ nameKey }) => chrome.i18n.getMessage(nameKey));
    for (const { elementId, nameKey, scopeKey } of BUTTON_CHOICES) {
        localize(`${elementId}-label`, nameKey);
        localize(`${elementId}-scope`, scopeKey);
    }
    const preview = document.getElementById('buttons-preview');
    if (preview) {
        const list = new Intl.ListFormat(chrome.i18n.getMessage('locale_code'), { style: 'short', type: 'unit' });
        preview.textContent = list.format(names);
    }
};

/**
 * Synchronous part of startup: localized texts, cached state and listeners.
 * The popup remains hidden until asynchronous authoritative state resolves.
 */
const initSync = (): void => {
    document.documentElement.lang = chrome.i18n.getMessage('locale_code');
    document.documentElement.dir = chrome.i18n.getMessage('locale_dir');
    document.title = chrome.i18n.getMessage('popup_title');
    localize('title', 'popup_title');
    localizeButtons();
    localize('calendar-access-label', 'popup_calendar_access_label');
    localize('markup-note', 'popup_markup_note');
    localize('report-link', 'popup_report_link');
    document.getElementById('report-link')?.setAttribute('href', getButtonReportUrl());
    localize('onboarding-link', 'popup_onboarding_link');
    document.getElementById('onboarding-link')?.setAttribute('href', chrome.runtime.getURL(ONBOARDING_PAGE_FILE));

    renderSettings(readCachedSettings() ?? DEFAULT_SETTINGS);

    for (const { elementId, settingKey } of BUTTON_CHOICES) {
        getToggle(elementId)?.addEventListener('change', (event) => {
            saveChoice(settingKey, (event.target as HTMLInputElement).checked);
        });
    }

    document.getElementById(BUTTONS_OPEN_ID)?.addEventListener('click', () => {
        showButtonsView(true);
    });
    document.getElementById(BUTTONS_BACK_ID)?.addEventListener('click', () => {
        showButtonsView(false);
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && isButtonsViewOpen()) {
            // Escape steps back to the main view rather than closing the popup.
            event.preventDefault();
            showButtonsView(false);
        }
    });

    getToggle(CALENDAR_ACCESS_TOGGLE_ID)?.addEventListener('change', (event) => {
        void updateCalendarAccess(event.target as HTMLInputElement);
    });

    // Access may also change on the onboarding page while the popup is open.
    subscribeToCalendarAccess(renderCalendarAccess);
};

/**
 * Reconciles the rendered state with the authoritative storage and
 * refreshes the synchronous cache.
 */
const reconcile = async (): Promise<void> => {
    const [settingsResult, calendarAccessResult] = await Promise.allSettled([
        loadSettings(),
        readCalendarAccess(),
    ]);

    if (settingsResult.status === 'fulfilled') {
        renderSettings(settingsResult.value);
        writeCachedSettings(settingsResult.value);
    }

    if (calendarAccessResult.status === 'fulfilled') {
        renderCalendarAccess(calendarAccessResult.value);
    }
};

initSync();
reconcile()
    .catch(() => {
        // Promise.allSettled itself cannot reject. If a non-standard runtime
        // does, keep asynchronous controls pending instead of guessing.
    })
    .finally(revealPopup);
