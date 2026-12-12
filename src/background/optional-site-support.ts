/**
 * @file Persistent optional-site registrations and restoration of open tabs.
 */

import { MESSAGE_TYPE, OPTIONAL_SITE } from '../common/constants';
import { readOptionalSiteAccess, readOptionalSiteFailure } from '../common/optional-site-access';
import { OPTIONAL_SITE_FAILURE_KEYS, OPTIONAL_SITES } from '../common/optional-sites';
import { loadSettings } from '../common/settings';

import { injectIntoOpenTabs } from './inject-open-tabs';
import { finishYouTubeAnnouncement } from './youtube-announcement';

import type { CalendarDisableMessage, OptionalSite, OptionalSiteDisableMessage } from '../common/messages';

const pending: Record<OptionalSite, Promise<void>> = {
    [OPTIONAL_SITE.CALENDAR]: Promise.resolve(),
    [OPTIONAL_SITE.YOUTUBE]: Promise.resolve(),
};
const unsavedRestorations = new Set<string>();

/**
 * Additional maintenance required by a lifecycle event.
 */
interface ReconciliationOptions {
    /**
     * Update the registration and inject into already open tabs.
     */
    refresh?: boolean;

    /**
     * Record a browser revocation, which may have left live scripts in tabs.
     */
    restore?: boolean;
}

/**
 * Reads the permission and preference that jointly control a site's activation.
 *
 * @param site Optional integration.
 *
 * @returns Whether the site's script should currently be active.
 */
const isActive = async (site: OptionalSite): Promise<boolean> => {
    const { settingKey } = OPTIONAL_SITES[site];
    const hasAccess = await readOptionalSiteAccess(site);
    return hasAccess && (!settingKey || (await loadSettings())[settingKey]);
};

/**
 * Broadcasts without a URL filter since a revoked grant may hide the tab URL.
 * Re-checks after the query so a current grant wins over queued restoration.
 *
 * @param site Optional integration to restore.
 *
 * @returns Whether restoration ran or the site became active again.
 */
const restoreOpenTabs = async (site: OptionalSite): Promise<boolean> => {
    const tabs = await chrome.tabs.query({});
    if (await isActive(site)) {
        return false;
    }

    const disable: OptionalSiteDisableMessage = { type: MESSAGE_TYPE.DISABLE_OPTIONAL_SITE, site };
    const legacy: CalendarDisableMessage = { type: MESSAGE_TYPE.DISABLE_GOOGLE_CALENDAR };
    const messages = site === OPTIONAL_SITE.CALENDAR ? [disable, legacy] : [disable];
    await Promise.all(tabs.map(async ({ id }) => {
        if (typeof id === 'number') {
            await Promise.allSettled(messages.map(async (message) => {
                await chrome.tabs.sendMessage(id, message);
            }));
        }
    }));
    return true;
};

/**
 * Compares expected assets, scope and timing while accepting browser defaults.
 *
 * @param current Registration reported by the browser.
 * @param expected Desired registration.
 *
 * @returns Whether the existing registration can stay in place.
 */
const matchesRegistration = (
    current: chrome.scripting.RegisteredContentScript,
    expected: chrome.scripting.RegisteredContentScript,
): boolean => {
    return JSON.stringify(current.matches) === JSON.stringify(expected.matches)
        && JSON.stringify(current.js) === JSON.stringify(expected.js)
        && JSON.stringify(current.css) === JSON.stringify(expected.css)
        && current.runAt === expected.runAt
        && current.persistAcrossSessions !== false;
};

/**
 * Preserves restoration intent if storage temporarily rejects the marker write.
 *
 * @param key Local storage key for the site's pending restoration.
 *
 * @returns Whether the marker was persisted.
 */
const rememberRestoration = async (key: string): Promise<boolean> => {
    try {
        await chrome.storage.local.set({ [key]: true });
        unsavedRestorations.delete(key);
        return true;
    } catch (error) {
        unsavedRestorations.add(key);
        console.debug('Could not persist pending optional-site restoration:', error);
        return false;
    }
};

/**
 * Aligns a site's registration and any tab work left by a previous operation.
 *
 * @param site Optional integration.
 * @param options Additional lifecycle work to perform.
 *
 * @returns Whether the site's active state was reconciled.
 */
const reconcile = async (site: OptionalSite, options: ReconciliationOptions): Promise<boolean> => {
    const {
        id,
        origin,
        scriptFile,
        stylesheetFile,
    } = OPTIONAL_SITES[site];
    const restoreKey = `optionalSiteNeedsRestore:${site}`;
    if (options.restore || unsavedRestorations.has(restoreKey)) {
        // The browser may already have removed the registration on revocation.
        await rememberRestoration(restoreKey);
    }
    const [registrations, failed, restoreState] = await Promise.all([
        chrome.scripting.getRegisteredContentScripts({ ids: [id] }),
        readOptionalSiteFailure(site),
        chrome.storage.local.get(restoreKey),
    ]);
    const current = registrations.find((registration) => registration.id === id);
    let hasStoredRestore = restoreState[restoreKey] === true;
    const needsRestore = hasStoredRestore || unsavedRestorations.has(restoreKey);

    const active = await isActive(site);
    if (active) {
        const registration: chrome.scripting.RegisteredContentScript = {
            id,
            matches: [origin],
            js: [scriptFile],
            css: [stylesheetFile],
            runAt: 'document_start',
            persistAcrossSessions: true,
        };
        const refresh = options.refresh || (current && !matchesRegistration(current, registration));
        // Updating leaves omitted fields intact. Re-register to restore browser defaults.
        const replace = current && (current.allFrames
            || current.excludeMatches?.length
            || current.world === 'MAIN'
            || current.matchOriginAsFallback);

        if (replace) {
            if (!needsRestore) {
                await rememberRestoration(restoreKey);
            }
            await chrome.scripting.unregisterContentScripts({ ids: [id] });
        }
        if (!current || replace) {
            await chrome.scripting.registerContentScripts([registration]);
        } else if (refresh) {
            await chrome.scripting.updateContentScripts([registration]);
        }
        if (!current || refresh || replace || failed) {
            await injectIntoOpenTabs([origin], scriptFile);
        }
    } else if (current || needsRestore) {
        if (!needsRestore) {
            // A later operation may find no registration even though tabs still need cleanup.
            hasStoredRestore = await rememberRestoration(restoreKey);
        }
        let restored: boolean;
        try {
            if (current) {
                await chrome.scripting.unregisterContentScripts({ ids: [id] });
            }
        } finally {
            restored = await restoreOpenTabs(site);
        }
        if (restored) {
            unsavedRestorations.delete(restoreKey);
            if (hasStoredRestore) {
                await chrome.storage.local.remove(restoreKey);
            }
        }
    }

    if (failed) {
        await chrome.storage.local.set({ [OPTIONAL_SITE_FAILURE_KEYS[site]]: false });
    }
    return active;
};

/**
 * Schedules work for a site after its preceding operation has settled. Each
 * operation reads the current browser and settings state when it runs.
 *
 * @param site Optional integration.
 * @param options Force a refresh or restoration if required by a lifecycle event.
 *
 * @returns Completion of this reconciliation, rejecting if work is unresolved.
 */
export const reconcileOptionalSite = (site: OptionalSite, options: ReconciliationOptions = {}): Promise<void> => {
    const operation = pending[site].then(async () => {
        try {
            const active = await reconcile(site, options);
            if (site === OPTIONAL_SITE.YOUTUBE && active) {
                await finishYouTubeAnnouncement().catch((error: unknown) => {
                    console.debug('Could not retire the YouTube announcement:', error);
                });
            }
        } catch (error) {
            await chrome.storage.local.set({ [OPTIONAL_SITE_FAILURE_KEYS[site]]: true }).catch((storageError) => {
                console.debug(`Could not record ${site} reconciliation failure:`, storageError);
            });
            throw error;
        }
    });
    pending[site] = operation.catch(() => {});
    return operation;
};
