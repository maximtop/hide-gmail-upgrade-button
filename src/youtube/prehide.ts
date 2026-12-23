/**
 * @file Shared layout boundaries and rule for registered and already-open YouTube documents.
 */

/**
 * Marks a cell whose identity, visibility and dedicated layout were confirmed.
 */
export const YOUTUBE_HIDDEN_MARKER = 'data-hgub-ask-youtube-hidden';

/**
 * Enables the packaged rule on the document root while the watcher is running.
 */
export const YOUTUBE_ACTIVE_MARKER = 'data-hgub-ask-youtube-active';

/**
 * Both markers as 0.6.0 and 0.7.0 named them. Do not use these names again.
 *
 * After an update Chrome leaves the script of such a version in the open tabs. It takes off every
 * mark of its own name that it does not expect, so a newer script that recognises other buttons
 * would keep putting its marks back, and the tab would freeze. Firefox removes the script but not
 * its rule. With the same name on the root, that rule would hide reused copies of marked cells.
 */
export const YOUTUBE_RETIRED_MARKERS: readonly string[] = ['data-hgub-youtube-hidden', 'data-hgub-youtube-active'];

/**
 * Selects only the layout cells dedicated to the two Ask buttons.
 */
export const YOUTUBE_CELL_LAYOUTS = {
    search: {
        anchor: 'ytd-masthead',
        root: 'yt-searchbox[role="search"]',
        // Typing moves the same dedicated cell into the search actions row.
        cell: '> .ytSearchboxComponentInputWrapper > .ytSearchboxComponentInputContainer'
            + ' > :is(.ytSearchboxComponentInputBox, .ytSearchboxComponentActions) > div[client-ve-type="307188"]',
    },
    watch: {
        anchor: 'ytd-watch-metadata',
        root: '> #above-the-fold > #top-row > #actions',
        cell: '> #actions-inner > #menu > ytd-menu-renderer > #flexible-item-buttons > yt-button-view-model',
    },
} as const;

const HIDDEN_CELLS = Object.entries(YOUTUBE_CELL_LAYOUTS).map(([name, { anchor, root, cell }]) => {
    return `:root[${YOUTUBE_ACTIVE_MARKER}] ${anchor} ${root} ${cell}[${YOUTUBE_HIDDEN_MARKER}="${name}"]`;
}).join(',\n');

/**
 * Registered at document start and applied in open tabs by the content script.
 * Only an active watcher can collapse a marked cell, even when YouTube has
 * copied a mark onto a detached node and later inserts it again.
 */
export const YOUTUBE_PREHIDE_CSS = `
${HIDDEN_CELLS} {
    display: none !important;
}
`;
