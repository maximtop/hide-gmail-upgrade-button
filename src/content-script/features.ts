/**
 * @file Maps settings to DOM detectors and route-specific CSS rules.
 */

import {
    DOCS_GEMINI_MENU_SELECTOR,
    DOCS_HOSTNAME,
    DOCUMENT_PATH_PREFIX,
    DRIVE_CARD_GEMINI_SELECTOR,
    DRIVE_CATCH_UP_SELECTOR,
    DRIVE_HOSTNAME,
    DRIVE_MENU_GEMINI_SELECTOR,
    DRIVE_PRIMARY_CHIP_SELECTOR,
    SHEETS_ANALYZE_SELECTOR,
    SPREADSHEET_PATH_PREFIX,
} from '../common/constants';

import {
    findBannerHideTarget,
    findDriveFileMovesChip,
    findDriveGeminiChip,
    findDriveSelectionGemini,
    findDriveSelectionGeminiCandidates,
    findGeminiButton,
    findHideTarget,
    findSubscriptionPromoBanner,
    findToolbarHideTarget,
    findUpgradeButton,
} from './detector';

import type { Settings } from '../common/settings';

/**
 * A hideable feature.
 */
export interface HideFeature {
    /**
     * Stable feature id, stored in the hidden-marker attribute.
     */
    id: string;

    /**
     * Settings field controlling the feature.
     */
    settingKey: keyof Settings;

    /**
     * Detector returning the single unambiguous button, or null.
     */
    findButton: (root: Document | HTMLElement) => HTMLElement | null;

    /**
     * Resolves the element to hide for the detected one.
     */
    findTarget: (element: HTMLElement) => HTMLElement;

    /**
     * CSS selector for the pre-hide stylesheet applied at document_start,
     * so the button never paints before the detector runs. Deliberately a
     * close CSS approximation of the detector's signals; the JS detector
     * stays the source of truth for the actual layout-collapsing hide.
     * Omitted for features whose pages cannot be told apart in CSS.
     */
    prehideSelector?: string;

    /**
     * Drive surface that owns the control. The prompt chips can share a
     * divider and a layout cell. The selection action uses its own toolbar.
     */
    driveToolbar?: 'prompts' | 'selection';

    /**
     * Lists every element that may become the control, displayed or not, for
     * a Drive feature. The watcher follows changes that show or hide them
     * or their ancestors.
     */
    findCandidates?: (root: Document | HTMLElement) => HTMLElement[];
}

/**
 * Lists the primary chips of Drive toolbars, displayed or not. Both
 * prompt chips share this pool, so a panel stays watched while Drive hides
 * every chip in it.
 *
 * @param root Document or element to search in.
 *
 * @returns Primary chips.
 */
const findPrimaryChips = (root: Document | HTMLElement): HTMLElement[] => {
    return Array.from(root.querySelectorAll<HTMLElement>(DRIVE_PRIMARY_CHIP_SELECTOR));
};

/**
 * Controls that require DOM detection and layout-aware hiding.
 */
export const HIDE_FEATURES: readonly HideFeature[] = [
    {
        id: 'upgrade',
        settingKey: 'hideUpgrade',
        findButton: findUpgradeButton,
        findTarget: findHideTarget,
        prehideSelector: ':is(header, [role="banner"]) button[role="link"]',
    },
    {
        id: 'gemini',
        settingKey: 'hideGemini',
        findButton: findGeminiButton,
        findTarget: findHideTarget,
        prehideSelector: ':is(header, [role="banner"]) '
            + ':is(a, button, [role="button"], [role="link"])[aria-label*="gemini" i]',
    },
    {
        id: 'upgrade-banner',
        settingKey: 'hideUpgrade',
        findButton: findSubscriptionPromoBanner,
        findTarget: findBannerHideTarget,
    },
    {
        id: 'gemini-drive-toolbar',
        settingKey: 'hideGemini',
        findButton: findDriveGeminiChip,
        findTarget: findToolbarHideTarget,
        driveToolbar: 'prompts',
        findCandidates: findPrimaryChips,
    },
    {
        id: 'gemini-drive-selection',
        settingKey: 'hideGemini',
        findButton: findDriveSelectionGemini,
        // Its layout cell collapses naturally and may contain another action.
        findTarget: (action) => action,
        driveToolbar: 'selection',
        findCandidates: findDriveSelectionGeminiCandidates,
    },
    {
        id: 'drive-file-moves',
        settingKey: 'hideFileMoves',
        findButton: findDriveFileMovesChip,
        findTarget: findToolbarHideTarget,
        driveToolbar: 'prompts',
        findCandidates: findPrimaryChips,
    },
];

/**
 * A group of precise CSS selectors controlled by a single setting.
 */
interface ContextFeature {
    /**
     * Preference that controls this stylesheet.
     */
    settingKey: keyof Settings;

    /**
     * Each rule is active only on its matching pages.
     */
    rules: readonly {
        /**
         * Controls that can safely collapse without wrapper detection.
         */
        selector: string;

        /**
         * Matches the current host and route.
         */
        appliesTo: (page: Location) => boolean;
    }[];
}

/**
 * Checks whether the page belongs to one of the given editors.
 *
 * @param page Current location.
 * @param prefixes Path prefixes of the editors.
 *
 * @returns Whether one of the prefixes matches.
 */
const isEditor = (page: Location, ...prefixes: string[]): boolean => {
    return page.hostname === DOCS_HOSTNAME && prefixes.some((prefix) => page.pathname.startsWith(prefix));
};

/**
 * Checks whether the page belongs to Drive. The host is enough for the rules below: their selectors
 * are precise, so they match nothing else on pages outside the sections, such as a file preview.
 *
 * @param page Current location.
 *
 * @returns Whether the page is on the Drive host.
 */
const isDrive = (page: Location): boolean => {
    return page.hostname === DRIVE_HOSTNAME;
};

/**
 * CSS follows reused file rows, menus and the file card without tracking their inline display values.
 */
export const CONTEXT_FEATURES: readonly ContextFeature[] = [
    {
        settingKey: 'hideGemini',
        rules: [
            {
                selector: DRIVE_CATCH_UP_SELECTOR,
                appliesTo: isDrive,
            },
            {
                selector: DRIVE_CARD_GEMINI_SELECTOR,
                appliesTo: isDrive,
            },
            {
                selector: DRIVE_MENU_GEMINI_SELECTOR,
                appliesTo: isDrive,
            },
            {
                selector: DOCS_GEMINI_MENU_SELECTOR,
                appliesTo: (page) => isEditor(page, DOCUMENT_PATH_PREFIX, SPREADSHEET_PATH_PREFIX),
            },
            {
                selector: SHEETS_ANALYZE_SELECTOR,
                appliesTo: (page) => isEditor(page, SPREADSHEET_PATH_PREFIX),
            },
        ],
    },
];
