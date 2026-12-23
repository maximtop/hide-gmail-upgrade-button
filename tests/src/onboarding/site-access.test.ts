/**
 * @file Onboarding page of a browser that grants no sites at install: the
 * request, its outcomes and access changed elsewhere.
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

type PermissionsListener = (permissions: chrome.permissions.Permissions) => void;

const REQUIRED_SITES = {
    origins: ['https://mail.google.com/*', 'https://drive.google.com/*', 'https://docs.google.com/*'],
};

const contains = vi.fn<() => Promise<boolean>>();
const request = vi.fn<() => Promise<boolean>>();
let notify: { added: () => void; removed: () => void };

const byId = (id: string): HTMLElement => {
    return document.getElementById(id) as HTMLElement;
};

const startPage = async (): Promise<void> => {
    vi.resetModules();
    renderPage('onboarding', ['asksForSites']);
    holdAnimationFrames();
    await import('../../../src/onboarding');
    await import('../../../src/onboarding/site-access');
};

const expectWorking = async (working: boolean): Promise<void> => {
    await vi.waitFor(() => {
        expect(byId('site-access').hasAttribute('data-pending')).toBe(false);
        expect(byId('site-access-granted').hidden).toBe(!working);
        expect(byId('site-access-request').hidden).toBe(working);
    });
};

beforeEach(() => {
    vi.resetAllMocks();
    contains.mockResolvedValue(false);
    request.mockResolvedValue(true);
    installFakeExtension();
    const { permissions } = chrome;
    const isRequired = ({ origins }: chrome.permissions.Permissions): boolean => {
        return JSON.stringify({ origins }) === JSON.stringify(REQUIRED_SITES);
    };
    const listeners = { added: [] as PermissionsListener[], removed: [] as PermissionsListener[] };
    notify = {
        added: () => listeners.added.forEach((listener) => listener(REQUIRED_SITES)),
        removed: () => listeners.removed.forEach((listener) => listener(REQUIRED_SITES)),
    };
    vi.stubGlobal('chrome', {
        ...chrome,
        // Safari has no way to tell whether the button is on the toolbar.
        action: {},
        permissions: {
            ...permissions,
            contains: (asked: chrome.permissions.Permissions) => {
                return isRequired(asked) ? contains() : permissions.contains(asked);
            },
            request: (asked: chrome.permissions.Permissions) => {
                return isRequired(asked) ? request() : permissions.request(asked);
            },
            onAdded: { addListener: (listener: PermissionsListener) => listeners.added.push(listener) },
            onRemoved: { addListener: (listener: PermissionsListener) => listeners.removed.push(listener) },
        },
    });
});

describe('the required sites', () => {
    it('are neither asked for nor called working until access is known', async () => {
        const access = deferred<boolean>();
        contains.mockReturnValue(access.promise);

        await startPage();
        expect(byId('site-access').hasAttribute('data-pending')).toBe(true);
        expect(byId('site-access-granted').hidden).toBe(true);

        access.resolve(true);
        await expectWorking(true);
        expect(byId('site-access-granted').textContent).toBe('onboarding_intro');
    });

    it('are asked for within the press, and the page says that it works only after that', async () => {
        await startPage();
        await expectWorking(false);
        expect(byId('allow-sites').textContent).toBe('onboarding_access_button');
        const prompt = deferred<boolean>();
        request.mockReturnValue(prompt.promise);

        byId('allow-sites').click();
        byId('allow-sites').click();
        expect(request).toHaveBeenCalledTimes(1);
        // The event about the new access comes before the answer to the request.
        contains.mockResolvedValue(true);
        notify.added();
        prompt.resolve(true);

        await expectWorking(true);
        expect(document.activeElement).toBe(byId('site-access-granted'));
    });

    it.each([
        ['declines', () => Promise.resolve(false)],
        ['reports an error', () => Promise.reject(new Error('no gesture'))],
    ])('stay requested when the browser %s, until the next press', async (_, answer) => {
        await startPage();
        await expectWorking(false);
        request.mockImplementationOnce(answer);

        byId('allow-sites').click();
        await vi.waitFor(() => expect(byId('allow-sites-status').textContent).toBe('access_declined'));
        await expectWorking(false);

        contains.mockResolvedValue(true);
        byId('allow-sites').click();
        expect(byId('allow-sites-status').textContent).toBe('');
        await expectWorking(true);
    });

    it('are asked for when access cannot be read', async () => {
        contains.mockRejectedValue(new Error('unavailable'));

        await startPage();

        await expectWorking(false);
    });

    it('follow access changed in the toolbar menu or in the settings', async () => {
        await startPage();
        await expectWorking(false);

        contains.mockResolvedValue(true);
        notify.added();
        await expectWorking(true);

        contains.mockResolvedValue(false);
        notify.removed();
        await expectWorking(false);

        contains.mockResolvedValue(true);
        document.dispatchEvent(new Event('visibilitychange'));
        await expectWorking(true);
    });
});

describe('the rest of the page', () => {
    it('offers both optional sites without a pinning section', async () => {
        await startPage();

        await vi.waitFor(() => expect(document.querySelectorAll('[data-pending]')).toHaveLength(0));
        expect(document.getElementById('pin')).toBeNull();
        expect((byId('calendar-access') as HTMLInputElement).disabled).toBe(false);
        expect((byId('hide-ask-youtube') as HTMLInputElement).disabled).toBe(false);
    });
});
