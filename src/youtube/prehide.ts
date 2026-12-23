/**
 * @file Shared layout boundaries and rule for registered and already-open YouTube documents.
 */

/**
 * Marks a cell whose identity, visibility and dedicated layout were confirmed.
 */
export const YOUTUBE_HIDDEN_MARKER = 'data-hgub-youtube-hidden';

/**
 * Enables the packaged rule on the document root while the watcher is running.
 */
export const YOUTUBE_ACTIVE_MARKER = 'data-hgub-youtube-active';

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
