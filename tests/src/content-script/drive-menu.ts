/**
 * @file Stand-in for the context menus of Google Drive, captured live on 2026-12-24: the groups of
 * a spreadsheet, a document and a folder, the usage log ids and the nesting of a submenu. Like the
 * live menu, it moves the focus through enabled items and cannot focus one hidden with CSS.
 */

import { SPARKLE_ICON } from './my-drive-fixture';

const SEPARATOR = '<li role="separator"></li>';

const item = (id: string, log: string, attributes = '', content = id): string => {
    return `<li id="${id}" role="menuitem" tabindex="-1" jslog="${log}; track:click" ${attributes}>${content}</li>`;
};

const SPARKLE = `<svg><path d="${SPARKLE_ICON}"></path></svg>`;

const ASK = item('ask-item', '258207', 'data-key="13"', `${SPARKLE}<span>Ask Gemini</span><span>New</span>`);

/**
 * Items that can stand in one group with Ask Gemini.
 */
export const GROUP = {
    alone: '',
    document: item('audio', '299666', 'data-key="16"', `${SPARKLE}<span>Create an audio overview</span>`),
    folder: item('moves', '299827', 'aria-disabled="true"', 'Suggest file moves'),
};

/**
 * Opens a menu the way Drive does: as new nodes at the end of the page.
 *
 * @param after Items after Ask Gemini in its group.
 * @param before Items before it in the same group.
 */
export const openDriveMenu = (after: string, before = ''): void => {
    document.querySelector('ul[role="menu"]')?.remove();
    document.body.insertAdjacentHTML('beforeend', `
        <ul role="menu" tabindex="-1">
            ${item('download', '59058')}
            ${item('copy', '178489')}
            ${SEPARATOR}
            ${before}${ASK}${after}
            ${SEPARATOR}
            <li role="presentation">
                <div id="share-item" role="menuitem" tabindex="-1">Share</div>
                <ul role="menu">${item('link', '62230')}</ul>
            </li>
            ${item('trash', '59068')}
        </ul>`);
    const menu = document.querySelector('ul[role="menu"]') as HTMLElement;
    menu.addEventListener('keydown', (event) => {
        const items = Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])'))
            .filter((candidate) => candidate.closest('[role="menu"]') === menu);
        const step = { ArrowDown: 1, ArrowUp: -1 }[event.key] ?? 0;
        const index = items.indexOf(document.activeElement as HTMLElement);
        const next = index < 0 ? undefined : items[index + step];
        if (next && getComputedStyle(next).display !== 'none') {
            next.focus();
        }
    });
};

/**
 * Lists the visible top-level rows of the open menu.
 *
 * @returns Ids of the items, `--` for a separator.
 */
export const visibleRows = (): string[] => {
    return Array.from(document.querySelector('ul[role="menu"]')?.children ?? [])
        .filter((row) => getComputedStyle(row).display !== 'none')
        .map((row) => {
            return row.getAttribute('role') === 'separator' ? '--' : row.id || row.firstElementChild?.id || '';
        });
};
