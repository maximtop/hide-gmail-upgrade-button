/**
 * @file Detectors for header buttons, the Docs promo banner and My Drive controls.
 *
 * Gmail's CSS classes are obfuscated and unstable, and (verified on live
 * Gmail, July 2026) the header buttons carry no href and no semantic data
 * attributes, so the header detectors use these semantic signals:
 *
 * - Upgrade: exact accessible label, with a locale-independent structural
 *   fallback — the only `<button role="link">` in the banner (a button that
 *   acts as a link is the upsell pattern; regular header controls are
 *   `role="button"` or real links).
 * - Ask Gemini: exact accessible label, with a fallback on the "gemini"
 *   product-name fragment, which stays untranslated in localized UIs.
 *
 * - Docs subscription promo banner: a `role="complementary"` region whose
 *   graphic comes from gstatic's subscriptions path, on docs.google.com only.
 *   Ordinary informational and error banners have no such graphic.
 * - My Drive toolbar chips (Ask Gemini, Suggest file moves): primary chip
 *   buttons in the toolbar next to the filters, told apart by a data
 *   attribute and an icon path rather than by translated labels. The watcher
 *   limits them to the My Drive route.
 * - My Drive selection action: the selection toolbar controller, AI badge
 *   reference and Gemini icon identify the action when a folder is selected.
 *
 * When a signal is ambiguous — no candidate or several unrelated candidates
 * — a detector returns null and the extension safely does nothing.
 *
 * Hiding the button element alone leaves a gap in the header layout, so
 * {@link findHideTarget} resolves the button's single-purpose layout wrapper
 * to hide instead: it climbs ancestors that are no wider than the button and
 * contain no other clickable controls.
 */

import {
    GEMINI_BUTTON_LABELS,
    DOCS_HOSTNAME,
    DRIVE_FILE_MOVES_ICON_SELECTOR,
    DRIVE_GEMINI_CHIP_SELECTOR,
    DRIVE_PRIMARY_CHIP_SELECTOR,
    DRIVE_PROMPT_CELL_SELECTOR,
    DRIVE_PROMPT_TOOLBAR_SELECTOR,
    DRIVE_SELECTION_GEMINI_ICON_SELECTOR,
    DRIVE_SELECTION_GEMINI_SELECTOR,
    DRIVE_TOOLBAR_SELECTOR,
    GEMINI_NAME_FRAGMENT,
    HIDDEN_MARKER_ATTRIBUTE,
    SUBSCRIPTION_PROMO_IMAGE_SELECTOR,
    UPGRADE_BUTTON_LABELS,
    WRAPPER_WIDTH_TOLERANCE_PX,
} from '../common/constants';

const CLICKABLE_SELECTOR = 'a, button, [role="button"], [role="link"]';

const HEADER_SELECTOR = 'header, [role="banner"]';

/**
 * Normalizes a label for comparison: trims and collapses whitespace,
 * lowercases.
 *
 * @param value Raw label text.
 *
 * @returns Normalized label.
 */
const normalizeLabel = (value: string): string => {
    return value.replace(/\s+/g, ' ').trim().toLowerCase();
};

/**
 * Reads the accessible label of an element: `aria-label` when present,
 * otherwise its visible text content.
 *
 * @param element Element to read the label from.
 *
 * @returns Normalized label, possibly empty.
 */
const getAccessibleLabel = (element: HTMLElement): string => {
    const ariaLabel = element.getAttribute('aria-label');
    if (ariaLabel) {
        return normalizeLabel(ariaLabel);
    }
    return normalizeLabel(element.textContent ?? '');
};

/**
 * Drops candidates nested inside another candidate, keeping only the
 * outermost element of each cluster. A link wrapping an inner
 * `role="button"` span is one button, not two.
 *
 * @param candidates Matched clickable elements.
 *
 * @returns Outermost candidates only.
 */
const keepOutermost = (candidates: HTMLElement[]): HTMLElement[] => {
    return candidates.filter((candidate) => {
        return !candidates.some((other) => other !== candidate && other.contains(candidate));
    });
};

/**
 * Returns the only element of the list, or null when the list is empty or
 * ambiguous.
 *
 * @param candidates Filtered candidate list.
 *
 * @returns The single candidate or null.
 */
const singleOrNull = (candidates: HTMLElement[]): HTMLElement | null => {
    return candidates.length === 1 ? (candidates[0] ?? null) : null;
};

/**
 * Checks whether an element takes part in layout: neither it nor any
 * ancestor is `display: none`. Google apps keep hidden responsive
 * duplicates of the Upgrade button in the DOM (verified on Drive and Docs)
 * — those must not count as detector candidates.
 *
 * @param element Element to check.
 *
 * @returns Whether the element is displayed.
 */
const isDisplayed = (element: HTMLElement): boolean => {
    for (let node: HTMLElement | null = element; node; node = node.parentElement) {
        if (getComputedStyle(node).display === 'none') {
            return false;
        }
    }
    return true;
};

/**
 * Collects clickable elements living in the page header (banner) areas.
 *
 * @param root Document or element to search in.
 *
 * @returns Clickable header elements, displayed or not, excluding anything
 * inside an element this extension already hid.
 */
const getHeaderClickables = (root: Document | HTMLElement): HTMLElement[] => {
    const headers = Array.from(root.querySelectorAll<HTMLElement>(HEADER_SELECTOR));
    return headers
        .flatMap((header) => {
            return Array.from(header.querySelectorAll<HTMLElement>(CLICKABLE_SELECTOR));
        })
        .filter((el) => el.closest(`[${HIDDEN_MARKER_ATTRIBUTE}]`) === null);
};

/**
 * Picks the single unambiguous candidate from a clickable pool: by exact
 * label first, by the locale-independent fallback when no label matched.
 *
 * @param clickables Candidate pool.
 * @param labels Known exact labels, lowercase.
 * @param fallback Locale-independent predicate used when no label matched.
 *
 * @returns The single unambiguous match, or null.
 */
const pickCandidate = (
    clickables: HTMLElement[],
    labels: readonly string[],
    fallback: (element: HTMLElement) => boolean,
): HTMLElement | null => {
    const byLabel = keepOutermost(clickables.filter((el) => labels.includes(getAccessibleLabel(el))));
    const labelMatch = singleOrNull(byLabel);
    if (labelMatch) {
        return labelMatch;
    }

    // The fallback applies only when no label matched at all, so an unknown
    // locale still works while a labeled match is never overridden.
    if (byLabel.length === 0) {
        return singleOrNull(keepOutermost(clickables.filter(fallback)));
    }

    return null;
};

/**
 * Finds a single button by label or fallback, in two phases.
 *
 * Phase one considers only displayed elements — hidden responsive
 * duplicates never create false ambiguity. When nothing displayed matches,
 * phase two considers the hidden elements too: Google apps mount the header
 * cell with a hidden duplicate before the visible button (observed on
 * Drive), and matching the duplicate lets the cell collapse before the
 * visible button ever mounts.
 *
 * @param root Document or element to search in.
 * @param labels Known exact labels, lowercase.
 * @param fallback Locale-independent predicate used when no label matched.
 *
 * @returns The single unambiguous match, or null.
 */
const findByLabelWithFallback = (
    root: Document | HTMLElement,
    labels: readonly string[],
    fallback: (element: HTMLElement) => boolean,
): HTMLElement | null => {
    const clickables = getHeaderClickables(root);
    const matchesFeature = (el: HTMLElement): boolean => {
        return labels.includes(getAccessibleLabel(el)) || fallback(el);
    };

    const displayed = clickables.filter(isDisplayed);
    const displayedMatch = pickCandidate(displayed, labels, fallback);
    if (displayedMatch) {
        return displayedMatch;
    }

    // Ambiguity among displayed candidates stays a safe no-op; the hidden
    // phase runs only when nothing displayed matches at all.
    if (displayed.some(matchesFeature)) {
        return null;
    }

    const hidden = clickables.filter((el) => !isDisplayed(el));
    return pickCandidate(hidden, labels, fallback);
};

/**
 * Finds the Gmail Upgrade button within the given root.
 *
 * @param root Document or element to search in.
 *
 * @returns The single unambiguous match, or null when the button is absent
 * or the match is ambiguous.
 */
export const findUpgradeButton = (root: Document | HTMLElement): HTMLElement | null => {
    return findByLabelWithFallback(root, UPGRADE_BUTTON_LABELS, (element) => {
        return element.tagName === 'BUTTON' && element.getAttribute('role') === 'link';
    });
};

/**
 * Finds the Gmail Ask Gemini button within the given root.
 *
 * @param root Document or element to search in.
 *
 * @returns The single unambiguous match, or null when the button is absent
 * or the match is ambiguous.
 */
export const findGeminiButton = (root: Document | HTMLElement): HTMLElement | null => {
    return findByLabelWithFallback(root, GEMINI_BUTTON_LABELS, (element) => {
        return getAccessibleLabel(element).includes(GEMINI_NAME_FRAGMENT);
    });
};

/**
 * Checks whether a node contains a displayed clickable element unrelated to
 * the given button — hiding such a node would take out neighboring
 * controls. Non-displayed clickables (hidden responsive duplicates, or
 * elements this extension already hid) do not count: on Drive the Upgrade
 * cell keeps a `display: none` duplicate, and stopping at it would leave
 * an empty cell taking up header space.
 *
 * @param node Candidate wrapper.
 * @param button The button being hidden.
 * @param alwaysForeignSelector Clickables matching it count even when not
 * displayed, or null for none.
 *
 * @returns Whether an unrelated clickable exists inside the node.
 */
const containsForeignClickable = (
    node: HTMLElement,
    button: HTMLElement,
    alwaysForeignSelector: string | null,
): boolean => {
    return Array.from(node.querySelectorAll<HTMLElement>(CLICKABLE_SELECTOR)).some((clickable) => {
        return clickable !== button
            && !clickable.contains(button)
            && !button.contains(clickable)
            && (isDisplayed(clickable) || (alwaysForeignSelector !== null && clickable.matches(alwaysForeignSelector)));
    });
};

/**
 * Climbs from a button to its highest single-purpose layout wrapper below
 * the boundary: ancestors qualify while they are no wider than the button
 * (within a small tolerance; zero-width inline wrappers qualify too) and
 * contain no displayed clickable other than the button.
 *
 * @param button Detected button.
 * @param boundary Ancestor the climb never reaches, or null for none.
 * @param alwaysForeignSelector Clickables matching it stop the climb even
 * when not displayed, or null for none.
 *
 * @returns The wrapper to hide; the button itself when it has no wrapper.
 */
const climbToSinglePurposeWrapper = (
    button: HTMLElement,
    boundary: Element | null,
    alwaysForeignSelector: string | null,
): HTMLElement => {
    // A hidden pre-mount duplicate reports zero width; the foreign-clickable
    // guard alone bounds the climb then.
    const buttonWidth = button.getBoundingClientRect().width;
    const widthLimit = buttonWidth > 0
        ? buttonWidth + WRAPPER_WIDTH_TOLERANCE_PX
        : Number.POSITIVE_INFINITY;

    let target = button;
    let ancestor = button.parentElement;

    while (ancestor && ancestor !== boundary) {
        if (ancestor.getBoundingClientRect().width > widthLimit) {
            break;
        }
        if (containsForeignClickable(ancestor, button, alwaysForeignSelector)) {
            break;
        }
        target = ancestor;
        ancestor = ancestor.parentElement;
    }

    return target;
};

/**
 * Resolves the element to actually hide for a detected button: the highest
 * single-purpose layout wrapper of the button, so the header row collapses
 * and neighboring controls shift instead of leaving a gap.
 *
 * A wrapper qualifies while it is no wider than the button itself (within a
 * small tolerance; zero-width inline wrappers qualify too) and contains no
 * clickable elements other than the button. The climb never crosses the
 * header (banner) element.
 *
 * @param button Detected button.
 *
 * @returns The wrapper to hide; the button itself when it has no wrapper.
 */
export const findHideTarget = (button: HTMLElement): HTMLElement => {
    return climbToSinglePurposeWrapper(button, button.closest(HEADER_SELECTOR), null);
};

/**
 * Resolves the element to hide for a detected My Drive toolbar chip: its
 * single-purpose layout wrapper, so the neighboring chips and filters close
 * the gap. The climb never reaches the toolbar itself and stops below a
 * wrapper holding another primary chip even when Drive does not display that
 * chip right now: it may show it later, and it must not end up inside the
 * hidden wrapper.
 *
 * @param chip Detected chip button.
 *
 * @returns The wrapper to hide; the chip itself when it has no wrapper.
 */
export const findToolbarHideTarget = (chip: HTMLElement): HTMLElement => {
    return climbToSinglePurposeWrapper(chip, chip.closest(DRIVE_TOOLBAR_SELECTOR), DRIVE_PRIMARY_CHIP_SELECTOR);
};

/**
 * Keeps the displayed elements that are not inside anything this extension
 * hid, and returns the only one left.
 *
 * @param candidates Elements matching a detector's signals.
 *
 * @returns The single displayed candidate, or null when none or several.
 */
const singleDisplayedOrNull = (candidates: HTMLElement[]): HTMLElement | null => {
    return singleOrNull(keepOutermost(candidates.filter((candidate) => {
        return candidate.closest(`[${HIDDEN_MARKER_ATTRIBUTE}]`) === null && isDisplayed(candidate);
    })));
};

/**
 * Finds the Ask Gemini chip in the My Drive toolbar.
 *
 * @param root Document or element to search in.
 *
 * @returns The single displayed chip, or null when absent or ambiguous.
 */
export const findDriveGeminiChip = (root: Document | HTMLElement): HTMLElement | null => {
    return singleDisplayedOrNull(Array.from(root.querySelectorAll<HTMLElement>(DRIVE_GEMINI_CHIP_SELECTOR)));
};

/**
 * Finds the single displayed Gemini action in the My Drive selection toolbar.
 *
 * @param root Document or element to search in.
 *
 * @returns The action itself, or null when absent or ambiguous.
 */
export const findDriveSelectionGemini = (root: Document | HTMLElement): HTMLElement | null => {
    const actions = Array.from(root.querySelectorAll<HTMLElement>(DRIVE_SELECTION_GEMINI_SELECTOR));
    return singleDisplayedOrNull(actions.filter((action) => {
        return !action.closest('[aria-hidden="true"]') && action.querySelector(DRIVE_SELECTION_GEMINI_ICON_SELECTOR);
    }));
};

/**
 * Finds the Suggest file moves chip in the My Drive toolbar: the primary
 * chip drawn with the file-moves icon.
 *
 * @param root Document or element to search in.
 *
 * @returns The single displayed chip, or null when absent or ambiguous.
 */
export const findDriveFileMovesChip = (root: Document | HTMLElement): HTMLElement | null => {
    const chips = Array.from(root.querySelectorAll<HTMLElement>(DRIVE_PRIMARY_CHIP_SELECTOR));
    return singleDisplayedOrNull(chips.filter((chip) => chip.querySelector(DRIVE_FILE_MOVES_ICON_SELECTOR) !== null));
};

const BANNER_REGION_SELECTOR = '[role="complementary"]';

/**
 * Checks whether an element holds nothing a user could see or use: no
 * clickable, media or non-whitespace text. Decorative spans (elevation
 * overlays) qualify.
 *
 * @param element Element to check.
 *
 * @returns Whether the element is visually and functionally empty.
 */
const isEmptyDecoration = (element: Element): boolean => {
    return (element.textContent ?? '').trim() === ''
        && element.querySelector(`${CLICKABLE_SELECTOR}, img, svg, canvas, iframe, input`) === null;
};

/**
 * Finds the Google subscription promo banner (e.g. the Gemini offer) in
 * Docs.
 *
 * @param root Document or element to search in.
 *
 * @returns The single banner region, or null when absent, ambiguous or the
 * page is not Docs.
 */
export const findSubscriptionPromoBanner = (root: Document | HTMLElement): HTMLElement | null => {
    if (window.location.hostname !== DOCS_HOSTNAME) {
        return null;
    }

    const regions = Array.from(root.querySelectorAll<HTMLElement>(BANNER_REGION_SELECTOR)).filter((region) => {
        return region.querySelector(SUBSCRIPTION_PROMO_IMAGE_SELECTOR) !== null
            && region.closest(`[${HIDDEN_MARKER_ATTRIBUTE}]`) === null;
    });
    return singleOrNull(keepOutermost(regions));
};

/**
 * Resolves the element to hide for a detected promo banner: the outermost
 * wrapper that holds nothing but the banner, so its reserved space
 * collapses. The banner's own level may carry empty decoration siblings
 * (an elevation overlay); every wrapper above must have the banner chain as
 * its only child, so a parent shared with other content or banners is never
 * touched.
 *
 * @param banner Detected banner region.
 *
 * @returns The outermost banner-only wrapper; the region itself when it has
 * none.
 */
export const findBannerHideTarget = (banner: HTMLElement): HTMLElement => {
    let target = banner;
    let parent = target.parentElement;

    while (parent && parent !== parent.ownerDocument.body && parent !== parent.ownerDocument.documentElement) {
        const current = target;
        const decorationAllowed = current === banner;
        const alone = Array.from(parent.children).every((child) => {
            return child === current || (decorationAllowed && isEmptyDecoration(child));
        });
        if (!alone) {
            break;
        }
        target = parent;
        parent = parent.parentElement;
    }

    return target;
};

/**
 * The separate prompt toolbar has its own margin-bearing cell. Collapse it
 * only when it contains exactly the hidden chip group and the empty divider.
 *
 * @param toolbar Toolbar containing the hidden chips.
 * @param chipTargets Elements hidden by the two filter-chip detectors.
 *
 * @returns The single-purpose cell, or null when its contents differ.
 */
const findEmptyPromptCell = (toolbar: HTMLElement, chipTargets: readonly HTMLElement[]): HTMLElement | null => {
    const cell = toolbar.parentElement;
    if (!cell?.matches(DRIVE_PROMPT_CELL_SELECTOR) || !toolbar.matches(DRIVE_PROMPT_TOOLBAR_SELECTOR)) {
        return null;
    }
    const [group, divider] = toolbar.children;
    if (!group || cell.children.length !== 1 || toolbar.children.length !== 2
        || !divider?.matches('div.ubU3wd:empty:not([role]):not([tabindex])')) {
        return null;
    }
    // Drive can add a label directly to a container without adding a control.
    const hasLabel = [cell, toolbar, group].some((element) => Array.from(element.childNodes)
        .some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()));
    if (hasLabel) {
        return null;
    }
    const targets = new Set<Element>(chipTargets);
    const emptyGroup = targets.has(group) || Array.from(group.children).every((child) => targets.has(child));
    return emptyGroup ? cell : null;
};

/**
 * Finds the divider that stays orphaned once the My Drive chips are hidden:
 * the one displayed, visually empty element of the toolbar after the last
 * hidden chip and before the next displayed control. Several such elements,
 * or none, make it ambiguous. A displayed primary chip left in the toolbar
 * (a chip the user keeps, a duplicate, or one Google added) means the
 * divider still separates chips from filters, so it is not reported.
 *
 * @param chipTargets Hidden chip elements, all in one toolbar.
 *
 * @returns The divider or its empty prompt cell, or null when ambiguous or
 * a primary chip remains visible.
 */
export const findToolbarDivider = (chipTargets: readonly HTMLElement[]): HTMLElement | null => {
    const toolbar = chipTargets[0]?.closest<HTMLElement>(DRIVE_TOOLBAR_SELECTOR);
    if (!toolbar || chipTargets.some((target) => target.closest(DRIVE_TOOLBAR_SELECTOR) !== toolbar)) {
        return null;
    }

    const visibleChipRemains = Array.from(toolbar.querySelectorAll<HTMLElement>(DRIVE_PRIMARY_CHIP_SELECTOR))
        .some((chip) => chip.closest(`[${HIDDEN_MARKER_ATTRIBUTE}]`) === null && isDisplayed(chip));
    if (visibleChipRemains) {
        return null;
    }

    const cell = findEmptyPromptCell(toolbar, chipTargets);
    if (cell) {
        return cell;
    }

    // Descendants in document order: an element's position tells whether it
    // comes after another one.
    const ordered = Array.from(toolbar.querySelectorAll<HTMLElement>('*'));
    const position = new Map(ordered.map((element, index) => [element, index]));
    const follows = (element: HTMLElement, reference: HTMLElement): boolean => {
        return (position.get(element) ?? -1) > (position.get(reference) ?? Number.POSITIVE_INFINITY)
            && !reference.contains(element);
    };

    // One chip's wrapper may contain the other's once that one is hidden.
    const lastChip = keepOutermost([...chipTargets]).reduce((last, target) => (follows(target, last) ? target : last));
    const isVisibleOwnElement = (element: HTMLElement): boolean => {
        return element.closest(`[${HIDDEN_MARKER_ATTRIBUTE}]`) === null && isDisplayed(element);
    };

    const nextControl = ordered.find((element) => {
        return element.matches(CLICKABLE_SELECTOR) && follows(element, lastChip) && isVisibleOwnElement(element);
    });
    if (!nextControl) {
        return null;
    }

    const between = ordered.filter((element) => {
        return follows(element, lastChip)
            && follows(nextControl, element)
            && isEmptyDecoration(element)
            && isVisibleOwnElement(element);
    });
    return singleOrNull(keepOutermost(between));
};
