/**
 * @file Popup behavior tests: the Buttons to hide view with a checkbox per
 * button, and optional Google Calendar access.
 *
 * @vitest-environment happy-dom
 */

import fs from 'node:fs';
import path from 'node:path';

import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { CALENDAR_URL_PATTERN, MESSAGE_TYPE, YOUTUBE_URL_PATTERN } from '../../../src/common/constants';

import { deferred } from './deferred';

import type { Settings } from '../../../src/common/settings';

type PermissionsListener = (permissions: chrome.permissions.Permissions) => void;

const containsMock = vi.fn();
const containsYouTubeMock = vi.fn();
const runtimeOnMessage = vi.fn();
const storageOnChanged = vi.fn();
const POPUP_HTML = fs.readFileSync(path.join(import.meta.dirname, '../../../src/popup/index.html'), 'utf-8');
const requestMock = vi.fn();
const removeMock = vi.fn();
const storageGetMock = vi.fn();
const sendMessageMock = vi.fn();
const readPreferenceFailureMock = vi.fn();
let addedListeners: PermissionsListener[] = [];
let removedListeners: PermissionsListener[] = [];
let animationFrameCallbacks: FrameRequestCallback[] = [];
let messages: Record<string, string> = {};

const BASE_MESSAGES: Record<string, string> = {
    locale_code: 'en',
    locale_dir: 'ltr',
    popup_gmail: 'Gmail',
    popup_drive: 'Drive',
    popup_docs: 'Docs',
    popup_sheets: 'Sheets',
    popup_calendar: 'Calendar',
    popup_slides: 'Slides',
    popup_calendar_with_access: 'Calendar (with access)',
    popup_details: 'Details',
    popup_collapse: 'Collapse',
    popup_button_upgrade: 'Upgrade',
    popup_button_gemini: 'Gemini',
    popup_button_file_moves: 'Suggest file moves',
    popup_button_ask_youtube: 'Ask YouTube',
};

/**
 * Stand-in for `chrome.i18n.getMessage`: known catalog entries, otherwise
 * the key, with substitutions appended in parentheses.
 *
 * @param key Message key.
 * @param substitutions Placeholder values.
 *
 * @returns The message.
 */
const getMessage = (key: string, substitutions?: string | string[]): string => {
    if (substitutions !== undefined) {
        return `${key}(${[substitutions].flat().join(',')})`;
    }
    return messages[key] ?? key;
};

const ALL_ENABLED: Settings = {
    hideUpgrade: true,
    hideGemini: true,
    hideFileMoves: true,
    hideAskYouTube: true,
};

const CHECKBOX_IDS = ['hide-upgrade', 'hide-gemini', 'hide-file-moves'] as const;

const checkbox = (id: string): HTMLInputElement => {
    return document.getElementById(id) as HTMLInputElement;
};

const toggleCheckbox = (id: string, checked: boolean): void => {
    const input = checkbox(id);
    input.checked = checked;
    input.dispatchEvent(new Event('change', { bubbles: true }));
};

const flushAnimationFrame = (): void => {
    const callbacks = animationFrameCallbacks;
    animationFrameCallbacks = [];
    for (const callback of callbacks) {
        callback(performance.now());
    }
};

const renderPopupFixture = (): void => {
    document.body.className = '';
    const parsed = new DOMParser().parseFromString(POPUP_HTML, 'text/html');
    document.body.innerHTML = parsed.body.innerHTML;
};

const loadPopup = async (): Promise<void> => {
    await import('../../../src/popup');
    await vi.waitFor(() => {
        expect(document.getElementById('calendar-access-row')?.hasAttribute('data-pending')).toBe(false);
        expect(document.body.classList.contains('ready')).toBe(true);
    });
};

describe('popup Calendar access', () => {
    beforeEach(() => {
        vi.resetModules();
        localStorage.clear();
        messages = { ...BASE_MESSAGES };
        renderPopupFixture();
        animationFrameCallbacks = [];
        vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback): number => {
            animationFrameCallbacks.push(callback);
            return animationFrameCallbacks.length;
        });

        containsMock.mockReset().mockResolvedValue(false);
        containsYouTubeMock.mockReset().mockResolvedValue(false);
        runtimeOnMessage.mockReset();
        storageOnChanged.mockReset();
        requestMock.mockReset().mockResolvedValue(false);
        removeMock.mockReset().mockResolvedValue(false);
        storageGetMock.mockReset().mockResolvedValue({});
        readPreferenceFailureMock.mockReset().mockResolvedValue({ ok: true, failure: null });
        sendMessageMock.mockReset().mockImplementation(async ({
            type,
            patch,
        }: { type: string; patch: Partial<Settings> }) => {
            if (type === MESSAGE_TYPE.OPEN_YOUTUBE_ANNOUNCEMENT) {
                return false;
            }
            return { ok: true, settings: { ...ALL_ENABLED, ...patch } };
        });
        addedListeners = [];
        removedListeners = [];

        vi.stubGlobal('chrome', {
            i18n: { getMessage },
            runtime: {
                id: 'test-id',
                getURL: (file: string) => `chrome-extension://test-id/${file}`,
                getManifest: () => ({ version: '2.3.4' }),
                sendMessage: (message: { type: string }) => {
                    return message.type === MESSAGE_TYPE.READ_YOUTUBE_PREFERENCE_FAILURE
                        ? readPreferenceFailureMock()
                        : sendMessageMock(message);
                },
                onMessage: { addListener: runtimeOnMessage, removeListener: vi.fn() },
            },
            permissions: {
                contains: (permissions: chrome.permissions.Permissions) => {
                    return permissions.origins?.includes(YOUTUBE_URL_PATTERN)
                        ? containsYouTubeMock(permissions)
                        : containsMock(permissions);
                },
                request: requestMock,
                remove: removeMock,
                onAdded: { addListener: (listener: PermissionsListener) => addedListeners.push(listener) },
                onRemoved: { addListener: (listener: PermissionsListener) => removedListeners.push(listener) },
            },
            storage: {
                local: {
                    get: storageGetMock,
                },
                onChanged: {
                    addListener: storageOnChanged,
                    removeListener: vi.fn(),
                },
            },
        });
    });

    describe('Buttons to hide', () => {
        it('hides all three buttons when nothing is cached or stored', async () => {
            await loadPopup();

            for (const id of CHECKBOX_IDS) {
                expect(checkbox(id).checked).toBe(true);
            }
            expect(document.getElementById('buttons-count')?.textContent).toBe('popup_buttons_count(3,4)');
        });

        it('changes authorized choices together and allows exceptions without requesting access', async () => {
            await loadPopup();
            const all = checkbox('hide-all');
            expect(all.disabled).toBe(false);
            expect(all.checked).toBe(true);
            expect(document.getElementById('hide-all-scope')?.textContent).toBe('popup_hide_all_scope');
            all.click();
            expect(sendMessageMock).toHaveBeenCalledWith({
                type: MESSAGE_TYPE.SAVE_SETTINGS,
                patch: { hideUpgrade: false, hideGemini: false, hideFileMoves: false },
            });
            expect(document.getElementById('buttons-count')?.textContent).toBe('popup_buttons_count(0,4)');
            toggleCheckbox('hide-gemini', true);
            expect(all.indeterminate).toBe(true);
            all.click();
            expect(all.indeterminate).toBe(false);
            expect(CHECKBOX_IDS.every((id) => checkbox(id).checked)).toBe(true);
            expect(checkbox('hide-ask-youtube').checked).toBe(false);
            expect(requestMock).not.toHaveBeenCalled();
            expect(removeMock).not.toHaveBeenCalled();
            expect(sendMessageMock).not.toHaveBeenCalledWith({ type: MESSAGE_TYPE.REQUEST_YOUTUBE_ENABLE });
        });

        it('includes previously authorized YouTube through its own writer and restores all four', async () => {
            containsYouTubeMock.mockResolvedValue(true);
            const settings = { ...ALL_ENABLED };
            storageGetMock.mockResolvedValue({ settings });
            await loadPopup();
            sendMessageMock.mockImplementation(async ({ type, enabled, patch }) => {
                if (type === MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE) {
                    settings.hideAskYouTube = enabled;
                    return 'applied';
                }
                Object.assign(settings, patch);
                return { ok: true, settings };
            });
            const all = checkbox('hide-all');
            for (const next of [false, true]) {
                all.click();
                expect(all.disabled).toBe(true);
                expect(all.indeterminate).toBe(false);
                expect(all.checked).toBe(next);
                await vi.waitFor(() => expect(all.disabled).toBe(false));
                expect(all.checked).toBe(next);
                expect(all.indeterminate).toBe(false);
                expect(checkbox('hide-ask-youtube').checked).toBe(next);
                expect(Object.values(settings).every((value) => value === next)).toBe(true);
            }
            expect(requestMock).not.toHaveBeenCalled();
            expect(removeMock).not.toHaveBeenCalled();
        });

        it('preserves the group target until YouTube fails, then reflects the confirmed split', async () => {
            containsYouTubeMock.mockResolvedValue(true);
            const settings = { ...ALL_ENABLED };
            storageGetMock.mockResolvedValue({ settings });
            const pending = deferred<string>();
            await loadPopup();
            sendMessageMock.mockImplementation(async ({ type, patch }) => {
                if (type === MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE) {
                    return pending.promise;
                }
                Object.assign(settings, patch);
                return { ok: true, settings };
            });
            const all = checkbox('hide-all');
            all.click();
            expect(all.checked).toBe(false);
            expect(all.indeterminate).toBe(false);
            expect(all.disabled).toBe(true);
            expect(checkbox('hide-ask-youtube').checked).toBe(true);
            checkbox('hide-gemini').click();
            expect(all.indeterminate).toBe(true);
            checkbox('hide-gemini').click();
            expect(all.indeterminate).toBe(false);
            pending.resolve('failed');
            await vi.waitFor(() => expect(all.disabled).toBe(false));
            expect(all.indeterminate).toBe(true);
            expect(checkbox('hide-ask-youtube').checked).toBe(true);
            expect(requestMock).not.toHaveBeenCalled();
        });

        it('restores the confirmed choices when a bulk save fails', async () => {
            await loadPopup();
            sendMessageMock.mockResolvedValue({ ok: false });
            checkbox('hide-all').click();
            await vi.waitFor(() => expect(checkbox('hide-all').checked).toBe(true));
            expect(CHECKBOX_IDS.every((id) => checkbox(id).checked)).toBe(true);
        });

        it('previews every button name as a localized list on the main row', async () => {
            await loadPopup();

            expect(document.getElementById('buttons-open-label')?.textContent).toBe('popup_buttons_label');
            expect(document.getElementById('buttons-preview')?.textContent)
                .toBe('Upgrade, Gemini, Suggest file moves, Ask YouTube');
            expect(document.getElementById('hide-file-moves-label')?.textContent).toBe('Suggest file moves');
            expect(document.getElementById('hide-file-moves-scope')?.textContent)
                .toBe('popup_button_file_moves_scope');
        });

        it('builds one checkbox per button, named by the button and described by where it appears', async () => {
            await loadPopup();

            const rows = Array.from(document.querySelectorAll<HTMLInputElement>('#buttons-choices input'));
            const described = rows.map((input) => {
                const name = document.getElementById(input.getAttribute('aria-labelledby') ?? '');
                return {
                    id: input.id,
                    type: input.type,
                    name: name?.textContent,
                    nameInRow: input.closest('label')?.contains(name ?? null),
                    description: document.getElementById(input.getAttribute('aria-describedby') ?? '')?.textContent,
                };
            });
            expect(described).toEqual([
                ['hide-upgrade', 'Upgrade', 'Gmail, Drive, Docs, Sheets, Slides, Calendar (with access)'],
                ['hide-gemini', 'Gemini', 'Gmail, Drive, Docs, Sheets, Slides'],
                ['hide-file-moves', 'Suggest file moves', 'popup_button_file_moves_scope'],
                ['hide-ask-youtube', 'Ask YouTube', 'popup_button_ask_youtube_permission'],
            ].map(([id, name, description]) => ({
                id,
                type: 'checkbox',
                name,
                nameInRow: true,
                description,
            })));
        });

        it.each([
            ['hide-gemini', ['Gmail', 'Drive', 'Docs', 'Sheets', 'Slides'], 'popup_gemini_header'],
            ['hide-upgrade', ['Gmail', 'Drive', 'Docs', 'Sheets', 'Slides', 'Calendar'], 'popup_upgrade_calendar'],
        ] as const)('expands %s without changing the selection or requesting access', async (id, sites, last) => {
            await loadPopup();
            document.getElementById('buttons-open')?.click();
            sendMessageMock.mockClear();
            const buttons = document.querySelectorAll<HTMLButtonElement>('#buttons-choices button');
            expect(buttons).toHaveLength(2);
            const button = document.getElementById(`${id}-more`) as HTMLButtonElement;
            const panel = document.getElementById(button.getAttribute('aria-controls') ?? '') as HTMLElement;
            expect(panel.hidden).toBe(true);
            expect(button.getAttribute('aria-expanded')).toBe('false');
            expect(button.textContent).toBe('Details');
            button.focus();
            button.click();
            expect(document.activeElement).toBe(button);
            expect(panel.hidden).toBe(false);
            expect(button.getAttribute('aria-expanded')).toBe('true');
            expect(button.textContent).toBe('Collapse');
            expect(Array.from(panel.querySelectorAll('dt'), (term) => term.textContent)).toEqual(sites);
            expect(panel.querySelector('dd:last-child')?.textContent).toBe(last);
            panel.querySelector('dd')?.click();
            expect(checkbox(id).checked).toBe(true);
            expect(checkbox('hide-all').checked).toBe(true);
            expect(sendMessageMock).not.toHaveBeenCalled();
            expect(requestMock).not.toHaveBeenCalled();

            document.getElementById(`${id}-label`)?.click();
            expect(checkbox(id).checked).toBe(false);
            expect(checkbox('hide-all').indeterminate).toBe(true);
            expect(panel.hidden).toBe(false);
            button.click();
            expect(panel.hidden).toBe(true);
            expect(button.getAttribute('aria-expanded')).toBe('false');
            expect(checkbox(id).checked).toBe(false);
        });

        it('separates the previewed names in a locale whose unit list would join them', async () => {
            messages = { ...messages, locale_code: 'zh-CN' };

            await loadPopup();

            expect(document.getElementById('buttons-preview')?.textContent)
                .toBe('Upgrade、Gemini、Suggest file moves、Ask YouTube');
        });

        it('renders the authoritative stored settings once loaded, overriding the cache', async () => {
            localStorage.setItem('settings-cache', JSON.stringify(ALL_ENABLED));
            storageGetMock.mockResolvedValue({
                settings: { ...ALL_ENABLED, hideUpgrade: false, hideFileMoves: false },
            });

            await loadPopup();

            expect(checkbox('hide-upgrade').checked).toBe(false);
            expect(checkbox('hide-gemini').checked).toBe(true);
            expect(checkbox('hide-file-moves').checked).toBe(false);
            expect(document.getElementById('buttons-count')?.textContent).toBe('popup_buttons_count(1,4)');
        });

        it('starts file moves from the Gemini choice saved before it existed', async () => {
            storageGetMock.mockResolvedValue({ settings: { hideUpgrade: true, hideGemini: false } });

            await loadPopup();

            expect(checkbox('hide-upgrade').checked).toBe(true);
            expect(checkbox('hide-gemini').checked).toBe(false);
            expect(checkbox('hide-file-moves').checked).toBe(false);
        });

        it.each([
            { id: 'hide-upgrade', settingKey: 'hideUpgrade' },
            { id: 'hide-gemini', settingKey: 'hideGemini' },
            { id: 'hide-file-moves', settingKey: 'hideFileMoves' },
        ])('sends only the $id choice to the settings writer', async ({ id, settingKey }) => {
            await loadPopup();

            toggleCheckbox(id, false);

            await vi.waitFor(() => {
                expect(sendMessageMock).toHaveBeenCalledWith({
                    type: MESSAGE_TYPE.SAVE_SETTINGS,
                    patch: { [settingKey]: false },
                });
            });
        });

        it('counts a change right away, before storage answers', async () => {
            await loadPopup();
            sendMessageMock.mockReturnValue(new Promise(() => {}));

            toggleCheckbox('hide-file-moves', false);

            expect(document.getElementById('buttons-count')?.textContent).toBe('popup_buttons_count(2,4)');
        });

        it('keeps every change of quick successive edits and shows them on reopening', async () => {
            let settings = { ...ALL_ENABLED, hideAskYouTube: false };
            storageGetMock.mockResolvedValue({ settings });
            sendMessageMock.mockImplementation(async ({ type, patch }: { type: string; patch: Partial<Settings> }) => {
                if (type === MESSAGE_TYPE.OPEN_YOUTUBE_ANNOUNCEMENT) {
                    return false;
                }
                settings = { ...settings, ...patch };
                return { ok: true, settings };
            });
            await loadPopup();

            toggleCheckbox('hide-upgrade', false);
            toggleCheckbox('hide-file-moves', false);
            toggleCheckbox('hide-upgrade', true);
            toggleCheckbox('hide-gemini', false);

            const expected = {

                ...ALL_ENABLED,
                hideGemini: false,
                hideFileMoves: false,
                hideAskYouTube: false,
            };
            await vi.waitFor(() => {
                expect(JSON.parse(localStorage.getItem('settings-cache') ?? '{}')).toEqual(expected);
            });

            // Reopen: the cache renders before storage answers.
            vi.resetModules();
            renderPopupFixture();
            storageGetMock.mockReturnValue(new Promise(() => {}));
            await import('../../../src/popup');

            expect(checkbox('hide-upgrade').checked).toBe(true);
            expect(checkbox('hide-gemini').checked).toBe(false);
            expect(checkbox('hide-file-moves').checked).toBe(false);
            expect(document.getElementById('buttons-count')?.textContent).toBe('popup_buttons_count(1,4)');
        });

        it('does not touch Calendar access when a button changes', async () => {
            await loadPopup();

            toggleCheckbox('hide-upgrade', false);

            await vi.waitFor(() => {
                expect(sendMessageMock).toHaveBeenCalled();
            });
            expect(requestMock).not.toHaveBeenCalled();
            expect(removeMock).not.toHaveBeenCalled();
        });

        it('opens the list from the main row and moves focus to Back', async () => {
            await loadPopup();
            expect(document.getElementById('buttons-view')?.hidden).toBe(true);

            document.getElementById('buttons-open')?.click();

            expect(document.getElementById('buttons-view')?.hidden).toBe(false);
            expect(document.getElementById('main-view')?.hidden).toBe(true);
            expect(document.activeElement?.id).toBe('buttons-back');
        });

        it('returns to the main view with Back and restores focus to the row', async () => {
            await loadPopup();
            document.getElementById('buttons-open')?.click();

            document.getElementById('buttons-back')?.click();

            expect(document.getElementById('main-view')?.hidden).toBe(false);
            expect(document.getElementById('buttons-view')?.hidden).toBe(true);
            expect(document.activeElement?.id).toBe('buttons-open');
        });

        it('returns to the main view with Escape without letting it close the popup', async () => {
            await loadPopup();
            document.getElementById('buttons-open')?.click();
            checkbox('hide-gemini').focus();

            const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
            document.activeElement?.dispatchEvent(escape);

            expect(escape.defaultPrevented).toBe(true);
            expect(document.getElementById('main-view')?.hidden).toBe(false);
            expect(document.activeElement?.id).toBe('buttons-open');
        });

        it('leaves Escape alone on the main view', async () => {
            await loadPopup();

            const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
            document.dispatchEvent(escape);

            expect(escape.defaultPrevented).toBe(false);
        });

        it('applies the catalog language and text direction', async () => {
            messages = { ...messages, locale_code: 'he', locale_dir: 'rtl' };

            await loadPopup();

            expect(document.documentElement.lang).toBe('he');
            expect(document.documentElement.dir).toBe('rtl');
        });
    });

    describe('Ask YouTube', () => {
        const element = (id: string): HTMLElement => {
            return document.getElementById(id) as HTMLElement;
        };

        const expectReady = async (): Promise<void> => {
            await vi.waitFor(() => {
                expect(checkbox('hide-ask-youtube').disabled).toBe(false);
            });
        };

        it('leaves cached YouTube on hidden and non-interactive until it confirms the grant', async () => {
            localStorage.setItem('settings-cache', JSON.stringify(ALL_ENABLED));
            const access = deferred<boolean>();
            containsYouTubeMock.mockReturnValue(access.promise);

            await loadPopup();
            const toggle = checkbox('hide-ask-youtube');
            const row = toggle.closest('label');
            expect(row?.hasAttribute('data-pending')).toBe(true);
            expect(toggle.checked).toBe(false);
            expect(toggle.disabled).toBe(true);
            expect(element('buttons-count').hasAttribute('data-pending')).toBe(true);

            const master = checkbox('hide-all');
            expect(master.disabled).toBe(true);
            expect(master.closest('label')?.hasAttribute('data-pending')).toBe(true);
            access.resolve(true);
            await expectReady();
            expect(master.disabled).toBe(false);
            expect(master.checked).toBe(true);
            expect(master.closest('label')?.hasAttribute('data-pending')).toBe(false);
            expect(row?.hasAttribute('data-pending')).toBe(false);
            expect(toggle.checked).toBe(true);
            expect(element('buttons-count').textContent).toBe('popup_buttons_count(4,4)');
            expect(element('buttons-count').hasAttribute('data-pending')).toBe(false);
        });

        it('keeps an open instance stable until dismissed or enabled', async () => {
            const announcement = deferred<boolean>();
            const start = vi.spyOn(Date, 'now').mockReturnValue(10_000);
            sendMessageMock.mockImplementation(async ({ type }) => {
                if (type === MESSAGE_TYPE.OPEN_YOUTUBE_ANNOUNCEMENT) {
                    return announcement.promise;
                }
                if (type === MESSAGE_TYPE.FINISH_YOUTUBE_ANNOUNCEMENT) {
                    return { ok: true };
                }
                return null;
            });
            await import('../../../src/popup');
            expect(sendMessageMock).toHaveBeenCalledWith({
                type: MESSAGE_TYPE.OPEN_YOUTUBE_ANNOUNCEMENT,
                openedAtMs: 10_000,
            });
            start.mockReturnValue(45_000);
            announcement.resolve(true);
            try {
                await vi.waitFor(() => {
                    expect(element('youtube-announcement').hidden).toBe(false);
                });
                element('buttons-open').click();
                element('buttons-back').click();
                expect(element('youtube-announcement').hidden).toBe(false);
                const openings = sendMessageMock.mock.calls.filter(
                    ([{ type }]) => type === MESSAGE_TYPE.OPEN_YOUTUBE_ANNOUNCEMENT,
                );
                expect(openings).toHaveLength(1);
                expect(element('youtube-announcement-dismiss').getAttribute('aria-label'))
                    .toBe('youtube_announcement_dismiss');
                element('youtube-announcement-dismiss').focus();
                element('youtube-announcement-dismiss').click();
                await vi.waitFor(() => {
                    expect(element('youtube-announcement').hidden).toBe(true);
                    expect(document.activeElement).toBe(element('buttons-open'));
                });
            } finally {
                start.mockRestore();
            }
        });

        it('holds both controls pending for the same direct request and announces a decline', async () => {
            const result = deferred<string>();
            sendMessageMock.mockImplementation(async ({ type }) => {
                if (type === MESSAGE_TYPE.OPEN_YOUTUBE_ANNOUNCEMENT) {
                    return true;
                }
                if (type === MESSAGE_TYPE.REQUEST_YOUTUBE_ENABLE) {
                    return result.promise;
                }
                return null;
            });
            await loadPopup();
            await expectReady();

            const enable = element('youtube-announcement-enable') as HTMLButtonElement;
            enable.click();
            expect(sendMessageMock).toHaveBeenCalledWith({ type: MESSAGE_TYPE.REQUEST_YOUTUBE_ENABLE });
            expect(enable.disabled).toBe(true);
            const toggle = checkbox('hide-ask-youtube');
            expect(toggle.disabled).toBe(true);
            expect(toggle.checked).toBe(false);
            expect(element('buttons-count').textContent).toBe('popup_buttons_count(3,4)');
            expect(checkbox('calendar-access').disabled).toBe(false);
            enable.click();
            expect(sendMessageMock.mock.calls.filter(([{ type }]) => type === MESSAGE_TYPE.REQUEST_YOUTUBE_ENABLE))
                .toHaveLength(1);

            result.resolve('declined');
            await expectReady();
            expect(element('youtube-announcement-status').getAttribute('role')).toBe('status');
            expect(element('youtube-announcement-status').textContent).toBe('youtube_access_declined');
            expect(toggle.checked).toBe(false);
            expect(element('youtube-announcement').hidden).toBe(false);
        });

        it('clears a declined-access hint after a grant when hiding stays off', async () => {
            storageGetMock.mockResolvedValue({ settings: { ...ALL_ENABLED, hideAskYouTube: false } });
            sendMessageMock.mockImplementation(async ({ type }) => {
                return type === MESSAGE_TYPE.REQUEST_YOUTUBE_ENABLE ? 'declined' : null;
            });
            await loadPopup();
            await expectReady();
            element('buttons-open').click();

            toggleCheckbox('hide-ask-youtube', true);
            await expectReady();
            expect(element('hide-ask-youtube-status').textContent).toBe('youtube_access_declined');

            containsYouTubeMock.mockResolvedValue(true);
            for (const listener of addedListeners) {
                listener({ origins: [YOUTUBE_URL_PATTERN] });
            }

            await vi.waitFor(() => {
                expect(element('hide-ask-youtube-scope').textContent).toBe('popup_button_ask_youtube_scope');
                expect(element('hide-ask-youtube-status').textContent).toBe('');
            });
            expect(checkbox('hide-ask-youtube').checked).toBe(false);
        });

        it('uses the accepted choice from the checkbox and removes the announcement after activation', async () => {
            const result = deferred<string>();
            sendMessageMock.mockImplementation(async ({ type }) => {
                if (type === MESSAGE_TYPE.OPEN_YOUTUBE_ANNOUNCEMENT) {
                    return true;
                }
                if (type === MESSAGE_TYPE.REQUEST_YOUTUBE_ENABLE) {
                    return result.promise;
                }
                return null;
            });
            await loadPopup();
            await expectReady();
            element('buttons-open').click();
            const toggle = checkbox('hide-ask-youtube');
            toggle.focus();

            toggleCheckbox('hide-ask-youtube', true);

            expect(sendMessageMock).toHaveBeenCalledWith({ type: MESSAGE_TYPE.REQUEST_YOUTUBE_ENABLE });
            expect(toggle.checked).toBe(false);
            expect(toggle.disabled).toBe(true);
            containsYouTubeMock.mockResolvedValue(true);
            for (const listener of addedListeners) {
                listener({ origins: [YOUTUBE_URL_PATTERN] });
            }
            for (const [listener] of runtimeOnMessage.mock.calls) {
                listener({ type: MESSAGE_TYPE.YOUTUBE_ANNOUNCEMENT_FINISHED }, { id: 'test-id' });
            }
            result.resolve('applied');

            await expectReady();
            expect(toggle.checked).toBe(true);
            expect(document.activeElement).toBe(toggle);
            expect(element('hide-ask-youtube-scope').textContent).toBe('popup_button_ask_youtube_scope');
            expect(element('buttons-count').textContent).toBe('popup_buttons_count(4,4)');
            element('buttons-back').click();
            expect(element('youtube-announcement').hidden).toBe(true);
        });

        it('reopening after a failed write offers a retry for the original choice', async () => {
            const failure = { enabled: false, previous: true };
            containsYouTubeMock.mockResolvedValue(true);
            readPreferenceFailureMock.mockResolvedValue({ ok: true, failure });
            sendMessageMock.mockImplementation(async ({ type }) => {
                if (type === MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE) {
                    storageGetMock.mockResolvedValue({ settings: { ...ALL_ENABLED, hideAskYouTube: false } });
                    readPreferenceFailureMock.mockResolvedValue({ ok: true, failure: null });
                    return 'applied';
                }
                return false;
            });
            await loadPopup();
            await expectReady();
            element('buttons-open').click();

            expect(checkbox('hide-ask-youtube').checked).toBe(true);
            expect(element('hide-ask-youtube-status').textContent).toBe('youtube_access_failed');
            expect(element('hide-ask-youtube-retry').textContent).toBe('youtube_retry');
            element('hide-ask-youtube-retry').focus();
            element('hide-ask-youtube-retry').click();

            expect(sendMessageMock).toHaveBeenCalledWith({
                type: MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE,
                enabled: false,
                retry: failure,
            });
            await expectReady();
            expect(checkbox('hide-ask-youtube').checked).toBe(false);
            expect(element('hide-ask-youtube-retry').hidden).toBe(true);
            expect(document.activeElement).toBe(checkbox('hide-ask-youtube'));
        });

        it('ignores a failed write whose previous preference has already changed', async () => {
            containsYouTubeMock.mockResolvedValue(true);
            storageGetMock.mockResolvedValue({ settings: { ...ALL_ENABLED, hideAskYouTube: false } });
            readPreferenceFailureMock.mockResolvedValue({
                ok: true,
                failure: { enabled: false, previous: true },
            });
            await loadPopup();
            await expectReady();
            element('buttons-open').click();

            expect(checkbox('hide-ask-youtube').checked).toBe(false);
            expect(element('hide-ask-youtube-status').textContent).toBe('');
            expect(element('hide-ask-youtube-retry').hidden).toBe(true);
        });

        it('retries registration without prompting or changing the preference', async () => {
            const key = 'optionalSiteFailure:youtube';
            containsYouTubeMock.mockResolvedValue(true);
            storageGetMock.mockResolvedValue({ [key]: true });
            sendMessageMock.mockImplementation(async ({ type }) => {
                if (type === MESSAGE_TYPE.RECONCILE_OPTIONAL_SITE) {
                    storageGetMock.mockResolvedValue({});
                    return { ok: true };
                }
                return null;
            });
            await loadPopup();
            await expectReady();
            element('buttons-open').click();

            expect(element('hide-ask-youtube-status').textContent).toBe('youtube_access_failed');
            element('hide-ask-youtube-retry').click();

            expect(sendMessageMock).toHaveBeenCalledWith({
                type: MESSAGE_TYPE.RECONCILE_OPTIONAL_SITE,
                site: 'youtube',
                retry: true,
            });
            await expectReady();
            expect(element('hide-ask-youtube-retry').hidden).toBe(true);
            expect(checkbox('hide-ask-youtube').checked).toBe(true);
            expect(requestMock).not.toHaveBeenCalled();
        });

        it('follows settings from another view without accepting an older permission snapshot', async () => {
            const first = deferred<boolean>();
            containsYouTubeMock.mockReturnValueOnce(first.promise).mockResolvedValue(true);
            await loadPopup();

            storageGetMock.mockResolvedValue({ settings: { ...ALL_ENABLED, hideAskYouTube: false } });
            for (const [listener] of storageOnChanged.mock.calls) {
                listener({
                    settings: { oldValue: ALL_ENABLED, newValue: { ...ALL_ENABLED, hideAskYouTube: false } },
                }, 'local');
            }
            await expectReady();
            expect(checkbox('hide-ask-youtube').checked).toBe(false);
            first.resolve(false);
            await new Promise((resolve) => {
                setTimeout(resolve, 0);
            });
            expect(element('hide-ask-youtube-scope').textContent).toBe('popup_button_ask_youtube_scope');
            expect(element('buttons-count').textContent).toBe('popup_buttons_count(3,4)');
        });
    });

    it('renders granted access from the browser permission state', async () => {
        containsMock.mockResolvedValue(true);

        await loadPopup();

        const toggle = document.getElementById('calendar-access') as HTMLInputElement;
        expect(toggle.checked).toBe(true);
        expect(document.getElementById('calendar-access-label')?.textContent)
            .toBe('popup_calendar_access_label');
        expect(containsMock).toHaveBeenCalledWith({ origins: [CALENDAR_URL_PATTERN] });
    });

    it('links to the onboarding page', async () => {
        await loadPopup();

        const link = document.getElementById('onboarding-link');
        expect(link?.textContent).toBe('popup_onboarding_link');
        expect(link?.getAttribute('href')).toBe('chrome-extension://test-id/onboarding.html');
    });

    it('links to the button report form with the installed version', async () => {
        await loadPopup();

        const link = document.getElementById('report-link');
        expect(link?.textContent).toBe('popup_report_link');
        expect(link?.getAttribute('href')).toBe(
            'https://github.com/maximtop/hide-gmail-upgrade-button/issues/new?template=button-came-back.yml&version=2.3.4',
        );
    });

    it('follows Calendar access changed on the onboarding page', async () => {
        await loadPopup();
        const toggle = document.getElementById('calendar-access') as HTMLInputElement;

        containsMock.mockResolvedValue(true);
        for (const listener of addedListeners) {
            listener({ origins: [CALENDAR_URL_PATTERN] });
        }
        await vi.waitFor(() => {
            expect(toggle.checked).toBe(true);
        });

        containsMock.mockResolvedValue(false);
        const readCount = containsMock.mock.calls.length;
        for (const listener of removedListeners) {
            listener({ origins: ['https://example.com/*'] });
        }
        expect(containsMock).toHaveBeenCalledTimes(readCount);
        expect(toggle.checked).toBe(true);

        for (const listener of removedListeners) {
            listener({ origins: [CALENDAR_URL_PATTERN] });
        }
        await vi.waitFor(() => {
            expect(toggle.checked).toBe(false);
        });
    });

    it('reveals async access only after applying its authoritative state', async () => {
        let resolveAccess: ((value: boolean) => void) | undefined;
        containsMock.mockReturnValue(new Promise<boolean>((resolve) => {
            resolveAccess = resolve;
        }));

        await import('../../../src/popup');

        const row = document.getElementById('calendar-access-row') as HTMLElement;
        const toggle = document.getElementById('calendar-access') as HTMLInputElement;
        expect(document.body.classList.contains('ready')).toBe(false);
        expect(row.hasAttribute('data-pending')).toBe(true);
        expect(toggle.disabled).toBe(true);

        let checkedWhenRevealed: boolean | undefined;
        const observer = new MutationObserver(() => {
            if (!row.hasAttribute('data-pending')) {
                checkedWhenRevealed = toggle.checked;
            }
        });
        observer.observe(row, { attributes: true, attributeFilter: ['data-pending'] });

        resolveAccess?.(true);

        await vi.waitFor(() => {
            expect(row.hasAttribute('data-pending')).toBe(false);
        });
        observer.disconnect();

        expect(checkedWhenRevealed).toBe(true);
        expect(toggle.checked).toBe(true);
        expect(toggle.disabled).toBe(false);
        expect(document.body.classList.contains('ready')).toBe(true);
        expect(document.body.classList.contains('interactive')).toBe(false);

        flushAnimationFrame();
        expect(document.body.classList.contains('interactive')).toBe(false);

        flushAnimationFrame();
        expect(document.body.classList.contains('interactive')).toBe(true);
    });

    it('keeps async access pending when the authoritative state is unavailable', async () => {
        containsMock.mockRejectedValue(new Error('permission state unavailable'));

        await import('../../../src/popup');
        await vi.waitFor(() => {
            expect(containsMock).toHaveBeenCalledTimes(1);
        });
        await new Promise((resolve) => {
            setTimeout(resolve, 0);
        });

        const row = document.getElementById('calendar-access-row') as HTMLElement;
        const toggle = document.getElementById('calendar-access') as HTMLInputElement;
        expect(row.hasAttribute('data-pending')).toBe(true);
        expect(toggle.disabled).toBe(true);
        expect(document.body.classList.contains('ready')).toBe(true);
        expect(document.body.classList.contains('interactive')).toBe(false);

        flushAnimationFrame();
        flushAnimationFrame();

        expect(document.body.classList.contains('interactive')).toBe(true);
        expect(row.hasAttribute('data-pending')).toBe(true);
    });

    it('requests optional Calendar access only after the user enables it', async () => {
        await loadPopup();
        requestMock.mockResolvedValue(true);
        containsMock.mockResolvedValue(true);

        const toggle = document.getElementById('calendar-access') as HTMLInputElement;
        toggle.checked = true;
        toggle.dispatchEvent(new Event('change', { bubbles: true }));

        expect(requestMock).toHaveBeenCalledWith({ origins: [CALENDAR_URL_PATTERN] });
        await vi.waitFor(() => {
            expect(toggle.checked).toBe(true);
            expect(toggle.disabled).toBe(false);
        });
    });

    it('removes Calendar access when the user disables it', async () => {
        containsMock.mockResolvedValue(true);
        await loadPopup();
        removeMock.mockResolvedValue(true);
        containsMock.mockResolvedValue(false);

        const toggle = document.getElementById('calendar-access') as HTMLInputElement;
        toggle.checked = false;
        toggle.dispatchEvent(new Event('change', { bubbles: true }));

        await vi.waitFor(() => {
            expect(removeMock).toHaveBeenCalledWith({ origins: [CALENDAR_URL_PATTERN] });
            expect(toggle.checked).toBe(false);
            expect(toggle.disabled).toBe(false);
        });
    });

    it('keeps Calendar enabled when the browser refuses to remove access', async () => {
        containsMock.mockResolvedValue(true);
        await loadPopup();
        removeMock.mockResolvedValue(false);

        const toggle = document.getElementById('calendar-access') as HTMLInputElement;
        toggle.checked = false;
        toggle.dispatchEvent(new Event('change', { bubbles: true }));

        await vi.waitFor(() => {
            expect(removeMock).toHaveBeenCalledWith({ origins: [CALENDAR_URL_PATTERN] });
            expect(toggle.checked).toBe(true);
            expect(toggle.disabled).toBe(false);
        });
    });

    it.each([
        {
            initial: false,
            requested: true,
            authoritative: true,
            operation: 'request',
        },
        {
            initial: true,
            requested: false,
            authoritative: false,
            operation: 'remove',
        },
    ])(
        'renders authoritative access when $operation rejects',
        async ({
            initial,
            requested,
            authoritative,
            operation,
        }) => {
            containsMock.mockResolvedValue(initial);
            await loadPopup();
            const operationMock = operation === 'request' ? requestMock : removeMock;
            operationMock.mockRejectedValueOnce(new Error(`${operation} failed after changing access`));
            containsMock.mockResolvedValue(authoritative);

            const toggle = document.getElementById('calendar-access') as HTMLInputElement;
            toggle.checked = requested;
            toggle.dispatchEvent(new Event('change', { bubbles: true }));

            await vi.waitFor(() => {
                expect(operationMock).toHaveBeenCalledWith({ origins: [CALENDAR_URL_PATTERN] });
                expect(containsMock).toHaveBeenCalledTimes(2);
                expect(toggle.checked).toBe(authoritative);
                expect(toggle.disabled).toBe(false);
            });
        },
    );

    it.each([
        { initial: false, next: true, operation: 'request' },
        { initial: true, next: false, operation: 'remove' },
    ])('restores $initial when $operation cannot confirm its result', async ({ initial, next }) => {
        containsMock.mockResolvedValue(initial);
        await loadPopup();
        containsMock.mockRejectedValueOnce(new Error('permission state unavailable'));

        const toggle = document.getElementById('calendar-access') as HTMLInputElement;
        toggle.checked = next;
        toggle.dispatchEvent(new Event('change', { bubbles: true }));

        await vi.waitFor(() => {
            expect(toggle.disabled).toBe(false);
            expect(toggle.checked).toBe(initial);
        });
    });
});
