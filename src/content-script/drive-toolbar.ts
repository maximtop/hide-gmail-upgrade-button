/**
 * @file Hides Drive prompts and selection actions as the toolbar or route changes.
 *
 * The Drive toolbar controls work differently from the header buttons:
 *
 * - Of the two toolbars, only the selection toolbar applies outside My Drive
 *   and folders. Drive changes routes with
 *   `history.pushState` while keeping the same toolbar, so the pass follows
 *   the route itself (Navigation API, `popstate`, and a poll where the
 *   Navigation API is missing).
 * - Drive reuses chip elements, so on every toolbar change, matching
 *   attribute change or route change the pass restores what it hid in the
 *   toolbar and detects again, all in one synchronous pass. The previously
 *   hidden chip counts as a candidate again, a duplicate makes the match
 *   ambiguous and leaves both visible, and a reused element is released.
 * - Drive shows and hides panels and chips by changing a class, an inline
 *   style, `hidden` or `aria-hidden` on them or an ancestor. The pass tracks
 *   those changes on the candidates and their ancestors. Ordinary file-list
 *   changes do not require a toolbar scan.
 * - A container the hidden chips emptied is hidden with them. A second
 *   observer follows everything inside such a container, so any change there
 *   makes the pass restore it and decide again.
 */

import {
    DRIVE_CHIP_DIVIDER_ID,
    DRIVE_ROUTE,
    DRIVE_TOOLBAR_SELECTOR,
    DRIVE_VISIBILITY_ATTRIBUTES,
    HIDDEN_MARKER_ATTRIBUTE,
    ORIGINAL_DISPLAY_ATTRIBUTE,
    ROUTE_POLL_INTERVAL_MS,
} from '../common/constants';

import { findToolbarLeftovers } from './detector';
import { getDriveRoute } from './drive-route';
import { HIDE_FEATURES } from './features';
import {
    hideElement,
    isHiddenByExtension,
    restoreAllHidden,
    restoreElement,
} from './visibility';

import type { DriveRoute } from './drive-route';
import type { HideFeature } from './features';
import type { Settings } from '../common/settings';

const TOOLBAR_FEATURES = HIDE_FEATURES.filter((feature) => feature.driveToolbar);

const PROMPT_CHIPS = TOOLBAR_FEATURES.filter((feature) => feature.driveToolbar === 'prompts');

/**
 * Attributes this extension writes itself. The leftovers observer ignores
 * them, so the pass's own writes cannot re-trigger it.
 */
const OWN_ATTRIBUTES: readonly string[] = ['style', HIDDEN_MARKER_ATTRIBUTE, ORIGINAL_DISPLAY_ATTRIBUTE];

/**
 * Checks whether the current view can display this toolbar feature.
 *
 * @param route Current Drive view.
 * @param feature Toolbar entry to check.
 *
 * @returns Whether the feature belongs on this route.
 */
const isSupported = (route: DriveRoute, feature: HideFeature): boolean => {
    return route === DRIVE_ROUTE.FILES || (route !== null && feature.driveToolbar === 'selection');
};

/**
 * Checks whether a node is a toolbar or contains one.
 *
 * @param node Added or removed node.
 *
 * @returns Whether the node carries a toolbar.
 */
const carriesToolbar = (node: Node): boolean => {
    if (!(node instanceof Element)) {
        return false;
    }
    return node.matches(DRIVE_TOOLBAR_SELECTOR) || node.querySelector(DRIVE_TOOLBAR_SELECTOR) !== null;
};

/**
 * Decides whether a mutation needs a new toolbar pass: toolbar mounts,
 * removals, child changes and matching attributes. An attribute rewritten
 * with the same value never counts. Panel visibility can change on an
 * ancestor outside the toolbar, so visibility attributes count on
 * candidates and their ancestors only, and `style` not on what this
 * extension hid. A child added to or removed from a container the
 * leftovers decision examined changes that decision.
 *
 * Attribute records must carry `oldValue`.
 *
 * @param record Mutation record.
 * @param hidden Elements the toolbar pass currently keeps hidden. A toolbar
 * that lost its role no longer matches the selector, but still holds them.
 * @param ancestors Elements that can change candidate visibility, including
 * the candidates themselves.
 * @param layoutWatch Containers the leftovers decision depends on.
 *
 * @returns Whether the toolbar needs a new pass.
 */
export const touchesToolbar = (
    record: MutationRecord,
    hidden: readonly HTMLElement[],
    ancestors: ReadonlySet<Element>,
    layoutWatch: ReadonlySet<Element>,
): boolean => {
    const target = record.target instanceof Element ? record.target : record.target.parentElement;

    if (record.type === 'attributes') {
        const name = record.attributeName ?? '';
        if (!target) {
            return false;
        }
        // Without an old value (some DOM implementations drop an empty one)
        // the record counts as a change.
        if (record.oldValue !== null && target.getAttribute(name) === record.oldValue) {
            return false;
        }
        if (name === 'role') {
            return carriesToolbar(target)
                || target.closest(DRIVE_TOOLBAR_SELECTOR) !== null
                || hidden.some((element) => target.contains(element));
        }
        if (
            name === 'style'
            && (isHiddenByExtension(target) || hidden.some((element) => element === target))
        ) {
            // The pass writes this style itself. A page rewrite is repaired
            // by `ensureHidden`; a new pass here could fight the page forever.
            // The marker alone means that a script of 0.5.0 to 0.7.0 hid the element. An update
            // leaves that script in the open tab, and it answers every pass with its own.
            return false;
        }
        if (DRIVE_VISIBILITY_ATTRIBUTES.includes(name)) {
            return ancestors.has(target);
        }
        return target.closest(DRIVE_TOOLBAR_SELECTOR) !== null;
    }

    if (target && (layoutWatch.has(target) || target.closest(DRIVE_TOOLBAR_SELECTOR) !== null)) {
        return true;
    }
    return Array.from(record.addedNodes).some(carriesToolbar) || Array.from(record.removedNodes).some(carriesToolbar);
};

/**
 * Lifecycle handle of the Drive toolbar pass.
 */
export interface DriveToolbarPass {
    /**
     * Reads the current route and starts following it. Idempotent.
     */
    start(): void;

    /**
     * Stops following the route and the hidden containers. Hidden elements
     * are left as is. Idempotent.
     */
    stop(): void;

    /**
     * Restores everything the pass hid.
     */
    release(): void;

    /**
     * Restores everything the pass hid, then, on supported pages, hides the unique
     * matches of the enabled features and what they leave behind, all
     * synchronously.
     *
     * @param settings Active settings.
     */
    check(settings: Settings): void;

    /**
     * Lists what the pass currently keeps hidden.
     *
     * @returns Hidden controls and the leftovers hidden with them.
     */
    getHidden(): HTMLElement[];

    /**
     * Follows the route and checks a mutation batch of the page observer.
     *
     * @param records Mutation records of the batch, with attribute old values.
     * @param settings Active settings.
     *
     * @returns Whether the toolbar needs a new pass.
     */
    needsCheck(records: readonly MutationRecord[], settings: Settings): boolean;
}

/**
 * Creates the Drive toolbar pass.
 *
 * @param doc Document to work on.
 * @param requestCheck Called when the route changes or a hidden container
 * changes outside a page-observer batch; the caller runs {@link
 * DriveToolbarPass.check} soon after.
 *
 * @returns Pass handle, stopped.
 */
export const createDriveToolbarPass = (doc: Document, requestCheck: () => void): DriveToolbarPass => {
    let route: DriveRoute = null;
    let stopFollowingRoute: (() => void) | null = null;
    const hiddenByFeature = new Map<string, HTMLElement>();
    const visibilityAncestors = new Set<Element>();
    const layoutWatch = new Set<Element>();
    let leftovers: HTMLElement[] = [];
    let leftoversObserver: MutationObserver | null = null;

    /**
     * Restores everything a toolbar feature hid.
     *
     * @param id Feature id.
     */
    const releaseFeature = (id: string): void => {
        restoreAllHidden(doc, id);
        const tracked = hiddenByFeature.get(id);
        if (tracked) {
            // Detached from the document, so the query above missed it, yet
            // Drive may insert the same node again.
            restoreElement(tracked);
        }
        hiddenByFeature.delete(id);
    };

    /**
     * Detects a toolbar feature from scratch and hides its control when the
     * match is unique.
     *
     * @param feature Toolbar feature, already released.
     */
    const detectFeature = (feature: HideFeature): void => {
        const control = feature.findButton(doc);
        if (control) {
            const target = feature.findTarget(control);
            hideElement(target, feature.id);
            hiddenByFeature.set(feature.id, target);
        }
    };

    /**
     * Restores the containers and divider hidden along with the chips.
     */
    const releaseLeftovers = (): void => {
        leftoversObserver?.disconnect();
        restoreAllHidden(doc, DRIVE_CHIP_DIVIDER_ID);
        // Detached ones are missed by the query above, yet Drive may insert them again.
        leftovers.forEach(restoreElement);
        leftovers = [];
        layoutWatch.clear();
    };

    /**
     * Records the candidates of every toolbar feature and their ancestors,
     * so a change that shows or hides one of them is noticed.
     */
    const trackCandidates = (): void => {
        // Displayed or not: keep watching the panels even while Drive hides
        // every candidate in them.
        const candidates = TOOLBAR_FEATURES
            .filter((feature) => isSupported(route, feature))
            .flatMap((feature) => feature.findCandidates?.(doc) ?? []);
        for (const candidate of candidates) {
            let node: Element | null = candidate;
            while (node && !visibilityAncestors.has(node)) {
                visibilityAncestors.add(node);
                node = node.parentElement;
            }
        }
    };

    /**
     * Hides the containers the prompt chips emptied and the orphaned divider.
     */
    const hideLeftovers = (): void => {
        const chipTargets = PROMPT_CHIPS.flatMap((feature) => {
            const target = hiddenByFeature.get(feature.id);
            return target ? [target] : [];
        });
        if (chipTargets.length === 0) {
            return;
        }
        const found = findToolbarLeftovers(chipTargets);
        found.watch.forEach((element) => layoutWatch.add(element));
        leftovers = found.hide;
        for (const element of leftovers) {
            hideElement(element, DRIVE_CHIP_DIVIDER_ID);
            // Whatever changes inside a hidden container voids the proof that it is empty.
            leftoversObserver?.observe(element, {
                subtree: true,
                childList: true,
                characterData: true,
                attributes: true,
            });
        }
    };

    /**
     * Requests a pass when something changed inside a hidden container,
     * other than this extension's own writes.
     *
     * @param records Mutation records of the batch.
     */
    const handleLeftoverMutations = (records: MutationRecord[]): void => {
        const foreign = records.some((record) => {
            return record.type !== 'attributes' || !OWN_ATTRIBUTES.includes(record.attributeName ?? '');
        });
        if (foreign) {
            requestCheck();
        }
    };

    /**
     * Reads the route.
     *
     * @returns Whether the page changed toolbar scope.
     */
    const followRoute = (): boolean => {
        const next = getDriveRoute(window.location);
        if (next === route) {
            return false;
        }
        route = next;
        return true;
    };

    /**
     * Requests a pass when the page changed toolbar scope.
     */
    const handleRouteEvent = (): void => {
        if (followRoute()) {
            requestCheck();
        }
    };

    /**
     * Starts following same-document navigation.
     *
     * @returns Function that stops following it.
     */
    const startFollowingRoute = (): (() => void) => {
        window.addEventListener('popstate', handleRouteEvent);
        const navigationApi = 'navigation' in window ? window.navigation : undefined;
        let pollTimer: ReturnType<typeof setInterval> | undefined;
        if (navigationApi) {
            navigationApi.addEventListener('currententrychange', handleRouteEvent);
        } else {
            pollTimer = setInterval(handleRouteEvent, ROUTE_POLL_INTERVAL_MS);
        }

        return () => {
            window.removeEventListener('popstate', handleRouteEvent);
            navigationApi?.removeEventListener('currententrychange', handleRouteEvent);
            clearInterval(pollTimer);
        };
    };

    const release = (): void => {
        releaseLeftovers();
        TOOLBAR_FEATURES.forEach((feature) => {
            releaseFeature(feature.id);
        });
    };

    const getHidden = (): HTMLElement[] => {
        return [...leftovers, ...hiddenByFeature.values()];
    };

    return {
        start: (): void => {
            if (stopFollowingRoute) {
                return;
            }
            route = getDriveRoute(window.location);
            leftoversObserver = new MutationObserver(handleLeftoverMutations);
            stopFollowingRoute = startFollowingRoute();
        },

        stop: (): void => {
            leftoversObserver?.disconnect();
            leftoversObserver = null;
            stopFollowingRoute?.();
            stopFollowingRoute = null;
        },

        release,

        check: (settings: Settings): void => {
            release();
            visibilityAncestors.clear();
            if (!route) {
                return;
            }

            trackCandidates();
            for (const feature of TOOLBAR_FEATURES) {
                if (isSupported(route, feature) && settings[feature.settingKey]) {
                    detectFeature(feature);
                }
            }
            hideLeftovers();
        },

        getHidden,

        needsCheck: (records: readonly MutationRecord[], settings: Settings): boolean => {
            if (followRoute()) {
                return true;
            }
            // Leaving a supported route or switching a feature off runs a pass right
            // away, so nothing is hidden here unless a feature is on.
            if (!TOOLBAR_FEATURES.some((feature) => isSupported(route, feature) && settings[feature.settingKey])) {
                return false;
            }
            const hidden = getHidden();
            return records.some((record) => touchesToolbar(record, hidden, visibilityAncestors, layoutWatch));
        },
    };
};
