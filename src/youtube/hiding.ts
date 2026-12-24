/**
 * @file Confirms and collapses the two dedicated YouTube Ask button cells.
 */

import { TAKEOVER_EVENT } from '../common/extension-alive';

import {
    YOUTUBE_ACTIVE_MARKER,
    YOUTUBE_CELL_LAYOUTS,
    YOUTUBE_HIDDEN_MARKER,
    YOUTUBE_PREHIDE_CSS,
    YOUTUBE_RETIRED_MARKERS,
} from './prehide';

const SEARCH_PATH = 'M19 0a5 5 0 01-5 5 5 5 0 015 5 5 5 0 015-5 5 5 0 01-5-5Zm-8 2a9 9 0'
    + ' 105.641 16.013c.044.07.094.135.152.194l3.5 3.5a1 1 0 001.414-1.414l-3.5-3.5a1.001'
    + ' 1.001 0 00-.194-.152A8.96 8.96 0 0019.945 12H17.93a7 7 0 11-5.99-7.938l1.675-1.676A9 9 0 0011 2Z';
// YouTube switched from the pointed icon to the rounded one in December 2026. The rollout is gradual, so both are
// recognised. The start of the path is enough, because the watch button also has its own component class.
const WATCH_POINTED_PATH_START = 'M480-80q0-83-31.5-156T363-363';
const WATCH_ROUNDED_PATH_START = 'M12 2c.39 0 .71.303.763.69';

const SURFACES = [
    {
        name: 'search',
        ...YOUTUBE_CELL_LAYOUTS.search,
        rootCandidate: 'yt-searchbox',
        layout: 'yt-searchbox',
        button: ':scope > button-view-model > button',
        icon: `svg path[d="${SEARCH_PATH}"]`,
    },
    {
        name: 'watch',
        ...YOUTUBE_CELL_LAYOUTS.watch,
        rootCandidate: '#actions',
        layout: '#above-the-fold, #top-row, #actions',
        button: ':scope > button-view-model.you-chat-entrypoint-button > button',
        icon: [WATCH_POINTED_PATH_START, WATCH_ROUNDED_PATH_START].map((start) => {
            return `svg path[d^="${start}"]`;
        }).join(', '),
    },
] as const;

/**
 * Identifies a layout surface and the structure expected within its roots.
 */
type Surface = (typeof SURFACES)[number];

const WATCH_PATHNAME = '/watch';
const NAVIGATE_EVENT = 'yt-navigate-finish';

const VISIBILITY_ATTRIBUTES = ['hidden', 'aria-hidden', 'class', 'style'];
const CONTROL_ATTRIBUTES = ['href', 'tabindex', 'contenteditable', 'controls', 'usemap', 'for', 'onclick'];
const MATCHING_ATTRIBUTES = [
    ...VISIBILITY_ATTRIBUTES,
    ...CONTROL_ATTRIBUTES,
    'role',
    'id',
    'client-ve-type',
    'aria-label',
    'd',
];

const INTERACTIVE = [
    'button', 'input', 'textarea', 'select', 'summary', 'iframe', 'a[href]', 'area[href]',
    '[tabindex]', '[contenteditable]:not([contenteditable="false"])', 'audio[controls]', 'video[controls]',
    'img[usemap]', 'label[for]', '[onclick]',
    '[role~="button"]', '[role~="link"]', '[role~="checkbox"]', '[role~="menuitem"]',
    '[role~="menuitemcheckbox"]', '[role~="menuitemradio"]', '[role~="radio"]', '[role~="switch"]',
    '[role~="tab"]', '[role~="option"]', '[role~="combobox"]', '[role~="slider"]', '[role~="textbox"]',
].join(', ');

/**
 * Tests whether every ancestor allows the button to be visible in the native layout.
 *
 * @param button Candidate in a surface whose extension marks have been cleared.
 * @param view Window used to read native computed styles.
 *
 * @returns Whether the button is visible.
 */
const isVisible = (button: HTMLElement, view: Window): boolean => {
    for (let node: Element | null = button; node; node = node.parentElement) {
        if (node.matches('[hidden], [aria-hidden="true"]')) {
            return false;
        }
        const { display, visibility, contentVisibility } = view.getComputedStyle(node);
        if (display === 'none' || visibility === 'hidden' || visibility === 'collapse'
            || contentVisibility === 'hidden') {
            return false;
        }
    }
    return true;
};

const reportedIcons = new Set<string>();

/**
 * Leaves a trace in the console when YouTube changes an Ask icon, once per icon.
 * Only the drawing is written, never the label or the address of the page.
 *
 * @param surface Layout that identified the button.
 * @param svg Icon that is not recognised.
 */
const reportUnknownIcon = (surface: Surface, svg: SVGElement): void => {
    const paths = Array.from(svg.querySelectorAll('path'), (path) => path.getAttribute('d')).join(' | ');
    const icon = `viewBox="${svg.getAttribute('viewBox')}" d="${paths}"`;
    if (reportedIcons.has(icon)) {
        return;
    }
    reportedIcons.add(icon);
    console.debug(`Unknown icon in place of Ask (${surface.name}), the button stays visible: ${icon}`);
};

/**
 * YouTube renders both Ask buttons with an empty icon slot before inserting the SVG.
 * The watch action already has a dedicated chat component. The search action also
 * needs the product name in its label. Once present, the SVG takes precedence:
 * an unknown icon releases even the button with the chat component class, because
 * YouTube may put another action into that component. Showing Ask again is the
 * smaller mistake than hiding an action that the user did not choose to hide.
 *
 * @param surface Layout that identified the button.
 * @param button Candidate inside that layout.
 *
 * @returns Whether the icon matches or the dedicated action is waiting for its icon.
 */
const matchesAskIcon = (surface: Surface, button: HTMLElement): boolean => {
    const svg = button.querySelector('svg');
    if (svg) {
        const isKnown = button.querySelector(surface.icon) !== null;
        if (!isKnown) {
            reportUnknownIcon(surface, svg);
        }
        return isKnown;
    }
    const label = button.getAttribute('aria-label')?.trim();
    if (!label || (surface.name === 'search' && !label.includes('YouTube'))) {
        return false;
    }
    return button.querySelector(
        ':scope > .ytSpecButtonShapeNextIcon[aria-hidden="true"] > .ytIconWrapperHost > .yt-icon-shape:empty',
    ) !== null;
};

/**
 * Locates the active surface's unique matching button and validates its cell boundary.
 *
 * @param surface Observed structure and icon for the surface.
 * @param roots Current searchboxes or watch action groups.
 * @param view Window used to read the route and native computed styles.
 *
 * @returns A dedicated cell, if its target is unambiguous.
 */
const findSurfaceTarget = (surface: Surface, roots: readonly Element[], view: Window): HTMLElement | undefined => {
    if (surface.name === 'watch' && view.location.pathname !== WATCH_PATHNAME) {
        return undefined;
    }

    let match: { cell: HTMLElement; button: HTMLElement } | undefined;
    for (const root of roots) {
        for (const cell of root.querySelectorAll<HTMLElement>(`:scope ${surface.cell}`)) {
            const button = cell.querySelector<HTMLElement>(surface.button);
            if (button && matchesAskIcon(surface, button) && isVisible(button, view)) {
                if (match) {
                    return undefined;
                }
                match = { cell, button };
            }
        }
    }

    if (!match) {
        return undefined;
    }
    const { cell, button } = match;
    if (cell.matches(INTERACTIVE) || Array.from(cell.querySelectorAll(INTERACTIVE)).some((control) => {
        return control !== button;
    })) {
        return undefined;
    }
    return cell;
};

/**
 * Collects the exact layout roots from the relatively stable outer anchors.
 *
 * @param anchors Connected masthead or watch metadata elements.
 * @param surface Selectors for the requested surface.
 *
 * @returns Current roots of the target layout.
 */
const findRoots = (anchors: readonly Element[], surface: Surface): Element[] => {
    return anchors.flatMap((anchor) => Array.from(anchor.querySelectorAll(`:scope ${surface.root}`)));
};

/**
 * Finds the confirmed dedicated Ask cells in their native layout.
 *
 * @param doc YouTube document with the extension's hiding marks cleared.
 *
 * @returns A cell for each surface with a unique visible target.
 */
export const findYouTubeTargets = (doc: Document): HTMLElement[] => {
    const view = doc.defaultView;
    if (!view) {
        return [];
    }
    return SURFACES.flatMap((surface) => {
        const roots = findRoots(Array.from(doc.querySelectorAll(surface.anchor)), surface);
        const cell = findSurfaceTarget(surface, roots, view);
        return cell ? [cell] : [];
    });
};

/**
 * Checks whether the DOM branch added or removed by a mutation contains a root or anchor.
 *
 * @param record Mutation describing replaced or inserted branches.
 * @param selector Candidate anchor or root selector.
 *
 * @returns Whether the changed branches include a matching element.
 */
const changesBranch = (record: MutationRecord, selector: string): boolean => {
    return [...record.addedNodes, ...record.removedNodes].some((node) => {
        return node instanceof Element && (node.matches(selector) || node.querySelector(selector) !== null);
    });
};

/**
 * Watches one surface and rechecks it in a synchronous pass before paint.
 *
 * @param doc YouTube document.
 * @param view The document's own window.
 * @param surface Selectors and icon confirming the surface's target.
 *
 * @returns Entry points for scoped discovery, layout updates and cleanup.
 */
const watchSurface = (doc: Document, view: NonNullable<Document['defaultView']>, surface: Surface) => {
    const mark = `[${YOUTUBE_HIDDEN_MARKER}="${surface.name}"]`;
    let anchors: Element[] = [];
    let roots: Element[] = [];
    let hidden: HTMLElement | undefined;
    let active = true;
    let queued = false;

    const clearMarks = (): void => {
        // The site may move or recycle the old node, or copy a marked cell.
        hidden?.removeAttribute(YOUTUBE_HIDDEN_MARKER);
        hidden = undefined;
        for (const anchor of anchors) {
            anchor.querySelectorAll(mark).forEach((cell) => cell.removeAttribute(YOUTUBE_HIDDEN_MARKER));
        }
    };

    const update = (): void => {
        clearMarks();
        roots = findRoots(anchors, surface);
        hidden = findSurfaceTarget(surface, roots, view);
        hidden?.setAttribute(YOUTUBE_HIDDEN_MARKER, surface.name);
    };

    const queueUpdate = (): void => {
        if (queued || !active) {
            return;
        }
        queued = true;
        view.queueMicrotask(() => {
            queued = false;
            if (active) {
                update();
            }
        });
    };

    const scopeObserver = new view.MutationObserver((records) => {
        const relevant = records.some((record) => {
            if (roots.some((root) => root.contains(record.target))) {
                return true;
            }
            if (record.type === 'attributes') {
                const target = record.target as Element;
                return roots.some((root) => target.contains(root))
                    || ((record.attributeName === 'id' || record.attributeName === 'role')
                        && target.matches(surface.layout));
            }
            return changesBranch(record, surface.rootCandidate);
        });
        if (relevant) {
            queueUpdate();
        }
    });

    const ancestorObserver = new view.MutationObserver(queueUpdate);

    const observeAnchors = (): void => {
        scopeObserver.disconnect();
        ancestorObserver.disconnect();
        anchors = Array.from(doc.querySelectorAll(surface.anchor));

        const ancestors = new Set<Element>();
        for (const anchor of anchors) {
            scopeObserver.observe(anchor, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeFilter: MATCHING_ATTRIBUTES,
            });
            for (let parent = anchor.parentElement; parent && !ancestors.has(parent); parent = parent.parentElement) {
                ancestors.add(parent);
                ancestorObserver.observe(parent, { attributes: true, attributeFilter: VISIBILITY_ATTRIBUTES });
            }
        }
    };

    observeAnchors();
    update();

    return {
        onDocumentChanges: (records: MutationRecord[]): void => {
            if (records.some((record) => changesBranch(record, surface.anchor))) {
                observeAnchors();
                queueUpdate();
            }
        },
        queueUpdate,
        repairMark: (target: Element): boolean => {
            if (target !== hidden) {
                return false;
            }
            // Read the final value of the batch so our own clear-and-apply pass is inert.
            if (target.getAttribute(YOUTUBE_HIDDEN_MARKER) !== surface.name) {
                queueUpdate();
            }
            return true;
        },
        stop: (): void => {
            active = false;
            scopeObserver.disconnect();
            ancestorObserver.disconnect();
            clearMarks();
        },
    };
};

/**
 * Hides confirmed cells and keeps them current as YouTube updates the layout.
 * Stops by itself and restores the page once the extension is gone or a newer script starts.
 *
 * @param doc YouTube document.
 * @param isExtensionAlive Whether the extension that started the script is still there.
 *
 * @returns A function that stops observing and restores the page.
 */
export const startYouTubeHiding = (doc: Document, isExtensionAlive: () => boolean): (() => void) => {
    const view = doc.defaultView;
    if (!view) {
        return () => {
            // A document without a window has no rendered controls.
        };
    }

    const { document: page } = view;
    page.dispatchEvent(new view.Event(TAKEOVER_EVENT));
    const sheet = new view.CSSStyleSheet();
    sheet.replaceSync(YOUTUBE_PREHIDE_CSS);
    page.adoptedStyleSheets = [...page.adoptedStyleSheets, sheet];

    const markedCell = `[${YOUTUBE_HIDDEN_MARKER}]`;
    // An earlier script may have left marks here. They would hide the buttons from this script too.
    [YOUTUBE_HIDDEN_MARKER, ...YOUTUBE_RETIRED_MARKERS].forEach((name) => {
        page.querySelectorAll(`[${name}]`).forEach((element) => element.removeAttribute(name));
    });
    const surfaces = SURFACES.map((surface) => watchSurface(page, view, surface));

    const reconcileMark = (element: Element): void => {
        if (!surfaces.some((surface) => surface.repairMark(element)) && element.hasAttribute(YOUTUBE_HIDDEN_MARKER)) {
            element.removeAttribute(YOUTUBE_HIDDEN_MARKER);
        }
    };

    let activeRoot: Element | null = null;
    const activateRoot = (): void => {
        const root = page.documentElement;
        if (activeRoot !== root) {
            activeRoot?.removeAttribute(YOUTUBE_ACTIVE_MARKER);
            activeRoot = root;
        }
        if (activeRoot && !activeRoot.hasAttribute(YOUTUBE_ACTIVE_MARKER)) {
            activeRoot.setAttribute(YOUTUBE_ACTIVE_MARKER, '');
        }
    };

    const updateLayout = (): void => {
        surfaces.forEach((surface) => surface.queueUpdate());
    };
    const navigation = 'navigation' in view ? view.navigation : undefined;

    let discoveryObserver: MutationObserver | null = null;
    const stop = (): void => {
        if (!discoveryObserver) {
            return;
        }
        discoveryObserver.disconnect();
        discoveryObserver = null;
        page.removeEventListener(TAKEOVER_EVENT, stop);
        activeRoot?.removeAttribute(YOUTUBE_ACTIVE_MARKER);
        page.documentElement?.removeAttribute(YOUTUBE_ACTIVE_MARKER);
        page.removeEventListener(NAVIGATE_EVENT, updateLayout, true);
        view.removeEventListener('popstate', updateLayout);
        view.removeEventListener('resize', updateLayout);
        navigation?.removeEventListener('currententrychange', updateLayout);
        surfaces.forEach((surface) => surface.stop());
        page.querySelectorAll(markedCell).forEach((cell) => {
            cell.removeAttribute(YOUTUBE_HIDDEN_MARKER);
        });
        page.adoptedStyleSheets = page.adoptedStyleSheets.filter((stylesheet) => stylesheet !== sheet);
    };

    discoveryObserver = new view.MutationObserver((records) => {
        // Checking here, before any mark is touched, keeps a script that was cut off by an
        // update from fighting the new one over them.
        if (!isExtensionAlive()) {
            stop();
            return;
        }
        const structureChanges: MutationRecord[] = [];
        records.forEach((record) => {
            if (record.type === 'attributes') {
                if (record.attributeName === YOUTUBE_HIDDEN_MARKER) {
                    reconcileMark(record.target as Element);
                } else if (record.target === page.documentElement) {
                    activateRoot();
                }
                return;
            }
            if (record.target === page) {
                activateRoot();
            }
            structureChanges.push(record);

            // Only newly inserted branches can carry copied marks into another layout.
            for (const node of record.addedNodes) {
                if (node instanceof view.Element) {
                    if (node.hasAttribute(YOUTUBE_HIDDEN_MARKER)) {
                        reconcileMark(node);
                    }
                    node.querySelectorAll(markedCell).forEach(reconcileMark);
                }
            }
        });
        if (structureChanges.length) {
            surfaces.forEach((surface) => surface.onDocumentChanges(structureChanges));
        }
    });
    discoveryObserver.observe(page, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: [YOUTUBE_HIDDEN_MARKER, YOUTUBE_ACTIVE_MARKER],
    });
    activateRoot();

    page.addEventListener(TAKEOVER_EVENT, stop);
    page.addEventListener(NAVIGATE_EVENT, updateLayout, true);
    view.addEventListener('popstate', updateLayout);
    view.addEventListener('resize', updateLayout);
    navigation?.addEventListener('currententrychange', updateLayout);
    return stop;
};
