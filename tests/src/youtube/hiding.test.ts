/**
 * @file YouTube target and layout behavior against the observed desktop structures.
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

import { findYouTubeTargets, startYouTubeHiding } from '../../../src/youtube/hiding';
import { YOUTUBE_HIDDEN_MARKER, YOUTUBE_PREHIDE_CSS } from '../../../src/youtube/prehide';

const SEARCH_PATH = 'M19 0a5 5 0 01-5 5 5 5 0 015 5 5 5 0 015-5 5 5 0 01-5-5Zm-8 2a9 9 0'
    + ' 105.641 16.013c.044.07.094.135.152.194l3.5 3.5a1 1 0 001.414-1.414l-3.5-3.5a1.001'
    + ' 1.001 0 00-.194-.152A8.96 8.96 0 0019.945 12H17.93a7 7 0 11-5.99-7.938l1.675-1.676A9 9 0 0011 2Z';
const WATCH_POINTED_PATH = 'M480-80q0-83-31.5-156T363-363q-54-54-127-85.5T80-480q83 0 156-31.5T363-597q54'
    + '-54 85.5-127T480-880q0 83 31.5 156T597-597q54 54 127 85.5T880-480q-83 0-156 31.5T597-363q-54'
    + ' 54-85.5 127T480-80Z';
const WATCH_ROUNDED_PATH = 'M12 2c.39 0 .71.303.763.69a10.001 10.001 0 008.547 8.533c.386.052.69.372.69.762s-.304.71'
    + '-.69.763a10 10 0 00-8.551 8.565A.78.78 0 0112 22a.78.78 0 01-.759-.688 10.002 10.002 0 00-8.552-8.565.784.784'
    + ' 0 01-.689-.763c0-.39.303-.709.69-.761a10.002 10.002 0 008.547-8.534A.784.784 0 0112 2Z';

const icon = (path: string, viewBox: string): string => {
    return `<div aria-hidden="true"><span><svg viewBox="${viewBox}"><path d="${path}"></path></svg></span></div>`;
};

const searchCell = (id: string, caption = ''): string => {
    return `
        <div id="${id}" client-ve-type="307188" style="display:flex">
            <button-view-model><button aria-label="YouTube に質問">
                ${icon(SEARCH_PATH, '0 0 24 24')}${caption}
            </button></button-view-model>
        </div>
    `;
};

const masthead = (cells: string): string => {
    return `
        <ytd-masthead id="masthead" role="banner"><div id="container"><div id="center">
            <yt-searchbox role="search">
                <div class="ytSearchboxComponentInputWrapper"><div class="ytSearchboxComponentInputContainer">
                    <div class="ytSearchboxComponentInputBox" style="display:flex">
                        <form><input id="query"><button type="reset" id="clear">Clear</button></form>
                        ${cells}
                        <button-view-model><button id="search">Search</button></button-view-model>
                    </div>
                </div></div>
            </yt-searchbox>
            <button id="microphone">Voice search</button>
        </div></div></ytd-masthead>
    `;
};

const WATCH_POINTED_ICON = icon(WATCH_POINTED_PATH, '0 -960 960 960');
const WATCH_ROUNDED_ICON = icon(WATCH_ROUNDED_PATH, '0 0 24 24');

const watchCell = (id: string): string => {
    return `
        <yt-button-view-model id="${id}" style="display:inline-flex">
            <button-view-model class="you-chat-entrypoint-button">
                <button aria-label="Demander">${WATCH_POINTED_ICON}</button>
            </button-view-model>
        </yt-button-view-model>
    `;
};

const watchMetadata = (cells: string, attributes = ''): string => {
    return `
        <ytd-watch-metadata ${attributes}>
            <div id="above-the-fold"><div id="top-row"><div id="actions"><div id="actions-inner">
                <div id="menu"><ytd-menu-renderer>
                    <div id="flexible-item-buttons" style="display:flex">
                        <yt-button-view-model><button id="share">Share</button></yt-button-view-model>
                        ${cells}
                        <yt-button-view-model><button id="save">Save</button></yt-button-view-model>
                    </div>
                    <button id="overflow">More</button>
                </ytd-menu-renderer></div>
            </div></div></div></div>
        </ytd-watch-metadata>
    `;
};

const byId = (id: string): HTMLElement => {
    const element = document.getElementById(id);
    if (!element) {
        throw new Error(`Missing fixture element ${id}`);
    }
    return element;
};

const display = (id: string): string => {
    return getComputedStyle(byId(id)).display;
};

const afterMutations = (): Promise<void> => {
    return new Promise((resolve) => {
        setTimeout(resolve, 0);
    });
};

/**
 * Two scripts that keep undoing each other never let a timer run, so the old
 * one gives up here. Otherwise the test would hang instead of failing.
 */
const MAX_ANSWERS = 20;

/**
 * Stands in for the script of 0.7.0, which an update leaves in the open tab.
 * Like the real one, it hides the buttons it knows while they are visible,
 * takes off every other mark of the same name and keeps its rule active.
 *
 * @param known Surface names of the buttons it recognises, by element id.
 *
 * @returns Function that tells how many times it has answered a change of marks.
 */
const startOldScript = (known: Record<string, string>): (() => number) => {
    const marker = 'data-hgub-youtube-hidden';
    const activeMarker = 'data-hgub-youtube-active';
    const root = document.documentElement;
    let answers = 0;
    root.setAttribute(activeMarker, '');
    document.head.innerHTML = `<style>
        :root[${activeMarker}] [${marker}] { display: none !important; }
    </style>`;

    const apply = (): void => {
        document.querySelectorAll(`[${marker}]`).forEach((element) => element.removeAttribute(marker));
        Object.entries(known).filter(([id]) => display(id) !== 'none').forEach(([id, surface]) => {
            byId(id).setAttribute(marker, surface);
        });
    };
    const observer = new MutationObserver((records) => {
        if (!root.hasAttribute(activeMarker)) {
            root.setAttribute(activeMarker, '');
        }
        if (records.every(({ attributeName }) => attributeName === activeMarker)) {
            return;
        }
        answers += 1;
        if (answers === MAX_ANSWERS) {
            observer.disconnect();
        }
        apply();
        observer.takeRecords();
    });
    apply();
    observer.observe(document, { subtree: true, attributes: true, attributeFilter: [marker, activeMarker] });
    onTestFinished(() => {
        observer.disconnect();
    });
    return () => answers;
};

describe('YouTube control hiding', () => {
    let stop: (() => void) | undefined;

    beforeEach(() => {
        window.history.replaceState(null, '', '/watch?v=fixture');
    });

    afterEach(() => {
        stop?.();
        stop = undefined;
        vi.unstubAllGlobals();
        document.documentElement.removeAttribute('data-hgub-youtube-active');
        document.head.replaceChildren();
        document.body.replaceChildren();
    });

    it('collapses the wide and compact search cell and the active watch cell independently', () => {
        document.body.innerHTML = masthead(searchCell('wide', '<span>YouTube に質問</span>'))
            + watchMetadata(watchCell('ask'));
        expect(findYouTubeTargets(document)).toEqual([byId('wide'), byId('ask')]);
        stop = startYouTubeHiding(document, () => true);

        expect(display('wide')).toBe('none');
        expect(display('ask')).toBe('none');
        expect(getComputedStyle(document.querySelector('.ytSearchboxComponentInputBox')!).display).toBe('flex');
        expect(display('flexible-item-buttons')).toBe('flex');
        for (const id of ['query', 'clear', 'search', 'microphone', 'share', 'save', 'overflow']) {
            expect(display(id)).not.toBe('none');
        }

        stop();
        document.body.innerHTML = masthead(searchCell('compact'));
        expect(findYouTubeTargets(document)).toEqual([byId('compact')]);
        stop = startYouTubeHiding(document, () => true);
        expect(display('compact')).toBe('none');

        stop();
        document.body.innerHTML = masthead('') + watchMetadata(watchCell('ask'));
        expect(findYouTubeTargets(document)).toEqual([byId('ask')]);
        stop = startYouTubeHiding(document, () => true);
        expect(display('ask')).toBe('none');
    });

    it.each([
        ['wide', 'Ask YouTube', '<div class="ytSpecButtonShapeNextButtonTextContent">Ask YouTube</div>'],
        ['compact', 'YouTube に質問', ''],
    ])('hides the %s search action while its icon is still loading', async (_, label, caption) => {
        stop = startYouTubeHiding(document, () => true);
        document.body.innerHTML = masthead(`
            <div client-ve-type="307188" id="loading" style="display:flex">
                <button-view-model class="ytSpecButtonViewModelHost">
                    <button aria-label="${label}">
                        <div class="ytSpecButtonShapeNextIcon" aria-hidden="true">
                            <span class="ytIconWrapperHost"><span class="yt-icon-shape"></span></span>
                        </div>
                        ${caption}
                    </button>
                </button-view-model>
            </div>
        `);
        await afterMutations();
        const cell = byId('loading');
        const placeholder = cell.querySelector('.yt-icon-shape')!;
        const button = cell.querySelector('button')!;
        expect(display('loading')).toBe('none');
        expect(display('search')).not.toBe('none');
        expect(display('query')).not.toBe('none');

        button.setAttribute('aria-label', 'Clear search');
        await afterMutations();
        expect(display('loading')).toBe('flex');
        button.setAttribute('aria-label', label);
        await afterMutations();
        expect(display('loading')).toBe('none');

        placeholder.innerHTML = icon(SEARCH_PATH, '0 0 24 24');
        await afterMutations();
        expect(display('loading')).toBe('none');
        placeholder.querySelector('path')!.setAttribute('d', 'M1 1Z');
        await afterMutations();
        expect(display('loading')).toBe('flex');

        placeholder.replaceChildren();
        cell.insertAdjacentHTML('beforeend', '<button>Keep visible</button>');
        await afterMutations();
        expect(display('loading')).toBe('flex');
        cell.lastElementChild?.remove();
        await afterMutations();
        expect(display('loading')).toBe('none');
        stop();
        expect(display('loading')).toBe('flex');
    });

    it.each([
        { name: 'pointed', watchIcon: WATCH_POINTED_ICON },
        { name: 'rounded', watchIcon: WATCH_ROUNDED_ICON },
    ])('collapses the watch Ask cell while its $name icon loads and spares a neighbor', async ({ watchIcon }) => {
        const pendingButton = `
            <button class="ytSpecButtonShapeNextIconButton" aria-label="Ask">
                <div class="ytSpecButtonShapeNextIcon" aria-hidden="true">
                    <span class="ytIconWrapperHost"><span class="yt-icon-shape"></span></span>
                </div>
            </button>
        `;
        stop = startYouTubeHiding(document, () => true);
        document.body.innerHTML = watchMetadata(`
            <yt-button-view-model id="pending-ask" style="display:inline-flex">
                <button-view-model class="you-chat-entrypoint-button">${pendingButton}</button-view-model>
            </yt-button-view-model>
            <yt-button-view-model id="neighbor" style="display:inline-flex">
                <button-view-model>${pendingButton}</button-view-model>
            </yt-button-view-model>
        `);
        await afterMutations();
        expect(display('pending-ask')).toBe('none');
        expect(display('neighbor')).toBe('inline-flex');

        const slot = byId('pending-ask').querySelector('.yt-icon-shape')!;
        slot.innerHTML = watchIcon;
        await afterMutations();
        expect(display('pending-ask')).toBe('none');
        slot.querySelector('path')!.setAttribute('d', 'M1 1Z');
        await afterMutations();
        expect(display('pending-ask')).toBe('inline-flex');
    });

    it.each([
        { name: 'pointed', path: WATCH_POINTED_PATH },
        { name: 'rounded', path: WATCH_ROUNDED_PATH },
    ])('still knows the $name watch icon after small changes to its drawing', ({ path }) => {
        document.body.innerHTML = watchMetadata(watchCell('ask'));
        const svg = byId('ask').querySelector('svg')!;
        svg.setAttribute('viewBox', '0 0 48 48');
        svg.querySelector('path')!.setAttribute('d', `${path.slice(0, -1)}m1 1Z`);
        expect(findYouTubeTargets(document)).toEqual([byId('ask')]);

        svg.querySelector('path')!.setAttribute('d', `M1 1Z${path}`);
        expect(findYouTubeTargets(document)).toEqual([]);
    });

    it('still knows the search icon in another view box', () => {
        document.body.innerHTML = masthead(searchCell('wide'));
        byId('wide').querySelector('svg')!.setAttribute('viewBox', '0 0 48 48');
        expect(findYouTubeTargets(document)).toEqual([byId('wide')]);
    });

    it('writes an unknown Ask icon to the console once, without the label or the address', async () => {
        const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
        onTestFinished(() => debug.mockRestore());
        document.body.innerHTML = masthead(searchCell('wide')) + watchMetadata(watchCell('ask'));
        stop = startYouTubeHiding(document, () => true);
        expect(debug).not.toHaveBeenCalled();

        byId('ask').querySelector('path')!.setAttribute('d', 'M7 7Z');
        await afterMutations();
        expect(display('ask')).toBe('inline-flex');
        window.dispatchEvent(new Event('resize'));
        await afterMutations();
        expect(debug.mock.calls).toEqual([[
            'Unknown icon in place of Ask (watch), the button stays visible: viewBox="0 -960 960 960" d="M7 7Z"',
        ]]);

        byId('ask').querySelector('path')!.setAttribute('d', 'M8 8Z');
        await afterMutations();
        expect(debug).toHaveBeenCalledTimes(2);
    });

    it('keeps Ask hidden when typing moves the action next to the focused search field', async () => {
        document.body.innerHTML = masthead(searchCell('moving'));
        stop = startYouTubeHiding(document, () => true);
        const cell = byId('moving');
        const inputBox = cell.parentElement!;
        expect(display('moving')).toBe('none');

        const actions = document.createElement('div');
        actions.className = 'ytSearchboxComponentActions ytSearchboxComponentActionsHorizontal';
        inputBox.after(actions);
        actions.innerHTML = '<button id="action-clear">Clear</button>';
        cell.className = 'ytSearchboxComponentActionsButton ytSearchboxComponentActionsButtonHorizontal';
        actions.append(cell);
        await afterMutations();
        expect(display('moving')).toBe('none');
        expect(display('action-clear')).not.toBe('none');
        expect(display('search')).not.toBe('none');

        actions.className = 'other-actions';
        await afterMutations();
        expect(display('moving')).toBe('flex');
        actions.className = 'ytSearchboxComponentActions';
        await afterMutations();
        expect(display('moving')).toBe('none');

        byId('search').parentElement!.before(cell);
        actions.remove();
        await afterMutations();
        expect(display('moving')).toBe('none');
        stop();
        expect(display('moving')).toBe('flex');
    });

    it('leaves ambiguous targets and adjacent controls visible', () => {
        document.body.innerHTML = `
            ${masthead(searchCell('wide') + searchCell('compact'))}
            ${watchMetadata(watchCell('ask'))}
            ${watchMetadata(watchCell('hidden-ask'), 'style="display:none"')}
            <yt-player-quick-action-buttons>${watchCell('player')}</yt-player-quick-action-buttons>
            <yt-video-description-youchat-section-view-model>${watchCell('description')}
            </yt-video-description-youchat-section-view-model>
            <button id="elsewhere">${icon(SEARCH_PATH, '0 0 24 24')}${WATCH_POINTED_ICON}</button>
        `;
        expect(findYouTubeTargets(document)).toEqual([byId('ask')]);

        byId('compact').remove();
        byId('wide').insertAdjacentHTML('beforeend', '<div id="extra" role="button" tabindex="0">Another action</div>');
        byId('ask').insertAdjacentHTML('afterend', watchCell('duplicate-ask'));
        expect(findYouTubeTargets(document)).toEqual([]);
        stop = startYouTubeHiding(document, () => true);

        for (const id of ['wide', 'extra', 'ask', 'duplicate-ask', 'player', 'description', 'elsewhere']) {
            expect(display(id)).not.toBe('none');
        }
    });

    it('does not match the recorded wrappers if their button icons differ', () => {
        document.body.innerHTML = masthead(searchCell('search-other')) + watchMetadata(watchCell('watch-other'));
        expect(findYouTubeTargets(document)).toEqual([byId('search-other'), byId('watch-other')]);
        byId('search-other').querySelector('path')?.setAttribute('d', WATCH_POINTED_PATH);
        byId('watch-other').querySelector('path')?.setAttribute('d', SEARCH_PATH);

        expect(findYouTubeTargets(document)).toEqual([]);
    });

    it('revalidates reused elements after navigation, replacement and visibility changes', async () => {
        document.body.innerHTML = `
            ${masthead(searchCell('wide'))}
            ${watchMetadata(watchCell('ask'))}
            <div id="inactive" hidden>${watchMetadata(watchCell('duplicate-ask'))}</div>
        `;
        stop = startYouTubeHiding(document, () => true);

        window.history.pushState(null, '', '/results?search_query=fixture');
        document.dispatchEvent(new Event('yt-navigate-finish'));
        await afterMutations();
        expect(display('wide')).toBe('none');
        expect(display('ask')).toBe('inline-flex');

        window.history.pushState(null, '', '/watch?v=reused');
        document.dispatchEvent(new Event('yt-navigate-finish'));
        await afterMutations();
        expect(display('ask')).toBe('none');

        byId('inactive').hidden = false;
        await afterMutations();
        expect(display('ask')).toBe('inline-flex');
        expect(display('duplicate-ask')).toBe('inline-flex');

        byId('inactive').hidden = true;
        await afterMutations();
        expect(display('ask')).toBe('none');

        const replaced = byId('wide');
        replaced.insertAdjacentHTML('afterend', searchCell('compact'));
        replaced.remove();
        await afterMutations();
        expect(display('compact')).toBe('none');
        expect(replaced.style.display).toBe('flex');

        byId('ask').closest('ytd-watch-metadata')?.remove();
        document.body.insertAdjacentHTML('beforeend', watchMetadata(watchCell('next-ask')));
        await afterMutations();
        expect(display('next-ask')).toBe('none');
    });

    it('keeps both controls collapsed across unrelated mutations with the packaged rule applied', async () => {
        const packaged = document.createElement('style');
        packaged.textContent = YOUTUBE_PREHIDE_CSS;
        document.head.append(packaged);
        stop = startYouTubeHiding(document, () => true);
        document.body.innerHTML = `
            ${masthead(searchCell('wide'))}
            ${watchMetadata(watchCell('ask'))}
            <section id="recommendations"></section>
        `;
        await afterMutations();
        expect(display('wide')).toBe('none');
        expect(display('ask')).toBe('none');

        for (let update = 0; update < 3; update += 1) {
            byId('recommendations').insertAdjacentHTML('beforeend', '<div><button>New recommendation</button></div>');
            await afterMutations();
            expect(display('wide')).toBe('none');
            expect(display('ask')).toBe('none');
        }

        byId('search').textContent = 'Buscar';
        byId('share').className = 'site-rerendered';
        await afterMutations();
        expect(display('wide')).toBe('none');
        expect(display('ask')).toBe('none');

        stop();
        expect(display('wide')).toBe('flex');
        expect(display('ask')).toBe('inline-flex');
    });

    it('leaves repurposed copies visible outside the confirmed layout and clears their copied marks', async () => {
        const packaged = document.createElement('style');
        packaged.textContent = YOUTUBE_PREHIDE_CSS;
        document.head.append(packaged);
        document.body.innerHTML = masthead(searchCell('wide')) + watchMetadata(watchCell('ask'));
        document.querySelector('yt-searchbox')?.insertAdjacentHTML('beforeend', '<div id="alternate-search"></div>');
        document.querySelector('ytd-watch-metadata')?.insertAdjacentHTML(
            'beforeend',
            '<div id="description-actions"><div id="actions"></div></div>',
        );
        stop = startYouTubeHiding(document, () => true);

        expect(display('wide')).toBe('none');
        expect(display('ask')).toBe('none');
        for (const [source, parentSelector] of [
            ['wide', '#alternate-search'],
            ['ask', '#description-actions > #actions'],
        ] as const) {
            const clone = byId(source).cloneNode(true) as HTMLElement;
            clone.id = `${source}-copy`;
            clone.querySelector('button')!.textContent = 'Another action';
            document.querySelector(parentSelector)?.append(clone);

            expect(getComputedStyle(clone).display).toBe(source === 'wide' ? 'flex' : 'inline-flex');
            await afterMutations();
            expect(clone.hasAttribute(YOUTUBE_HIDDEN_MARKER)).toBe(false);
            expect(display(source)).toBe('none');
        }
    });

    it('keeps packaged CSS inert when a saved watch cell returns after stop', async () => {
        const packaged = document.createElement('style');
        packaged.textContent = YOUTUBE_PREHIDE_CSS;
        document.head.append(packaged);
        document.body.innerHTML = watchMetadata(watchCell('ask'));

        const root = document.documentElement;
        root.remove();
        try {
            stop = startYouTubeHiding(document, () => true);
        } finally {
            document.append(root);
        }
        await afterMutations();
        expect(display('ask')).toBe('none');

        const cell = byId('ask');
        const saved = cell.cloneNode(true) as HTMLElement;
        stop();
        expect(display('ask')).toBe('inline-flex');

        cell.replaceWith(saved);
        expect(display('ask')).toBe('inline-flex');
        await afterMutations();
        expect(display('ask')).toBe('inline-flex');

        const path = saved.querySelector('path')!;
        path.setAttribute('d', 'M1 1Z');
        stop = startYouTubeHiding(document, () => true);
        expect(display('ask')).toBe('inline-flex');

        path.setAttribute('d', WATCH_POINTED_PATH);
        await afterMutations();
        expect(display('ask')).toBe('none');
    });

    it('repairs page-side removal and replacement of the marker on a still-confirmed cell', async () => {
        document.body.innerHTML = masthead(searchCell('wide')) + watchMetadata(watchCell('ask'));
        stop = startYouTubeHiding(document, () => true);
        const cell = byId('wide');

        expect(display('wide')).toBe('none');
        cell.removeAttribute(YOUTUBE_HIDDEN_MARKER);
        expect(display('wide')).toBe('flex');
        await afterMutations();
        expect(display('wide')).toBe('none');

        cell.setAttribute(YOUTUBE_HIDDEN_MARKER, 'other');
        expect(display('wide')).toBe('flex');
        await afterMutations();
        expect(display('wide')).toBe('none');
        expect(display('ask')).toBe('none');
    });

    it('restores the page and stops once an update has cut it off from the extension', async () => {
        document.body.innerHTML = masthead(searchCell('wide')) + watchMetadata(watchCell('ask'));
        let alive = true;
        stop = startYouTubeHiding(document, () => alive);
        alive = false;
        expect(display('wide')).toBe('none');

        document.body.append(document.createElement('div'));
        await afterMutations();
        expect(display('wide')).toBe('flex');
        expect(display('ask')).toBe('inline-flex');

        document.dispatchEvent(new Event('yt-navigate-finish'));
        byId('wide').insertAdjacentHTML('afterend', '<span></span>');
        await afterMutations();
        expect(display('wide')).toBe('flex');
        expect(display('ask')).toBe('inline-flex');
    });

    it('gives the marks up to the script of the new version instead of fighting over them', async () => {
        document.body.innerHTML = masthead(searchCell('wide'));
        let alive = true;
        stop = startYouTubeHiding(document, () => alive);
        const cell = byId('wide');
        alive = false;

        // Like the new script, puts the mark back whenever it disappears.
        let repairs = 0;
        const newScript = new MutationObserver(() => {
            if (!cell.hasAttribute(YOUTUBE_HIDDEN_MARKER) && repairs < 10) {
                repairs += 1;
                cell.setAttribute(YOUTUBE_HIDDEN_MARKER, 'search');
            }
        });
        newScript.observe(cell, { attributes: true });
        window.dispatchEvent(new Event('resize'));
        await vi.waitFor(() => {
            expect(repairs).toBe(1);
        });
        await afterMutations();
        newScript.disconnect();

        expect(repairs).toBe(1);
        expect(cell.getAttribute(YOUTUBE_HIDDEN_MARKER)).toBe('search');
    });

    it.each([
        { known: {} },
        { known: { wide: 'search' } },
        { known: { ask: 'watch' } },
        { known: { wide: 'search', ask: 'watch' } },
    ])('shares an open tab with the script of 0.7.0 that only knows $known', async ({ known }) => {
        document.body.innerHTML = masthead(searchCell('wide')) + watchMetadata(watchCell('ask'));
        const answers = startOldScript(known);
        stop = startYouTubeHiding(document, () => true);
        await afterMutations();

        expect(answers()).toBeLessThan(MAX_ANSWERS);
        expect(display('wide')).toBe('none');
        expect(display('ask')).toBe('none');

        stop();
        await afterMutations();
        expect(display('wide')).toBe('flex');
        expect(display('ask')).toBe('inline-flex');
    });

    it('stops the script of an earlier version that cannot tell it was cut off, as in Safari', async () => {
        document.body.innerHTML = masthead(searchCell('ask')) + watchMetadata(watchCell('watch-ask'));
        startYouTubeHiding(document, () => true);
        stop = startYouTubeHiding(document, () => true);
        expect([display('ask'), display('watch-ask')]).toEqual(['none', 'none']);

        // The old script would hide both buttons again.
        stop();
        document.body.append(document.createElement('div'));
        await afterMutations();

        expect([display('ask'), display('watch-ask')]).toEqual(['flex', 'inline-flex']);
        expect(document.documentElement.hasAttribute('data-hgub-ask-youtube-active')).toBe(false);
        expect(document.adoptedStyleSheets).toEqual([]);
    });

    it('takes over the page from a script of 0.7.0 that is gone', async () => {
        document.body.innerHTML = masthead(searchCell('wide')) + watchMetadata(watchCell('ask'));
        document.documentElement.setAttribute('data-hgub-youtube-active', '');
        document.head.innerHTML = `<style>
            :root[data-hgub-youtube-active] [data-hgub-youtube-hidden] { display: none !important; }
        </style>`;
        byId('wide').setAttribute('data-hgub-youtube-hidden', 'search');
        byId('ask').setAttribute('data-hgub-youtube-hidden', 'watch');
        const saved = byId('ask').cloneNode(true) as HTMLElement;
        saved.id = 'saved';
        saved.querySelector('button')!.textContent = 'Another action';

        stop = startYouTubeHiding(document, () => true);
        expect(display('wide')).toBe('none');
        expect(display('ask')).toBe('none');

        // YouTube reuses a copy it made while the old script was still there.
        byId('ask').after(saved);
        await afterMutations();
        expect(display('saved')).toBe('inline-flex');

        stop();
        expect(display('wide')).toBe('flex');
        expect(display('ask')).toBe('inline-flex');
    });

    it('releases a wrapper when YouTube changes its native visibility or content', async () => {
        document.body.innerHTML = masthead(searchCell('wide')) + watchMetadata(watchCell('ask'));
        const searchButton = byId('wide').querySelector('button')!;
        stop = startYouTubeHiding(document, () => true);

        searchButton.style.visibility = 'hidden';
        byId('ask').insertAdjacentHTML('beforeend', '<button>Another action</button>');
        await afterMutations();
        expect(display('wide')).toBe('flex');
        expect(display('ask')).toBe('inline-flex');

        searchButton.style.visibility = 'visible';
        byId('ask').lastElementChild?.remove();
        await afterMutations();
        expect(display('wide')).toBe('none');
        expect(display('ask')).toBe('none');

        byId('wide').style.display = 'inline-grid';
        searchButton.querySelector('path')?.setAttribute('d', 'M1 1Z');
        await afterMutations();
        expect(display('wide')).toBe('inline-grid');
        expect(display('ask')).toBe('none');
    });
});
