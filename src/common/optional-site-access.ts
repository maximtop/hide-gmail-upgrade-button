/**
 * @file Exact optional host permission requests, confirmation and event notifications.
 */

import { OPTIONAL_SITE, SITE_RESULT } from './constants';
import { OPTIONAL_SITE_FAILURE_KEYS, OPTIONAL_SITES } from './optional-sites';

import type { OptionalSite } from './messages';

/**
 * Reads the browser's current grant for a site.
 *
 * @param site Optional integration.
 *
 * @returns Whether the browser currently grants the exact optional origin.
 */
export const readOptionalSiteAccess = async (site: OptionalSite): Promise<boolean> => {
    return chrome.permissions.contains({ origins: [OPTIONAL_SITES[site].origin] });
};

/**
 * An access request can be declined even if a separate grant arrives concurrently.
 */
type PermissionRequestResult = typeof SITE_RESULT.GRANTED | typeof SITE_RESULT.DECLINED | typeof SITE_RESULT.FAILED;

/**
 * Requests the exact origin from a user gesture and classifies the result
 * after checking current access. A definite decline retains its meaning even
 * if a separate grant occurs before the read completes.
 *
 * @param site Optional integration.
 *
 * @returns Confirmed access, a definite decline or an unconfirmed request.
 */
export const requestOptionalSiteAccess = async (site: OptionalSite): Promise<PermissionRequestResult> => {
    let declined = false;
    try {
        declined = !await chrome.permissions.request({ origins: [OPTIONAL_SITES[site].origin] });
    } catch {
        // A request can report an error after changing the permission.
    }

    const granted = await readOptionalSiteAccess(site).catch(() => false);
    if (declined) {
        return SITE_RESULT.DECLINED;
    }
    return granted ? SITE_RESULT.GRANTED : SITE_RESULT.FAILED;
};

/**
 * Notifies the caller to refresh permission state after a matching browser event.
 *
 * @param site Optional integration.
 * @param onChange Called for an added or removed grant for this site.
 *
 * @returns Unsubscribe function.
 */
export const subscribeToOptionalSiteAccess = (site: OptionalSite, onChange: () => void): (() => void) => {
    const listener = (permissions: chrome.permissions.Permissions): void => {
        if (permissions.origins?.includes(OPTIONAL_SITES[site].origin)) {
            onChange();
        }
    };
    chrome.permissions.onAdded.addListener(listener);
    chrome.permissions.onRemoved.addListener(listener);
    return () => {
        chrome.permissions.onAdded.removeListener(listener);
        chrome.permissions.onRemoved.removeListener(listener);
    };
};

/**
 * Reads the background's last unresolved operation flag for this site.
 *
 * @param site Optional integration.
 *
 * @returns Whether registration or open-tab work still needs reconciliation.
 */
export const readOptionalSiteFailure = async (site: OptionalSite): Promise<boolean> => {
    const key = OPTIONAL_SITE_FAILURE_KEYS[site];
    const stored = await chrome.storage.local.get(key);
    return stored[key] === true;
};

/**
 * Keeps a view's Calendar controls in sync with browser access. A gesture
 * supersedes earlier reads and confirms the result after the prompt settles.
 *
 * @param render Shows the confirmed state or restores the prior choice on a read error.
 *
 * @returns Actions to initialize the view and change Calendar access.
 */
export const createCalendarAccess = (render: (granted: boolean) => void) => {
    const site = OPTIONAL_SITE.CALENDAR;
    let revision = 0;
    let pending = false;

    const refresh = async (): Promise<void> => {
        if (pending) {
            return;
        }
        revision += 1;
        const current = revision;
        const granted = await readOptionalSiteAccess(site).catch(() => undefined);
        if (current === revision && granted !== undefined) {
            render(granted);
        }
    };

    subscribeToOptionalSiteAccess(site, () => {
        void refresh();
    });

    const change = async (enabled: boolean): Promise<boolean | undefined> => {
        revision += 1;
        pending = true;
        const request = { origins: [OPTIONAL_SITES[site].origin] };
        try {
            if (enabled) {
                await chrome.permissions.request(request);
            } else {
                await chrome.permissions.remove(request);
            }
        } catch {
            // The browser may have already changed access before reporting an error.
        }
        const granted = await readOptionalSiteAccess(site).catch(() => undefined);
        pending = false;
        render(granted ?? !enabled);
        return granted;
    };

    return { refresh, change };
};
