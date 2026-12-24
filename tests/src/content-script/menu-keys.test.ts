/**
 * @file Tests for arrow keys in editor and Drive menus with hidden items.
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

import { skipHiddenDriveMenuItems, skipHiddenEditorMenuItems } from '../../../src/content-script/menu-keys';

import { GROUP, openDriveMenu } from './drive-menu';
import { sleep, StrongRef } from './drive-page';
import { currentItem, enableMenuKeys, pressKey } from './editor-menu';

const HIDDEN = 'style="display: none"';

describe('skipHiddenEditorMenuItems', () => {
    let stop: () => void;

    beforeEach(() => {
        vi.stubGlobal('WeakRef', StrongRef);
        stop = skipHiddenEditorMenuItems(document);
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

describe('skipHiddenDriveMenuItems', () => {
    let stop: () => void;

    beforeEach(() => {
        stop = skipHiddenDriveMenuItems(document);
    });

    afterEach(() => {
        stop();
        document.body.replaceChildren();
    });

    const open = (group: string, hidden = 'ask-item'): void => {
        openDriveMenu(group);
        document.getElementById(hidden)?.style.setProperty('display', 'none');
    };

    const press = (from: string, key: string): string | undefined => {
        const item = document.getElementById(from) as HTMLElement;
        item.focus();
        pressKey(item, key);
        return document.activeElement?.id;
    };

    it.each([
        ['alone in its group', GROUP.alone, 'share-item'],
        ['next to an enabled item', GROUP.document, 'audio'],
        ['next to a disabled item', GROUP.folder, 'share-item'],
    ])('passes a hidden item %s in both directions', (_name, group, after) => {
        open(group);

        expect(press('copy', 'ArrowDown')).toBe(after);
        expect(press(after, 'ArrowUp')).toBe('copy');
    });

    it('leaves every other move to Drive', () => {
        open(GROUP.alone);
        const received = vi.fn();
        document.querySelector('ul')?.addEventListener('keydown', received);

        expect(press('download', 'ArrowDown')).toBe('copy');
        expect(press('copy', 'ArrowUp')).toBe('download');
        expect(press('copy', 'Enter')).toBe('copy');
        expect(press('trash', 'ArrowDown')).toBe('trash');
        expect(press('link', 'ArrowDown')).toBe('link');

        expect(received).toHaveBeenCalledTimes(5);
    });

    it('stops on the item while it is shown', () => {
        openDriveMenu(GROUP.alone);

        expect(press('copy', 'ArrowDown')).toBe('ask-item');
    });

    it('passes over the items of a submenu when it looks for the next visible one', () => {
        open(GROUP.alone, 'share-item');

        expect(press('trash', 'ArrowUp')).toBe('ask-item');
    });

    it('cancels the default action only for a key it takes over', () => {
        open(GROUP.alone);
        const pressed: KeyboardEvent[] = [];
        const record = (event: KeyboardEvent): void => {
            pressed.push(event);
        };
        // The window sees the key first, before the handler can stop it.
        window.addEventListener('keydown', record, true);

        press('copy', 'ArrowDown');
        press('download', 'ArrowDown');
        window.removeEventListener('keydown', record, true);

        expect(pressed.map((event) => event.defaultPrevented)).toEqual([true, false]);
    });

    it('leaves the key to Drive when nothing visible is ahead', () => {
        open(GROUP.alone, 'trash');
        const received = vi.fn();
        document.querySelector('ul')?.addEventListener('keydown', received);

        expect(press('share-item', 'ArrowDown')).toBe('share-item');
        expect(received).toHaveBeenCalledOnce();
    });

    it('stops correcting the menus when the returned function runs', () => {
        open(GROUP.alone);
        stop();

        expect(press('copy', 'ArrowDown')).toBe('copy');
    });
});
