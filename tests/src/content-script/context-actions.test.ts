/**
 * @file Behavioral checks for controls captured in Drive and the editors.
 *
 * @vitest-environment happy-dom
 */

import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { DEFAULT_SETTINGS } from '../../../src/common/settings';
import { createHidingWatcher } from '../../../src/content-script/watcher';

import { CARD_NEIGHBORS, openDriveCard } from './drive-card';
import { GROUP, openDriveMenu, visibleRows } from './drive-menu';
import { sleep, StrongRef, stubDrivePage } from './drive-page';
import { currentItem, enableMenuKeys, pressKey } from './editor-menu';
import {
    BYSTANDERS,
    isHidden,
    NO_BRAND,
    renderLiveMyDrive,
    selectFolder,
} from './my-drive-fixture';

import type { HidingWatcher } from '../../../src/content-script/watcher';

const showGemini = { ...DEFAULT_SETTINGS, hideGemini: false };

const collapsed = (id: string): boolean => {
    return getComputedStyle(document.getElementById(id) as HTMLElement).display === 'none';
};

describe('Gemini actions', () => {
    let watcher: HidingWatcher;

    afterEach(() => {
        watcher.stop();
        document.head.replaceChildren();
        document.body.replaceChildren();
        vi.unstubAllGlobals();
    });

    const startDrive = (pathname = '/drive/u/0/home') => {
        const page = stubDrivePage(pathname);
        const variant = { name: 'Home' };
        renderLiveMyDrive(variant);
        document.getElementById('selection-actions')?.insertAdjacentHTML(
            'beforeend',
            '<div id="catch" role="button" aria-label="Catch me up"></div>',
        );
        document.getElementById('files')?.insertAdjacentHTML('beforeend', `
            <div role="row">
                <button id="catch-row" aria-label="Catch up">Catch up</button>
                <button id="icon"><svg><path d="M480-480Zm0-400q83,0 156,31.5ZM219-39q-6,0-8-6"></path></svg></button>
                <button id="more">More actions</button>
            </div>
            <button id="outside" aria-label="Catch up"></button>`);
        watcher = createHidingWatcher(document, () => true);
        watcher.start();
        return { page, variant };
    };

    const startOnDrive = (pathname = '/drive/home', isAlive = () => true): void => {
        stubDrivePage(pathname);
        watcher = createHidingWatcher(document, isAlive);
        watcher.start();
    };

    it('hides both Home selection actions and restores them together', async () => {
        const { variant } = startDrive();
        selectFolder(variant);
        await sleep();
        expect(isHidden('ask')).toBe(true);
        expect(collapsed('catch')).toBe(true);
        expect(collapsed('share')).toBe(false);
        expect(collapsed('download')).toBe(false);
        watcher.applySettings(showGemini);
        expect(isHidden('ask')).toBe(false);
        expect(collapsed('catch')).toBe(false);
    });

    it('matches row actions by label or icon and releases a reused button', () => {
        startDrive();
        expect(collapsed('icon')).toBe(true);
        expect(collapsed('catch-row')).toBe(true);
        expect(collapsed('more')).toBe(false);
        expect(collapsed('outside')).toBe(false);
        watcher.applySettings(showGemini);
        expect(collapsed('catch-row')).toBe(false);
        expect(collapsed('icon')).toBe(false);
        watcher.applySettings(DEFAULT_SETTINGS);
        const rowAction = document.getElementById('catch-row') as HTMLElement;
        rowAction.setAttribute('aria-label', 'Share');
        expect(collapsed('catch-row')).toBe(false);
        rowAction.setAttribute('aria-label', 'Catch up');
        expect(collapsed('catch-row')).toBe(true);
    });

    it('keeps both Gemini actions hidden from Home through another section into a folder', async () => {
        const { page, variant } = startDrive();
        selectFolder(variant);
        await sleep();
        for (const pathname of ['/drive/u/0/home', '/drive/u/0/shared-with-me', '/drive/u/0/folders/abc']) {
            page.navigate(pathname);
            await sleep();
            expect(isHidden('ask')).toBe(true);
            expect(['catch', 'catch-row'].map(collapsed)).toEqual([true, true]);
        }
    });

    it.each([
        '/drive/recent',
        '/drive/u/1/shared-with-me',
        '/drive/search',
        '/drive/starred',
    ])('hides Catch up on %s and gives it back', async (pathname) => {
        const { variant } = startDrive(pathname);
        selectFolder(variant);
        await sleep();
        expect(['catch', 'catch-row', 'icon'].map(collapsed)).toEqual([true, true, true]);
        expect(['share', 'download', 'more', 'outside'].map(collapsed)).toEqual([false, false, false, false]);

        watcher.applySettings(showGemini);
        expect(['catch', 'catch-row', 'icon'].map(collapsed)).toEqual([false, false, false]);
    });

    it('leaves a look-alike of Catch up on another Google site', () => {
        vi.stubGlobal('location', { hostname: 'docs.google.com', pathname: '/document/d/example/edit' });
        document.body.innerHTML = '<div role="toolbar"><button id="catch" aria-label="Catch up"></button></div>';
        watcher = createHidingWatcher(document, () => true);
        watcher.start();
        expect(collapsed('catch')).toBe(false);
    });

    it.each([
        '/drive/recent',
        '/drive/u/1/shared-with-me',
        '/drive/search',
        '/drive/starred',
    ])('hides only Ask Gemini in the selection toolbar on %s and gives it back', async (pathname) => {
        stubDrivePage(pathname);
        const variant = { name: 'Section', labels: NO_BRAND };
        renderLiveMyDrive(variant);
        watcher = createHidingWatcher(document, () => true);
        watcher.start();
        selectFolder(variant);
        await sleep();
        expect(isHidden('ask')).toBe(true);
        expect(BYSTANDERS.filter(isHidden)).toEqual([]);

        watcher.applySettings(showGemini);
        expect(document.querySelector('[data-hgub-hidden]')).toBeNull();

        watcher.applySettings(DEFAULT_SETTINGS);
        expect(isHidden('ask')).toBe(true);
    });

    it('keeps the selection action hidden when Drive opens another section with the same toolbar', async () => {
        const page = stubDrivePage('/drive/recent');
        const variant = { name: 'Section' };
        renderLiveMyDrive(variant);
        watcher = createHidingWatcher(document, () => true);
        watcher.start();
        selectFolder(variant);
        await sleep();
        expect(isHidden('ask')).toBe(true);

        page.navigate('/drive/starred');
        await sleep();
        expect(isHidden('ask')).toBe(true);
        expect(isHidden('share')).toBe(false);
    });

    it('does not change a page-owned element when updating a context style', () => {
        stubDrivePage('/drive/home');
        document.body.innerHTML = '<div data-hgub-context="hideGemini">Keep</div>'
            + '<div role="row"><button id="row" aria-label="Catch up"></button></div>';
        watcher = createHidingWatcher(document, () => true);
        watcher.start();
        expect(collapsed('row')).toBe(true);
        const style = document.head.querySelector('style') as HTMLStyleElement;
        style.textContent = '';
        watcher.applySettings(DEFAULT_SETTINGS);
        expect(style.isConnected).toBe(true);
        expect(collapsed('row')).toBe(true);
        watcher.applySettings(showGemini);
        expect(collapsed('row')).toBe(false);
        expect(document.body.firstElementChild?.textContent).toBe('Keep');
    });

    it.each(['/spreadsheets/d/abc/edit', '/presentation/d/abc/edit'])('hides editor headers on %s', (pathname) => {
        vi.stubGlobal('location', { hostname: 'docs.google.com', pathname });
        document.body.innerHTML = `<header>
            <button id="ask" aria-label="Ask Gemini"></button>
            <button id="upgrade" role="link" aria-label="Upgrade"></button>
            <button id="other">Share</button>
        </header>`;
        watcher = createHidingWatcher(document, () => true);
        watcher.start();
        expect(isHidden('ask')).toBe(true);
        expect(isHidden('upgrade')).toBe(true);
        expect(collapsed('other')).toBe(false);
        watcher.applySettings(showGemini);
        expect(isHidden('ask')).toBe(false);
        expect(isHidden('upgrade')).toBe(true);
    });

    const renderMenuBar = (geminiName: string): HTMLElement => {
        document.body.innerHTML = `
            <div id="docs-menubar" role="menubar">
                <div id="tools" role="menuitem">Tools</div>
                <div id="docs-gemini-menu" role="menuitem" style="display:inline-block">${geminiName}</div>
                <div id="extensions" role="menuitem">Extensions</div>
            </div>`;
        return document.getElementById('docs-menubar') as HTMLElement;
    };

    it.each([
        '/document/d/example/edit',
        '/spreadsheets/u/1/d/example/edit',
    ])('collapses only the Gemini menu in the menu bar of %s across remounts', (pathname) => {
        vi.stubGlobal('location', { hostname: 'docs.google.com', pathname });
        watcher = createHidingWatcher(document, () => true);
        watcher.start();
        for (const name of ['Gemini', 'ジェミニ']) {
            renderMenuBar(name);
            expect(collapsed('docs-gemini-menu')).toBe(true);
            expect(collapsed('tools')).toBe(false);
            expect(collapsed('extensions')).toBe(false);
            watcher.applySettings(showGemini);
            expect(getComputedStyle(document.getElementById('docs-gemini-menu') as HTMLElement).display)
                .toBe('inline-block');
            watcher.applySettings(DEFAULT_SETTINGS);
        }
    });

    it('moves arrow keys past the Gemini menu only while it is hidden and the watcher runs', async () => {
        vi.stubGlobal('WeakRef', StrongRef);
        vi.stubGlobal('location', { hostname: 'docs.google.com', pathname: '/document/d/example/edit' });
        const menuBar = renderMenuBar('Gemini');
        enableMenuKeys(menuBar, 'tools');
        watcher = createHidingWatcher(document, () => true);
        watcher.start();
        pressKey(menuBar, 'ArrowRight');
        await sleep();
        expect(currentItem(menuBar)).toBe('extensions');

        watcher.applySettings(showGemini);
        pressKey(menuBar, 'ArrowLeft');
        await sleep();
        expect(currentItem(menuBar)).toBe('docs-gemini-menu');

        watcher.applySettings(DEFAULT_SETTINGS);
        pressKey(menuBar, 'ArrowLeft');
        await sleep();
        expect(currentItem(menuBar)).toBe('tools');

        watcher.stop();
        pressKey(menuBar, 'ArrowRight');
        await sleep();
        expect(currentItem(menuBar)).toBe('docs-gemini-menu');
    });

    it('shows the Gemini menu again when the extension is gone and arrow keys would stop on it', async () => {
        vi.stubGlobal('WeakRef', StrongRef);
        vi.stubGlobal('location', { hostname: 'docs.google.com', pathname: '/document/u/1/d/example/edit' });
        renderMenuBar('Gemini');
        let alive = true;
        watcher = createHidingWatcher(document, () => alive);
        watcher.start();
        expect(collapsed('docs-gemini-menu')).toBe(true);
        alive = false;

        document.body.append(document.createElement('div'));
        await sleep();

        expect(collapsed('docs-gemini-menu')).toBe(false);
    });

    it('leaves menus and arrow keys alone outside Docs and Drive', async () => {
        vi.stubGlobal('WeakRef', StrongRef);
        vi.stubGlobal('location', { hostname: 'mail.google.com', pathname: '/mail/u/0/' });
        const menuBar = renderMenuBar('Gemini');
        document.getElementById('docs-gemini-menu')?.style.setProperty('display', 'none');
        const received = enableMenuKeys(menuBar, 'tools');
        watcher = createHidingWatcher(document, () => true);
        watcher.start();

        pressKey(menuBar, 'ArrowRight');
        await sleep();

        expect(currentItem(menuBar)).toBe('docs-gemini-menu');
        expect(received).toHaveLength(1);

        openDriveMenu(GROUP.alone);
        expect(collapsed('ask-item')).toBe(false);

        document.getElementById('ask-item')?.style.setProperty('display', 'none');
        const copy = document.getElementById('copy') as HTMLElement;
        copy.focus();
        pressKey(copy, 'ArrowDown');
        expect(document.activeElement?.id).toBe('copy');
    });

    it('isolates Analyze from Fill columns, Delete cells and Convert to table on each reopening', () => {
        vi.stubGlobal('location', { hostname: 'docs.google.com', pathname: '/spreadsheets/u/1/d/example/edit' });
        watcher = createHidingWatcher(document, () => true);
        watcher.start();
        for (const hideGemini of [true, false, true]) {
            watcher.applySettings({ ...DEFAULT_SETTINGS, hideGemini });
            document.body.innerHTML = `
                <div role="menu">
                    <div role="menuitem" class="ai-standard-menu-item" id="fill" name="w1163">Fill columns</div>
                    <div role="menuitem" id="delete">Delete cells</div>
                    <div role="separator"></div>
                    <div role="menuitem" class="ai-standard-menu-item" id="analyze" name="w1074">
                        <span>Analyze with Gemini</span><span>New</span>
                    </div>
                    <div role="menuitem" id="convert">Convert to table</div>
                </div>`;
            expect(collapsed('analyze')).toBe(hideGemini);
            for (const id of ['fill', 'delete', 'convert']) {
                expect(collapsed(id)).toBe(false);
            }
            document.getElementById('analyze')?.setAttribute('name', 'w1163');
            expect(collapsed('analyze')).toBe(false);
        }
    });

    it.each([
        '/drive/home',
        '/drive/u/1/my-drive',
        '/drive/folders/abc',
        '/drive/shared-with-me',
        '/drive/recent',
        '/drive/search',
    ])('hides Ask Gemini with one separator in the file menu on %s and gives both back', (pathname) => {
        startOnDrive(pathname);
        openDriveMenu(GROUP.alone);
        expect(visibleRows()).toEqual(['download', 'copy', '--', 'share-item', 'trash']);

        watcher.applySettings(showGemini);
        expect(visibleRows()).toEqual(['download', 'copy', '--', 'ask-item', '--', 'share-item', 'trash']);

        watcher.applySettings(DEFAULT_SETTINGS);
        openDriveMenu(GROUP.alone);
        expect(visibleRows()).toEqual(['download', 'copy', '--', 'share-item', 'trash']);
    });

    it.each([
        ['Create an audio overview, even with the same icon,', GROUP.document, 'audio'],
        ['Suggest file moves', GROUP.folder, 'moves'],
    ])('keeps %s and both separators around it', (_name, group, neighbor) => {
        startOnDrive();
        openDriveMenu(group);

        expect(visibleRows()).toEqual(['download', 'copy', '--', neighbor, '--', 'share-item', 'trash']);
    });

    it('keeps both separators when Ask Gemini is last in its group', () => {
        startOnDrive();
        openDriveMenu(GROUP.alone, GROUP.document);

        expect(visibleRows()).toEqual(['download', 'copy', '--', 'audio', '--', 'share-item', 'trash']);
    });

    it('keeps a menu item that only looks like Ask Gemini, and the same log id outside a menu', () => {
        startOnDrive();
        openDriveMenu(GROUP.alone);
        document.body.insertAdjacentHTML(
            'beforeend',
            '<div id="outside" role="menuitem" jslog="258207; track:click"></div>',
        );

        // Drive reuses the element for another action; its label, icon and key stay the same.
        document.getElementById('ask-item')?.setAttribute('jslog', '2582070; track:click');

        expect(visibleRows()).toEqual(['download', 'copy', '--', 'ask-item', '--', 'share-item', 'trash']);
        expect(collapsed('outside')).toBe(false);
    });

    it.each([
        '/drive/home',
        '/drive/u/1/my-drive',
        '/drive/folders/abc',
        '/drive/recent',
        '/drive/trash',
    ])('hides only Ask Gemini in the card of a file on %s and gives it back while the card is open', (pathname) => {
        stubDrivePage(pathname);
        watcher = createHidingWatcher(document, () => true);
        watcher.start();
        openDriveCard();
        expect(collapsed('card-ask')).toBe(true);
        expect(CARD_NEIGHBORS.filter(collapsed)).toEqual([]);

        watcher.applySettings(showGemini);
        expect(collapsed('card-ask')).toBe(false);

        watcher.applySettings(DEFAULT_SETTINGS);
        openDriveCard();
        expect(collapsed('card-ask')).toBe(true);
    });

    it.each([
        ['another dialog', { log: '3748850' }],
        ['another action of the card', { action: '15' }],
        ['a button without the primary style', { primary: false }],
    ])('keeps %s that looks like Ask Gemini', (_name, card) => {
        stubDrivePage('/drive/home');
        watcher = createHidingWatcher(document, () => true);
        watcher.start();
        openDriveCard(card);

        expect(collapsed('card-ask')).toBe(false);
    });

    it('shows Ask Gemini in the card again when the extension is gone', async () => {
        stubDrivePage('/drive/home');
        let alive = true;
        watcher = createHidingWatcher(document, () => alive);
        watcher.start();
        alive = false;

        openDriveCard();
        await sleep();

        expect(collapsed('card-ask')).toBe(false);
    });

    it('moves arrow keys past Ask Gemini in the file menu only while it is hidden and the watcher runs', () => {
        startOnDrive();
        openDriveMenu(GROUP.alone);
        const down = (): string | undefined => {
            const copy = document.getElementById('copy') as HTMLElement;
            copy.focus();
            pressKey(copy, 'ArrowDown');
            return document.activeElement?.id;
        };
        expect(down()).toBe('share-item');

        watcher.applySettings(showGemini);
        expect(down()).toBe('ask-item');

        watcher.applySettings(DEFAULT_SETTINGS);
        watcher.stop();
        expect(down()).toBe('copy');
    });

    it('shows Ask Gemini in the file menu again when the extension is gone', async () => {
        let alive = true;
        startOnDrive('/drive/home', () => alive);
        alive = false;

        openDriveMenu(GROUP.alone);
        await sleep();

        expect(visibleRows()).toContain('ask-item');
    });
});
