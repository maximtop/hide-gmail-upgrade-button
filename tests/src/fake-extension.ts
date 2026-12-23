/**
 * @file Stand-in for the browser and the background worker behind an extension page under test.
 */

import { vi } from 'vitest';

import { MESSAGE_TYPE, OPTIONAL_SITE, YOUTUBE_PREFERENCE_FAILURE_STORAGE_KEY } from '../../src/common/constants';
import { OPTIONAL_SITES } from '../../src/common/optional-sites';
import { SETTINGS_STORAGE_KEY, validateSettings } from '../../src/common/settings';

import type { ExtensionMessage, OptionalSite } from '../../src/common/messages';
import type { Settings } from '../../src/common/settings';

type PermissionsListener = (permissions: chrome.permissions.Permissions) => void;

type StorageListener = Parameters<typeof chrome.storage.onChanged.addListener>[0];

/**
 * Installs a `chrome` global whose permissions, storage and worker affect each
 * other like the real ones. Every call is a mock, so a test can delay or break it.
 *
 * @param texts Catalog entries; a missing one reads as its own key.
 *
 * @returns Handles for changing the state behind the page and for observing it.
 */
export const installFakeExtension = (texts: Record<string, string> = {}) => {
    const stored: Record<string, unknown> = {};
    const granted = new Set<string>();
    const listeners = {
        added: [] as PermissionsListener[],
        removed: [] as PermissionsListener[],
        stored: [] as StorageListener[],
        pinned: [] as (() => void)[],
    };

    const store = (items: Record<string, unknown>): void => {
        Object.assign(stored, items);
        const changes = Object.fromEntries(Object.entries(items).map(([key, newValue]) => [key, { newValue }]));
        for (const listener of listeners.stored) {
            listener(changes, 'local');
        }
    };

    const setAccess = (site: OptionalSite, hasAccess: boolean): void => {
        const { origin } = OPTIONAL_SITES[site];
        if (hasAccess) {
            granted.add(origin);
        } else {
            granted.delete(origin);
        }
        for (const listener of hasAccess ? listeners.added : listeners.removed) {
            listener({ origins: [origin] });
        }
    };

    const readSettings = (): Settings => {
        return validateSettings(stored[SETTINGS_STORAGE_KEY]);
    };

    const saveSettings = (patch: Partial<Settings>): Settings => {
        const settings = { ...readSettings(), ...patch };
        store({ [SETTINGS_STORAGE_KEY]: settings });
        return settings;
    };

    // The page may only ask about one exact origin at a time.
    const siteOf = ({ origins = [] }: chrome.permissions.Permissions): OptionalSite => {
        return Object.values(OPTIONAL_SITE).find((site) => {
            return origins.length === 1 && origins[0] === OPTIONAL_SITES[site].origin;
        }) as OptionalSite;
    };

    // What the user answers when the browser asks for access.
    const answer = vi.fn<(site: OptionalSite) => Promise<boolean>>().mockResolvedValue(true);

    const askForAccess = async (site: OptionalSite): Promise<boolean> => {
        const accepted = await answer(site);
        if (accepted) {
            setAccess(site, true);
        }
        return accepted;
    };

    const contains = vi.fn(async (site: OptionalSite) => granted.has(OPTIONAL_SITES[site].origin));
    const remove = vi.fn(async (site: OptionalSite) => {
        setAccess(site, false);
        return true;
    });
    const readStorage = vi.fn(async (key: string): Promise<Record<string, unknown>> => ({ [key]: stored[key] }));
    const getUserSettings = vi.fn().mockResolvedValue({ isOnToolbar: false });

    const worker = vi.fn(async (message: ExtensionMessage): Promise<unknown> => {
        switch (message.type) {
            case MESSAGE_TYPE.SAVE_SETTINGS: {
                return { ok: true, settings: saveSettings(message.patch) };
            }
            case MESSAGE_TYPE.REQUEST_YOUTUBE_ENABLE: {
                if (!await askForAccess(OPTIONAL_SITE.YOUTUBE)) {
                    return 'declined';
                }
                saveSettings({ hideAskYouTube: true });
                return 'applied';
            }
            case MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE: {
                saveSettings({ hideAskYouTube: message.enabled });
                return 'applied';
            }
            case MESSAGE_TYPE.READ_YOUTUBE_PREFERENCE_FAILURE: {
                return { ok: true, failure: stored[YOUTUBE_PREFERENCE_FAILURE_STORAGE_KEY] ?? null };
            }
            default: {
                return { ok: true };
            }
        }
    });

    vi.stubGlobal('chrome', {
        i18n: { getMessage: (key: string) => texts[key] ?? key },
        runtime: {
            id: 'test-id',
            getURL: (file: string) => `chrome-extension://test-id/${file}`,
            getManifest: () => ({ version: '2.3.4' }),
            sendMessage: worker,
        },
        permissions: {
            contains: (permissions: chrome.permissions.Permissions) => contains(siteOf(permissions)),
            request: (permissions: chrome.permissions.Permissions) => askForAccess(siteOf(permissions)),
            remove: (permissions: chrome.permissions.Permissions) => remove(siteOf(permissions)),
            onAdded: { addListener: (listener: PermissionsListener) => listeners.added.push(listener) },
            onRemoved: { addListener: (listener: PermissionsListener) => listeners.removed.push(listener) },
        },
        storage: {
            local: { get: readStorage },
            onChanged: { addListener: (listener: StorageListener) => listeners.stored.push(listener) },
        },
        action: {
            getUserSettings,
            onUserSettingsChanged: { addListener: (listener: () => void) => listeners.pinned.push(listener) },
        },
    });

    return {
        answer,
        contains,
        remove,
        readStorage,
        getUserSettings,
        worker,
        store,
        setAccess,
        readSettings,
        saveSettings,
        setPinned: (isOnToolbar: boolean): void => {
            getUserSettings.mockResolvedValue({ isOnToolbar });
            for (const listener of listeners.pinned) {
                listener();
            }
        },
    };
};
