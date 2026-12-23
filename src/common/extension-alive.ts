/**
 * @file Tells a content script whether its extension is still there.
 */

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
