/**
 * @file Tells a content script whether its extension is still there and which script owns the page.
 */

/**
 * Sent on the document by a starting script, so that the one of an earlier version leaves the
 * page to it. Keep the name: the two scripts come from different versions.
 *
 * Safari needs it: after an update the old script still sees its `chrome.runtime.id` there, so
 * it does not notice that it was cut off (seen in WebKit 26.6.2).
 */
export const TAKEOVER_EVENT = 'hgub-takeover';

/**
 * Checks whether this script still belongs to a running extension.
 *
 * Chrome leaves content scripts running in open tabs when the extension is updated, turned off or
 * removed. Such a script no longer hears about settings, so it has to stop by itself. After an
 * update a new script takes the tab over. Otherwise nobody does until the tab is reloaded.
 *
 * @returns Whether the extension can still be reached.
 */
export const isExtensionAlive = (): boolean => {
    return Boolean(chrome.runtime?.id);
};
