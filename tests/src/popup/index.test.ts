/**
 * @file Popup behavior: a switch per button, the common switch, the lists of
 * places, and the optional access to Google Calendar and YouTube.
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

import { MESSAGE_TYPE } from '../../../src/common/constants';
import { DEFAULT_SETTINGS } from '../../../src/common/settings';
import { holdAnimationFrames } from '../animation-frames';
import { deferred } from '../deferred';
import { installFakeExtension } from '../fake-extension';
import { renderPage } from '../render-page';

import type { Settings } from '../../../src/common/settings';

const TEXTS = {
    locale_code: 'en',
    locale_dir: 'ltr',
    popup_gmail: 'Gmail',
    popup_drive: 'Drive',
    popup_docs: 'Docs',
    popup_sheets: 'Sheets',
    popup_slides: 'Slides',
    popup_calendar: 'Google Calendar',
};

const NOTHING: Settings = {
    hideUpgrade: false,
    hideGemini: false,
    hideFileMoves: false,
    hideAskYouTube: false,
};

const SWITCH_IDS = {
    hideUpgrade: 'hide-upgrade',
    hideGemini: 'hide-gemini',
    hideFileMoves: 'hide-file-moves',
    hideAskYouTube: 'hide-ask-youtube',
} as const;

let extension: ReturnType<typeof installFakeExtension>;
let frames: ReturnType<typeof holdAnimationFrames>;

const input = (id: string): HTMLInputElement => {
    return document.getElementById(id) as HTMLInputElement;
};

const text = (id: string): string => {
    return document.getElementById(id)?.textContent ?? '';
};

const commonSwitch = (): HTMLInputElement => {
    return input('hide-all');
};

/**
 * What the rows show, by setting.
 */
const readRows = (): Settings => {
    return Object.fromEntries(Object.entries(SWITCH_IDS).map(([key, id]) => {
        // The drawn button must agree with its switch.
        expect(input(id).closest('li')?.classList.contains('is-hidden'), id).toBe(input(id).checked);
        return [key, input(id).checked];
    })) as unknown as Settings;
};

const isRevealed = (): boolean => {
    return document.body.classList.contains('ready');
};

const isAnimated = (): boolean => {
    return document.body.classList.contains('interactive');
};

const startPopup = async (): Promise<void> => {
    vi.resetModules();
    renderPage('popup');
    frames = holdAnimationFrames();
    await import('../../../src/popup');
};

const openPopup = async (): Promise<void> => {
    await startPopup();
    await vi.waitFor(() => expect(isRevealed()).toBe(true));
};

const settle = async (): Promise<void> => {
    await new Promise((resolve) => {
        setTimeout(resolve, 0);
    });
};

const askedSites = (): string[] => {
    return extension.answer.mock.calls.map(([site]) => site);
};

beforeEach(() => {
    localStorage.clear();
    extension = installFakeExtension(TEXTS);
});

describe('opening the popup', () => {
    it.each([
        { last: 'settings', pending: 'hide-ask-youtube' },
        { last: 'calendar', pending: 'calendar-access' },
        { last: 'youtube', pending: 'hide-ask-youtube' },
    ])('stays hidden and still while only $last is unknown', async ({ last, pending }) => {
        extension.saveSettings({ hideGemini: false });
        const known = deferred<void>();
        const read = extension.readStorage.getMockImplementation()!;
        extension.readStorage.mockImplementation(async (key) => {
            await (key === last && known.promise);
            return read(key);
        });
        extension.contains.mockImplementation(async (site) => {
            await (site === last && known.promise);
            return true;
        });

        await startPopup();
        await settle();
        expect(isRevealed()).toBe(false);
        expect(frames.isRequested()).toBe(false);
        const unavailable = document.querySelectorAll('[data-pending]:disabled');
        expect(Array.from(unavailable, ({ id }) => id)).toEqual([pending]);

        known.resolve();
        await vi.waitFor(() => expect(isRevealed()).toBe(true));
        expect(readRows()).toEqual({ ...DEFAULT_SETTINGS, hideGemini: false });
        expect(input('calendar-access').checked).toBe(true);
        expect(document.querySelector('[data-pending], :disabled')).toBeNull();
    });

    it('animates nothing before its state has been on screen', async () => {
        await openPopup();
        expect(isAnimated()).toBe(false);

        frames.paint();
        frames.paint();
        expect(isAnimated()).toBe(true);
    });

    it('starts with everything hidden on the required sites and asks for nothing', async () => {
        await openPopup();

        expect(readRows()).toEqual({ ...DEFAULT_SETTINGS, hideAskYouTube: false });
        expect(commonSwitch().checked).toBe(true);
        expect(input('calendar-access').checked).toBe(false);
        expect(extension.answer).not.toHaveBeenCalled();
    });

    it('shows the last known choice only when the stored one cannot be read', async () => {
        const read = extension.readStorage.getMockImplementation()!;
        extension.saveSettings({ hideUpgrade: false });
        await openPopup();
        extension.readStorage.mockRejectedValue(new Error('storage unavailable'));
        await openPopup();
        expect(readRows()).toMatchObject({ hideUpgrade: false, hideGemini: true });

        input('hide-gemini').click();
        await settle();
        await openPopup();
        expect(readRows()).toMatchObject({ hideUpgrade: false, hideGemini: false });

        extension.readStorage.mockImplementation(read);
        extension.saveSettings({ hideUpgrade: true });
        await openPopup();
        expect(readRows()).toMatchObject({ hideUpgrade: true, hideGemini: false });
    });

    it('starts file moves from the Gemini choice saved before it existed', async () => {
        extension.store({ settings: { hideUpgrade: true, hideGemini: false } });

        await openPopup();

        expect(readRows()).toMatchObject({ hideUpgrade: true, hideGemini: false, hideFileMoves: false });
    });

    it('leaves only Calendar out while its access cannot be read', async () => {
        extension.contains.mockImplementation(async (site) => {
            if (site === 'calendar') {
                throw new Error('unavailable');
            }
            return false;
        });

        await openPopup();

        expect(Array.from(document.querySelectorAll('[data-pending]'), ({ id }) => id)).toEqual(['calendar-access']);
        expect(input('calendar-access').disabled).toBe(true);
        expect(document.querySelector('[data-sites]')?.textContent).toBe('Gmail, Drive, Docs, Sheets, Slides');
    });

    it('names every switch, arrow and list for assistive technology', async () => {
        await openPopup();

        expect(document.title).toBe('popup_title');
        expect(document.querySelector('h1')?.textContent).toBe('popup_title');
        expect(document.querySelector('.buttons')?.getAttribute('aria-label')).toBe('popup_buttons_label');
        expect(commonSwitch().labels?.[0]?.textContent.trim()).toBe('popup_hide_buttons');
        expect(commonSwitch().title).toBe('popup_hide_all_scope');
        expect(commonSwitch().labels?.[0]?.title).toBe('popup_hide_all_scope');
        expect(input('calendar-access').labels?.[0]?.textContent).toBe('Google Calendar');

        const switches = Array.from(document.querySelectorAll('[role="switch"]'), ({ id }) => id);
        expect(switches).toEqual([commonSwitch().id, ...Object.values(SWITCH_IDS)]);
        const names = Object.values(SWITCH_IDS).map((id) => {
            const arrow = document.getElementById(`${id}-more`) as HTMLElement;
            const words = (arrow.getAttribute('aria-labelledby') ?? '').split(' ').map((part) => {
                return document.getElementById(part)?.getAttribute('aria-label');
            });
            return [input(id).getAttribute('aria-label'), words];
        });
        expect(names).toEqual([
            'popup_toggle_label',
            'popup_toggle_gemini_label',
            'popup_toggle_file_moves_label',
            'popup_toggle_youtube_label',
        ].map((name) => [name, ['popup_details', name]]));
    });

    it('opens the onboarding page and the report form with the installed version in a tab', async () => {
        await openPopup();

        const links = Array.from(document.querySelectorAll('footer a'), (link) => {
            return [link.textContent, link.getAttribute('target'), link.getAttribute('href')];
        });
        expect(links).toEqual([
            ['popup_onboarding_link', '_blank', 'chrome-extension://test-id/onboarding.html'],
            [
                'popup_report_link',
                '_blank',
                'https://github.com/maximtop/hide-gmail-upgrade-button/issues/new'
                    + '?template=button-came-back.yml&version=2.3.4',
            ],
        ]);
    });

    it('ends the NEW badge on the icon without waiting for the worker', async () => {
        const respond = extension.worker.getMockImplementation()!;
        extension.worker.mockImplementation((message) => {
            return message.type === MESSAGE_TYPE.FINISH_YOUTUBE_ANNOUNCEMENT
                ? Promise.reject(new Error('worker stopped'))
                : respond(message);
        });
        const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});

        await openPopup();

        expect(extension.worker).toHaveBeenCalledWith({ type: MESSAGE_TYPE.FINISH_YOUTUBE_ANNOUNCEMENT });
        await vi.waitFor(() => expect(debug).toHaveBeenCalled());
        debug.mockRestore();
    });
});

describe('a switch of one button', () => {
    it.each([
        { id: 'hide-upgrade', key: 'hideUpgrade' },
        { id: 'hide-gemini', key: 'hideGemini' },
        { id: 'hide-file-moves', key: 'hideFileMoves' },
    ])('$id saves only its own choice', async ({ id, key }) => {
        await openPopup();

        input(id).click();

        expect(readRows()).toMatchObject({ [key]: false });
        const saved = extension.worker.mock.calls.filter(([{ type }]) => type === MESSAGE_TYPE.SAVE_SETTINGS);
        expect(saved).toEqual([[{ type: MESSAGE_TYPE.SAVE_SETTINGS, patch: { [key]: false } }]]);
        expect(extension.answer).not.toHaveBeenCalled();
    });

    it.each(Object.entries(SWITCH_IDS))('%s can be pressed on the drawn button', async (key, id) => {
        extension.setAccess('youtube', true);
        await openPopup();

        input(id).closest('li')?.querySelector<HTMLElement>('.google-button')?.click();

        expect(readRows()).toEqual({ ...DEFAULT_SETTINGS, [key]: false });
    });

    it('keeps the last of quick changes and shows it on reopening', async () => {
        await openPopup();
        for (const id of ['hide-upgrade', 'hide-file-moves', 'hide-upgrade', 'hide-gemini']) {
            input(id).click();
        }
        const expected = {
            ...NOTHING,
            hideUpgrade: true,
        };
        expect(readRows()).toEqual(expected);
        await vi.waitFor(() => expect(extension.readSettings()).toEqual({ ...expected, hideAskYouTube: true }));

        await openPopup();
        expect(readRows()).toEqual(expected);
    });

    it('returns to the saved choice when the change is not saved, or to the last known one', async () => {
        const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
        const pressInVain = async (): Promise<void> => {
            extension.worker.mockResolvedValueOnce({ ok: false });
            input('hide-gemini').click();
            expect(readRows().hideGemini).toBe(false);
            await vi.waitFor(() => expect(readRows()).toMatchObject({ hideUpgrade: false, hideGemini: true }));
        };
        await openPopup();
        // Changed in another window meanwhile.
        extension.saveSettings({ hideUpgrade: false });
        await pressInVain();

        extension.readStorage.mockRejectedValue(new Error('storage unavailable'));
        await openPopup();
        await pressInVain();
        debug.mockRestore();
    });
});

describe('the common switch', () => {
    it('is on while anything is hidden', async () => {
        await openPopup();
        for (const id of ['hide-upgrade', 'hide-gemini']) {
            input(id).click();
            expect(commonSwitch().checked).toBe(true);
        }

        input('hide-file-moves').click();
        expect(commonSwitch().checked).toBe(false);

        input('hide-gemini').click();
        expect(commonSwitch().checked).toBe(true);
    });

    it('shows every button and brings the same choice back, even after reopening', async () => {
        extension.setAccess('youtube', true);
        const choice = { ...DEFAULT_SETTINGS, hideGemini: false };
        extension.saveSettings(choice);
        await openPopup();

        commonSwitch().click();
        expect(commonSwitch().checked).toBe(false);
        expect(readRows()).toEqual(NOTHING);
        await vi.waitFor(() => expect(extension.readSettings()).toEqual(NOTHING));

        await openPopup();
        commonSwitch().click();
        expect(commonSwitch().checked).toBe(true);
        expect(readRows()).toEqual(choice);
        await vi.waitFor(() => expect(extension.readSettings()).toEqual(choice));
        expect(extension.answer).not.toHaveBeenCalled();
    });

    it('hides everything when there is no earlier choice to bring back', async () => {
        extension.setAccess('youtube', true);
        extension.saveSettings(NOTHING);
        await openPopup();
        expect(commonSwitch().checked).toBe(false);

        commonSwitch().click();

        expect(readRows()).toEqual(DEFAULT_SETTINGS);
    });

    it.each(Object.values(SWITCH_IDS))('forgets the earlier choice once %s is pressed', async (id) => {
        extension.setAccess('youtube', true);
        extension.saveSettings({ hideFileMoves: false });
        await openPopup();
        commonSwitch().click();
        await vi.waitFor(() => expect(commonSwitch().hasAttribute('aria-disabled')).toBe(false));

        // On and off again: nothing is hidden, but the earlier choice is gone.
        input(id).click();
        await settle();
        input(id).click();
        await settle();
        expect(readRows()).toEqual(NOTHING);
        commonSwitch().click();

        expect(readRows()).toEqual(DEFAULT_SETTINGS);
    });

    it('forgets the earlier choice when a button was hidden while the popup was closed', async () => {
        await openPopup();
        commonSwitch().click();
        await vi.waitFor(() => expect(extension.readSettings().hideGemini).toBe(false));
        extension.saveSettings({ hideFileMoves: true });
        await openPopup();

        commonSwitch().click();
        await settle();
        commonSwitch().click();

        expect(readRows()).toEqual({ ...NOTHING, hideFileMoves: true });
    });

    it.each([
        {
            reason: 'access to YouTube was refused',
            press: async () => {
                extension.answer.mockResolvedValueOnce(false);
                input('hide-ask-youtube').click();
                await vi.waitFor(() => expect(text('hide-ask-youtube-status')).toBe('access_declined'));
            },
        },
        {
            reason: 'a change of Ask YouTube was not saved',
            press: async () => {
                extension.setAccess('youtube', true);
                await settle();
                extension.worker.mockResolvedValueOnce('failed');
                input('hide-ask-youtube').click();
                await vi.waitFor(() => expect(text('hide-ask-youtube-status')).toBe('youtube_access_failed'));
            },
        },
        {
            reason: 'another change was not saved',
            press: async () => {
                extension.worker.mockResolvedValueOnce({ ok: false });
                input('hide-gemini').click();
                await vi.waitFor(() => expect(readRows()).toEqual(NOTHING));
            },
        },
        {
            reason: 'it was not saved at the first press',
            press: async () => {
                extension.worker.mockResolvedValueOnce({ ok: false });
                commonSwitch().click();
                await vi.waitFor(() => expect(readRows()).toEqual(NOTHING));
            },
        },
        {
            reason: 'a double press',
            press: async () => {
                commonSwitch().click();
                commonSwitch().click();
                await settle();
            },
        },
    ])('still brings the earlier choice back after $reason', async ({ press }) => {
        const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
        const choice = { ...NOTHING, hideUpgrade: true };
        extension.saveSettings(choice);
        await openPopup();
        commonSwitch().click();
        await vi.waitFor(() => expect(extension.readSettings()).toEqual(NOTHING));

        await press();
        commonSwitch().click();

        expect(readRows()).toEqual(choice);
        await vi.waitFor(() => expect(extension.readSettings()).toEqual(choice));
        debug.mockRestore();
    });

    it('brings everything back when its first press did not work on YouTube', async () => {
        extension.setAccess('youtube', true);
        const choice = { ...DEFAULT_SETTINGS, hideGemini: false };
        extension.saveSettings(choice);
        await openPopup();
        const respond = extension.worker.getMockImplementation()!;
        extension.worker.mockImplementation(async (message) => {
            if (message.type !== MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE) {
                return respond(message);
            }
            extension.store({ youtubePreferenceFailure: { enabled: false } });
            return 'failed';
        });
        commonSwitch().click();
        await vi.waitFor(() => expect(text('hide-ask-youtube-status')).toBe('youtube_access_failed'));
        expect(readRows()).toEqual({ ...NOTHING, hideAskYouTube: true });
        extension.worker.mockImplementation(respond);

        for (const expected of [NOTHING, choice]) {
            commonSwitch().click();
            expect(readRows()).toEqual(expected);
            await vi.waitFor(() => expect(commonSwitch().hasAttribute('aria-disabled')).toBe(false));
        }
        expect(extension.readSettings()).toEqual(choice);
    });

    it('also turns off a YouTube choice that is saved but has not reached the open tabs', async () => {
        extension.setAccess('youtube', true);
        extension.store({ 'optionalSiteFailure:youtube': true });
        await openPopup();
        expect(extension.readSettings().hideAskYouTube).toBe(true);
        expect(readRows()).toEqual({ ...DEFAULT_SETTINGS, hideAskYouTube: false });

        commonSwitch().click();

        await vi.waitFor(() => expect(extension.readSettings()).toEqual(NOTHING));
    });

    it('leaves YouTube alone without access', async () => {
        await openPopup();

        commonSwitch().click();
        expect(readRows()).toEqual(NOTHING);
        commonSwitch().click();
        expect(readRows()).toEqual({ ...DEFAULT_SETTINGS, hideAskYouTube: false });

        await settle();
        expect(extension.readSettings().hideAskYouTube).toBe(true);
        expect(extension.answer).not.toHaveBeenCalled();
    });

    it('does not bring YouTube back after its access was removed', async () => {
        extension.setAccess('youtube', true);
        extension.saveSettings({ ...NOTHING, hideAskYouTube: true });
        await openPopup();
        commonSwitch().click();
        await vi.waitFor(() => expect(extension.readSettings()).toEqual(NOTHING));
        extension.setAccess('youtube', false);
        await settle();

        commonSwitch().click();

        // Only YouTube was hidden before, so there is nothing else to restore.
        expect(readRows()).toEqual({ ...DEFAULT_SETTINGS, hideAskYouTube: false });
        expect(extension.answer).not.toHaveBeenCalled();
    });

    it('waits for a YouTube change before it can be pressed again', async () => {
        extension.setAccess('youtube', true);
        await openPopup();
        const saved = deferred<string>();
        const respond = extension.worker.getMockImplementation()!;
        extension.worker.mockImplementation((message) => {
            return message.type === MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE ? saved.promise : respond(message);
        });

        commonSwitch().click();
        expect(readRows()).toEqual(NOTHING);
        expect(commonSwitch().getAttribute('aria-disabled')).toBe('true');
        commonSwitch().click();
        expect(commonSwitch().checked).toBe(false);

        // The other rows do not wait.
        input('hide-gemini').click();
        expect(commonSwitch().checked).toBe(true);

        // Not saved: YouTube stays hidden and says so.
        extension.store({ youtubePreferenceFailure: { enabled: false } });
        saved.resolve('failed');
        await vi.waitFor(() => expect(commonSwitch().hasAttribute('aria-disabled')).toBe(false));
        expect(readRows()).toEqual({ ...NOTHING, hideGemini: true, hideAskYouTube: true });
        expect(text('hide-ask-youtube-status')).toBe('youtube_access_failed');
    });

    it('returns to the saved choice when the change is not saved', async () => {
        await openPopup();
        extension.worker.mockResolvedValueOnce({ ok: false });
        const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});

        commonSwitch().click();
        expect(commonSwitch().checked).toBe(false);

        await vi.waitFor(() => expect(commonSwitch().checked).toBe(true));
        expect(readRows()).toEqual({ ...DEFAULT_SETTINGS, hideAskYouTube: false });
        debug.mockRestore();
    });
});

describe('the list of places', () => {
    const readList = (id: string): string[] => {
        return Array.from(document.querySelectorAll(`#${id}-places li`), ({ textContent }) => textContent.trim());
    };

    it('tells what each switch hides, and where', async () => {
        await openPopup();

        expect(Object.values(SWITCH_IDS).map(readList)).toEqual([
            ['Upgrade Gmail, Drive, Docs, Sheets, Slides', 'popup_promo_banner Docs'],
            [
                'Ask Gemini Gmail, Drive, Docs, Sheets, Slides',
                'Catch me up, Catch up Drive',
                'popup_gemini_menu Docs, Sheets',
                'Analyze with Gemini Sheets',
            ],
            ['popup_button_file_moves_scope'],
            ['popup_button_ask_youtube_scope'],
        ]);
    });

    it('names Calendar only while the extension has access to it', async () => {
        await openPopup();

        extension.setAccess('calendar', true);
        await vi.waitFor(() => {
            expect(readList('hide-upgrade')[0]).toBe('Upgrade Gmail, Drive, Docs, Sheets, Slides, Google Calendar');
        });
        expect(readList('hide-gemini')[0]).toBe('Ask Gemini Gmail, Drive, Docs, Sheets, Slides, Google Calendar');
        expect(readList('hide-upgrade')[1]).toBe('popup_promo_banner Docs');

        extension.setAccess('calendar', false);
        await vi.waitFor(() => {
            expect(readList('hide-upgrade')[0]).toBe('Upgrade Gmail, Drive, Docs, Sheets, Slides');
        });
    });

    it('separates the sites in the way of the page language and keeps each name apart', async () => {
        extension = installFakeExtension({ ...TEXTS, locale_code: 'zh-CN' });

        await openPopup();

        expect(readList('hide-gemini')[2]).toBe('popup_gemini_menu Docs、Sheets');
        const names = document.querySelectorAll('#hide-gemini-places li:nth-child(3) bdi');
        expect(Array.from(names, ({ textContent }) => textContent)).toEqual(['Docs', 'Sheets']);
    });

    it('opens and closes on its own, without changing a setting', async () => {
        await openPopup();
        extension.worker.mockClear();
        const arrows = Object.values(SWITCH_IDS).map((id) => document.getElementById(`${id}-more`) as HTMLElement);
        const readOpen = (): boolean[] => {
            return arrows.map((arrow) => {
                const list = document.getElementById(arrow.getAttribute('aria-controls') ?? '') as HTMLElement;
                expect(arrow.getAttribute('aria-expanded')).toBe(String(!list.hidden));
                return !list.hidden;
            });
        };
        expect(readOpen()).toEqual([false, false, false, false]);

        arrows[1]?.click();
        arrows[3]?.click();
        expect(readOpen()).toEqual([false, true, false, true]);

        arrows[1]?.click();
        expect(readOpen()).toEqual([false, false, false, true]);
        expect(readRows()).toEqual({ ...DEFAULT_SETTINGS, hideAskYouTube: false });
        expect(extension.worker).not.toHaveBeenCalled();
        expect(extension.answer).not.toHaveBeenCalled();
    });
});

describe('optional access', () => {
    it('asks for Calendar from its tick box and gives the access back', async () => {
        await openPopup();
        expect(input('calendar-access').title).toBe('onboarding_calendar_text');
        expect(input('calendar-access').labels?.[0]?.title).toBe('onboarding_calendar_text');

        input('calendar-access').click();
        expect(askedSites()).toEqual(['calendar']);
        await vi.waitFor(() => expect(input('calendar-access').checked).toBe(true));
        expect(input('calendar-access').title).toBe('');

        input('calendar-access').click();
        await vi.waitFor(() => expect(extension.remove).toHaveBeenCalledExactlyOnceWith('calendar'));
        expect(input('calendar-access').checked).toBe(false);
        expect(readRows()).toEqual({ ...DEFAULT_SETTINGS, hideAskYouTube: false });
    });

    it('asks for YouTube from its switch and remembers the choice', async () => {
        await openPopup();
        extension.saveSettings({ hideAskYouTube: false });
        expect(input('hide-ask-youtube').title).toBe('youtube_explanation');

        input('hide-ask-youtube').click();
        expect(askedSites()).toEqual(['youtube']);
        await vi.waitFor(() => expect(readRows().hideAskYouTube).toBe(true));
        expect(input('hide-ask-youtube').title).toBe('');
        expect(extension.readSettings().hideAskYouTube).toBe(true);

        // Turning it off only saves the choice: the access stays.
        input('hide-ask-youtube').click();
        await vi.waitFor(() => expect(extension.readSettings().hideAskYouTube).toBe(false));
        expect(extension.remove).not.toHaveBeenCalled();
    });

    it('reports a refusal under the pressed control only', async () => {
        await openPopup();
        extension.answer.mockResolvedValue(false);
        // Screen readers announce both lines.
        const lines = Array.from(document.querySelectorAll('[role="status"]'), ({ id }) => id);
        expect(lines).toEqual(['calendar-access-status', 'hide-ask-youtube-status']);

        input('calendar-access').click();
        await vi.waitFor(() => expect(text('calendar-access-status')).toBe('access_declined'));
        expect(text('hide-ask-youtube-status')).toBe('');
        expect(input('calendar-access').checked).toBe(false);

        input('hide-ask-youtube').click();
        expect(text('calendar-access-status')).toBe('access_declined');
        await vi.waitFor(() => expect(text('hide-ask-youtube-status')).toBe('access_declined'));
        expect(input('hide-ask-youtube').checked).toBe(false);

        const prompt = deferred<boolean>();
        extension.answer.mockReturnValue(prompt.promise);
        input('calendar-access').click();
        expect(text('calendar-access-status')).toBe('');
        expect(text('hide-ask-youtube-status')).toBe('access_declined');
        prompt.resolve(true);
        await vi.waitFor(() => expect(input('calendar-access').checked).toBe(true));
    });

    it('keeps a tick box in place and focused while the browser asks', async () => {
        await openPopup();
        const prompt = deferred<boolean>();
        extension.answer.mockReturnValue(prompt.promise);
        input('calendar-access').focus();

        input('calendar-access').click();
        input('calendar-access').click();

        expect(askedSites()).toEqual(['calendar']);
        expect(input('calendar-access').checked).toBe(false);
        expect(document.activeElement).toBe(input('calendar-access'));
        prompt.resolve(true);
        await vi.waitFor(() => expect(input('calendar-access').checked).toBe(true));
    });

    it('follows access and choices changed on the onboarding page', async () => {
        await openPopup();

        extension.setAccess('calendar', true);
        extension.setAccess('youtube', true);
        await vi.waitFor(() => {
            expect(input('calendar-access').checked).toBe(true);
            expect(readRows().hideAskYouTube).toBe(true);
        });

        extension.saveSettings({ hideAskYouTube: false });
        extension.setAccess('calendar', false);
        await vi.waitFor(() => {
            expect(input('calendar-access').checked).toBe(false);
            expect(readRows().hideAskYouTube).toBe(false);
        });
    });
});
