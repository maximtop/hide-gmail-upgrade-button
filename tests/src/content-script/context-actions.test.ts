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

import { sleep, stubDrivePage } from './drive-page';
import {

    clearSelection,
    isHidden,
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

    it('follows Home selection, row reuse and navigation into a folder with disabled moves', async () => {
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
        watcher = createHidingWatcher(document);
        watcher.start();
        selectFolder(variant);
        await sleep();

        expect(isHidden('ask')).toBe(true);
        expect(collapsed('catch')).toBe(true);
        expect(collapsed('icon')).toBe(true);
        expect(collapsed('catch-row')).toBe(true);
        for (const id of ['more', 'outside', 'share', 'download']) {
            expect(collapsed(id)).toBe(false);
        }

        watcher.applySettings(showGemini);
        expect(isHidden('ask')).toBe(false);
        expect(collapsed('catch')).toBe(false);
        expect(collapsed('catch-row')).toBe(false);
        watcher.applySettings(DEFAULT_SETTINGS);
        const rowAction = document.getElementById('catch-row') as HTMLElement;
        rowAction.setAttribute('aria-label', 'Share');
        expect(collapsed('catch-row')).toBe(false);
        rowAction.setAttribute('aria-label', 'Catch up');
        expect(collapsed('catch-row')).toBe(true);

        page.navigate('/drive/u/0/shared-with-me');
        await sleep();
        expect(collapsed('catch-row')).toBe(false);
        expect(isHidden('ask')).toBe(false);
        page.navigate('/drive/u/0/folders/abc');
        await sleep();
        expect(isHidden('ask')).toBe(true);
        document.getElementById('moves')?.setAttribute('disabled', '');
        clearSelection(variant);
        await sleep();
        expect(isHidden('gemini')).toBe(true);
        expect(isHidden('moves')).toBe(true);
        expect(isHidden('filter-0')).toBe(false);
        watcher.applySettings(showGemini);
        expect(isHidden('gemini')).toBe(false);
        expect(isHidden('moves')).toBe(true);
        watcher.applySettings({ ...showGemini, hideFileMoves: false });
        expect(isHidden('moves')).toBe(false);
        expect(document.getElementById('moves')?.hasAttribute('disabled')).toBe(true);
    });

    it('collapses only the Gemini menu in the Docs menu bar across remounts', () => {
        vi.stubGlobal('location', { hostname: 'docs.google.com', pathname: '/document/d/example/edit' });
        watcher = createHidingWatcher(document);
        watcher.start();
        for (const name of ['Gemini', 'ジェミニ']) {
            document.body.innerHTML = `
                <div id="docs-menubar" role="menubar">
                    <div id="tools" role="menuitem">Tools</div>
                    <div id="docs-gemini-menu" role="menuitem" style="display:inline-block">${name}</div>
                    <div id="extensions" role="menuitem">Extensions</div>
                </div>`;
            expect(collapsed('docs-gemini-menu')).toBe(true);
            expect(collapsed('tools')).toBe(false);
            expect(collapsed('extensions')).toBe(false);
            watcher.applySettings(showGemini);
            expect(getComputedStyle(document.getElementById('docs-gemini-menu') as HTMLElement).display)
                .toBe('inline-block');
            watcher.applySettings(DEFAULT_SETTINGS);
        }
    });

    it('isolates Analyze from Fill columns, Delete cells and Convert to table on each reopening', () => {
        vi.stubGlobal('location', { hostname: 'docs.google.com', pathname: '/spreadsheets/u/1/d/example/edit' });
        watcher = createHidingWatcher(document);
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
