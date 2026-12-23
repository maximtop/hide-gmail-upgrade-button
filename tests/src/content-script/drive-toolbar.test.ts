/**
 * @file Tests for hiding the Ask Gemini and Suggest file moves chips of the
 * My Drive toolbar through the mutation watcher: route scope, ambiguity,
 * reuse, the divider and the independence from the header detector.
 *
 * @vitest-environment happy-dom
 */

import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    onTestFinished,
    vi,
} from 'vitest';

import {
    DRIVE_GEMINI_CHIP_SELECTOR,
    DRIVE_PRIMARY_CHIP_SELECTOR,
} from '../../../src/common/constants';
import { DEFAULT_SETTINGS } from '../../../src/common/settings';
import { createDriveToolbarPass, touchesToolbar } from '../../../src/content-script/drive-toolbar';
import { createHidingWatcher } from '../../../src/content-script/watcher';

import { sleep, stubDrivePage, WAIT_MS } from './drive-page';
import { FILE_MOVES_ICON, isHidden, SPARKLE_ICON } from './my-drive-fixture';

import type { DrivePage } from './drive-page';
import type { HidingWatcher } from '../../../src/content-script/watcher';

const MY_DRIVE_PATH = '/drive/u/0/my-drive';

/**
 * A primary chip of the toolbar, reduced to what the detectors read.
 *
 * @param id Button id.
 * @param iconPath `d` of the icon path.
 * @param label Visible label.
 *
 * @returns Chip button markup.
 */
const chipHtml = (id: string, iconPath: string, label: string): string => {
    return `<button id="${id}" data-is-primary="true"><svg><path d="${iconPath}"></path></svg>`
        + `<span>${label}</span></button>`;
};

const geminiChipHtml = (id: string): string => {
    return `<span id="${id}-wrap" data-onramp="1459">${chipHtml(id, SPARKLE_ICON, 'Ask Gemini')}</span>`;
};

/**
 * The My Drive page reduced to its structure: header search, the toolbar
 * with both chips, a divider and the filters, and the file list.
 */
const renderMyDrive = (): void => {
    document.body.innerHTML = `
        <div role="banner">
            <button id="search" aria-label="Get answers from Drive"></button>
        </div>
        <div id="toolbar" role="toolbar" aria-label="Filters">
            <div id="chips">
                ${geminiChipHtml('gemini')}
                <span id="moves-wrap">${chipHtml('moves', FILE_MOVES_ICON, 'Suggest file moves')}</span>
            </div>
            <div></div>
            <div id="filters">
                <button id="type" data-is-primary="false">Type</button>
                <button id="people" data-is-primary="false">People</button>
                <button id="modified" data-is-primary="false">Modified</button>
            </div>
        </div>
        <main id="files">
            <div role="row"><button id="open-photo">Photo</button></div>
        </main>
    `;
};

describe('My Drive toolbar chips', () => {
    let watcher: HidingWatcher;
    let location: DrivePage['location'];
    let navigation: EventTarget;
    let navigate: DrivePage['navigate'];

    beforeEach(() => {
        ({ location, navigation, navigate } = stubDrivePage(MY_DRIVE_PATH));
        renderMyDrive();
        watcher = createHidingWatcher(document, () => true);
    });

    afterEach(() => {
        watcher.stop();
        vi.unstubAllGlobals();
    });

    it('hides both chips and the divider, leaving search, filters and files alone', () => {
        watcher.start();

        expect(isHidden('gemini')).toBe(true);
        expect(isHidden('moves')).toBe(true);
        expect(isHidden('divider')).toBe(true);
        for (const id of ['search', 'type', 'people', 'modified', 'open-photo']) {
            expect(isHidden(id)).toBe(false);
        }
    });

    it.each([
        { hideGemini: true, hideFileMoves: true },
        { hideGemini: true, hideFileMoves: false },
        { hideGemini: false, hideFileMoves: true },
    ])('keeps preferences across two folder selections and clears: %o', async (preferences) => {
        const filterPanel = document.createElement('section');
        const toolbar = document.getElementById('toolbar') as HTMLElement;
        toolbar.replaceWith(filterPanel);
        filterPanel.append(toolbar);
        const selection = document.createElement('section');
        selection.innerHTML = `
            <div role="toolbar" jscontroller="pMM9Xc">
                <button id="clear">Clear selection</button><span id="count">1 selected</span>
                <div id="ask" role="button" aria-describedby="-18-ai-mode-badge">
                    <svg><path d="${SPARKLE_ICON}"></path></svg>Demander à Gemini
                </div>
                <button id="share">Share</button>
            </div>`;
        selection.className = 'inactive';
        const css = document.createElement('style');
        css.textContent = '.inactive {display: none}';
        document.body.append(css, selection);
        document.getElementById('filters')?.insertAdjacentHTML('beforeend', '<button id="source">Source</button>');
        watcher.start();
        watcher.applySettings({ ...DEFAULT_SETTINGS, ...preferences });

        for (let cycle = 0; cycle < 2; cycle += 1) {
            filterPanel.classList.add('inactive');
            selection.classList.remove('inactive');
            selection.querySelector('[role="toolbar"]')?.setAttribute('aria-hidden', 'false');
            await sleep(WAIT_MS);
            expect.soft(isHidden('ask')).toBe(preferences.hideGemini);
            for (const id of ['clear', 'count', 'share']) {
                expect(isHidden(id)).toBe(false);
            }

            selection.classList.add('inactive');
            selection.querySelector('[role="toolbar"]')?.setAttribute('aria-hidden', 'true');
            // A child change while the filter bar is hidden makes the old detector release its chips.
            document.getElementById('count')?.replaceChildren('0 selected');
            await sleep(WAIT_MS);
            filterPanel.classList.remove('inactive');
            await sleep(WAIT_MS);
            expect.soft(isHidden('gemini')).toBe(preferences.hideGemini);
            expect.soft(isHidden('moves')).toBe(preferences.hideFileMoves);
            expect.soft(isHidden('divider')).toBe(preferences.hideGemini && preferences.hideFileMoves);
            for (const id of ['type', 'people', 'modified', 'source', 'search', 'open-photo']) {
                expect(isHidden(id)).toBe(false);
            }
            document.getElementById('count')?.replaceChildren('1 selected');
        }
    });

    it('hides the chips by their single-purpose wrappers so no gap is left', () => {
        watcher.start();

        expect(document.getElementById('gemini-wrap')?.style.display).toBe('none');
        expect(document.getElementById('filters')?.style.display).toBe('');
        expect(document.getElementById('toolbar')?.style.display).toBe('');
    });

    it.each([
        '/drive/my-drive', '/drive/u/1/my-drive', '/drive/u/0/my-drive/', '/drive/u/0/folders/abc', '/drive/folders/x/',
    ])('hides the chips on %s', (pathname) => {
        location.pathname = pathname;

        watcher.start();

        expect(isHidden('gemini')).toBe(true);
        expect(isHidden('moves')).toBe(true);
    });

    it('hides a disabled Suggest file moves in a folder independently of Gemini', () => {
        location.pathname = '/drive/u/0/folders/abc';
        const moves = document.getElementById('moves') as HTMLButtonElement;
        moves.disabled = true;
        watcher.start();
        expect(isHidden('gemini')).toBe(true);
        expect(isHidden('moves')).toBe(true);
        expect(isHidden('type')).toBe(false);
        watcher.applySettings({ ...DEFAULT_SETTINGS, hideGemini: false });
        expect(isHidden('gemini')).toBe(false);
        expect(isHidden('moves')).toBe(true);
        watcher.applySettings({ ...DEFAULT_SETTINGS, hideGemini: false, hideFileMoves: false });
        expect(isHidden('moves')).toBe(false);
        expect(moves.disabled).toBe(true);
    });

    it.each(['/drive/u/0/shared-with-me', '/drive/u/0/folders/', '/drive/home', '/drive/u/0/my-drive-copy'])(
        'leaves the toolbar alone on %s',
        (pathname) => {
            location.pathname = pathname;

            watcher.start();

            expect(document.querySelectorAll('[data-hgub-hidden]').length).toBe(0);
        },
    );

    it('leaves the toolbar alone outside Google Drive', () => {
        location.hostname = 'docs.google.com';

        watcher.start();

        expect(document.querySelectorAll('[data-hgub-hidden]').length).toBe(0);
    });

    it('keeps the divider while only one chip is hidden', () => {
        watcher.start();

        watcher.applySettings({ ...DEFAULT_SETTINGS, hideFileMoves: false });

        expect(isHidden('gemini')).toBe(true);
        expect(isHidden('moves')).toBe(false);
        expect(isHidden('divider')).toBe(false);

        watcher.applySettings({ ...DEFAULT_SETTINGS, hideGemini: false });

        expect(isHidden('gemini')).toBe(false);
        expect(isHidden('moves')).toBe(true);
        expect(isHidden('divider')).toBe(false);
    });

    it('hides the divider after the only chip a locale has', () => {
        document.getElementById('moves-wrap')?.remove();

        watcher.start();

        expect(isHidden('gemini')).toBe(true);
        expect(isHidden('divider')).toBe(true);
    });

    it('keeps the divider while a duplicate leaves the chips visible, and hides it again afterwards', async () => {
        watcher.applySettings({ ...DEFAULT_SETTINGS, hideFileMoves: false });
        document.getElementById('moves-wrap')?.remove();
        watcher.start();
        expect(isHidden('divider')).toBe(true);

        document.getElementById('chips')?.insertAdjacentHTML('beforeend', geminiChipHtml('duplicate'));
        await vi.waitFor(() => {
            expect(isHidden('gemini')).toBe(false);
        });
        expect(isHidden('divider')).toBe(false);

        document.getElementById('duplicate-wrap')?.remove();
        await vi.waitFor(() => {
            expect(isHidden('divider')).toBe(true);
        });
    });

    it('hides only a uniquely identified divider', () => {
        document.querySelector('#chips + div')?.insertAdjacentHTML('afterend', '<div class="spacer"></div>');

        watcher.start();

        expect(isHidden('moves')).toBe(true);
        expect(isHidden('divider')).toBe(false);
        expect(isHidden('spacer')).toBe(false);
    });

    it('goes unique → duplicate → unique → route exit and return without DOM changes → switched off', async () => {
        watcher.applySettings({ ...DEFAULT_SETTINGS, hideFileMoves: false });
        watcher.start();
        const toolbar = document.getElementById('toolbar');
        const chip = document.getElementById('gemini');
        expect(isHidden('gemini')).toBe(true);

        // A duplicate makes the match ambiguous: both stay visible.
        document.getElementById('chips')?.insertAdjacentHTML('beforeend', geminiChipHtml('duplicate'));
        await vi.waitFor(() => {
            expect(isHidden('gemini')).toBe(false);
        });
        expect(isHidden('duplicate')).toBe(false);

        // The duplicate goes away: the original is the unique match again.
        document.getElementById('duplicate-wrap')?.remove();
        await vi.waitFor(() => {
            expect(isHidden('gemini')).toBe(true);
        });

        // Leaving My Drive by history alone restores the chip...
        navigate('/drive/u/0/shared-with-me');
        await vi.waitFor(() => {
            expect(isHidden('gemini')).toBe(false);
        });

        // ...and coming back hides the very same, never replaced chip.
        navigate(MY_DRIVE_PATH);
        await vi.waitFor(() => {
            expect(isHidden('gemini')).toBe(true);
        });
        expect(document.getElementById('toolbar')).toBe(toolbar);
        expect(document.getElementById('gemini')).toBe(chip);

        watcher.applySettings({ ...DEFAULT_SETTINGS, hideGemini: false, hideFileMoves: false });

        expect(isHidden('gemini')).toBe(false);
        expect(document.querySelectorAll('[data-hgub-hidden]').length).toBe(0);
        expect(document.getElementById('gemini-wrap')?.hasAttribute('style')).toBe(false);
    });

    it('follows back and forward navigation', async () => {
        watcher.start();

        location.pathname = '/drive/u/0/recent';
        window.dispatchEvent(new Event('popstate'));

        await vi.waitFor(() => {
            expect(isHidden('moves')).toBe(false);
        });
    });

    it('polls the route where the Navigation API is missing', async () => {
        vi.stubGlobal('navigation', undefined);
        watcher = createHidingWatcher(document, () => true);
        watcher.start();

        location.pathname = '/drive/u/0/starred';

        await vi.waitFor(() => {
            expect(isHidden('moves')).toBe(false);
        }, { timeout: 2000 });
    });

    it('releases a chip Drive reuses for another purpose and hides it again when it comes back', async () => {
        watcher.start();
        const moves = document.getElementById('moves') as HTMLElement;

        moves.setAttribute('data-is-primary', 'false');
        await vi.waitFor(() => {
            expect(isHidden('moves')).toBe(false);
        });
        expect(isHidden('divider')).toBe(false);

        moves.setAttribute('data-is-primary', 'true');
        await vi.waitFor(() => {
            expect(isHidden('moves')).toBe(true);
        });
        expect(isHidden('divider')).toBe(true);
    });

    it('releases a chip whose icon changes to another purpose', async () => {
        watcher.start();

        document.querySelector('#moves path')?.setAttribute('d', SPARKLE_ICON);

        await vi.waitFor(() => {
            expect(isHidden('moves')).toBe(false);
        });
    });

    it('hides a chip whose matching attribute arrives after it is rendered', async () => {
        const wrap = document.getElementById('gemini-wrap') as HTMLElement;
        wrap.removeAttribute('data-onramp');
        watcher.start();
        expect(isHidden('gemini')).toBe(false);

        wrap.setAttribute('data-onramp', '1459');

        await vi.waitFor(() => {
            expect(isHidden('gemini')).toBe(true);
        });
    });

    it('hides chips of a toolbar that mounts late', async () => {
        const toolbar = document.getElementById('toolbar') as HTMLElement;
        toolbar.remove();
        watcher.start();

        document.body.appendChild(toolbar);

        await vi.waitFor(() => {
            expect(isHidden('gemini')).toBe(true);
            expect(isHidden('moves')).toBe(true);
        });
    });

    it('repairs a hidden chip whose inline style the page rewrote', async () => {
        watcher.start();
        const wrap = document.getElementById('gemini-wrap') as HTMLElement;

        wrap.style.display = '';
        document.getElementById('files')?.insertAdjacentHTML('beforeend', '<div role="row">Doc</div>');

        await vi.waitFor(() => {
            expect(wrap.style.display).toBe('none');
        });
    });

    it('does not run the toolbar detectors for file-list churn', async () => {
        watcher.start();
        const files = document.getElementById('files') as HTMLElement;
        files.insertAdjacentHTML('beforeend', '<div role="toolbar"><button>Sort files</button></div>');
        await sleep(WAIT_MS);
        const querySpy = vi.spyOn(document, 'querySelectorAll');
        for (let row = 0; row < 5; row += 1) {
            files.insertAdjacentHTML('beforeend', `<div role="row"><button>File ${row}</button></div>`);
            files.classList.toggle('selected');
            files.lastElementChild?.remove();
            await sleep(1);
        }
        await sleep(WAIT_MS);

        const selectors = querySpy.mock.calls.map(([selector]) => selector);
        expect(selectors).not.toContain(DRIVE_GEMINI_CHIP_SELECTOR);
        expect(selectors).not.toContain(DRIVE_PRIMARY_CHIP_SELECTOR);
        expect(isHidden('gemini')).toBe(true);
    });

    it('restores a detached chip when the route changes, so Drive can insert it again', async () => {
        watcher.start();
        const wrap = document.getElementById('gemini-wrap') as HTMLElement;
        wrap.remove();
        await sleep(WAIT_MS);

        navigate('/drive/u/0/shared-with-me');
        await sleep(WAIT_MS);
        document.getElementById('chips')?.append(wrap);

        expect(isHidden('gemini')).toBe(false);
        expect(wrap.hasAttribute('style')).toBe(false);
    });

    it('keeps a sibling chip visible when Drive reveals it later', async () => {
        const chips = document.getElementById('chips') as HTMLElement;
        const moves = document.getElementById('moves-wrap') as HTMLElement;
        chips.removeChild(moves);
        const group = document.createElement('div');
        group.id = 'group';
        group.append(document.getElementById('gemini-wrap') as HTMLElement, moves);
        chips.append(group);
        moves.style.display = 'none';
        watcher.applySettings({ ...DEFAULT_SETTINGS, hideFileMoves: false });
        watcher.start();

        moves.style.display = '';
        await sleep(WAIT_MS);

        expect(isHidden('gemini')).toBe(true);
        expect(isHidden('moves')).toBe(false);
        expect(isHidden('group')).toBe(false);
    });

    it.each<[string, (element: HTMLElement) => void, (element: HTMLElement) => void]>([
        ['an inline style', (element) => element.style.setProperty('display', 'none'), (element) => {
            element.style.removeProperty('display');
        }],
        ['the hidden attribute', (element) => {
            // happy-dom has no user-agent stylesheet to hide [hidden].
            document.body.insertAdjacentHTML('afterbegin', '<style>[hidden] { display: none; }</style>');
            element.toggleAttribute('hidden', true);
        }, (element) => {
            element.removeAttribute('hidden');
        }],
    ])('hides a chip that Drive reveals by clearing %s', async (_, conceal, reveal) => {
        const moves = document.getElementById('moves-wrap') as HTMLElement;
        conceal(moves);
        watcher.start();
        expect(isHidden('moves')).toBe(false);

        reveal(moves);
        await sleep(WAIT_MS);

        expect(isHidden('gemini')).toBe(true);
        expect(isHidden('moves')).toBe(true);
    });

    it('ignores role changes elsewhere in the page', async () => {
        watcher.start();
        const querySpy = vi.spyOn(document, 'querySelectorAll');
        querySpy.mockClear();

        document.querySelector('[role="row"]')?.setAttribute('role', 'presentation');
        await sleep(WAIT_MS);

        const selectors = querySpy.mock.calls.map(([selector]) => selector);
        expect(selectors).not.toContain(DRIVE_GEMINI_CHIP_SELECTOR);
        expect(selectors).not.toContain(DRIVE_PRIMARY_CHIP_SELECTOR);
    });

    it('releases the chips when the toolbar loses its role and hides them again when it gets it back', async () => {
        watcher.start();
        const toolbar = document.getElementById('toolbar') as HTMLElement;

        toolbar.removeAttribute('role');
        await vi.waitFor(() => {
            expect(isHidden('gemini')).toBe(false);
        });
        expect(document.querySelectorAll('[data-hgub-hidden]').length).toBe(0);

        toolbar.setAttribute('role', 'toolbar');
        await vi.waitFor(() => {
            expect(isHidden('gemini')).toBe(true);
        });
    });

    it('stops following the toolbar and the route after stop', async () => {
        watcher.start();
        watcher.stop();

        navigate('/drive/u/0/shared-with-me');
        document.getElementById('chips')?.insertAdjacentHTML('beforeend', geminiChipHtml('duplicate'));
        await sleep(WAIT_MS);

        expect(isHidden('gemini')).toBe(true);
    });

    it('drops a check that was still pending when it stopped', async () => {
        navigate('/drive/u/0/shared-with-me');
        watcher.start();

        navigate(MY_DRIVE_PATH);
        watcher.stop();
        await sleep(WAIT_MS);

        expect(isHidden('gemini')).toBe(false);
    });

    it('leaves the page to the script of a new version, even when only the route changes', async () => {
        navigate('/drive/u/0/shared-with-me');
        let alive = true;
        watcher = createHidingWatcher(document, () => alive);
        watcher.start();
        alive = false;

        navigate(MY_DRIVE_PATH);
        await sleep(WAIT_MS);

        expect(isHidden('gemini')).toBe(false);
        expect(isHidden('moves')).toBe(false);
        expect(document.querySelector('style')).toBeNull();
    });

    it('gives everything back when the extension is turned off and no new script comes', async () => {
        let alive = true;
        watcher = createHidingWatcher(document, () => alive);
        watcher.start();
        expect(isHidden('divider')).toBe(true);
        alive = false;

        document.getElementById('files')?.append(document.createElement('div'));
        await sleep(WAIT_MS);

        for (const id of ['gemini', 'moves', 'divider']) {
            expect(isHidden(id)).toBe(false);
        }
        expect(document.querySelector('style, [data-hgub-hidden]')).toBeNull();
    });

    it('takes the page over from the script of the version before it', async () => {
        const oldWatcher = createHidingWatcher(document, () => false);
        onTestFinished(() => {
            oldWatcher.stop();
        });
        oldWatcher.start();
        watcher.start();

        document.getElementById('files')?.append(document.createElement('div'));
        await sleep(WAIT_MS);
        for (const id of ['gemini', 'moves', 'divider']) {
            expect(isHidden(id)).toBe(true);
        }

        watcher.applySettings({ ...DEFAULT_SETTINGS, hideGemini: false, hideFileMoves: false });
        document.getElementById('files')?.append(document.createElement('div'));
        await sleep(WAIT_MS);
        for (const id of ['gemini', 'moves', 'divider']) {
            expect(isHidden(id)).toBe(false);
        }
    });

    it('removes exactly the route listeners it added when stopped', () => {
        const navigationAdd = vi.spyOn(navigation, 'addEventListener');
        const navigationRemove = vi.spyOn(navigation, 'removeEventListener');
        const windowAdd = vi.spyOn(window, 'addEventListener');
        const windowRemove = vi.spyOn(window, 'removeEventListener');

        watcher.start();
        watcher.stop();

        expect(navigationRemove.mock.calls).toEqual(navigationAdd.mock.calls);
        expect(navigationAdd).toHaveBeenCalledWith('currententrychange', expect.any(Function));
        const popstateAdds = windowAdd.mock.calls.filter(([type]) => type === 'popstate');
        expect(popstateAdds).toHaveLength(1);
        expect(windowRemove.mock.calls.filter(([type]) => type === 'popstate')).toEqual(popstateAdds);
    });

    it('stops polling the route when stopped', () => {
        vi.useFakeTimers();
        try {
            vi.stubGlobal('navigation', undefined);
            watcher = createHidingWatcher(document, () => true);
            watcher.start();
            expect(vi.getTimerCount()).toBe(1);

            watcher.stop();

            expect(vi.getTimerCount()).toBe(0);
        } finally {
            vi.useRealTimers();
        }
    });

    it('reaches a stable state without observer feedback loops', async () => {
        watcher.start();
        await sleep(WAIT_MS);
        let mutations = 0;
        const counter = new MutationObserver((records) => {
            mutations += records.length;
        });
        counter.observe(document.body, { subtree: true, childList: true, attributes: true });

        navigate('/drive/u/0/my-drive/');
        document.getElementById('files')?.insertAdjacentHTML('beforeend', '<div role="row">Doc</div>');
        await sleep(WAIT_MS);
        const settled = mutations;
        await sleep(WAIT_MS);
        counter.disconnect();

        expect(mutations).toBe(settled);
        expect(isHidden('gemini')).toBe(true);
    });

    describe('next to the header Ask Gemini button', () => {
        beforeEach(() => {
            document.querySelector('[role="banner"]')?.insertAdjacentHTML(
                'beforeend',
                '<button id="header-gemini" aria-label="Ask Gemini"></button>',
            );
        });

        it('hides both under the one Gemini setting', () => {
            watcher.start();

            expect(isHidden('header-gemini')).toBe(true);
            expect(isHidden('gemini')).toBe(true);

            watcher.applySettings({ ...DEFAULT_SETTINGS, hideGemini: false });

            expect(isHidden('header-gemini')).toBe(false);
            expect(isHidden('gemini')).toBe(false);
            expect(isHidden('moves')).toBe(true);
        });

        it('keeps hiding the toolbar chip when the header match is ambiguous', () => {
            document.querySelector('[role="banner"]')?.insertAdjacentHTML(
                'beforeend',
                '<button id="header-gemini-2" aria-label="Ask Gemini"></button>',
            );

            watcher.start();

            expect(isHidden('header-gemini')).toBe(false);
            expect(isHidden('gemini')).toBe(true);
        });

        it('keeps hiding the header button when the toolbar match is ambiguous', async () => {
            watcher.start();

            document.getElementById('chips')?.insertAdjacentHTML('beforeend', geminiChipHtml('duplicate'));

            await vi.waitFor(() => {
                expect(isHidden('gemini')).toBe(false);
            });
            expect(isHidden('header-gemini')).toBe(true);
        });
    });

    describe('separate prompt toolbar', () => {
        let wrapper: HTMLElement;
        let divider: HTMLElement;

        beforeEach(() => {
            const toolbar = document.getElementById('toolbar') as HTMLElement;
            const filters = document.getElementById('filters') as HTMLElement;
            wrapper = document.createElement('div');
            wrapper.className = 'z39Ete';
            toolbar.replaceWith(wrapper, filters);
            wrapper.append(toolbar);
            toolbar.setAttribute('jscontroller', 'U0qJ6');
            divider = document.querySelector('#chips + div') as HTMLElement;
            divider.classList.add('ubU3wd');
            watcher.start();
        });

        it('collapses the prompt cell and restores it for other controls', async () => {
            expect(wrapper.style.display).toBe('none');
            expect(isHidden('type')).toBe(false);
            watcher.applySettings({ ...DEFAULT_SETTINGS, hideGemini: false });
            expect(wrapper.style.display).toBe('');
            expect(isHidden('gemini')).toBe(false);
            expect(isHidden('moves')).toBe(true);
            expect(divider.closest('[data-hgub-hidden]')).toBeNull();

            watcher.applySettings(DEFAULT_SETTINGS);
            wrapper.insertAdjacentHTML('beforeend', '<button id="other">More</button>');
            await vi.waitFor(() => {
                expect(isHidden('other')).toBe(false);
            });
            document.getElementById('other')?.remove();
            await vi.waitFor(() => {
                expect(wrapper.style.display).toBe('none');
            });

            document.getElementById('chips')?.insertAdjacentHTML('beforeend', '<button id="extra">More</button>');
            await vi.waitFor(() => {
                expect(isHidden('extra')).toBe(false);
            });
            expect(isHidden('type')).toBe(false);
        });

        it('keeps a renamed divider collapsed', () => {
            divider.className = 'renamed';
            watcher.applySettings(DEFAULT_SETTINGS);
            expect(wrapper.style.display).toBe('none');
        });

        it('restores the cell when the divider becomes focusable', async () => {
            divider.setAttribute('tabindex', '-1');
            await vi.waitFor(() => {
                expect(wrapper.style.display).toBe('');
            });
            expect(isHidden('gemini')).toBe(true);
            expect(isHidden('moves')).toBe(true);
            divider.removeAttribute('tabindex');
            watcher.applySettings(DEFAULT_SETTINGS);
            expect(wrapper.style.display).toBe('none');
        });
    });

    it('tracks a class change on the selection panel alone and preserves its other actions', async () => {
        const panel = document.createElement('section');
        panel.className = 'inactive';
        panel.innerHTML = `
            <div role="toolbar" jscontroller="pMM9Xc">
                <div>
                    <div id="ask" role="button" aria-describedby="-18-ai-mode-badge">
                        <svg><path d="${SPARKLE_ICON}"></path></svg>
                    </div>
                    <button id="share" style="display:none">Share</button>
                </div>
            </div>`;
        const css = document.createElement('style');
        css.textContent = '.inactive {display: none}';
        document.body.append(css, panel);
        watcher.start();
        expect(isHidden('ask')).toBe(false);

        panel.classList.remove('inactive');
        await vi.waitFor(() => {
            expect(isHidden('ask')).toBe(true);
        });
        const share = panel.querySelector<HTMLButtonElement>('#share')!;
        share.style.display = '';
        expect(isHidden('share')).toBe(false);

        panel.classList.add('inactive');
        await vi.waitFor(() => {
            expect(isHidden('ask')).toBe(false);
        });
    });
});

describe('touchesToolbar', () => {
    const NONE: readonly HTMLElement[] = [];
    const EMPTY = new Set<Element>();

    const byId = (id: string): HTMLElement => {
        return document.getElementById(id) as HTMLElement;
    };

    /**
     * Builds a plain mutation record.
     *
     * @param init Record fields that differ from an empty child-list record.
     *
     * @returns The record.
     */
    const record = (init: Partial<MutationRecord>): MutationRecord => {
        return {
            type: 'childList',
            target: document.body,
            attributeName: null,
            attributeNamespace: null,
            oldValue: null,
            addedNodes: [] as unknown as NodeList,
            removedNodes: [] as unknown as NodeList,
            previousSibling: null,
            nextSibling: null,
            ...init,
        };
    };

    const attribute = (id: string, attributeName: string, oldValue: string | null): MutationRecord => {
        return record({

            type: 'attributes',
            target: byId(id),
            attributeName,
            oldValue,
        });
    };

    beforeEach(() => {
        document.body.innerHTML = `
            <section id="panel" class="shown">
                <div id="toolbar" role="toolbar">
                    <span id="wrap"><button id="chip" data-is-primary="true">Ask Gemini</button></span>
                    <div id="sort" role="button" aria-label="Sort"></div>
                </div>
            </section>
            <div id="tb-host" role="presentation"><div id="lost-role"><span id="hidden-chip"></span></div></div>
            <main id="files"><div id="row" role="row" class="row" aria-label="Doc"></div></main>`;
    });

    it.each<[string, string, boolean]>([
        ['inside a toolbar', 'sort', true],
        ['on an element that became a toolbar', 'toolbar', true],
        ['elsewhere in the page', 'row', false],
    ])('counts a role change %s: %s', (_, id, expected) => {
        expect(touchesToolbar(attribute(id, 'role', 'gridcell'), NONE, EMPTY, EMPTY)).toBe(expected);
    });

    it('counts a role change on an element that still holds hidden controls', () => {
        const hidden = [byId('hidden-chip')];

        expect(touchesToolbar(attribute('lost-role', 'role', 'toolbar'), hidden, EMPTY, EMPTY)).toBe(true);
    });

    it.each(['class', 'style', 'hidden', 'aria-hidden'])(
        'counts a %s change on a candidate ancestor only',
        (name) => {
            const ancestors = new Set<Element>([byId('panel'), byId('toolbar'), byId('wrap'), byId('chip')]);
            byId('panel').setAttribute(name, 'new');
            byId('sort').setAttribute(name, 'new');

            expect(touchesToolbar(attribute('panel', name, 'old'), NONE, ancestors, EMPTY)).toBe(true);
            expect(touchesToolbar(attribute('sort', name, 'old'), NONE, ancestors, EMPTY)).toBe(false);
        },
    );

    it('leaves a style rewrite of an element the pass hid to the repair', () => {
        const ancestors = new Set<Element>([byId('panel'), byId('toolbar'), byId('wrap'), byId('chip')]);
        byId('wrap').setAttribute('style', 'color: red;');

        const hidden = [byId('wrap')];

        expect(touchesToolbar(attribute('wrap', 'style', 'display: none;'), hidden, ancestors, EMPTY)).toBe(false);
        expect(touchesToolbar(attribute('wrap', 'class', 'old'), hidden, ancestors, EMPTY)).toBe(true);
    });

    it('ignores the style of an element that the script of an earlier version hid', () => {
        const ancestors = new Set<Element>([byId('panel'), byId('toolbar'), byId('wrap'), byId('chip')]);
        byId('wrap').setAttribute('style', 'display: none;');
        expect(touchesToolbar(attribute('wrap', 'style', ''), NONE, ancestors, EMPTY)).toBe(true);

        byId('wrap').setAttribute('data-hgub-hidden', 'gemini-drive-toolbar');

        expect(touchesToolbar(attribute('wrap', 'style', ''), NONE, ancestors, EMPTY)).toBe(false);
        expect(touchesToolbar(attribute('wrap', 'class', 'old'), NONE, ancestors, EMPTY)).toBe(true);
    });

    it('ignores an attribute rewritten with the same value, and counts one without an old value', () => {
        const ancestors = new Set<Element>([byId('panel')]);

        expect(touchesToolbar(attribute('panel', 'class', 'shown'), NONE, ancestors, EMPTY)).toBe(false);
        expect(touchesToolbar(attribute('panel', 'class', null), NONE, ancestors, EMPTY)).toBe(true);
    });

    it('counts a matching attribute inside a toolbar only', () => {
        expect(touchesToolbar(attribute('sort', 'aria-label', 'Sort by name'), NONE, EMPTY, EMPTY)).toBe(true);
        expect(touchesToolbar(attribute('row', 'aria-label', 'Photo'), NONE, EMPTY, EMPTY)).toBe(false);
    });

    it('counts child changes inside a toolbar or a watched container, and toolbars coming or going', () => {
        const toolbarNode = document.createElement('div');
        toolbarNode.innerHTML = '<div role="toolbar"></div>';
        const added = [toolbarNode] as unknown as NodeList;

        expect(touchesToolbar(record({ target: byId('wrap') }), NONE, EMPTY, EMPTY)).toBe(true);
        expect(touchesToolbar(record({ target: byId('panel') }), NONE, EMPTY, new Set([byId('panel')]))).toBe(true);
        expect(touchesToolbar(record({ target: byId('files'), addedNodes: added }), NONE, EMPTY, EMPTY)).toBe(true);
        expect(touchesToolbar(record({ target: byId('files'), removedNodes: added }), NONE, EMPTY, EMPTY)).toBe(true);
        expect(touchesToolbar(record({ target: byId('files') }), NONE, EMPTY, EMPTY)).toBe(false);
    });
});

describe('createDriveToolbarPass', () => {
    let page: DrivePage;

    beforeEach(() => {
        page = stubDrivePage(MY_DRIVE_PATH);
        renderMyDrive();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('hides the enabled controls on My Drive and restores them elsewhere', () => {
        const pass = createDriveToolbarPass(document, vi.fn());
        pass.start();

        pass.check({ ...DEFAULT_SETTINGS, hideFileMoves: false });
        expect(isHidden('gemini')).toBe(true);
        expect(isHidden('moves')).toBe(false);
        expect(pass.getHidden()).toEqual([document.getElementById('gemini-wrap')]);

        page.navigate('/drive/u/0/shared-with-me');
        pass.check(DEFAULT_SETTINGS);
        expect(document.querySelector('[data-hgub-hidden]')).toBeNull();
        expect(pass.getHidden()).toEqual([]);
        pass.stop();
    });

    it('requests a check on route changes until stopped', () => {
        const requestCheck = vi.fn();
        const pass = createDriveToolbarPass(document, requestCheck);
        pass.start();

        page.navigate('/drive/u/0/recent');
        expect(requestCheck).toHaveBeenCalledTimes(1);

        pass.stop();
        page.navigate(MY_DRIVE_PATH);
        expect(requestCheck).toHaveBeenCalledTimes(1);
    });

    it('reports a route change found while sorting mutations', () => {
        const pass = createDriveToolbarPass(document, vi.fn());
        pass.start();
        page.location.pathname = '/drive/u/0/recent';

        expect(pass.needsCheck([], DEFAULT_SETTINGS)).toBe(true);
        expect(pass.needsCheck([], DEFAULT_SETTINGS)).toBe(false);
        pass.stop();
    });

    it('skips Home toolbar changes when only folder prompts are enabled', () => {
        page.location.pathname = '/drive/u/0/home';
        const pass = createDriveToolbarPass(document, vi.fn());
        pass.start();
        const records = [{
            type: 'childList',
            target: document.getElementById('toolbar'),
            addedNodes: [],
            removedNodes: [],
        }] as unknown as MutationRecord[];
        const settings = { ...DEFAULT_SETTINGS, hideGemini: false, hideFileMoves: true };
        expect(pass.needsCheck(records, settings)).toBe(false);
        expect(pass.needsCheck(records, DEFAULT_SETTINGS)).toBe(true);
        page.navigate('/drive/u/0/folders/example');
        expect(pass.needsCheck(records, settings)).toBe(true);
        pass.stop();
    });

    it('ignores toolbar changes while every feature is off', () => {
        const pass = createDriveToolbarPass(document, vi.fn());
        pass.start();
        const settings = { ...DEFAULT_SETTINGS, hideGemini: false, hideFileMoves: false };
        const records = [{
            type: 'childList',
            target: document.getElementById('chips'),
            addedNodes: [],
            removedNodes: [],
        }] as unknown as MutationRecord[];

        expect(pass.needsCheck(records, settings)).toBe(false);
        expect(pass.needsCheck(records, DEFAULT_SETTINGS)).toBe(true);
        pass.stop();
    });
});
