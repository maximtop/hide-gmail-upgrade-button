/**
 * @file Background lifecycle and settings message tests.
 */

import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { CALENDAR_URL_PATTERN, MESSAGE_TYPE } from '../../../src/common/constants';
import { saveSettings } from '../../../src/common/settings';

import type * as Onboarding from '../../../src/background/onboarding';
import type * as OptionalSiteSupport from '../../../src/background/optional-site-support';
import type { Settings } from '../../../src/common/settings';

const reconcileOptionalSiteMock = vi.hoisted(() => vi.fn());
const injectIntoOpenTabsMock = vi.hoisted(() => vi.fn());
const openOnboardingOnInstallMock = vi.hoisted(() => vi.fn());

vi.mock('../../../src/background/optional-site-support', () => {
    return { reconcileOptionalSite: reconcileOptionalSiteMock };
});

vi.mock('../../../src/background/inject-open-tabs', () => {
    return { injectIntoOpenTabs: injectIntoOpenTabsMock };
});

vi.mock('../../../src/background/onboarding', () => {
    return { openOnboardingOnInstall: openOnboardingOnInstallMock };
});

const EXTENSION_ID = 'test-id';
const onMessageAddListenerMock = vi.fn();
const storageGetMock = vi.fn();
const storageSetMock = vi.fn();
const sendMessageMock = vi.fn();
const containsMock = vi.fn();
const requestMock = vi.fn();
const setBadgeTextMock = vi.fn();
const onInstalledAddListenerMock = vi.fn();
const onStartupAddListenerMock = vi.fn();
const onAddedAddListenerMock = vi.fn();
const onRemovedAddListenerMock = vi.fn();
const onStorageChangedMock = vi.fn();
const YOUTUBE_ORIGIN = 'https://www.youtube.com/*';

type PermissionsListener = (permissions: chrome.permissions.Permissions) => void;

type InstalledListener = (details: chrome.runtime.InstalledDetails) => void;

type MessageListener = Parameters<typeof chrome.runtime.onMessage.addListener>[0];

const sendFrom = (view: string) => {
    return (message: unknown): Promise<unknown> => {
        const listener = onMessageAddListenerMock.mock.calls[0]?.[0] as MessageListener;
        const sender = { id: EXTENSION_ID, url: `chrome-extension://${EXTENSION_ID}/${view}.html` };
        return new Promise((resolve) => {
            const heldOpen = listener(message, sender, resolve);
            expect(heldOpen).toBe(true);
        });
    };
};

const useRealRegistration = async () => {
    const register = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('chrome', {
        ...chrome,
        scripting: {
            getRegisteredContentScripts: vi.fn().mockResolvedValue([]),
            registerContentScripts: register,
        },
    });
    const { reconcileOptionalSite } = await vi.importActual<typeof OptionalSiteSupport>(
        '../../../src/background/optional-site-support',
    );
    reconcileOptionalSiteMock.mockImplementation(reconcileOptionalSite);
    return register;
};

describe('background entrypoint', () => {
    let stored: Record<string, unknown>;

    beforeEach(async () => {
        vi.resetModules();
        reconcileOptionalSiteMock.mockReset().mockResolvedValue(undefined);
        onStorageChangedMock.mockReset();
        injectIntoOpenTabsMock.mockReset().mockResolvedValue(undefined);
        openOnboardingOnInstallMock.mockReset().mockResolvedValue(undefined);
        onMessageAddListenerMock.mockReset();
        stored = {};
        storageGetMock.mockReset().mockImplementation(async () => structuredClone(stored));
        storageSetMock.mockReset().mockImplementation(async (items: Record<string, unknown>) => {
            stored = { ...stored, ...structuredClone(items) };
        });
        sendMessageMock.mockReset().mockResolvedValue(undefined);
        containsMock.mockReset().mockResolvedValue(false);
        requestMock.mockReset();
        setBadgeTextMock.mockReset();
        onInstalledAddListenerMock.mockReset();
        onStartupAddListenerMock.mockReset();
        onAddedAddListenerMock.mockReset();
        onRemovedAddListenerMock.mockReset();

        vi.stubGlobal('chrome', {
            runtime: {
                id: EXTENSION_ID,
                getURL: (path: string) => `chrome-extension://${EXTENSION_ID}/${path}`,
                onMessage: { addListener: onMessageAddListenerMock },
                sendMessage: sendMessageMock,
                onInstalled: { addListener: onInstalledAddListenerMock },
                onStartup: { addListener: onStartupAddListenerMock },
            },
            action: { setBadgeText: setBadgeTextMock },
            storage: {
                local: {
                    get: storageGetMock,
                    set: storageSetMock,
                    remove: async (key: string) => {
                        delete stored[key];
                    },
                },
                onChanged: { addListener: onStorageChangedMock },
            },
            permissions: {
                contains: containsMock,
                request: requestMock,
                onAdded: { addListener: onAddedAddListenerMock },
                onRemoved: { addListener: onRemovedAddListenerMock },
            },
        });
        vi.spyOn(console, 'debug').mockImplementation(() => {});

        await import('../../../src/background');
    });

    it('merges concurrent settings patches from separate extension views', async () => {
        vi.resetModules();
        const { setYouTubeHiding } = await import('../../../src/common/youtube-access');
        sendMessageMock.mockImplementationOnce(sendFrom('popup')).mockImplementationOnce(sendFrom('onboarding'));

        const popupWrite = saveSettings({ hideGemini: false });
        const onboardingWrite = setYouTubeHiding(false, true);

        const expected: Settings = {
            hideUpgrade: true,
            hideGemini: false,
            hideFileMoves: true,
            hideAskYouTube: false,
        };
        await expect(Promise.all([popupWrite, onboardingWrite])).resolves.toEqual([
            { ...expected, hideAskYouTube: true },
            'applied',
        ]);
        expect(stored.settings).toEqual(expected);
    });

    it('rejects a failed write and applies the next queued patch', async () => {
        storageSetMock.mockRejectedValueOnce(new Error('storage unavailable'));
        sendMessageMock.mockImplementationOnce(sendFrom('popup')).mockImplementationOnce(sendFrom('onboarding'));

        const failedWrite = saveSettings({ hideGemini: false });
        const successfulWrite = saveSettings({ hideUpgrade: false });

        const expected: Settings = {
            hideUpgrade: false,
            hideGemini: true,
            hideFileMoves: true,
            hideAskYouTube: true,
        };
        await expect(failedWrite).rejects.toThrow('Could not save settings.');
        await expect(successfulWrite).resolves.toEqual(expected);
        expect(stored.settings).toEqual(expected);
    });

    it('ignores settings patches from another extension', () => {
        const listener = onMessageAddListenerMock.mock.calls[0]?.[0] as MessageListener;
        const reply = vi.fn();

        const heldOpen = listener(
            { type: MESSAGE_TYPE.SAVE_SETTINGS, patch: { hideGemini: false } },
            { id: 'other-id' },
            reply,
        );

        expect(heldOpen).not.toBe(true);
        expect(storageGetMock).not.toHaveBeenCalled();
        expect(reply).not.toHaveBeenCalled();
    });

    it('first feature update sets NEW without opening onboarding', async () => {
        const installed = onInstalledAddListenerMock.mock.calls[0]?.[0] as InstalledListener;
        const createTab = vi.fn();
        vi.stubGlobal('chrome', { ...chrome, tabs: { create: createTab } });
        openOnboardingOnInstallMock.mockImplementation(
            (await vi.importActual<typeof Onboarding>(
                '../../../src/background/onboarding',
            )).openOnboardingOnInstall,
        );

        installed({ reason: 'update', previousVersion: '0.1.0' });

        await vi.waitFor(() => expect(setBadgeTextMock).toHaveBeenCalledWith({ text: 'NEW' }));
        expect(stored.youtubeAnnouncement).toBe('pending');
        expect(createTab).not.toHaveBeenCalled();
    });

    it('Chromium grants enable hiding after the requesting popup closes', async () => {
        const register = await useRealRegistration();
        stored = { settings: { hideAskYouTube: false } };
        containsMock.mockResolvedValue(true);
        let grant: (granted: boolean) => void = () => {};
        requestMock.mockReturnValueOnce(new Promise<boolean>((resolve) => {
            grant = resolve;
        }));
        const listener = onMessageAddListenerMock.mock.calls[0]?.[0] as MessageListener;
        const reply = vi.fn();
        const message = { type: MESSAGE_TYPE.REQUEST_YOUTUBE_ENABLE };
        const popup = { id: EXTENSION_ID, url: chrome.runtime.getURL('popup.html') };
        const onboarding = { id: EXTENSION_ID, url: chrome.runtime.getURL('onboarding.html') };

        expect(listener(message, popup, () => {})).toBe(true);
        expect(requestMock).toHaveBeenCalledExactlyOnceWith({ origins: [YOUTUBE_ORIGIN] });
        expect(listener(message, onboarding, reply)).toBe(true);
        expect(requestMock).toHaveBeenCalledTimes(1);
        expect(storageGetMock).not.toHaveBeenCalled();
        grant(true);

        await vi.waitFor(() => expect(reply).toHaveBeenCalledWith('applied'));
        expect(stored.settings).toMatchObject({ hideAskYouTube: true });
        expect(register).toHaveBeenCalledOnce();
        expect(injectIntoOpenTabsMock).toHaveBeenCalledWith([YOUTUBE_ORIGIN], 'youtube-content-script.js');
    });

    it('keeps a declined Chromium choice off even if the exact permission is independently granted', async () => {
        const register = await useRealRegistration();
        stored = { settings: { hideAskYouTube: false } };
        const added = onAddedAddListenerMock.mock.calls[0]?.[0] as PermissionsListener;
        requestMock.mockImplementationOnce(async () => {
            containsMock.mockResolvedValue(true);
            added({ origins: [YOUTUBE_ORIGIN] });
            return false;
        });

        await expect(sendFrom('popup')({ type: MESSAGE_TYPE.REQUEST_YOUTUBE_ENABLE })).resolves.toBe('declined');
        await expect(reconcileOptionalSiteMock.mock.results[0]?.value).resolves.toBeUndefined();
        expect(stored.settings).toEqual({ hideAskYouTube: false });
        expect(register).not.toHaveBeenCalled();
        expect(injectIntoOpenTabsMock).not.toHaveBeenCalled();
    });

    it('asks for YouTube again after a refusal', async () => {
        requestMock.mockResolvedValue(false);

        for (const times of [1, 2]) {
            await expect(sendFrom('popup')({ type: MESSAGE_TYPE.REQUEST_YOUTUBE_ENABLE })).resolves.toBe('declined');
            expect(requestMock).toHaveBeenCalledTimes(times);
        }
    });

    it('distinguishes an unreadable YouTube preference failure from a missing record', async () => {
        const message = { type: MESSAGE_TYPE.READ_YOUTUBE_PREFERENCE_FAILURE };
        storageGetMock.mockRejectedValueOnce(new Error('storage read failed'));

        await expect(sendFrom('popup')(message)).resolves.toEqual({ ok: false });
        await expect(sendFrom('popup')(message)).resolves.toEqual({ ok: true, failure: null });
        const failure = { enabled: true };
        stored.youtubePreferenceFailure = failure;
        await expect(sendFrom('onboarding')(message)).resolves.toEqual({ ok: true, failure });
    });

    it('rejects gesture and preference messages outside exact packaged extension views', () => {
        const listener = onMessageAddListenerMock.mock.calls[0]?.[0] as MessageListener;
        const reply = vi.fn();
        const message = { type: MESSAGE_TYPE.REQUEST_YOUTUBE_ENABLE };
        const popup = chrome.runtime.getURL('popup.html');

        [
            { id: 'other-id', url: popup },
            { id: EXTENSION_ID, url: 'https://www.youtube.com/watch' },
            { id: EXTENSION_ID, url: `${popup}?source=page` },
        ].forEach((sender) => {
            expect(listener(message, sender, reply)).not.toBe(true);
            expect(listener({ type: MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE, enabled: false }, sender, reply))
                .not.toBe(true);
            expect(listener({ type: MESSAGE_TYPE.SAVE_SETTINGS, patch: { hideUpgrade: false } }, sender, reply))
                .not.toBe(true);
        });

        expect(requestMock).not.toHaveBeenCalled();
        expect(storageSetMock).not.toHaveBeenCalled();
        expect(reply).not.toHaveBeenCalled();
    });

    it.each([
        { storedSetting: { hideAskYouTube: false }, expected: false },
        { storedSetting: {}, expected: true },
    ])('keeps saved or default YouTube state after a Firefox view loses the request callback', async ({
        storedSetting,
        expected,
    }) => {
        const register = await useRealRegistration();
        const added = onAddedAddListenerMock.mock.calls[0]?.[0] as PermissionsListener;
        stored = { settings: storedSetting };
        containsMock.mockResolvedValue(true);
        vi.stubGlobal('chrome', {
            ...chrome,
            runtime: { ...chrome.runtime, getURL: (path: string) => `moz-extension://${EXTENSION_ID}/${path}` },
        });

        added({ origins: [YOUTUBE_ORIGIN] });

        expect(reconcileOptionalSiteMock).toHaveBeenCalledExactlyOnceWith('youtube', undefined);
        await expect(reconcileOptionalSiteMock.mock.results[0]?.value).resolves.toBeUndefined();
        expect(requestMock).not.toHaveBeenCalled();
        expect(stored.settings).toEqual(storedSetting);
        expect(register).toHaveBeenCalledTimes(expected ? 1 : 0);
        expect(injectIntoOpenTabsMock).toHaveBeenCalledTimes(expected ? 1 : 0);
        const { loadSettings } = await import('../../../src/common/settings');
        await expect(loadSettings()).resolves.toMatchObject({ hideAskYouTube: expected });
    });

    it('updates registrations on extension update and restores state on restart', async () => {
        const installed = onInstalledAddListenerMock.mock.calls[0]?.[0] as InstalledListener;
        const startup = onStartupAddListenerMock.mock.calls[0]?.[0] as () => void;
        const details: chrome.runtime.InstalledDetails = { reason: 'update', previousVersion: '0.2.0' };

        installed(details);

        expect(injectIntoOpenTabsMock).toHaveBeenCalledWith();
        expect(openOnboardingOnInstallMock).toHaveBeenCalledWith(details);
        expect(reconcileOptionalSiteMock).toHaveBeenCalledWith('calendar', { refresh: true });
        expect(reconcileOptionalSiteMock).toHaveBeenCalledWith('youtube', { refresh: true });
        reconcileOptionalSiteMock.mockClear();
        await vi.waitFor(() => expect(setBadgeTextMock).toHaveBeenCalledExactlyOnceWith({ text: 'NEW' }));

        startup();

        expect(reconcileOptionalSiteMock.mock.calls.map(([site]) => site)).toEqual(['calendar', 'youtube']);
        // The popup has not been opened yet, and the browser forgets the badge.
        await vi.waitFor(() => expect(setBadgeTextMock.mock.calls).toEqual(Array(2).fill([{ text: 'NEW' }])));
    });

    it('reconciles a matching grant even after the requesting view closes and handles removal independently', () => {
        const added = onAddedAddListenerMock.mock.calls[0]?.[0] as PermissionsListener;
        const removed = onRemovedAddListenerMock.mock.calls[0]?.[0] as PermissionsListener;

        added({ origins: ['https://example.com/*'] });
        removed({ origins: ['https://example.com/*'] });
        expect(reconcileOptionalSiteMock).not.toHaveBeenCalled();
        expect(injectIntoOpenTabsMock).not.toHaveBeenCalled();

        added({ origins: [CALENDAR_URL_PATTERN, YOUTUBE_ORIGIN] });
        expect(reconcileOptionalSiteMock.mock.calls.map(([site]) => site)).toEqual(['calendar', 'youtube']);
        reconcileOptionalSiteMock.mockClear();

        removed({ origins: [YOUTUBE_ORIGIN] });
        expect(reconcileOptionalSiteMock).toHaveBeenCalledExactlyOnceWith('youtube', { restore: true });
    });

    it('applies access to Gmail, Drive and Docs given later to the tabs that are already open', async () => {
        const added = onAddedAddListenerMock.mock.calls[0]?.[0] as PermissionsListener;
        const failure = new Error('tabs unavailable');
        injectIntoOpenTabsMock.mockRejectedValueOnce(failure);

        added({ origins: ['https://mail.google.com/*'] });
        await vi.waitFor(() => expect(console.debug).toHaveBeenCalledWith(expect.any(String), failure));
        added({ origins: ['https://docs.google.com/*', CALENDAR_URL_PATTERN, 'https://drive.google.com/*'] });

        expect(injectIntoOpenTabsMock.mock.calls).toEqual([
            [['https://mail.google.com/*']],
            [['https://drive.google.com/*', 'https://docs.google.com/*']],
        ]);
        expect(reconcileOptionalSiteMock).toHaveBeenCalledExactlyOnceWith('calendar', undefined);
    });

    it('applies a YouTube choice once even when storage reports the write', async () => {
        stored = { settings: { hideAskYouTube: false } };
        containsMock.mockResolvedValue(true);
        await useRealRegistration();
        storageSetMock.mockImplementation(async (items: Record<string, unknown>) => {
            const oldValue = stored.settings;
            stored = { ...stored, ...items };
            if ('settings' in items) {
                for (const [listener] of onStorageChangedMock.mock.calls) {
                    listener({ settings: { oldValue, newValue: items.settings } }, 'local');
                }
            }
        });

        await expect(sendFrom('popup')({
            type: MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE,
            enabled: true,
        })).resolves.toBe('applied');

        expect(stored.settings).toMatchObject({ hideAskYouTube: true });
        expect(chrome.scripting.getRegisteredContentScripts).toHaveBeenCalledTimes(1);
    });

    it('keeps YouTube changes out of the ordinary settings channel', () => {
        const listener = onMessageAddListenerMock.mock.calls[0]?.[0] as MessageListener;
        const sender = { id: EXTENSION_ID, url: chrome.runtime.getURL('popup.html') };
        const patch = { hideAskYouTube: false, hideGemini: false };

        expect(listener({ type: MESSAGE_TYPE.SAVE_SETTINGS, patch }, sender, vi.fn())).toBe(false);
        expect(storageSetMock).not.toHaveBeenCalled();
    });

    it('removes the NEW badge once the popup reports that it was opened', async () => {
        stored = { youtubeAnnouncement: 'pending' };
        const message = { type: MESSAGE_TYPE.FINISH_YOUTUBE_ANNOUNCEMENT };

        await expect(sendFrom('popup')(message)).resolves.toEqual({ ok: true });
        expect(setBadgeTextMock).toHaveBeenCalledExactlyOnceWith({ text: '' });
        expect(stored.youtubeAnnouncement).toBe('finished');

        storageGetMock.mockRejectedValueOnce(new Error('storage unavailable'));
        await expect(sendFrom('popup')(message)).resolves.toEqual({ ok: false });
    });
});
