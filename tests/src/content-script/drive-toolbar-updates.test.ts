/**
 * @file My Drive toolbar detection and restoration after DOM changes.
 *
 * @vitest-environment happy-dom
 */

import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { DEFAULT_SETTINGS } from '../../../src/common/settings';
import { findDriveSelectionGemini, findToolbarLeftovers } from '../../../src/content-script/detector';
import { createHidingWatcher } from '../../../src/content-script/watcher';

import {
    BYSTANDERS,
    clearSelection,
    isHidden,
    NO_BRAND,
    renderLiveMyDrive,
    selectFolder,
    SHARE_ICON,
    SPARKLE_ICON,
} from './my-drive-fixture';

import type { Variant } from './my-drive-fixture';
import type { HidingWatcher } from '../../../src/content-script/watcher';

const WAIT_MS = 15;

const sleep = (ms: number) => {
    return new Promise((resolve) => {
        setTimeout(resolve, ms);
    });
};

/**
 * happy-dom keeps each MutationObserver listener behind a WeakRef, so a
 * garbage collection in the middle of a test silences the observer.
 */
class StrongRef<T> {
    readonly #value: T;

    constructor(value: T) {
        this.#value = value;
    }

    deref(): T {
        return this.#value;
    }
}

const el = (id: string): HTMLElement => {
    return document.getElementById(id) as HTMLElement;
};

const divider = (): HTMLElement => {
    return document.querySelector('#group + div') as HTMLElement;
};

const expectBystandersVisible = (): void => {
    expect(BYSTANDERS.filter(isHidden)).toEqual([]);
};

describe('My Drive toolbar updates', () => {
    let watcher: HidingWatcher;
    let location: { hostname: string; pathname: string };
    let navigation: EventTarget;

    const start = (variant: Variant = { name: 'live' }): void => {
        renderLiveMyDrive(variant);
        watcher = createHidingWatcher(document);
        watcher.start();
    };

    beforeEach(() => {
        location = { hostname: 'drive.google.com', pathname: '/drive/u/0/my-drive' };
        navigation = new EventTarget();
        vi.stubGlobal('location', location);
        vi.stubGlobal('navigation', navigation);
        vi.stubGlobal('WeakRef', StrongRef);
    });

    afterEach(() => {
        watcher?.stop();
        vi.unstubAllGlobals();
    });

    describe('emptied prompt cell', () => {
        it('hides the cell and nothing above it', () => {
            start();

            expect(el('cell').style.display).toBe('none');
            expect(el('filter-panel').hasAttribute('data-hgub-hidden')).toBe(false);
            expectBystandersVisible();
        });

        it.each<[string, () => Node]>([
            ['a text label', () => document.createTextNode('Suggested')],
            ['a control', () => Object.assign(document.createElement('button'), { textContent: 'More' })],
            ['an unknown empty element with an id', () => Object.assign(document.createElement('div'), { id: 'x' })],
        ])('restores the cell when %s appears beside the toolbar, and hides it again afterwards', async (_, make) => {
            start();
            const added = make();

            el('cell').append(added);
            await sleep(WAIT_MS);
            expect(el('cell').hasAttribute('data-hgub-hidden')).toBe(false);
            expect(isHidden('gemini')).toBe(true);
            expect(isHidden('moves')).toBe(true);

            added.parentNode?.removeChild(added);
            await sleep(WAIT_MS);
            expect(el('cell').style.display).toBe('none');
        });

        it.each(['tabindex', 'aria-live', 'id', 'jsaction'])(
            'restores the cell when the divider gains %s and hides it on the next pass after removal',
            async (attribute) => {
                const variant: Variant = { name: 'attribute' };
                start(variant);

                divider().setAttribute(attribute, '0');
                await sleep(WAIT_MS);
                expect(el('cell').hasAttribute('data-hgub-hidden')).toBe(false);
                expect(isHidden('gemini')).toBe(true);

                // Losing the attribute is not observed outside a hidden container:
                // the cell collapses again with the next toolbar pass.
                divider().removeAttribute(attribute);
                selectFolder(variant);
                await sleep(WAIT_MS);
                clearSelection(variant);
                await sleep(WAIT_MS);
                expect(el('cell').style.display).toBe('none');
            },
        );

        it('keeps the cell hidden when the divider only changes class', async () => {
            start();

            divider().className = 'renamed-by-drive';
            await sleep(WAIT_MS);

            expect(el('cell').style.display).toBe('none');
        });

        it('restores the cell when a whitespace text node of the divider turns into text', async () => {
            start({ name: 'whitespace', dividerContent: ' ' });
            expect(el('cell').style.display).toBe('none');

            (divider().firstChild as Text).data = 'New';
            await sleep(WAIT_MS);

            expect(el('cell').hasAttribute('data-hgub-hidden')).toBe(false);
        });

        it('hides the new copies when Drive re-renders the toolbar, then the cell', async () => {
            start();
            const toolbarCopy = el('prompt-toolbar').outerHTML.replace(/ data-hgub-[a-z-]+="[^"]*"/g, '')
                .replace(/display: none;/g, '');

            el('prompt-toolbar').outerHTML = toolbarCopy;
            await sleep(WAIT_MS);
            expect(isHidden('gemini')).toBe(true);
            expect(el('cell').style.display).toBe('none');

            const cellCopy = el('cell').cloneNode(true) as HTMLElement;
            cellCopy.querySelectorAll('[data-hgub-hidden]').forEach((node) => {
                node.removeAttribute('data-hgub-hidden');
                node.removeAttribute('data-hgub-original-display');
                (node as HTMLElement).style.removeProperty('display');
            });
            cellCopy.removeAttribute('data-hgub-hidden');
            cellCopy.removeAttribute('data-hgub-original-display');
            cellCopy.style.display = '';
            el('cell').replaceWith(cellCopy);
            await sleep(WAIT_MS);
            expect(el('cell')).toBe(cellCopy);
            expect(cellCopy.style.display).toBe('none');
            expectBystandersVisible();
        });

        it('never hides the panel while the filters have not rendered yet', async () => {
            renderLiveMyDrive({ name: 'lazy' });
            const filtersCell = el('filters-cell');
            const mounted = Array.from(filtersCell.childNodes);
            // Before the filters mount, their cell is an empty, attribute-free box.
            filtersCell.replaceChildren();
            filtersCell.removeAttribute('jscontroller');
            filtersCell.removeAttribute('id');
            const panel = el('filter-panel');
            watcher = createHidingWatcher(document);
            watcher.start();

            expect(panel.hasAttribute('data-hgub-hidden')).toBe(false);
            expect(el('bar').hasAttribute('data-hgub-hidden')).toBe(false);
            expect(el('cell').style.display).toBe('none');

            filtersCell.append(...mounted);
            await sleep(WAIT_MS);
            expect(isHidden('filter-0')).toBe(false);
            expect(el('cell').style.display).toBe('none');
        });

        it('leaves the group alone while Drive keeps a chip mounted but not displayed', async () => {
            renderLiveMyDrive({ name: 'kept' });
            el('moves-wrap').style.display = 'none';
            watcher = createHidingWatcher(document);
            watcher.applySettings({ ...DEFAULT_SETTINGS, hideFileMoves: false });
            watcher.start();

            expect(isHidden('gemini')).toBe(true);
            expect(el('cell').hasAttribute('data-hgub-hidden')).toBe(false);
            expect(el('group').hasAttribute('data-hgub-hidden')).toBe(false);

            el('moves-wrap').style.display = '';
            expect(isHidden('moves')).toBe(false);
        });

        it('follows each preference: restores the cell for a chip switched back on', () => {
            start();
            expect(el('cell').style.display).toBe('none');

            watcher.applySettings({ ...DEFAULT_SETTINGS, hideFileMoves: false });
            expect(el('cell').hasAttribute('data-hgub-hidden')).toBe(false);
            expect(isHidden('moves')).toBe(false);
            expect(isHidden('divider')).toBe(false);
            expect(isHidden('gemini')).toBe(true);

            watcher.applySettings(DEFAULT_SETTINGS);
            expect(el('cell').style.display).toBe('none');

            watcher.applySettings({ ...DEFAULT_SETTINGS, hideGemini: false, hideFileMoves: false });
            expect(document.querySelectorAll('[data-hgub-hidden]').length).toBe(0);
            expect(el('cell').getAttribute('style')).toBeNull();
        });

        it('restores everything on leaving My Drive and hides again on return', async () => {
            start();

            location.pathname = '/drive/u/0/shared-with-me';
            navigation.dispatchEvent(new Event('currententrychange'));
            await sleep(WAIT_MS);
            expect(document.querySelectorAll('[data-hgub-hidden]').length).toBe(0);

            location.pathname = '/drive/u/1/my-drive';
            navigation.dispatchEvent(new Event('currententrychange'));
            await sleep(WAIT_MS);
            expect(el('cell').style.display).toBe('none');
        });

        it('settles without observer feedback', async () => {
            start();
            await sleep(WAIT_MS);
            let mutations = 0;
            const counter = new MutationObserver((records) => {
                mutations += records.length;
            });
            counter.observe(document.body, { subtree: true, childList: true, attributes: true });

            el('files').insertAdjacentHTML('beforeend', '<div role="row">Doc</div>');
            await sleep(WAIT_MS);
            const settled = mutations;
            await sleep(WAIT_MS * 4);
            counter.disconnect();

            expect(mutations).toBe(settled);
        });
    });

    describe('selection toolbar action', () => {
        it('hides the action when its label arrives after the toolbar is shown', async () => {
            // No badge reference: the sparkle icon and the brand name have to do.
            start({ name: 'late label', badge: null });
            const selection = el('selection');
            el('filter-panel').classList.add('eLNT1d');
            selection.style.display = '';
            selection.setAttribute('aria-hidden', 'false');
            await sleep(WAIT_MS);
            expect(isHidden('ask')).toBe(false);

            el('ask').setAttribute('aria-label', 'Ask Gemini');
            await sleep(WAIT_MS);

            expect(isHidden('ask')).toBe(true);
            expectBystandersVisible();
        });

        it('ignores a copy Drive keeps mounted but not displayed', async () => {
            const variant: Variant = {
                name: 'hidden copy',
                extra: {
                    body: '<div style="display: none;"><div role="toolbar"><div id="copy" role="button" '
                        + `aria-label="Ask Gemini" aria-describedby="-9-ai-mode-badge"><svg><path d="${SPARKLE_ICON}">`
                        + '</path></svg></div></div></div>',
                },
            };
            start(variant);

            selectFolder(variant);
            await sleep(WAIT_MS);

            expect(isHidden('ask')).toBe(true);
            expect(isHidden('copy')).toBe(false);
        });

        it('leaves a Gemini button of a header toolbar to the header detector', () => {
            renderLiveMyDrive({ name: 'header toolbar' });
            document.querySelector('[role="banner"]')?.insertAdjacentHTML(
                'beforeend',
                '<div role="toolbar"><div id="header-gemini" role="button" aria-label="Ask Gemini" '
                + `aria-describedby="-2-ai-mode-badge"><svg><path d="${SPARKLE_ICON}"></path></svg></div></div>`,
            );

            expect(findDriveSelectionGemini(document)).toBeNull();
        });

        it.each<[string, string, string, boolean]>([
            [
                'badge + sparkle + brand', ' aria-label="Ask Gemini" aria-describedby="-1-ai-mode-badge"',
                SPARKLE_ICON, true,
            ],
            ['badge + sparkle', ' aria-label="Summarize" aria-describedby="-1-ai-mode-badge"', SPARKLE_ICON, true],
            ['badge + brand', ' aria-label="Ask Gemini" aria-describedby="-1-ai-mode-badge"', SHARE_ICON, true],
            ['sparkle + brand', ' aria-label="Demander à Gemini"', SPARKLE_ICON, true],
            ['badge alone', ' aria-label="Summarize" aria-describedby="-1-ai-mode-badge"', SHARE_ICON, false],
            ['sparkle alone', ' aria-label="Summarize"', SPARKLE_ICON, false],
            ['brand alone', ' aria-label="Gemini settings"', SHARE_ICON, false],
            ['a look-alike id', ' aria-label="Share" aria-describedby="ai-mode-badge-help"', SHARE_ICON, false],
        ])('with %s: found %s', (_, attributes, icon, expected) => {
            document.body.innerHTML = `<div role="toolbar"><div id="action" role="button"${attributes}>`
                + `<svg><path d="${icon}"></path></svg></div><div role="button" aria-label="Share"></div></div>`;

            expect(findDriveSelectionGemini(document)?.id ?? null).toBe(expected ? 'action' : null);
        });

        it('prefers the full match over a weaker look-alike, and refuses two equal ones', () => {
            const action = (id: string, attributes: string): string => {
                return `<div id="${id}" role="button"${attributes}><svg><path d="${SPARKLE_ICON}"></path></svg></div>`;
            };
            const full = ' aria-label="Ask Gemini" aria-describedby="-1-ai-mode-badge"';
            const weaker = ' aria-label="Summarize this folder" aria-describedby="-2-ai-mode-badge"';

            document.body.innerHTML = `<div role="toolbar">${action('a', full)}${action('b', weaker)}</div>`;
            expect(findDriveSelectionGemini(document)?.id).toBe('a');

            document.body.innerHTML = `<div role="toolbar">${action('a', weaker)}${action('b', weaker)}</div>`;
            expect(findDriveSelectionGemini(document)).toBeNull();

            document.body.innerHTML = `<div role="toolbar">${action('a', full)}</div>`
                + `<div role="toolbar">${action('b', full)}</div>`;
            expect(findDriveSelectionGemini(document)).toBeNull();
        });

        it('keeps the action hidden across three cycles in a locale without the brand name', async () => {
            const variant: Variant = {

                name: 'no brand',
                labels: NO_BRAND,
                classes: 'renamed',
                selectionController: null,
            };
            start(variant);

            for (let cycle = 0; cycle < 3; cycle += 1) {
                selectFolder(variant);
                await sleep(WAIT_MS);
                expect(isHidden('ask')).toBe(true);
                expectBystandersVisible();
                clearSelection(variant);
                await sleep(WAIT_MS);
                expect(isHidden('gemini')).toBe(true);
                expect(el('cell').style.display).toBe('none');
            }
        });
    });

    describe('findToolbarLeftovers', () => {
        it('returns nothing for chips of different toolbars', () => {
            document.body.innerHTML = '<div role="toolbar"><span id="a"></span></div>'
                + '<div role="toolbar"><span id="b"></span></div>';

            expect(findToolbarLeftovers([el('a'), el('b')]).hide).toEqual([]);
        });

        it('stops at a wrapper with a second child above the toolbar, even an empty one', () => {
            document.body.innerHTML = '<div id="row"><div id="cell"><div id="tb" role="toolbar">'
                + '<div id="group"><span id="a"></span></div><div></div></div></div><div></div></div>';

            expect(findToolbarLeftovers([el('a')]).hide).toEqual([el('cell')]);
        });

        it('stops below a landmark or a custom element that holds only the toolbar', () => {
            document.body.innerHTML = '<main><drive-box><div id="tb" role="toolbar">'
                + '<div id="group"><span id="a"></span></div></div></drive-box></main>';

            expect(findToolbarLeftovers([el('a')]).hide).toEqual([el('tb')]);
        });

        it('hides the group and the orphaned divider where filters share the toolbar', () => {
            document.body.innerHTML = '<div id="tb" role="toolbar"><div id="group"><span id="a"></span></div>'
                + '<div id="line"></div><button id="type">Type</button></div>';

            expect(findToolbarLeftovers([el('a')]).hide).toEqual([el('group'), el('line')]);
        });
    });
});
