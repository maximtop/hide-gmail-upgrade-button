/**
 * @file Programmatic content-script injection into tabs already open when
 * the extension is installed, updated or activated for an optional site.
 */

import { CONTENT_SCRIPT_FILE, REQUIRED_URL_PATTERNS } from '../common/constants';

/**
 * Injects the content script into every open tab matching the supplied URL
 * patterns. A failure on one tab (closed, discarded, not injectable) is
 * logged and never interrupts the rest. The content script itself guards
 * against double injection, so re-running is safe.
 *
 * @param urlPatterns Granted URL patterns to query. Defaults to the required
 * Gmail, Drive and Docs origins.
 * @param scriptFile Bundled content script to run on those tabs.
 */
export const injectIntoOpenTabs = async (
    urlPatterns: readonly string[] = REQUIRED_URL_PATTERNS,
    scriptFile = CONTENT_SCRIPT_FILE,
): Promise<void> => {
    const tabs = await chrome.tabs.query({ url: [...urlPatterns] });

    for (const tab of tabs) {
        if (typeof tab.id === 'number') {
            try {
                await chrome.scripting.executeScript({
                    target: { tabId: tab.id },
                    files: [scriptFile],
                });
            } catch (error) {
                console.debug(`Could not inject into tab ${tab.id}:`, error);
            }
        }
    }
};
