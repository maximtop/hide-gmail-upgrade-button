/**
 * @file Tests for arrow keys in editor menus with hidden items.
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

import { skipHiddenMenuItems } from '../../../src/content-script/menu-keys';

import { sleep, StrongRef } from './drive-page';
import { currentItem, enableMenuKeys, pressKey } from './editor-menu';

const HIDDEN = 'style="display: none"';

describe('skipHiddenMenuItems', () => {
    let stop: () => void;

    beforeEach(() => {
        vi.stubGlobal('WeakRef', StrongRef);
        stop = skipHiddenMenuItems(document);
    });

    afterEach(() => {
        stop();
        document.body.replaceChildren();
        vi.unstubAllGlobals();
    });

    const renderMenu = (role: string, geminiAttributes: string): HTMLElement => {
        document.body.innerHTML = `
            <div id="menu" role="${role}">
                <div id="tools" role="menuitem">Tools</div>
                <div id="gemini" role="menuitem" ${geminiAttributes}>Gemini</div>
                <div id="extensions" role="menuitem">Extensions</div>
                <div id="help" role="menuitem">Help</div>
            </div>`;
        return document.getElementById('menu') as HTMLElement;
    };

    it.each([
        ['menubar', 'ArrowRight', 'ArrowLeft'],
        ['menu', 'ArrowDown', 'ArrowUp'],
    ])('passes a hidden item of a %s in both directions', async (role, forward, back) => {
        const menu = renderMenu(role, HIDDEN);
        enableMenuKeys(menu, 'tools');

        pressKey(menu, forward);
        await sleep();
        expect(currentItem(menu)).toBe('extensions');

        pressKey(menu, forward);
        await sleep();
        expect(currentItem(menu)).toBe('help');

        pressKey(menu, back);
        pressKey(menu, back);
        await sleep();
        expect(currentItem(menu)).toBe('tools');
    });

    it('stops on the same item while it is shown', async () => {
        const menu = renderMenu('menubar', '');
        const received = enableMenuKeys(menu, 'tools');

        pressKey(menu, 'ArrowRight');
        await sleep();

        expect(currentItem(menu)).toBe('gemini');
        expect(received).toHaveLength(1);
    });

    it('repeats a key only once when the menu does not react to the repeat', async () => {
        const menu = renderMenu('menubar', HIDDEN);
        const received: KeyboardEvent[] = [];
        menu.addEventListener('keydown', (event) => {
            received.push(event);
            // Without a limit, a regression would loop forever instead of failing.
            if (received.length <= 2) {
                menu.setAttribute('aria-activedescendant', 'gemini');
            }
        });

        pressKey(menu, 'ArrowRight');
        await sleep();

        expect(received).toHaveLength(2);
    });

    it.each([
        ['another key', (menu: HTMLElement): void => pressKey(menu, 'Escape')],
        ['the returned function', (): void => stop()],
    ])('forgets an arrow key that moved nothing after %s', async (_name, interrupt) => {
        const menu = renderMenu('menubar', HIDDEN);
        const received = vi.fn();
        pressKey(menu, 'ArrowRight');
        interrupt(menu);
        menu.addEventListener('keydown', received);

        menu.setAttribute('aria-activedescendant', 'gemini');
        await sleep();

        expect(received).not.toHaveBeenCalled();
    });

    it('ignores a later move that no arrow key caused', async () => {
        const menu = renderMenu('menubar', HIDDEN);
        const received = enableMenuKeys(menu, 'extensions');
        pressKey(menu, 'ArrowRight');
        await sleep();

        menu.setAttribute('aria-activedescendant', 'gemini');
        await sleep();

        expect(currentItem(menu)).toBe('gemini');
        expect(received).toHaveLength(1);
    });

    it('leaves other keys and other widgets alone', async () => {
        const menu = renderMenu('menubar', '');
        document.getElementById('help')?.style.setProperty('display', 'none');
        const received = enableMenuKeys(menu, 'tools');

        pressKey(menu, 'End');
        await sleep();
        expect(currentItem(menu)).toBe('help');
        expect(received).toHaveLength(1);

        const list = renderMenu('listbox', HIDDEN);
        const listKeys = enableMenuKeys(list, 'tools');
        pressKey(list, 'ArrowDown');
        await sleep();
        expect(listKeys).toHaveLength(1);
    });

    it('stops correcting the menus when the returned function runs', async () => {
        const menu = renderMenu('menubar', HIDDEN);
        enableMenuKeys(menu, 'tools');
        stop();

        pressKey(menu, 'ArrowRight');
        await sleep();

        expect(currentItem(menu)).toBe('gemini');
    });
});
