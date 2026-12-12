/**
 * @file Optional site registration and open-tab lifecycle.
 */

import {

    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { reconcileOptionalSite } from '../../../src/background/optional-site-support';
import { MESSAGE_TYPE } from '../../../src/common/constants';
import { readOptionalSiteFailure } from '../../../src/common/optional-site-access';

const calendarOrigin = 'https://calendar.google.com/*';
const youtubeOrigin = 'https://www.youtube.com/*';
const calendarRegistration = {
    id: 'google-calendar',
    matches: [calendarOrigin],
    js: ['content-script.js'],
    css: ['prehide.css'],
    runAt: 'document_start',
    persistAcrossSessions: true,
};
const youtubeRegistration = {
    id: 'youtube-ask',
    matches: [youtubeOrigin],
    js: ['youtube-content-script.js'],
    css: ['youtube-prehide.css'],
    runAt: 'document_start',
    persistAcrossSessions: true,
};

const contains = vi.fn();
const getRegistered = vi.fn();
const register = vi.fn();
const update = vi.fn();
const unregister = vi.fn();
const executeScript = vi.fn();
const query = vi.fn();
const sendMessage = vi.fn();

describe('optional site lifecycle', () => {
    let access: Set<string>;
    let registrations: Map<string, chrome.scripting.RegisteredContentScript>;
    let stored: Record<string, unknown>;

    beforeEach(() => {
        vi.resetAllMocks();
        access = new Set();
        registrations = new Map();
        stored = {};
        contains.mockImplementation(async ({ origins }: chrome.permissions.Permissions) => {
            return origins?.every((origin) => access.has(origin)) ?? false;
        });
        getRegistered.mockImplementation(async ({ ids }: { ids: string[] }) => {
            return ids.flatMap((id) => registrations.get(id) ?? []);
        });
        const saveRegistrations = async (scripts: chrome.scripting.RegisteredContentScript[]): Promise<void> => {
            scripts.forEach((script) => {
                registrations.set(script.id, script);
            });
        };
        register.mockImplementation(saveRegistrations);
        update.mockImplementation(async (scripts: chrome.scripting.RegisteredContentScript[]) => {
            scripts.forEach((script) => {
                registrations.set(script.id, { ...registrations.get(script.id), ...script });
            });
        });
        unregister.mockImplementation(async ({ ids }: { ids: string[] }) => {
            ids.forEach((id) => registrations.delete(id));
        });
        query.mockResolvedValue([{ id: 3 }, { id: 5 }, {}]);
        sendMessage.mockResolvedValue(undefined);
        executeScript.mockResolvedValue([]);
        vi.stubGlobal('chrome', {
            permissions: { contains },
            storage: {
                local: {
                    get: async (key: string) => ({ [key]: stored[key] }),
                    set: async (values: Record<string, unknown>) => {
                        Object.assign(stored, values);
                    },
                    remove: async (key: string) => {
                        delete stored[key];
                    },
                },
            },
            scripting: {
                getRegisteredContentScripts: getRegistered,
                registerContentScripts: register,
                updateContentScripts: update,
                unregisterContentScripts: unregister,
                executeScript,
            },
            tabs: { query, sendMessage },
        });
        vi.spyOn(console, 'debug').mockImplementation(() => {});
    });

    it.each([
        ['Calendar', [calendarOrigin], [calendarRegistration]],
        ['YouTube', [youtubeOrigin], [youtubeRegistration]],
        ['both', [calendarOrigin, youtubeOrigin], [calendarRegistration, youtubeRegistration]],
        ['neither', [], []],
    ] as const)('manages either grant independently and both together (%s)', async (_, origins, expected) => {
        access = new Set(origins);

        await Promise.all([reconcileOptionalSite('calendar'), reconcileOptionalSite('youtube')]);

        expect([...registrations.values()]).toEqual(expect.arrayContaining([...expected]));
        expect(registrations.size).toBe(expected.length);
        expect(query).toHaveBeenCalledTimes(origins.length);
        expect(executeScript).toHaveBeenCalledTimes(expected.length * 2);
        for (const registration of expected) {
            expect(query).toHaveBeenCalledWith({ url: registration.matches });
            expect(executeScript).toHaveBeenCalledWith({
                target: { tabId: 3 },
                files: registration.js,
            });
        }
        expect(sendMessage).not.toHaveBeenCalled();
    });

    it('keeps the YouTube preference off when browser settings regrant access', async () => {
        stored.settings = { hideAskYouTube: false };
        access.add(youtubeOrigin);

        await reconcileOptionalSite('youtube');

        expect(stored.settings).toEqual({ hideAskYouTube: false });
        expect(registrations.size).toBe(0);
        expect(query).not.toHaveBeenCalled();
    });

    it.each(['disable', 'revoke'] as const)(
        'restores open tabs after disable or revocation even without readable tab URLs (%s)',
        async (action) => {
            access.add(youtubeOrigin);
            await reconcileOptionalSite('youtube');
            query.mockClear();

            if (action === 'disable') {
                stored.settings = { hideAskYouTube: false };
            } else {
                access.delete(youtubeOrigin);
                registrations.delete(youtubeRegistration.id);
            }
            await reconcileOptionalSite('youtube', { restore: true });

            expect(registrations.has(youtubeRegistration.id)).toBe(false);
            expect(query).toHaveBeenCalledExactlyOnceWith({});
            for (const id of [3, 5]) {
                expect(sendMessage).toHaveBeenCalledWith(id, {
                    type: MESSAGE_TYPE.DISABLE_OPTIONAL_SITE,
                    site: 'youtube',
                });
            }
            expect(sendMessage).toHaveBeenCalledTimes(2);
            expect(access.has(youtubeOrigin)).toBe(action === 'disable');
        },
    );

    it.each(['disable', 'revoke'] as const)(
        'restores open tabs when writing the restoration marker fails (%s)',
        async (action) => {
            access.add(youtubeOrigin);
            await reconcileOptionalSite('youtube');
            query.mockClear();
            vi.spyOn(chrome.storage.local, 'set').mockRejectedValueOnce(new Error('storage write failed'));

            if (action === 'disable') {
                stored.settings = { hideAskYouTube: false };
                await reconcileOptionalSite('youtube');
            } else {
                access.delete(youtubeOrigin);
                registrations.delete(youtubeRegistration.id);
                await reconcileOptionalSite('youtube', { restore: true });
            }

            expect(registrations.has(youtubeRegistration.id)).toBe(false);
            expect(query).toHaveBeenCalledExactlyOnceWith({});
            expect(sendMessage).toHaveBeenCalledWith(3, { type: MESSAGE_TYPE.DISABLE_OPTIONAL_SITE, site: 'youtube' });
            await expect(readOptionalSiteFailure('youtube')).resolves.toBe(false);

            query.mockClear();
            await reconcileOptionalSite('youtube');
            expect(query).not.toHaveBeenCalled();
        },
    );

    it('retries pending restoration when the marker write and tab query both fail', async () => {
        access.add(youtubeOrigin);
        await reconcileOptionalSite('youtube');
        access.delete(youtubeOrigin);
        registrations.delete(youtubeRegistration.id);
        query.mockClear();
        vi.spyOn(chrome.storage.local, 'set').mockRejectedValueOnce(new Error('storage write failed'));
        query.mockRejectedValueOnce(new Error('tab query failed'));

        await expect(reconcileOptionalSite('youtube', { restore: true })).rejects.toThrow('tab query failed');
        expect(query).toHaveBeenCalledExactlyOnceWith({});
        expect(sendMessage).not.toHaveBeenCalled();
        await expect(readOptionalSiteFailure('youtube')).resolves.toBe(true);

        query.mockClear();
        await reconcileOptionalSite('youtube', { refresh: true });

        expect(query).toHaveBeenCalledExactlyOnceWith({});
        expect(sendMessage).toHaveBeenCalledWith(3, { type: MESSAGE_TYPE.DISABLE_OPTIONAL_SITE, site: 'youtube' });
        await expect(readOptionalSiteFailure('youtube')).resolves.toBe(false);
    });

    it('sends both Calendar cleanup messages for a pre-update or current receiver', async () => {
        query.mockResolvedValue([{ id: 8 }]);

        await reconcileOptionalSite('calendar', { restore: true });

        expect(query).toHaveBeenCalledExactlyOnceWith({});
        expect(sendMessage).toHaveBeenCalledWith(8, { type: MESSAGE_TYPE.DISABLE_OPTIONAL_SITE, site: 'calendar' });
        expect(sendMessage).toHaveBeenCalledWith(8, { type: 'disable-google-calendar' });
    });

    it('rapid regrant supersedes queued cleanup', async () => {
        access.add(youtubeOrigin);
        await reconcileOptionalSite('youtube');

        access.delete(youtubeOrigin);
        const removal = reconcileOptionalSite('youtube', { restore: true });
        access.add(youtubeOrigin);
        const added = reconcileOptionalSite('youtube');

        await Promise.all([removal, added]);
        expect(registrations.has(youtubeRegistration.id)).toBe(true);
        expect(sendMessage).not.toHaveBeenCalled();
    });

    it('rechecks effective state after the open-tab query before sending cleanup', async () => {
        access.add(youtubeOrigin);
        await reconcileOptionalSite('youtube');

        access.delete(youtubeOrigin);
        query.mockImplementationOnce(async () => {
            access.add(youtubeOrigin);
            return [{ id: 3 }];
        });
        await reconcileOptionalSite('youtube', { restore: true });
        await reconcileOptionalSite('youtube');

        expect(sendMessage).not.toHaveBeenCalled();
        expect(registrations.has(youtubeRegistration.id)).toBe(true);
    });

    it('finishes restoration when a re-enable during cleanup is quickly turned off again', async () => {
        access.add(youtubeOrigin);
        await reconcileOptionalSite('youtube');
        query.mockClear();
        let completeTabQuery: ((tabs: { id: number }[]) => void) | undefined;
        query.mockReturnValueOnce(new Promise<{ id: number }[]>((resolve) => {
            completeTabQuery = resolve;
        }));

        stored.settings = { hideAskYouTube: false };
        const firstDisable = reconcileOptionalSite('youtube');
        await vi.waitFor(() => {
            expect(query).toHaveBeenCalledExactlyOnceWith({});
        });
        expect(registrations.has(youtubeRegistration.id)).toBe(false);

        stored.settings = { hideAskYouTube: true };
        const reenable = reconcileOptionalSite('youtube');
        completeTabQuery?.([{ id: 3 }]);
        await firstDisable;
        expect(sendMessage).not.toHaveBeenCalled();

        stored.settings = { hideAskYouTube: false };
        await Promise.all([reenable, reconcileOptionalSite('youtube')]);

        expect(registrations.has(youtubeRegistration.id)).toBe(false);
        expect(query).toHaveBeenCalledTimes(2);
        expect(sendMessage).toHaveBeenCalledWith(3, { type: MESSAGE_TYPE.DISABLE_OPTIONAL_SITE, site: 'youtube' });
        await reconcileOptionalSite('youtube');
        expect(query).toHaveBeenCalledTimes(2);
    });

    it('a closed tab and a failed site operation do not prevent other work', async () => {
        access.add(calendarOrigin).add(youtubeOrigin);
        register.mockImplementationOnce(async () => {
            throw new Error('Calendar registration failed');
        });
        executeScript.mockRejectedValueOnce(new Error('tab closed'));

        const [calendar, youtube] = await Promise.allSettled([
            reconcileOptionalSite('calendar'),
            reconcileOptionalSite('youtube'),
        ]);

        expect(calendar.status).toBe('rejected');
        expect(youtube.status).toBe('fulfilled');
        expect(executeScript).toHaveBeenCalledTimes(2);
        expect(registrations.has(youtubeRegistration.id)).toBe(true);
        await expect(readOptionalSiteFailure('calendar')).resolves.toBe(true);
        await expect(readOptionalSiteFailure('youtube')).resolves.toBe(false);
    });

    it('restores all reachable tabs even if one closes and unregistration fails', async () => {
        access.add(calendarOrigin);
        await reconcileOptionalSite('calendar');

        access.delete(calendarOrigin);
        unregister.mockRejectedValueOnce(new Error('unregister failed'));
        sendMessage.mockRejectedValueOnce(new Error('tab closed'));
        await expect(reconcileOptionalSite('calendar', { restore: true })).rejects.toThrow('unregister failed');
        expect(sendMessage).toHaveBeenCalledWith(5, { type: MESSAGE_TYPE.DISABLE_OPTIONAL_SITE, site: 'calendar' });

        await reconcileOptionalSite('calendar');
        expect(registrations.has(calendarRegistration.id)).toBe(false);
        await expect(readOptionalSiteFailure('calendar')).resolves.toBe(false);
    });

    it('leaves tabs and registration alone when a permission read fails', async () => {
        contains.mockRejectedValueOnce(new Error('permission state unavailable'));
        access.add(youtubeOrigin);

        await expect(reconcileOptionalSite('youtube')).rejects.toThrow('permission state unavailable');

        expect(query).not.toHaveBeenCalled();
        expect(registrations.size).toBe(0);
        await expect(readOptionalSiteFailure('youtube')).resolves.toBe(true);
        await reconcileOptionalSite('youtube');
        expect(registrations.has(youtubeRegistration.id)).toBe(true);
        await expect(readOptionalSiteFailure('youtube')).resolves.toBe(false);
    });

    it('retries a failed initial permission read without querying tabs for a never-granted site', async () => {
        contains.mockRejectedValueOnce(new Error('permission state unavailable'));
        await expect(reconcileOptionalSite('youtube')).rejects.toThrow('permission state unavailable');
        await expect(readOptionalSiteFailure('youtube')).resolves.toBe(true);

        await reconcileOptionalSite('youtube', { refresh: true });

        expect(query).not.toHaveBeenCalled();
        expect(sendMessage).not.toHaveBeenCalled();
        expect(registrations.size).toBe(0);
        await expect(readOptionalSiteFailure('youtube')).resolves.toBe(false);
    });

    it('remembers a browser revocation across restart when the permission read failed', async () => {
        contains.mockRejectedValueOnce(new Error('permission state unavailable'));
        await expect(reconcileOptionalSite('youtube', { restore: true }))
            .rejects.toThrow('permission state unavailable');
        expect(query).not.toHaveBeenCalled();

        vi.resetModules();
        const restarted = await import('../../../src/background/optional-site-support');
        await restarted.reconcileOptionalSite('youtube');

        expect(query).toHaveBeenCalledExactlyOnceWith({});
        expect(sendMessage).toHaveBeenCalledWith(3, { type: MESSAGE_TYPE.DISABLE_OPTIONAL_SITE, site: 'youtube' });
        await expect(readOptionalSiteFailure('youtube')).resolves.toBe(false);
    });

    it('refreshes the current registration on update and repairs a stale one on restart', async () => {
        access.add(calendarOrigin).add(youtubeOrigin);
        registrations.set(calendarRegistration.id, calendarRegistration as chrome.scripting.RegisteredContentScript);
        registrations.set(youtubeRegistration.id, {
            ...youtubeRegistration,
            js: ['old-youtube.js'],
            runAt: 'document_idle',
        });

        await Promise.all([
            reconcileOptionalSite('calendar', { refresh: true }),
            reconcileOptionalSite('youtube'),
        ]);

        expect(update).toHaveBeenCalledWith([calendarRegistration]);
        expect(update).toHaveBeenCalledWith([youtubeRegistration]);
        expect(executeScript).toHaveBeenCalledTimes(4);
        await Promise.all([reconcileOptionalSite('calendar'), reconcileOptionalSite('youtube')]);
        expect(executeScript).toHaveBeenCalledTimes(4);
        expect(update).toHaveBeenCalledTimes(2);
    });

    it.each([
        { excludeMatches: [youtubeOrigin] },
        { allFrames: true },
        { world: 'MAIN' as const },
        { matchOriginAsFallback: true },
    ])('repairs a registration with stale scope or execution settings (%o)', async (extra) => {
        access.add(youtubeOrigin);
        registrations.set(youtubeRegistration.id, {
            ...youtubeRegistration,
            runAt: 'document_start',
            ...extra,
        });

        await reconcileOptionalSite('youtube');

        expect(registrations.get(youtubeRegistration.id)).toEqual(youtubeRegistration);
        expect(executeScript).toHaveBeenCalledWith({
            target: { tabId: 3 },
            files: ['youtube-content-script.js'],
        });
    });

    it.each([false, true])('retries incomplete injection using the current state (changed: %s)', async (changed) => {
        access.add(youtubeOrigin);
        query.mockRejectedValueOnce(new Error('tab query failed'));

        await expect(reconcileOptionalSite('youtube')).rejects.toThrow('tab query failed');
        expect(registrations.has(youtubeRegistration.id)).toBe(true);
        await expect(readOptionalSiteFailure('youtube')).resolves.toBe(true);

        query.mockRejectedValueOnce(new Error('tab query still failed'));
        await expect(reconcileOptionalSite('youtube')).rejects.toThrow('tab query still failed');
        await expect(readOptionalSiteFailure('youtube')).resolves.toBe(true);

        if (changed) {
            stored.settings = { hideAskYouTube: false };
        }
        query.mockClear();
        await reconcileOptionalSite('youtube');

        expect(query).toHaveBeenCalledExactlyOnceWith(changed ? {} : { url: [youtubeOrigin] });
        expect(registrations.has(youtubeRegistration.id)).toBe(!changed);
        expect(executeScript).toHaveBeenCalledTimes(changed ? 0 : 2);
        expect(sendMessage).toHaveBeenCalledTimes(changed ? 2 : 0);
        await expect(readOptionalSiteFailure('youtube')).resolves.toBe(false);
    });

    it.each([false, true])('retries incomplete restoration using the current state (changed: %s)', async (changed) => {
        access.add(youtubeOrigin);
        await reconcileOptionalSite('youtube');
        access.delete(youtubeOrigin);
        query.mockRejectedValueOnce(new Error('tab query failed'));

        await expect(reconcileOptionalSite('youtube', { restore: true })).rejects.toThrow('tab query failed');
        expect(registrations.has(youtubeRegistration.id)).toBe(false);
        await expect(readOptionalSiteFailure('youtube')).resolves.toBe(true);

        if (changed) {
            access.add(youtubeOrigin);
        }
        query.mockClear();
        executeScript.mockClear();
        await reconcileOptionalSite('youtube');

        expect(query).toHaveBeenCalledExactlyOnceWith(changed ? { url: [youtubeOrigin] } : {});
        expect(registrations.has(youtubeRegistration.id)).toBe(changed);
        expect(executeScript).toHaveBeenCalledTimes(changed ? 2 : 0);
        expect(sendMessage).toHaveBeenCalledTimes(changed ? 0 : 2);
        await expect(readOptionalSiteFailure('youtube')).resolves.toBe(false);
    });
});
