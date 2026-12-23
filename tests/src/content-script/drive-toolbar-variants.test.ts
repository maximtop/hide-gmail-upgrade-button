/**
 * @file Exercises toolbar selection cycles across markup and locale variants.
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

import { DEFAULT_SETTINGS } from '../../../src/common/settings';
import { createHidingWatcher } from '../../../src/content-script/watcher';

import { sleep, stubDrivePage } from './drive-page';
import {
    BYSTANDERS,
    clearSelection,
    FR,
    isHidden,
    NO_BRAND,
    renderLiveMyDrive,
    RU,
    selectFolder,
    SHARE_ICON,
    SPARKLE_ICON,
} from './my-drive-fixture';

import type { Variant } from './my-drive-fixture';
import type { HidingWatcher } from '../../../src/content-script/watcher';

const lookalike = (id: string, attributes: string, icon: string): string => {
    return `<div><div id="${id}" role="button" tabindex="0"${attributes}>`
        + `<svg><path d="${icon}"></path></svg></div></div>`;
};

/**
 * What a variant must end up with. Omitted fields take the live outcome:
 * the selection action hidden, the whole cell collapsed with the divider,
 * and any extra `other` element left visible.
 */
interface Outcome {
    /**
     * Whether the selection action is hidden while a folder is selected.
     */
    ask?: boolean;

    /**
     * Outermost container hidden once the selection is cleared, or null.
     */
    emptied?: 'cell' | 'prompt-toolbar' | 'group' | null;

    /**
     * Whether the divider is hidden once the selection is cleared.
     */
    divider?: boolean;

    /**
     * Whether the extra `other` element is hidden once the selection is
     * cleared. It always stays visible while a folder is selected.
     */
    other?: boolean;
}

type Case = Variant & { expected?: Outcome };

const VARIANTS: Case[] = [
    { name: 'live shape' },
    { name: 'classes renamed', classes: 'renamed' },
    { name: 'classes removed', classes: 'none' },
    { name: 'prompt controller renamed', promptController: 'Zz9Qq1' },
    { name: 'prompt controller removed', promptController: null },
    { name: 'selection controller renamed', selectionController: 'Aa1Bb2' },
    { name: 'selection controller removed', selectionController: null },
    {
        name: 'everything generated renamed',
        classes: 'renamed',
        promptController: 'Zz9Qq1',
        selectionController: 'Aa1Bb2',
    },
    { name: 'locale fr', labels: FR },
    { name: 'locale ru', labels: RU },
    { name: 'brand transliterated', labels: NO_BRAND },
    { name: 'only Ask Gemini chip', chips: ['gemini'] },
    { name: 'only Suggest file moves chip', chips: ['moves'] },
    { name: 'no chips', chips: [], expected: { emptied: null, divider: false } },
    { name: 'wrapper between cell and toolbar', cellWrapper: true },
    { name: 'wrapper between toolbar and group', groupWrapper: true },
    { name: 'divider is a semantic separator', dividerAttributes: ' role="separator" aria-hidden="true"' },
    { name: 'divider holds whitespace', dividerContent: '\n   ' },
    { name: 'badge id list with tooltip id after', badge: '-18-ai-mode-badge tt-c42' },
    { name: 'badge id list with tooltip id before', badge: 'tt-c42 -18-ai-mode-badge' },
    { name: 'badge id prefix changed', badge: 'c7-ai-mode-badge' },
    { name: 'badge reference removed', badge: null },
    { name: 'selection icon redesigned', selectionIcon: 'M12 2 9 9 2 12l7 3 3 7 3-7 7-3-7-3z' },
    {

        name: 'badge removed and brand transliterated',
        badge: null,
        labels: NO_BRAND,
        expected: { ask: false },
    },
    { name: 'combined toolbar (first PR fixture)', combinedToolbar: true, expected: { emptied: 'group' } },
];

/**
 * Variants that must refuse to collapse the cell or to hide a look-alike.
 */
const NEGATIVES: Case[] = [
    {
        name: 'NEG text label in cell',
        extra: { cell: 'Suggestions' },
        expected: { emptied: 'prompt-toolbar' },
    },
    {
        name: 'NEG button in cell',
        extra: { cell: '<button id="other">More</button>' },
        expected: { emptied: 'prompt-toolbar' },
    },
    {
        name: 'NEG third control in prompt toolbar',
        extra: { 'prompt-toolbar': '<button id="other">More</button>' },
        expected: { emptied: 'group' },
    },
    {
        name: 'NEG label element in group',
        extra: { group: '<span id="other">Try</span>' },
        expected: { emptied: null, divider: false },
    },
    {
        name: 'NEG unknown empty mount point in cell',
        extra: { cell: '<div id="other" jscontroller="Xy1"></div>' },
        expected: { emptied: 'prompt-toolbar' },
    },
    {
        name: 'NEG empty live region in prompt toolbar',
        extra: { 'prompt-toolbar': '<div id="other" aria-live="polite"></div>' },
        expected: { emptied: 'group', divider: false },
    },
    {
        name: 'NEG focusable divider',
        dividerAttributes: ' tabindex="0"',
        expected: { emptied: 'group', divider: false },
    },
    {
        name: 'NEG divider with an icon',
        dividerContent: '<svg id="other"><path d="M0 0"></path></svg>',
        expected: { emptied: 'group', divider: false },
    },
    {
        name: 'NEG sparkle-only action (no badge, no brand)',
        badge: null,
        labels: NO_BRAND,
        extra: { 'selection-actions': lookalike('other', ' aria-label="Summarize"', SPARKLE_ICON) },
        expected: { ask: false },
    },
    {
        name: 'NEG second action with badge and sparkle',
        extra: {
            'selection-actions': lookalike(
                'other',
                ' aria-label="Summarize this folder" aria-describedby="-19-ai-mode-badge"',
                SPARKLE_ICON,
            ),
        },
    },
    {
        name: 'NEG brand-only action next to Ask Gemini',
        extra: { 'selection-actions': lookalike('other', ' aria-label="Gemini settings"', SHARE_ICON) },
    },
    {
        // Ambiguous only while the real toolbar is displayed too.
        name: 'NEG displayed duplicate selection toolbar',
        expected: { ask: false, other: true },
        extra: {
            body: '<div role="toolbar" jscontroller="pMM9Xc"><div id="other" role="button" tabindex="0" '
                + `aria-label="Ask Gemini" aria-describedby="-44-ai-mode-badge"><svg><path d="${SPARKLE_ICON}"></path>`
                + '</svg></div><div role="button" aria-label="Share"></div></div>',
        },
    },
    {
        name: 'NEG hidden copy of the prompt toolbar',
        extra: {
            body: '<div style="display: none;"><div role="toolbar" jscontroller="U0qJ6"><div>'
                + '<div data-onramp="1459"><button id="other" data-is-primary="true">Ask Gemini</button></div>'
                + '</div><div></div></div></div>',
        },
    },
];

describe('My Drive toolbar variants', () => {
    let watcher: HidingWatcher;

    beforeEach(() => {
        stubDrivePage();
    });

    afterEach(() => {
        watcher.stop();
        vi.unstubAllGlobals();
    });

    it.each([...VARIANTS, ...NEGATIVES])('$name', async (variant) => {
        renderLiveMyDrive(variant);
        watcher = createHidingWatcher(document, () => true);
        watcher.start();
        watcher.applySettings(DEFAULT_SETTINGS);

        const chips = variant.chips ?? ['gemini', 'moves'];
        const expected = {

            ask: true,
            emptied: 'cell',
            divider: true,
            other: false,
            ...variant.expected,
        };
        const assertBystanders = (): void => {
            expect(BYSTANDERS.filter(isHidden)).toEqual([]);
        };
        for (let cycle = 0; cycle < 2; cycle += 1) {
            selectFolder(variant);
            await sleep();
            assertBystanders();
            expect(isHidden('ask')).toBe(expected.ask);
            expect(isHidden('other')).toBe(false);

            clearSelection(variant);
            await sleep();
            expect(chips.filter(isHidden)).toEqual(chips);
            // Containers nest in this order, so the first hidden one is the outermost.
            expect(['cell', 'prompt-toolbar', 'group'].find(isHidden) ?? null).toBe(expected.emptied);
            expect(isHidden('divider')).toBe(expected.divider);
            expect(isHidden('other')).toBe(expected.other);
            assertBystanders();
        }

        watcher.applySettings({ ...DEFAULT_SETTINGS, hideFileMoves: false });
        expect(isHidden('moves')).toBe(false);
        expect(isHidden('gemini')).toBe(chips.includes('gemini'));

        watcher.applySettings({ ...DEFAULT_SETTINGS, hideGemini: false });
        selectFolder(variant);
        await sleep();
        expect(isHidden('ask')).toBe(false);
        clearSelection(variant);
        await sleep();
        expect(isHidden('gemini')).toBe(false);
        expect(isHidden('moves')).toBe(chips.includes('moves'));
        watcher.applySettings({ ...DEFAULT_SETTINGS, hideGemini: false, hideFileMoves: false });
        expect(document.querySelector('[data-hgub-hidden]')).toBeNull();
    });
});
