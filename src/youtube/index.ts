/**
 * @file Activates and restores the YouTube page in the extension's isolated world.
 */

import { MESSAGE_TYPE, OPTIONAL_SITE, YOUTUBE_HOSTNAME } from '../common/constants';
import { isExtensionAlive } from '../common/extension-alive';

import { startYouTubeHiding } from './hiding';

import type { ExtensionMessage } from '../common/messages';

declare global {
    /**
     * Extension-world state shared by programmatic and registered injections.
     */
    interface Window {
        /**
         * Set only while the YouTube content script owns this document.
         */
        hgubYouTubeContentScriptLoaded?: boolean;
    }
}

if (window.location.hostname === YOUTUBE_HOSTNAME && !window.hgubYouTubeContentScriptLoaded) {
    const stop = startYouTubeHiding(document, isExtensionAlive);
    window.hgubYouTubeContentScriptLoaded = true;

    const handleMessage = (
        message: ExtensionMessage | null | undefined,
        sender: chrome.runtime.MessageSender,
    ): void => {
        if (
            sender.id === chrome.runtime.id
            && message?.type === MESSAGE_TYPE.DISABLE_OPTIONAL_SITE
            && message.site === OPTIONAL_SITE.YOUTUBE
            && window.location.hostname === YOUTUBE_HOSTNAME
        ) {
            stop();
            chrome.runtime.onMessage.removeListener(handleMessage);
            delete window.hgubYouTubeContentScriptLoaded;
        }
    };

    chrome.runtime.onMessage.addListener(handleMessage);
}
