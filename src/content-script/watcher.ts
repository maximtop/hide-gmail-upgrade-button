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
 * - The watcher's own writes cannot re-trigger it: the main observer drops
 *   the records of each pass right after it, and the leftovers observer
 *   ignores the attributes the watcher writes.
 *
 * On Drive the same observer also watches attributes for the Drive
 * toolbar pass ({@link createDriveToolbarPass}), which decides what they mean.
 * Page-specific styles hide file actions, the action in the Drive file card and items in editor and
 * Drive menus as the page reuses them.
 * {@link skipHiddenEditorMenuItems} in the editors and {@link skipHiddenDriveMenuItems} on Drive keep
 * arrow keys off the hidden menu items.
 */

import { DOCS_HOSTNAME, DRIVE_HOSTNAME, DRIVE_TOOLBAR_MATCHING_ATTRIBUTES } from '../common/constants';
import { DEFAULT_SETTINGS } from '../common/settings';

import { createDriveToolbarPass } from './drive-toolbar';
import { CONTEXT_FEATURES, HIDE_FEATURES } from './features';
import { skipHiddenDriveMenuItems, skipHiddenEditorMenuItems } from './menu-keys';
import { syncPrehideOverrides } from './prehide';
import {
    ensureHidden,
    hideElement,
    isHiddenByExtension,
    restoreAllHidden,
} from './visibility';

import type { DriveToolbarPass } from './drive-toolbar';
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
     * check. Idempotent; hidden elements are left as is. The watcher also stops
     * by itself once its extension is gone or a newer script takes the tab over.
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

const HEADER_FEATURES = HIDE_FEATURES.filter((feature) => !feature.driveToolbar);

/**
 * Marks the stylesheet of a setting. Keep the name, see {@link HIDDEN_MARKER_ATTRIBUTE}.
 */
const CONTEXT_ATTRIBUTE = 'data-hgub-context';

/**
 * Sent on the document by a starting watcher, so that the one of an earlier version leaves
 * the page to it. Keep the name: the two watchers come from different versions.
 */
const TAKEOVER_EVENT = 'hgub-takeover';

/**
 * Creates a watcher that hides the enabled buttons and re-applies hiding
 * after DOM and route changes.
 *
 * @param doc Document to watch.
 * @param isExtensionAlive Whether the extension that started the watcher is still there.
 *
 * @returns Watcher handle; starts out with {@link DEFAULT_SETTINGS}.
 */
export const createHidingWatcher = (doc: Document, isExtensionAlive: () => boolean): HidingWatcher => {
    let observer: MutationObserver | null = null;
    let settings: Settings = DEFAULT_SETTINGS;
    const contexts = CONTEXT_FEATURES.map((feature) => ({
        ...feature,
        style: null as HTMLStyleElement | null,
    }));

    /**
     * Keeps one stylesheet per active setting and releases it on unsupported routes.
     * At document_start the observer can retry when the root first appears.
     */
    const syncContextStyles = (): void => {
        for (const context of contexts) {
            const { settingKey, rules, style } = context;
            const css = settings[settingKey] ? rules
                .filter(({ appliesTo }) => appliesTo(window.location))
                .map(({ selector }) => `${selector} { display: none !important; }`)
                .join('\n') : '';
            if (!css) {
                style?.remove();
                context.style = null;
            } else if (style?.isConnected) {
                if (style.textContent !== css) {
                    style.textContent = css;
                }
            } else if (doc.documentElement) {
                const sheet = doc.createElement('style');
                sheet.setAttribute(CONTEXT_ATTRIBUTE, settingKey);
                sheet.textContent = css;
                (doc.head ?? doc.documentElement).appendChild(sheet);
                context.style = sheet;
            }
        }
    };

    let checkQueued = false;
    let headerDirty = false;
    let toolbarDirty = false;
    const hiddenByFeature = new Map<string, HTMLElement>();
    // Created below, once the check it requests can be scheduled.
    let drive: DriveToolbarPass | null = null;
    let stopMenuKeys: (() => void) | undefined;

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
     * Sorts a mutation batch into header and toolbar work.
     *
     * @param records Mutation records of the batch.
     */
    const noteMutations = (records: MutationRecord[]): void => {
        if (records.some((record) => record.type === 'childList')) {
            headerDirty = true;
        }
        if (drive?.needsCheck(records, settings)) {
            toolbarDirty = true;
        }
    };

    /**
     * Runs the passes requested since the last check. Page changes still
     * queued are sorted in first; the records of the passes' own writes are
     * dropped afterwards, so they cannot request another pass.
     */
    const runPendingChecks = (): void => {
        if (observer) {
            noteMutations(observer.takeRecords());
        }
        if (headerDirty || toolbarDirty) {
            syncContextStyles();
        }
        if (headerDirty) {
            headerDirty = false;
            checkHeader();
            if (!toolbarDirty) {
                // A re-render may have rewritten the inline style of a
                // hidden chip without touching the toolbar's children.
                drive?.getHidden().forEach(ensureHidden);
            }
        }
        if (toolbarDirty) {
            toolbarDirty = false;
            drive?.check(settings);
        }
        observer?.takeRecords();
    };

    const stop = (): void => {
        doc.removeEventListener(TAKEOVER_EVENT, stop);
        observer?.disconnect();
        observer = null;
        drive?.stop();
        stopMenuKeys?.();
    };

    /**
     * Stops for want of the extension. No newer script has taken over, or this watcher would have
     * stopped before, and maybe none will. So what needs a running script is given back: the
     * menu items that arrow keys have to skip, and the Drive elements that Drive may reuse.
     * Header buttons need no script, so they stay hidden and do not flash before a new one starts.
     */
    const retire = (): void => {
        stop();
        contexts.forEach(({ style }) => style?.remove());
        drive?.release();
    };

    /**
     * Coalesces bursts into a single check per microtask — still within the
     * current frame, so hiding lands before the next paint.
     */
    const scheduleCheck = (): void => {
        if (!isExtensionAlive()) {
            retire();
            return;
        }
        if (checkQueued) {
            return;
        }
        checkQueued = true;
        queueMicrotask(() => {
            checkQueued = false;
            if (observer) {
                runPendingChecks();
            }
        });
    };

    /**
     * Schedules the work a mutation batch requires.
     *
     * @param records Mutation records of the batch.
     */
    const handleMutations = (records: MutationRecord[]): void => {
        noteMutations(records);
        if (headerDirty || toolbarDirty) {
            scheduleCheck();
        }
    };

    if (window.location.hostname === DRIVE_HOSTNAME) {
        drive = createDriveToolbarPass(doc, () => {
            toolbarDirty = true;
            scheduleCheck();
        });
    }

    return {
        start: (): void => {
            if (observer) {
                return;
            }
            doc.dispatchEvent(new Event(TAKEOVER_EVENT));
            doc.addEventListener(TAKEOVER_EVENT, stop);
            drive?.start();
            if (window.location.hostname === DOCS_HOSTNAME) {
                stopMenuKeys = skipHiddenEditorMenuItems(doc);
            } else if (window.location.hostname === DRIVE_HOSTNAME) {
                stopMenuKeys = skipHiddenDriveMenuItems(doc);
            }
            // Replace the sheets of an earlier version instead of sharing them. If its script is
            // still in the tab, it puts its own rules back, and the two would rewrite a shared one forever.
            doc.querySelectorAll(`style[${CONTEXT_ATTRIBUTE}]`).forEach((sheet) => sheet.remove());
            syncContextStyles();
            // Release the buttons of an earlier script, so that this one finds and tracks them itself.
            HEADER_FEATURES.forEach(({ id }) => restoreAllHidden(doc, id));
            checkHeader();
            drive?.check(settings);
            observer = new MutationObserver(handleMutations);
            observer.observe(doc.documentElement ?? doc, {
                childList: true,
                subtree: true,
                ...(drive ? {
                    attributes: true,
                    attributeOldValue: true,
                    attributeFilter: [...DRIVE_TOOLBAR_MATCHING_ATTRIBUTES],
                } : {}),
            });
        },

        stop,

        applySettings: (next: Settings): void => {
            for (const feature of HEADER_FEATURES) {
                if (settings[feature.settingKey] && !next[feature.settingKey]) {
                    restoreAllHidden(doc, feature.id);
                    hiddenByFeature.delete(feature.id);
                }
            }
            settings = next;
            syncPrehideOverrides(doc, next);
            headerDirty = true;
            toolbarDirty = true;
            runPendingChecks();
        },
    };
};
