/**
 * @file Registry of hideable features: one entry per button the extension
 * can hide, wiring a settings key to its detector.
 */

import {
    findBannerHideTarget,
    findDriveFileMovesChip,
    findDriveGeminiChip,
    findDriveSelectionGemini,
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
     * My Drive surface that owns the control. Filter chips can share a
     * divider and a layout cell. The selection action uses its own toolbar.
     */
    myDriveToolbar?: 'filters' | 'selection';
}

/**
 * Every feature the extension can hide.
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
        myDriveToolbar: 'filters',
    },
    {
        id: 'gemini-drive-selection',
        settingKey: 'hideGemini',
        findButton: findDriveSelectionGemini,
        // Its layout cell collapses naturally and may contain another action.
        findTarget: (action) => action,
        myDriveToolbar: 'selection',
    },
    {
        id: 'drive-file-moves',
        settingKey: 'hideFileMoves',
        findButton: findDriveFileMovesChip,
        findTarget: findToolbarHideTarget,
        myDriveToolbar: 'filters',
    },
];
