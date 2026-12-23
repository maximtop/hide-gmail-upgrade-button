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

import { sleep, StrongRef, stubDrivePage } from './drive-page';
import { currentItem, enableMenuKeys, pressKey } from './editor-menu';
import { isHidden, renderLiveMyDrive, selectFolder } from './my-drive-fixture';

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

    const startHome = () => {
        const page = stubDrivePage('/drive/u/0/home');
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

    it('hides both Home selection actions and restores them together', async () => {
        const { variant } = startHome();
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
        startHome();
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

    it('follows navigation out of Home and back into a supported folder without a remount', async () => {
        const { page, variant } = startHome();
        selectFolder(variant);
        await sleep();
        expect(isHidden('ask')).toBe(true);
        expect(collapsed('catch-row')).toBe(true);
        page.navigate('/drive/u/0/shared-with-me');
        await sleep();
        expect(collapsed('catch-row')).toBe(false);
        expect(isHidden('ask')).toBe(false);
        page.navigate('/drive/u/0/folders/abc');
        await sleep();
        expect(isHidden('ask')).toBe(true);
        expect(collapsed('catch-row')).toBe(true);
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

    it('leaves arrow keys alone outside docs.google.com', async () => {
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
});
