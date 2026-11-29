/**
 * @file Mutation watcher that keeps the enabled buttons hidden across
 * dynamic re-renders and SPA navigation.
 *
 * The buttons are rendered asynchronously after load (verified on live
 * Gmail), and navigation re-renders can recreate them, so a one-shot pass is
 * not enough. Design decisions:
 *
 * - The whole document is observed for `childList` changes: Gmail can
 *   replace the header wholesale, and an observer scoped to a detached
 *   header would go silent forever. Cost stays bounded — mutation bursts are
 *   coalesced into one check per microtask, and while a header button stays
 *   hidden its check short-circuits without scanning the DOM.
 * - Checks run in the same frame as the mutation (microtask, before paint),
 *   so a late-inserted button's reserved space collapses before it ever
 *   renders — a timer-based debounce would let the empty gap flash.
 * - The watcher never observes the attributes it writes itself (`style` and
 *   its own markers), so its writes cannot re-trigger it.
 *
 * The My Drive toolbar chips work differently from the header buttons:
 *
 * - They apply only on the My Drive route, and Drive changes routes with
 *   `history.pushState` while keeping the same toolbar, so the watcher
 *   follows the route itself (Navigation API, `popstate`, and a poll where
 *   the Navigation API is missing).
 * - Drive reuses chip elements, so on every toolbar change, matching
 *   attribute change or route change the watcher restores what it hid in the
 *   toolbar and detects again, all in one synchronous pass. The previously
 *   hidden chip counts as a candidate again, a duplicate makes the match
 *   ambiguous and leaves both visible, and a reused element is released.
 * - Drive switches panels by changing an ancestor class. The watcher tracks
 *   class and aria-hidden changes on candidates and their ancestors, plus
 *   changes to the separate prompt toolbar's children. Ordinary file-list
 *   changes do not require a toolbar scan.
 */

import {
    DRIVE_CHIP_DIVIDER_ID,
    DRIVE_HOSTNAME,
    DRIVE_PRIMARY_CHIP_SELECTOR,
    DRIVE_PROMPT_CELL_SELECTOR,
    DRIVE_PROMPT_TOOLBAR_SELECTOR,
    DRIVE_SELECTION_GEMINI_SELECTOR,
    DRIVE_TOOLBAR_MATCHING_ATTRIBUTES,
    DRIVE_TOOLBAR_SELECTOR,
    MY_DRIVE_PATH_PATTERN,
    ROUTE_POLL_INTERVAL_MS,
} from '../common/constants';
import { DEFAULT_SETTINGS } from '../common/settings';

import { findToolbarDivider } from './detector';
import { HIDE_FEATURES } from './features';
import { syncPrehideOverrides } from './prehide';
import {
    ensureHidden,
    hideElement,
    isHiddenByExtension,
    restoreAllHidden,
    restoreElement,
} from './visibility';

import type { HideFeature } from './features';
import type { Settings } from '../common/settings';

/**
 * Lifecycle handle of the hiding watcher.
 */
export interface HidingWatcher {
    /**
     * Applies hiding for the current settings immediately and starts
     * observing. Idempotent.
     */
    start(): void;

    /**
     * Stops observing and following the route, and cancels any pending
     * check. Idempotent; hidden elements are left as is.
     */
    stop(): void;

    /**
     * Replaces the active settings, restoring elements of features that got
     * switched off and hiding buttons of features that got switched on.
     *
     * @param next New settings.
     */
    applySettings(next: Settings): void;
}

const HEADER_FEATURES = HIDE_FEATURES.filter((feature) => !feature.myDriveToolbar);

const TOOLBAR_FEATURES = HIDE_FEATURES.filter((feature) => feature.myDriveToolbar);
const FILTER_CHIPS = TOOLBAR_FEATURES.filter((feature) => feature.myDriveToolbar === 'filters');

/**
 * Checks whether the page is the My Drive route, where the toolbar chips
 * are hidden.
 *
 * @returns Whether the current location is My Drive.
 */
const isMyDriveRoute = (): boolean => {
    return window.location.hostname === DRIVE_HOSTNAME && MY_DRIVE_PATH_PATTERN.test(window.location.pathname);
};

/**
 * Checks whether a node is a toolbar or contains one.
 *
 * @param node Added or removed node.
 *
 * @returns Whether the node carries a toolbar.
 */
const carriesToolbar = (node: Node): boolean => {
    if (node.nodeType !== Node.ELEMENT_NODE) {
        return false;
    }
    const element = node as Element;
    return element.matches(DRIVE_TOOLBAR_SELECTOR) || element.querySelector(DRIVE_TOOLBAR_SELECTOR) !== null;
};

/**
 * Checks for toolbar mounts, removals, child changes and matching attributes.
 * Panel visibility can change on an ancestor outside the toolbar. For class
 * and aria-hidden, check candidate ancestors and the prompt toolbar's direct
 * children. A sibling inserted in the prompt cell also affects its layout.
 *
 * @param record Mutation record.
 * @param hidden Elements the toolbar pass currently keeps hidden. A toolbar
 * that lost its role no longer matches the selector, but still holds them.
 * @param ancestors Elements that can change candidate visibility, including the candidates themselves.
 *
 * @returns Whether the toolbar needs a new pass.
 */
const touchesToolbar = (
    record: MutationRecord,
    hidden: readonly HTMLElement[],
    ancestors: ReadonlySet<Element>,
): boolean => {
    const target = record.target.nodeType === Node.ELEMENT_NODE
        ? record.target as Element
        : record.target.parentElement;
    if (record.type === 'attributes' && record.attributeName === 'role') {
        return target !== null && (carriesToolbar(target)
            || target.closest(DRIVE_TOOLBAR_SELECTOR) !== null
            || hidden.some((element) => target.contains(element)));
    }
    const visibilityChanged = record.attributeName === 'class' || record.attributeName === 'aria-hidden';
    if (record.type === 'childList' && target && ancestors.has(target) && target.matches(DRIVE_PROMPT_CELL_SELECTOR)) {
        // Drive can insert a sibling beside the toolbar while its cell is hidden.
        return true;
    }
    if (visibilityChanged) {
        return target !== null && (ancestors.has(target)
            || Boolean(target.parentElement?.matches(DRIVE_PROMPT_TOOLBAR_SELECTOR)));
    }
    if (target?.closest(DRIVE_TOOLBAR_SELECTOR)) {
        return true;
    }
    if (record.type !== 'childList') {
        return false;
    }
    return Array.from(record.addedNodes).some(carriesToolbar) || Array.from(record.removedNodes).some(carriesToolbar);
};

/**
 * Creates a watcher that hides the enabled buttons and re-applies hiding
 * after DOM and route changes.
 *
 * @param doc Document to watch.
 *
 * @returns Watcher handle; starts out with {@link DEFAULT_SETTINGS}.
 */
export const createHidingWatcher = (doc: Document): HidingWatcher => {
    let observer: MutationObserver | null = null;
    let checkQueued = false;
    let headerDirty = false;
    let toolbarDirty = false;
    let stopped = true;
    let settings: Settings = DEFAULT_SETTINGS;
    let onMyDrive = false;
    let stopFollowingRoute: (() => void) | null = null;
    const hiddenByFeature = new Map<string, HTMLElement>();
    const visibilityAncestors = new Set<Element>();
    const watchesDrive = window.location.hostname === DRIVE_HOSTNAME;

    /**
     * Runs one hiding pass over the enabled header features: cheap
     * short-circuit while a previously hidden element is still in place,
     * full detector scan otherwise.
     */
    const checkHeader = (): void => {
        for (const feature of HEADER_FEATURES) {
            if (settings[feature.settingKey]) {
                const tracked = hiddenByFeature.get(feature.id);
                if (tracked && tracked.isConnected && isHiddenByExtension(tracked)) {
                    ensureHidden(tracked);
                } else {
                    hiddenByFeature.delete(feature.id);
                    const button = feature.findButton(doc);
                    if (button) {
                        const target = feature.findTarget(button);
                        hideElement(target, feature.id);
                        hiddenByFeature.set(feature.id, target);
                    }
                }
            }
        }
    };

    /**
     * Restores everything a toolbar feature hid.
     *
     * @param id Feature id.
     */
    const releaseToolbarFeature = (id: string): void => {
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
     * Detects a toolbar feature from scratch and hides its chip when the
     * match is unique.
     *
     * @param feature Toolbar feature, already released.
     */
    const detectToolbarFeature = (feature: HideFeature): void => {
        const chip = feature.findButton(doc);
        if (chip) {
            const target = feature.findTarget(chip);
            hideElement(target, feature.id);
            hiddenByFeature.set(feature.id, target);
        }
    };

    /**
     * Runs one synchronous pass over the toolbar: restores every chip and the
     * divider it hid, so the earlier candidates count again, then detects
     * each enabled chip and hides the divider once chips are hidden and none
     * is left visible. Nothing paints in between, so a chip that stays hidden
     * never flashes.
     */
    const checkToolbar = (): void => {
        if (!watchesDrive) {
            return;
        }
        releaseToolbarFeature(DRIVE_CHIP_DIVIDER_ID);
        for (const feature of TOOLBAR_FEATURES) {
            releaseToolbarFeature(feature.id);
        }
        visibilityAncestors.clear();
        if (!onMyDrive) {
            return;
        }

        // Keep watching the panels even while Drive hides every chip in them.
        const candidates = doc.querySelectorAll(`${DRIVE_PRIMARY_CHIP_SELECTOR}, ${DRIVE_SELECTION_GEMINI_SELECTOR}`);
        for (const candidate of candidates) {
            let node: Element | null = candidate;
            while (node && !visibilityAncestors.has(node)) {
                visibilityAncestors.add(node);
                node = node.parentElement;
            }
        }
        for (const feature of TOOLBAR_FEATURES) {
            if (settings[feature.settingKey]) {
                detectToolbarFeature(feature);
            }
        }

        const chipTargets = FILTER_CHIPS.flatMap((feature) => {
            const target = hiddenByFeature.get(feature.id);
            return target ? [target] : [];
        });
        if (chipTargets.length > 0) {
            const divider = findToolbarDivider(chipTargets);
            if (divider) {
                hideElement(divider, DRIVE_CHIP_DIVIDER_ID);
                hiddenByFeature.set(DRIVE_CHIP_DIVIDER_ID, divider);
            }
        }
    };

    /**
     * Lists what the toolbar pass currently keeps hidden.
     *
     * @returns Hidden chips and divider.
     */
    const getToolbarHidden = (): HTMLElement[] => {
        return [DRIVE_CHIP_DIVIDER_ID, ...TOOLBAR_FEATURES.map((feature) => feature.id)].flatMap((id) => {
            const element = hiddenByFeature.get(id);
            return element ? [element] : [];
        });
    };

    /**
     * Checks whether the toolbar pass has anything to do: chips to find on
     * My Drive, or chips to release.
     *
     * @returns Whether toolbar changes matter right now.
     */
    const caresAboutToolbar = (): boolean => {
        return (onMyDrive && TOOLBAR_FEATURES.some((feature) => settings[feature.settingKey]))
            || TOOLBAR_FEATURES.some((feature) => hiddenByFeature.has(feature.id));
    };

    /**
     * Runs the passes requested since the last check.
     */
    const runPendingChecks = (): void => {
        if (headerDirty) {
            headerDirty = false;
            checkHeader();
            if (!toolbarDirty) {
                // A re-render may have rewritten the inline style of a
                // hidden chip without touching the toolbar's children.
                getToolbarHidden().forEach(ensureHidden);
            }
        }
        if (toolbarDirty) {
            toolbarDirty = false;
            checkToolbar();
        }
    };

    /**
     * Coalesces bursts into a single check per microtask — still within the
     * current frame, so hiding lands before the next paint.
     */
    const scheduleCheck = (): void => {
        if (checkQueued) {
            return;
        }
        checkQueued = true;
        queueMicrotask(() => {
            checkQueued = false;
            if (!stopped) {
                runPendingChecks();
            }
        });
    };

    /**
     * Requests a toolbar pass when the page entered or left My Drive.
     */
    const followRoute = (): void => {
        const next = isMyDriveRoute();
        if (next !== onMyDrive) {
            onMyDrive = next;
            toolbarDirty = true;
            scheduleCheck();
        }
    };

    /**
     * Sorts a mutation batch into header and toolbar work.
     *
     * @param records Mutation records of the batch.
     */
    const handleMutations = (records: MutationRecord[]): void => {
        if (records.some((record) => record.type === 'childList')) {
            headerDirty = true;
        }
        if (watchesDrive) {
            followRoute();
            if (caresAboutToolbar()) {
                const hidden = getToolbarHidden();
                toolbarDirty ||= records.some((record) => touchesToolbar(record, hidden, visibilityAncestors));
            }
        }
        if (headerDirty || toolbarDirty) {
            scheduleCheck();
        }
    };

    /**
     * Starts following same-document navigation on Drive.
     *
     * @returns Function that stops following it.
     */
    const startFollowingRoute = (): (() => void) => {
        window.addEventListener('popstate', followRoute);
        const navigationApi = 'navigation' in window ? window.navigation : undefined;
        let pollTimer: ReturnType<typeof setInterval> | undefined;
        if (navigationApi) {
            navigationApi.addEventListener('currententrychange', followRoute);
        } else {
            pollTimer = setInterval(followRoute, ROUTE_POLL_INTERVAL_MS);
        }

        return () => {
            window.removeEventListener('popstate', followRoute);
            navigationApi?.removeEventListener('currententrychange', followRoute);
            clearInterval(pollTimer);
        };
    };

    return {
        start: (): void => {
            if (observer) {
                return;
            }
            stopped = false;
            onMyDrive = isMyDriveRoute();
            checkHeader();
            checkToolbar();
            observer = new MutationObserver(handleMutations);
            observer.observe(doc.documentElement ?? doc, {
                childList: true,
                subtree: true,
                ...(watchesDrive ? { attributes: true, attributeFilter: [...DRIVE_TOOLBAR_MATCHING_ATTRIBUTES] } : {}),
            });
            if (watchesDrive) {
                stopFollowingRoute = startFollowingRoute();
            }
        },

        stop: (): void => {
            stopped = true;
            if (observer) {
                observer.disconnect();
                observer = null;
            }
            stopFollowingRoute?.();
            stopFollowingRoute = null;
        },

        applySettings: (next: Settings): void => {
            for (const feature of HEADER_FEATURES) {
                if (settings[feature.settingKey] && !next[feature.settingKey]) {
                    restoreAllHidden(doc, feature.id);
                    hiddenByFeature.delete(feature.id);
                }
            }
            settings = next;
            syncPrehideOverrides(doc, next);
            checkHeader();
            checkToolbar();
        },
    };
};
