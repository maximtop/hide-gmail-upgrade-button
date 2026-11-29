/**
 * @file Popup behavior tests: the Buttons to hide view with a checkbox per
 * button, and optional Google Calendar access.
 *
 * @vitest-environment happy-dom
 */

import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { CALENDAR_URL_PATTERN } from '../../../src/common/constants';

type PermissionsListener = (permissions: chrome.permissions.Permissions) => void;

const containsMock = vi.fn();
const requestMock = vi.fn();
const removeMock = vi.fn();
const storageGetMock = vi.fn();
const storageSetMock = vi.fn();
let addedListeners: PermissionsListener[] = [];
let removedListeners: PermissionsListener[] = [];
let animationFrameCallbacks: FrameRequestCallback[] = [];
let messages: Record<string, string> = {};

const BASE_MESSAGES: Record<string, string> = {
    locale_code: 'en',
    locale_dir: 'ltr',
    popup_button_upgrade: 'Upgrade',
    popup_button_gemini: 'Ask Gemini',
    popup_button_file_moves: 'Suggest file moves',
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
    document.body.innerHTML = `
        <main>
            <span id="title"></span>
            <div id="main-view">
                <button type="button" id="buttons-open">
                    <span id="buttons-open-label"></span>
                    <span id="buttons-count"></span>
                    <span id="buttons-preview"></span>
                </button>
                <label id="calendar-access-row" data-pending>
                    <span id="calendar-access-label"></span>
                    <input type="checkbox" id="calendar-access" disabled>
                </label>
                <span id="markup-note"></span>
                <a id="onboarding-link"></a>
                <a id="report-link"></a>
            </div>
            <div id="buttons-view" hidden>
                <button type="button" id="buttons-back"><span id="buttons-back-label"></span></button>
                <h2 id="buttons-title"></h2>
                <span id="buttons-hint"></span>
                <div role="group" id="buttons-choices"></div>
            </div>
        </main>
    `;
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
        requestMock.mockReset().mockResolvedValue(false);
        removeMock.mockReset().mockResolvedValue(false);
        storageGetMock.mockReset().mockResolvedValue({});
        storageSetMock.mockReset().mockResolvedValue(undefined);
        addedListeners = [];
        removedListeners = [];

        vi.stubGlobal('chrome', {
            i18n: { getMessage },
            runtime: {
                getURL: (path: string) => `chrome-extension://test-id/${path}`,
                getManifest: () => ({ version: '2.3.4' }),
            },
            permissions: {
                contains: containsMock,
                request: requestMock,
                remove: removeMock,
                onAdded: { addListener: (listener: PermissionsListener) => addedListeners.push(listener) },
                onRemoved: { addListener: (listener: PermissionsListener) => removedListeners.push(listener) },
            },
            storage: {
                local: {
                    get: storageGetMock,
                    set: storageSetMock,
                },
                onChanged: {
                    addListener: vi.fn(),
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
            expect(document.getElementById('buttons-count')?.textContent).toBe('popup_buttons_count(3,3)');
        });

        it('previews every button name as a localized list on the main row', async () => {
            await loadPopup();

            expect(document.getElementById('buttons-open-label')?.textContent).toBe('popup_buttons_label');
            expect(document.getElementById('buttons-preview')?.textContent)
                .toBe('Upgrade, Ask Gemini, Suggest file moves');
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
                ['hide-upgrade', 'Upgrade', 'popup_button_upgrade_scope'],
                ['hide-gemini', 'Ask Gemini', 'popup_button_gemini_scope'],
                ['hide-file-moves', 'Suggest file moves', 'popup_button_file_moves_scope'],
            ].map(([id, name, description]) => ({

                id,
                type: 'checkbox',
                name,
                nameInRow: true,
                description,
            })));
        });

        it('separates the previewed names in a locale whose unit list would join them', async () => {
            messages = { ...messages, locale_code: 'zh-CN' };

            await loadPopup();

            expect(document.getElementById('buttons-preview')?.textContent)
                .toBe('Upgrade、Ask Gemini、Suggest file moves');
        });

        it('renders the authoritative stored settings once loaded, overriding the cache', async () => {
            localStorage.setItem('settings-cache', JSON.stringify({
                hideUpgrade: true,
                hideGemini: true,
                hideFileMoves: true,
            }));
            storageGetMock.mockResolvedValue({
                settings: { hideUpgrade: false, hideGemini: true, hideFileMoves: false },
            });

            await loadPopup();

            expect(checkbox('hide-upgrade').checked).toBe(false);
            expect(checkbox('hide-gemini').checked).toBe(true);
            expect(checkbox('hide-file-moves').checked).toBe(false);
            expect(document.getElementById('buttons-count')?.textContent).toBe('popup_buttons_count(1,3)');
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
        ])('saves $id under its own settings key, leaving the others untouched', async ({ id, settingKey }) => {
            await loadPopup();

            toggleCheckbox(id, false);

            await vi.waitFor(() => {
                expect(storageSetMock).toHaveBeenCalledWith({
                    settings: {
                        hideUpgrade: true,
                        hideGemini: true,
                        hideFileMoves: true,
                        [settingKey]: false,
                    },
                });
            });
        });

        it('counts a change right away, before storage answers', async () => {
            await loadPopup();
            storageGetMock.mockReturnValue(new Promise(() => {}));

            toggleCheckbox('hide-file-moves', false);

            expect(document.getElementById('buttons-count')?.textContent).toBe('popup_buttons_count(2,3)');
        });

        it('keeps every change of quick successive edits and shows them on reopening', async () => {
            let stored: Record<string, unknown> = {};
            storageGetMock.mockImplementation(async () => {
                const snapshot = structuredClone(stored);
                await new Promise((resolve) => {
                    setTimeout(resolve, 5);
                });
                return snapshot;
            });
            storageSetMock.mockImplementation(async (items: Record<string, unknown>) => {
                stored = { ...stored, ...structuredClone(items) };
            });
            await loadPopup();

            toggleCheckbox('hide-upgrade', false);
            toggleCheckbox('hide-file-moves', false);
            toggleCheckbox('hide-upgrade', true);
            toggleCheckbox('hide-gemini', false);

            const expected = { hideUpgrade: true, hideGemini: false, hideFileMoves: false };
            await vi.waitFor(() => {
                expect(stored).toEqual({ settings: expected });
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
            expect(document.getElementById('buttons-count')?.textContent).toBe('popup_buttons_count(1,3)');
        });

        it('does not touch Calendar access when a button changes', async () => {
            await loadPopup();

            toggleCheckbox('hide-upgrade', false);

            await vi.waitFor(() => {
                expect(storageSetMock).toHaveBeenCalled();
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

        for (const listener of addedListeners) {
            listener({ origins: [CALENDAR_URL_PATTERN] });
        }
        expect(toggle.checked).toBe(true);

        for (const listener of removedListeners) {
            listener({ origins: ['https://example.com/*'] });
        }
        expect(toggle.checked).toBe(true);

        for (const listener of removedListeners) {
            listener({ origins: [CALENDAR_URL_PATTERN] });
        }
        expect(toggle.checked).toBe(false);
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
