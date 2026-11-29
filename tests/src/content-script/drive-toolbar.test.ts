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
    vi,
} from 'vitest';

import {
    DRIVE_GEMINI_CHIP_SELECTOR,
    DRIVE_PRIMARY_CHIP_SELECTOR,
} from '../../../src/common/constants';
import { DEFAULT_SETTINGS } from '../../../src/common/settings';
import { createHidingWatcher } from '../../../src/content-script/watcher';

import type { HidingWatcher } from '../../../src/content-script/watcher';

const WAIT_MS = 20;

const MY_DRIVE_PATH = '/drive/u/0/my-drive';

const sleep = (ms: number) => {
    return new Promise((resolve) => {
        setTimeout(resolve, ms);
    });
};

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

const GEMINI_ICON = 'M480-80q0-83-31.5-156T363-363';

const FILE_MOVES_ICON = 'M160-640v400-480 80ZM700-40l-56-56 63-64H560v-80h147l-63-64 56-56 160 160L700-40Z';

const geminiChipHtml = (id: string): string => {
    return `<span id="${id}-wrap" data-onramp="1459">${chipHtml(id, GEMINI_ICON, 'Ask Gemini')}</span>`;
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
            <div id="divider"></div>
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

/**
 * Checks whether the extension hid the element or one of its ancestors.
 *
 * @param id Element id.
 *
 * @returns Whether the element is hidden by the extension.
 */
const isHidden = (id: string): boolean => {
    return Boolean(document.getElementById(id)?.closest('[data-hgub-hidden]'));
};

describe('My Drive toolbar chips', () => {
    let watcher: HidingWatcher;
    let location: { hostname: string; pathname: string };
    let navigation: EventTarget;

    /**
     * Moves the page to another route the way Drive does: history only, no
     * DOM change.
     *
     * @param pathname New path.
     */
    const navigate = (pathname: string): void => {
        location.pathname = pathname;
        navigation.dispatchEvent(new Event('currententrychange'));
    };

    beforeEach(() => {
        location = { hostname: 'drive.google.com', pathname: MY_DRIVE_PATH };
        navigation = new EventTarget();
        vi.stubGlobal('location', location);
        vi.stubGlobal('navigation', navigation);
        renderMyDrive();
        watcher = createHidingWatcher(document);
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
                    <svg><path d="${GEMINI_ICON}"></path></svg>Demander à Gemini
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

    it.each(['/drive/my-drive', '/drive/u/1/my-drive', '/drive/u/0/my-drive/'])('hides the chips on %s', (pathname) => {
        location.pathname = pathname;

        watcher.start();

        expect(isHidden('gemini')).toBe(true);
        expect(isHidden('moves')).toBe(true);
    });

    it.each(['/drive/u/0/shared-with-me', '/drive/u/0/folders/abc', '/drive/home', '/drive/u/0/my-drive-copy'])(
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
        document.getElementById('divider')?.insertAdjacentHTML('afterend', '<div id="spacer"></div>');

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
        watcher = createHidingWatcher(document);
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

        document.querySelector('#moves path')?.setAttribute('d', GEMINI_ICON);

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
            watcher = createHidingWatcher(document);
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
            divider = document.getElementById('divider') as HTMLElement;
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
            expect(isHidden('divider')).toBe(false);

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

        it.each<[string, string, string | null]>([
            ['class', 'other', 'ubU3wd'],
            ['tabindex', '-1', null],
        ])('updates the cell when only the divider’s %s changes', async (attribute, value, original) => {
            expect(wrapper.style.display).toBe('none');

            divider.setAttribute(attribute, value);
            await vi.waitFor(() => {
                expect(wrapper.style.display).toBe('');
            });
            expect(isHidden('gemini')).toBe(true);
            expect(isHidden('moves')).toBe(true);

            if (original === null) {
                divider.removeAttribute(attribute);
            } else {
                divider.setAttribute(attribute, original);
            }
            await vi.waitFor(() => {
                expect(wrapper.style.display).toBe('none');
            });
        });
    });

    it('tracks a class change on the selection panel alone and preserves its other actions', async () => {
        const panel = document.createElement('section');
        panel.className = 'inactive';
        panel.innerHTML = `
            <div role="toolbar" jscontroller="pMM9Xc">
                <div>
                    <div id="ask" role="button" aria-describedby="-18-ai-mode-badge">
                        <svg><path d="${GEMINI_ICON}"></path></svg>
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
