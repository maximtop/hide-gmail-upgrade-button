/**
 * @file Popup: a "Buttons to hide" row that opens a checkbox per button,
 * optional Google Calendar access and the one-time YouTube announcement.
 *
 * The popup reveals resolved controls without initialization transitions.
 * The YouTube row stays pending until access and preference are confirmed,
 * independently of the cache for the other hiding preferences.
 */

import { getButtonReportUrl } from '../common/button-report';
import { ONBOARDING_PAGE_FILE } from '../common/constants';
import { createCalendarAccess } from '../common/optional-site-access';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../common/settings';
import {
    finishYouTubeAnnouncement,
    openYouTubeAnnouncement,
    subscribeToYouTubeAnnouncementFinished,
} from '../common/youtube-access';
import { createYouTubeViewState } from '../common/youtube-view-state';

import { readCachedSettings, writeCachedSettings } from './settings-cache';

import type { SaveSettingsMessage } from '../common/messages';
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
     * Message key of the button name.
     */
    nameKey: string;

    /**
     * Message key of where the button appears.
     */
    scopeKey: string;
}

const ALL_TOGGLE_ID = 'hide-all';

let includeYouTube = false;

const YOUTUBE_TOGGLE_ID = 'hide-ask-youtube';

const CACHED_CHOICES = [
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
] as const;

const BUTTON_CHOICES: readonly ButtonChoice[] = [
    ...CACHED_CHOICES,
    {
        elementId: YOUTUBE_TOGGLE_ID,
        nameKey: 'popup_button_ask_youtube',
        scopeKey: 'popup_button_ask_youtube_scope',
    },
];

const MAIN_VIEW_ID = 'main-view';

const BUTTONS_VIEW_ID = 'buttons-view';

const BUTTONS_OPEN_ID = 'buttons-open';

const BUTTONS_OPEN_LABEL_ID = 'buttons-open-label';

const BUTTONS_COUNT_ID = 'buttons-count';

const BUTTONS_PREVIEW_ID = 'buttons-preview';

const BUTTONS_BACK_ID = 'buttons-back';

const BUTTONS_BACK_LABEL_ID = 'buttons-back-label';

const BUTTONS_TITLE_ID = 'buttons-title';

const BUTTONS_HINT_ID = 'buttons-hint';

const BUTTONS_CHOICES_ID = 'buttons-choices';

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

const calendarAccess = createCalendarAccess(renderCalendarAccess);

/**
 * Builds a checkbox row per button in the Buttons to hide view: the button
 * name labels the checkbox, and where it appears describes it.
 */
const renderChoices = (): void => {
    const group = document.getElementById(BUTTONS_CHOICES_ID);
    if (!group) {
        return;
    }
    for (const { elementId } of BUTTON_CHOICES) {
        const row = document.createElement('label');
        row.className = 'choice';
        const text = document.createElement('span');
        text.className = 'choice-text';
        const name = document.createElement('span');
        name.id = `${elementId}-label`;
        const scope = document.createElement('span');
        scope.className = 'muted choice-scope';
        scope.id = `${elementId}-scope`;
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.id = elementId;
        if (elementId === YOUTUBE_TOGGLE_ID) {
            row.setAttribute('data-pending', '');
            input.disabled = true;
        }
        input.setAttribute('aria-labelledby', name.id);
        input.setAttribute('aria-describedby', scope.id);
        text.append(name, scope);
        row.append(text, input);
        group.append(row);
    }
};

/**
 * Derives the master checkbox from authorized choices only. The count
 * always refers to the full list and excludes the master checkbox.
 */
const renderSelection = (): void => {
    const all = getToggle(ALL_TOGGLE_ID);
    if (all) {
        const available = includeYouTube ? BUTTON_CHOICES : CACHED_CHOICES;
        const selected = available.filter(({ elementId }) => getToggle(elementId)?.checked).length;
        all.checked = selected === available.length;
        all.indeterminate = selected > 0 && !all.checked;
    }
    const count = document.getElementById(BUTTONS_COUNT_ID);
    if (!count) {
        return;
    }
    const numbers = new Intl.NumberFormat(chrome.i18n.getMessage('locale_code'));
    const hidden = BUTTON_CHOICES.filter(({ elementId }) => getToggle(elementId)?.checked === true).length;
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
    for (const { elementId, settingKey } of CACHED_CHOICES) {
        const toggle = getToggle(elementId);
        if (toggle) {
            toggle.checked = settings[settingKey];
        }
    }
    renderSelection();
};

/**
 * Reconcile rejected edits with storage once all outstanding writes settle.
 * A later edit can overtake an asynchronous recovery read.
 */
let pendingWrites = 0;
let revision = 0;
let needsRefresh = false;

/**
 * Saves a single choice or the whole group through the background writer.
 *
 * @param patch Non-YouTube choices changed by this gesture.
 */
const persistChoices = async (patch: SaveSettingsMessage['patch']): Promise<void> => {
    revision += 1;
    pendingWrites += 1;
    try {
        writeCachedSettings(await saveSettings(patch));
    } catch {
        needsRefresh = true;
    } finally {
        pendingWrites -= 1;
    }
    if (pendingWrites === 0 && needsRefresh) {
        const beforeRead = revision;
        const saved = await loadSettings().catch(readCachedSettings);
        if (saved && beforeRead === revision) {
            needsRefresh = false;
            renderSettings(saved);
            writeCachedSettings(saved);
        }
    }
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
    localize(BUTTONS_OPEN_LABEL_ID, 'popup_buttons_label');
    localize(BUTTONS_TITLE_ID, 'popup_buttons_label');
    localize('hide-all-label', 'popup_hide_all');
    localize(BUTTONS_HINT_ID, 'popup_buttons_hint');
    localize(BUTTONS_BACK_LABEL_ID, 'popup_back');

    const names = BUTTON_CHOICES.map(({ nameKey }) => chrome.i18n.getMessage(nameKey));
    for (const { elementId, nameKey, scopeKey } of BUTTON_CHOICES) {
        localize(`${elementId}-label`, nameKey);
        localize(`${elementId}-scope`, scopeKey);
    }
    const preview = document.getElementById(BUTTONS_PREVIEW_ID);
    if (preview) {
        // A conjunction list has a visible separator in every locale; the
        // unit list joins names with nothing or a plain space in some.
        const locale = chrome.i18n.getMessage('locale_code');
        const list = new Intl.ListFormat(locale, { style: 'narrow', type: 'conjunction' });
        preview.textContent = list.format(names);
    }
};

/**
 * Connects the row and one-time announcement to the same confirmed YouTube state.
 *
 * @param openedAtMs Time this popup instance opened.
 */
const initYouTube = async (openedAtMs: number): Promise<void> => {
    const toggle = getToggle(YOUTUBE_TOGGLE_ID) as HTMLInputElement;
    const row = toggle.closest('label') as HTMLLabelElement;
    const scope = document.getElementById(`${YOUTUBE_TOGGLE_ID}-scope`) as HTMLElement;
    const detailStatus = document.getElementById(`${YOUTUBE_TOGGLE_ID}-status`) as HTMLElement;
    const detailRetry = document.getElementById(`${YOUTUBE_TOGGLE_ID}-retry`) as HTMLButtonElement;
    const announcement = document.getElementById('youtube-announcement') as HTMLElement;
    const enable = document.getElementById('youtube-announcement-enable') as HTMLButtonElement;
    const dismiss = document.getElementById('youtube-announcement-dismiss') as HTMLButtonElement;
    const announcementRetry = document.getElementById('youtube-announcement-retry') as HTMLButtonElement;
    const announcementStatus = document.getElementById('youtube-announcement-status') as HTMLElement;
    const count = document.getElementById(BUTTONS_COUNT_ID) as HTMLElement;
    const navigation = document.getElementById(BUTTONS_OPEN_ID) as HTMLButtonElement;
    let finished = false;

    const hideAnnouncement = (): void => {
        finished = true;
        if (!announcement.hidden) {
            announcement.hidden = true;
            if (!isButtonsViewOpen()) {
                navigation.focus();
            }
        }
    };

    subscribeToYouTubeAnnouncementFinished(hideAnnouncement);
    const opened = openYouTubeAnnouncement(openedAtMs).catch(() => false);

    localize('youtube-announcement-title', 'youtube_announcement_title');
    localize('youtube-announcement-badge', 'youtube_announcement_badge');
    localize('youtube-announcement-explanation', 'youtube_explanation');
    localize(enable.id, 'youtube_enable');
    localize(detailRetry.id, 'youtube_retry');
    localize(announcementRetry.id, 'youtube_retry');
    dismiss.setAttribute('aria-label', chrome.i18n.getMessage('youtube_announcement_dismiss'));

    const all = getToggle(ALL_TOGGLE_ID) as HTMLInputElement;
    const controls = createYouTubeViewState((state) => {
        const unresolved = state.enabled === undefined;
        toggle.checked = state.enabled === true;
        toggle.disabled = unresolved || state.pending;
        scope.textContent = chrome.i18n.getMessage(state.hasAccess
            ? 'popup_button_ask_youtube_scope'
            : 'popup_button_ask_youtube_permission');
        includeYouTube = state.hasAccess === true;
        all.disabled = unresolved || state.pending;
        const allScope = document.getElementById('hide-all-scope') as HTMLElement;
        allScope.textContent = [
            chrome.i18n.getMessage('popup_hide_all_scope'),
            ...(includeYouTube ? [] : [chrome.i18n.getMessage('popup_hide_all_no_youtube')]),
        ].join(' ');
        renderSelection();
        all.closest('label')?.toggleAttribute('data-pending', unresolved);
        row.toggleAttribute('data-pending', unresolved);
        count.toggleAttribute('data-pending', unresolved);

        enable.disabled = unresolved || state.pending || state.enabled === true;
        detailRetry.hidden = !state.retryAvailable;
        detailRetry.disabled = state.pending;
        announcementRetry.hidden = !state.retryAvailable;
        announcementRetry.disabled = state.pending;
        const message = state.feedback ? chrome.i18n.getMessage(state.feedback) : '';
        if (detailStatus.textContent !== message) {
            detailStatus.textContent = message;
        }
        if (announcementStatus.textContent !== message) {
            announcementStatus.textContent = message;
        }
    });

    const runAction = async (
        control: HTMLElement,
        action: () => Promise<void>,
        fallback: HTMLElement,
    ): Promise<void> => {
        const hadFocus = document.activeElement === control;
        await action();
        if (hadFocus && (document.activeElement === control || document.activeElement === document.body)) {
            const target = control.hidden ? fallback : control;
            if (!target.closest('[hidden]')) {
                target.focus();
            }
        }
    };

    all.addEventListener('change', () => {
        const next = all.checked;
        const patch: SaveSettingsMessage['patch'] = {};
        for (const { elementId, settingKey } of CACHED_CHOICES) {
            const choice = getToggle(elementId) as HTMLInputElement;
            choice.checked = next;
            patch[settingKey] = next;
        }
        renderSelection();
        void persistChoices(patch);
        if (includeYouTube && toggle.checked !== next) {
            void runAction(all, () => controls.setEnabled(next), all);
        }
    });

    toggle.addEventListener('change', () => {
        const next = toggle.checked;
        void runAction(toggle, () => controls.setEnabled(next), toggle);
    });
    enable.addEventListener('click', () => {
        void runAction(enable, () => controls.setEnabled(true), navigation);
    });
    detailRetry.addEventListener('click', () => {
        void runAction(detailRetry, controls.retry, toggle);
    });
    announcementRetry.addEventListener('click', () => {
        void runAction(announcementRetry, controls.retry, enable.disabled ? navigation : enable);
    });
    dismiss.addEventListener('click', () => {
        dismiss.disabled = true;
        void finishYouTubeAnnouncement().catch(() => false).then((ok) => {
            dismiss.disabled = false;
            if (ok) {
                hideAnnouncement();
            } else if (!finished) {
                announcementStatus.textContent = chrome.i18n.getMessage('youtube_access_failed');
                if (document.activeElement === document.body) {
                    dismiss.focus();
                }
            }
        });
    });

    if (await opened && !finished) {
        announcement.hidden = false;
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
    renderChoices();
    localizeButtons();
    localize('calendar-access-label', 'popup_calendar_access_label');
    localize('markup-note', 'popup_markup_note');
    localize('report-link', 'popup_report_link');
    document.getElementById('report-link')?.setAttribute('href', getButtonReportUrl());
    localize('onboarding-link', 'popup_onboarding_link');
    document.getElementById('onboarding-link')?.setAttribute('href', chrome.runtime.getURL(ONBOARDING_PAGE_FILE));

    renderSettings(readCachedSettings() ?? DEFAULT_SETTINGS);

    for (const { elementId, settingKey } of CACHED_CHOICES) {
        getToggle(elementId)?.addEventListener('change', (event) => {
            const { checked } = event.target as HTMLInputElement;
            renderSelection();
            void persistChoices({ [settingKey]: checked });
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
        const toggle = event.target as HTMLInputElement;
        toggle.disabled = true;
        void calendarAccess.change(toggle.checked);
    });
};

/**
 * Reconciles the rendered state with the authoritative storage and
 * refreshes the synchronous cache.
 *
 * @param openedAtMs Time this popup instance opened.
 */
const reconcile = async (openedAtMs: number): Promise<void> => {
    const [settingsResult] = await Promise.allSettled([
        loadSettings(),
        initYouTube(openedAtMs),
        calendarAccess.refresh(),
    ]);

    if (settingsResult.status === 'fulfilled') {
        renderSettings(settingsResult.value);
        writeCachedSettings(settingsResult.value);
    }
};

const openedAtMs = Date.now();
initSync();
reconcile(openedAtMs)
    .catch(() => {
        // Promise.allSettled itself cannot reject. If a non-standard runtime
        // does, keep asynchronous controls pending instead of guessing.
    })
    .finally(revealPopup);
