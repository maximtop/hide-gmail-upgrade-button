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
 * Requests access or removes Calendar access directly from a user gesture.
 * Re-reads the browser's permission even when the operation reports an error.
 *
 * @param site Optional integration.
 * @param enabled Requested access state.
 *
 * @returns Current access. Rejects when the state cannot be confirmed.
 */
export const changeOptionalSiteAccess = async (site: OptionalSite, enabled: boolean): Promise<boolean> => {
    const request = { origins: [OPTIONAL_SITES[site].origin] };

    try {
        if (enabled) {
            await chrome.permissions.request(request);
        } else if (site === OPTIONAL_SITE.CALENDAR) {
            await chrome.permissions.remove(request);
        }
    } catch {
        // The browser may have already changed access before reporting an error.
    }
    return readOptionalSiteAccess(site);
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
