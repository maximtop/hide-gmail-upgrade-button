/**
 * @file Onboarding page behavior: localization, the two optional settings
 * kept in sync with changes made elsewhere, and the pinning section following
 * the toolbar state.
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

import { holdAnimationFrames } from '../animation-frames';
import { deferred } from '../deferred';
import { installFakeExtension } from '../fake-extension';
import { renderPage } from '../render-page';

let extension: ReturnType<typeof installFakeExtension>;
let frames: ReturnType<typeof holdAnimationFrames>;

const byId = (id: string): HTMLElement => {
    return document.getElementById(id) as HTMLElement;
};

const setting = (id: string): HTMLInputElement => {
    return byId(id) as HTMLInputElement;
};

const readPending = (): string[] => {
    return Array.from(document.querySelectorAll('[data-pending]'), ({ id }) => id);
};

const startPage = async (): Promise<void> => {
    vi.resetModules();
    renderPage('onboarding');
    frames = holdAnimationFrames();
    await import('../../../src/onboarding');
};

const openPage = async (): Promise<void> => {
    await startPage();
    await vi.waitFor(() => expect(readPending()).toEqual([]));
};

const isIntro = (): boolean => {
    return document.body.classList.contains('is-intro');
};

const isAskYouTubeCut = (): boolean => {
    return byId('ask-youtube').classList.contains('is-hidden');
};

beforeEach(() => {
    extension = installFakeExtension({ locale_code: 'he', locale_dir: 'rtl', onboarding_intro: 'כבר עובד' });
});

describe('the texts', () => {
    it('come from the served catalog before anything is known about the browser', async () => {
        extension.contains.mockReturnValue(new Promise(() => {}));
        extension.getUserSettings.mockReturnValue(new Promise(() => {}));

        await startPage();

        expect(document.documentElement.lang).toBe('he');
        expect(document.documentElement.dir).toBe('rtl');
        expect(document.title).toBe('popup_title');
        expect(document.querySelector('.lede')?.textContent).toBe('כבר עובד');
        for (const element of document.querySelectorAll('[data-i18n]')) {
            expect(element.textContent, element.getAttribute('data-i18n') ?? '').not.toBe('');
        }
    });

    it('describe the drawings for assistive technology', async () => {
        await openPage();

        // The heading is drawn with a crossed-out button, so its words are given separately.
        expect(document.querySelector('h1 .visually-hidden')?.textContent).toBe('popup_title');
        expect(document.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe('onboarding_how_image_alt');
        expect(byId('pin-how').querySelector('.visually-hidden')?.textContent).toBe('onboarding_pin_text');
        const settings = ['calendar-access', 'hide-ask-youtube'].map((id) => setting(id).labels?.[0]?.textContent);
        expect(settings).toEqual(['onboarding_calendar_toggle', 'popup_toggle_youtube_label']);
        expect(document.querySelectorAll('[role="switch"]')).toHaveLength(settings.length);
        // Screen readers announce a refusal or a failure of both.
        const lines = Array.from(document.querySelectorAll('[role="status"]'), ({ id }) => id);
        expect(lines).toEqual(['calendar-access-status', 'hide-ask-youtube-status']);
    });

    it('stand next to the right drawings', async () => {
        await openPage();

        const captions = Array.from(document.querySelectorAll('.caption'), ({ textContent }) => textContent);
        expect(captions).toEqual(['onboarding_before', 'onboarding_after']);
        const left = Array.from(document.querySelectorAll('.strip'), (strip) => {
            return strip.querySelectorAll('.slot:not(.is-gone)').length;
        });
        expect(left).toEqual([2, 0]);
        const cut = Array.from(document.querySelectorAll('.buttons .is-hidden del'), ({ textContent }) => textContent);
        expect(cut).toEqual(['Upgrade', 'Ask Gemini', 'Suggest file moves']);
    });

    it('open the report form with the installed version, the store and the privacy policy in a tab', async () => {
        await openPage();

        const links = Array.from(document.querySelectorAll('footer a'));
        expect(links.map(({ textContent }) => textContent)).toEqual([
            'popup_report_link',
            'onboarding_rate_link',
            'onboarding_privacy_link',
        ]);
        expect(links.map((link) => link.getAttribute('target'))).toEqual(Array(3).fill('_blank'));
        // The address of the store is known only to a build.
        const repository = 'https://github.com/maximtop/hide-gmail-upgrade-button';
        expect([links[0], links[2]].map((link) => link?.getAttribute('href'))).toEqual([
            `${repository}/issues/new?template=button-came-back.yml&version=2.3.4`,
            `${repository}/blob/master/PRIVACY.md`,
        ]);
    });
});

describe('opening the page', () => {
    it('keeps what depends on the browser pending until it is known', async () => {
        const calendar = deferred<boolean>();
        const youTube = deferred<boolean>();
        const toolbar = deferred<chrome.action.UserSettings>();
        extension.contains.mockImplementation((site) => (site === 'calendar' ? calendar : youTube).promise);
        extension.getUserSettings.mockReturnValue(toolbar.promise);

        await startPage();
        expect(readPending().sort()).toEqual(['ask-youtube', 'calendar-access', 'hide-ask-youtube', 'pin']);
        expect(setting('calendar-access').disabled).toBe(true);
        expect(setting('hide-ask-youtube').disabled).toBe(true);

        calendar.resolve(true);
        await vi.waitFor(() => expect(setting('calendar-access').checked).toBe(true));
        expect(setting('calendar-access').disabled).toBe(false);
        expect(readPending().sort()).toEqual(['ask-youtube', 'hide-ask-youtube', 'pin']);

        youTube.resolve(true);
        await vi.waitFor(() => expect(setting('hide-ask-youtube').checked).toBe(true));
        expect(isAskYouTubeCut()).toBe(true);
        expect(readPending()).toEqual(['pin']);

        toolbar.resolve({ isOnToolbar: false });
        await vi.waitFor(() => expect(readPending()).toEqual([]));
        expect(isIntro()).toBe(true);
    });

    it.each(['calendar', 'youtube', 'toolbar'])('animates no switch while only %s is unknown', async (last) => {
        const known = deferred<void>();
        extension.contains.mockImplementation(async (site) => {
            await (site === last && known.promise);
            return true;
        });
        extension.getUserSettings.mockImplementation(async () => {
            await (last === 'toolbar' && known.promise);
            return { isOnToolbar: true };
        });

        await startPage();
        await vi.waitFor(() => expect(readPending().length).toBeLessThanOrEqual(2));
        expect(frames.isRequested()).toBe(false);

        known.resolve();
        await vi.waitFor(() => expect(frames.isRequested()).toBe(true));
        expect(readPending()).toEqual([]);
        frames.paint();
        frames.paint();
        expect(document.body.classList.contains('interactive')).toBe(true);
    });

    it('keeps a setting pending while its access cannot be read', async () => {
        extension.contains.mockImplementation(async (site) => {
            if (site === 'calendar') {
                throw new Error('unavailable');
            }
            return false;
        });

        await startPage();

        await vi.waitFor(() => expect(readPending()).toEqual(['calendar-access']));
        expect(setting('calendar-access').disabled).toBe(true);
        expect(setting('hide-ask-youtube').disabled).toBe(false);
    });
});

describe('the Calendar setting', () => {
    it('asks for access within the press and gives it back', async () => {
        await openPage();
        expect(setting('calendar-access').title).toBe('onboarding_calendar_text');
        expect(setting('calendar-access').labels?.[0]?.title).toBe('onboarding_calendar_text');

        setting('calendar-access').click();
        expect(extension.answer).toHaveBeenCalledExactlyOnceWith('calendar');
        await vi.waitFor(() => expect(setting('calendar-access').checked).toBe(true));
        expect(setting('calendar-access').title).toBe('');

        setting('calendar-access').click();
        await vi.waitFor(() => expect(extension.remove).toHaveBeenCalledExactlyOnceWith('calendar'));
        expect(setting('calendar-access').checked).toBe(false);
    });

    it('says when access was not granted, until the next press', async () => {
        await openPage();
        extension.answer.mockResolvedValueOnce(false);

        setting('calendar-access').click();
        await vi.waitFor(() => expect(byId('calendar-access-status').textContent).toBe('access_declined'));
        expect(byId('hide-ask-youtube-status').textContent).toBe('');
        expect(setting('calendar-access').checked).toBe(false);

        setting('calendar-access').click();
        expect(byId('calendar-access-status').textContent).toBe('');
        await vi.waitFor(() => expect(setting('calendar-access').checked).toBe(true));
    });

    it('follows access changed in the popup or in the browser', async () => {
        await openPage();

        extension.setAccess('calendar', true);
        await vi.waitFor(() => expect(setting('calendar-access').checked).toBe(true));

        extension.setAccess('calendar', false);
        await vi.waitFor(() => expect(setting('calendar-access').checked).toBe(false));
    });
});

describe('the YouTube setting', () => {
    it('asks for access within the press and cuts the drawn button', async () => {
        await openPage();
        expect(setting('hide-ask-youtube').title).toBe('youtube_explanation');
        expect(isAskYouTubeCut()).toBe(false);
        const prompt = deferred<boolean>();
        extension.answer.mockReturnValue(prompt.promise);

        setting('hide-ask-youtube').focus();
        setting('hide-ask-youtube').click();
        setting('hide-ask-youtube').click();
        expect(extension.answer).toHaveBeenCalledExactlyOnceWith('youtube');
        expect(setting('hide-ask-youtube').checked).toBe(false);
        expect(isAskYouTubeCut()).toBe(false);

        prompt.resolve(true);
        await vi.waitFor(() => expect(setting('hide-ask-youtube').checked).toBe(true));
        expect(isAskYouTubeCut()).toBe(true);
        expect(document.activeElement).toBe(setting('hide-ask-youtube'));
        // The entrance of the page must not replay on the button.
        expect(isIntro()).toBe(false);
    });

    it('says when the change failed and lets the press be repeated', async () => {
        await openPage();
        extension.worker.mockResolvedValueOnce('failed');

        setting('hide-ask-youtube').click();
        await vi.waitFor(() => {
            expect(byId('hide-ask-youtube-status').textContent).toBe('youtube_access_failed');
        });
        expect(setting('hide-ask-youtube').checked).toBe(false);

        setting('hide-ask-youtube').click();
        await vi.waitFor(() => expect(setting('hide-ask-youtube').checked).toBe(true));
        expect(byId('hide-ask-youtube-status').textContent).toBe('');
    });

    it('follows access and the choice changed in the popup', async () => {
        await openPage();

        extension.setAccess('youtube', true);
        await vi.waitFor(() => expect(setting('hide-ask-youtube').checked).toBe(true));
        expect(isAskYouTubeCut()).toBe(true);

        extension.saveSettings({ hideAskYouTube: false });
        await vi.waitFor(() => expect(setting('hide-ask-youtube').checked).toBe(false));
        expect(isAskYouTubeCut()).toBe(false);
    });
});

describe('the pinning section', () => {
    const expectPinned = async (pinned: boolean): Promise<void> => {
        await vi.waitFor(() => {
            expect(byId('pin').hasAttribute('data-pending')).toBe(false);
            expect(byId('pin-done').hidden).toBe(!pinned);
            expect(byId('pin-heading').hidden).toBe(pinned);
            expect(byId('pin-how').hidden).toBe(pinned);
        });
    };

    it('shows how to pin the icon until it is on the toolbar', async () => {
        await openPage();
        await expectPinned(false);

        extension.setPinned(true);
        await expectPinned(true);

        extension.setPinned(false);
        await expectPinned(false);
    });

    it('only confirms when the icon is already on the toolbar', async () => {
        extension.setPinned(true);

        await openPage();

        await expectPinned(true);
    });

    it('falls back to the instructions when the toolbar cannot be read', async () => {
        extension.getUserSettings.mockRejectedValue(new Error('unsupported'));

        await openPage();

        await expectPinned(false);
    });

    it('checks again on returning to the tab in browsers without the change event', async () => {
        const { action } = chrome;
        vi.stubGlobal('chrome', { ...chrome, action: { getUserSettings: action.getUserSettings } });
        await openPage();
        await expectPinned(false);

        extension.getUserSettings.mockResolvedValue({ isOnToolbar: true });
        document.dispatchEvent(new Event('visibilitychange'));

        await expectPinned(true);
    });
});
