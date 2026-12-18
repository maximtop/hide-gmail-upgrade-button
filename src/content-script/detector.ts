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
 *   limits them to My Drive and folder views.
 * - My Drive selection action: a toolbar action carrying at least two of
 *   three Gemini signals (AI badge reference, sparkle icon, brand name in the
 *   label). No generated class or controller id takes part.
 * - What the hidden chips leave behind: containers proven to hold nothing
 *   but hidden chips and bare decoration, found by structure alone.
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
    DRIVE_AI_BADGE_ID_SUFFIX,
    DRIVE_PRIMARY_CHIP_SELECTOR,
    DRIVE_SELECTION_GEMINI_ICON_SELECTOR,
    DRIVE_SELECTION_GEMINI_MIN_SIGNALS,
    DRIVE_TOOLBAR_ACTION_SELECTOR,
    DRIVE_TOOLBAR_SELECTOR,
    GEMINI_NAME_FRAGMENT,
    HIDDEN_MARKER_ATTRIBUTE,
    SUBSCRIPTION_PROMO_IMAGE_SELECTOR,
    UPGRADE_BUTTON_LABELS,
    WRAPPER_WIDTH_TOLERANCE_PX,
} from '../common/constants';

const CLICKABLE_SELECTOR = 'a, button, [role="button"], [role="link"]';

const HEADER_SELECTOR = 'header, [role="banner"]';

const ARIA_HIDDEN_SELECTOR = '[aria-hidden="true"]';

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
 * hid, outermost only.
 *
 * @param candidates Elements matching a detector's signals.
 *
 * @returns The displayed candidates.
 */
const keepDisplayed = (candidates: HTMLElement[]): HTMLElement[] => {
    return keepOutermost(candidates.filter((candidate) => {
        return candidate.closest(`[${HIDDEN_MARKER_ATTRIBUTE}]`) === null && isDisplayed(candidate);
    }));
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
    return singleOrNull(keepDisplayed(candidates));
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
 * Counts the independent Gemini signals a toolbar action carries: a
 * description reference to the AI badge, the sparkle icon, and the brand
 * name in its accessible label. `aria-describedby` is an id list, so the
 * badge id may sit anywhere in it.
 *
 * @param action Toolbar action.
 *
 * @returns Number of signals, 0 to 3.
 */
const countGeminiSignals = (action: HTMLElement): number => {
    const referencesBadge = (action.getAttribute('aria-describedby') ?? '')
        .split(/\s+/)
        .some((id) => id.endsWith(DRIVE_AI_BADGE_ID_SUFFIX));
    const hasSparkle = action.querySelector(DRIVE_SELECTION_GEMINI_ICON_SELECTOR) !== null;
    const namesGemini = getAccessibleLabel(action).includes(GEMINI_NAME_FRAGMENT);
    return Number(referencesBadge) + Number(hasSparkle) + Number(namesGemini);
};

/**
 * Lists the toolbar actions outside the header that carry any Gemini signal,
 * displayed or not. Drive keeps the selection action mounted, disabled and
 * relabeled, while nothing is selected; the watcher follows its ancestors.
 *
 * @param root Document or element to search in.
 *
 * @returns Actions with at least one signal.
 */
export const findDriveSelectionGeminiCandidates = (root: Document | HTMLElement): HTMLElement[] => {
    return Array.from(root.querySelectorAll<HTMLElement>(DRIVE_TOOLBAR_ACTION_SELECTOR)).filter((action) => {
        return action.closest(HEADER_SELECTOR) === null && countGeminiSignals(action) > 0;
    });
};

/**
 * Finds the Gemini action of a My Drive toolbar, as the selection toolbar
 * shows it. Only the displayed actions with the most signals compete, so a
 * weaker look-alike neither replaces nor blocks a full match.
 *
 * @param root Document or element to search in.
 *
 * @returns The action itself, or null when absent, ambiguous or carrying
 * fewer than {@link DRIVE_SELECTION_GEMINI_MIN_SIGNALS} signals.
 */
export const findDriveSelectionGemini = (root: Document | HTMLElement): HTMLElement | null => {
    const displayed = keepDisplayed(findDriveSelectionGeminiCandidates(root).filter((action) => {
        return action.closest(ARIA_HIDDEN_SELECTOR) === null;
    }));
    const signals = displayed.map(countGeminiSignals);
    const strongest = Math.max(0, ...signals);
    if (strongest < DRIVE_SELECTION_GEMINI_MIN_SIGNALS) {
        return null;
    }
    return singleOrNull(displayed.filter((_, index) => signals[index] === strongest));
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

const DECORATION_TAGS: readonly string[] = ['div', 'span', 'hr'];

const DECORATION_ATTRIBUTES: readonly string[] = ['class', 'style', 'aria-hidden'];

const DECORATION_ROLES: readonly string[] = ['separator', 'presentation', 'none'];

/**
 * Checks whether an element holds text of its own, outside its children.
 *
 * @param element Element to check.
 *
 * @returns Whether a non-whitespace text node is a direct child.
 */
const hasOwnText = (element: Element): boolean => {
    return Array.from(element.childNodes).some((node) => {
        return node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '';
    });
};

/**
 * Checks whether an element is a bare box: a generic tag with no text, no
 * attribute beyond styling and decoration semantics, and only bare boxes
 * inside. Any other attribute (an id, a controller, a live region, a
 * tabindex) may make the element a mount point or a control, so it does not
 * qualify.
 *
 * @param element Element to check.
 *
 * @returns Whether the element is bare decoration.
 */
const isBareDecoration = (element: Element): boolean => {
    const bareAttributes = element.getAttributeNames().every((name) => {
        return DECORATION_ATTRIBUTES.includes(name)
            || (name === 'role' && DECORATION_ROLES.includes(element.getAttribute('role') ?? ''));
    });
    return DECORATION_TAGS.includes(element.localName)
        && bareAttributes
        && !hasOwnText(element)
        && Array.from(element.children).every(isBareDecoration);
};

/**
 * Checks whether a container holds nothing but spent content.
 *
 * @param container Container to check.
 * @param targets Elements the chip detectors hid.
 *
 * @returns Whether every child is a hidden chip, a container of hidden
 * chips only, or bare decoration, and the container has no text of its own.
 */
const holdsOnlySpent = (container: Element, targets: ReadonlySet<Element>): boolean => {
    const isSpent = (element: Element): boolean => {
        if (targets.has(element) || isBareDecoration(element)) {
            return true;
        }
        return Array.from(targets).some((target) => element.contains(target)) && holdsOnlySpent(element, targets);
    };
    return !container.matches(CLICKABLE_SELECTOR)
        && !hasOwnText(container)
        && Array.from(container.children).every(isSpent);
};

/**
 * What the hidden chips leave behind in the layout.
 */
export interface ToolbarLeftovers {
    /**
     * Elements to hide: the outermost container emptied by the hidden chips,
     * and the divider orphaned between them and the next control.
     */
    hide: HTMLElement[];

    /**
     * Containers the decision depends on. A child added to or removed from
     * one of them can change it.
     */
    watch: Element[];
}

/**
 * Climbs from the hidden chips to the outermost container they emptied.
 *
 * Up to and including the toolbar, a container qualifies while every child
 * is a hidden chip, a container of hidden chips only, or bare decoration
 * (the divider). Above the toolbar only a generic box with that single child
 * qualifies: a sibling there may be a region that has not rendered yet.
 *
 * @param toolbar Toolbar holding every hidden chip.
 * @param chipTargets Elements the chip detectors hid.
 *
 * @returns The container, or null when the chips emptied nothing, and the
 * containers examined on the way.
 */
const findEmptiedContainer = (
    toolbar: HTMLElement,
    chipTargets: readonly HTMLElement[],
): { container: HTMLElement | null; examined: Element[] } => {
    const targets = new Set<Element>(chipTargets);
    const examined: Element[] = [];
    let current = chipTargets[0] as HTMLElement;

    for (let parent = current.parentElement; parent; parent = parent.parentElement) {
        examined.push(parent);
        const insideToolbar = toolbar.contains(parent);
        const qualifies = insideToolbar
            ? holdsOnlySpent(parent, targets)
            : parent.children.length === 1
                && DECORATION_TAGS.includes(parent.localName)
                && !parent.hasAttribute('role')
                && !hasOwnText(parent);
        if (!qualifies) {
            break;
        }
        current = parent;
    }

    const emptied = !targets.has(current) && chipTargets.every((target) => current.contains(target));
    return { container: emptied ? current : null, examined };
};

/**
 * Checks whether an element comes after another one in document order and
 * is not inside it.
 *
 * @param element Element to place.
 * @param reference Element to compare with.
 *
 * @returns Whether the element follows the reference.
 */
const follows = (element: Element, reference: Element): boolean => {
    // Exactly "following": a descendant would add "contained by".
    return reference.compareDocumentPosition(element) === Node.DOCUMENT_POSITION_FOLLOWING;
};

/**
 * Checks whether an element is displayed and outside the given hidden
 * elements. The leftovers decision works from the chip targets it is given,
 * not from what is marked hidden right now.
 *
 * @param element Element to check.
 * @param hidden Elements that are or will be hidden.
 *
 * @returns Whether the element stays visible.
 */
const isShownOutside = (element: HTMLElement, hidden: readonly Element[]): boolean => {
    return !hidden.some((container) => container.contains(element)) && isDisplayed(element);
};

/**
 * Finds the single empty divider between the last hidden chip and the next
 * visible control of the same toolbar.
 *
 * @param toolbar Toolbar holding every hidden chip.
 * @param chipTargets Elements the chip detectors hid.
 * @param emptied Container the chips emptied, hidden along with them, or null.
 *
 * @returns The divider, or null when absent or ambiguous.
 */
const findOrphanedDivider = (
    toolbar: HTMLElement,
    chipTargets: readonly HTMLElement[],
    emptied: HTMLElement | null,
): HTMLElement | null => {
    const hidden = emptied ? [...chipTargets, emptied] : chipTargets;
    const lastChip = chipTargets.reduce((last, target) => (follows(target, last) ? target : last));
    // Descendants in document order.
    const ordered = Array.from(toolbar.querySelectorAll<HTMLElement>('*'));

    const nextControl = ordered.find((element) => {
        return element.matches(CLICKABLE_SELECTOR) && follows(element, lastChip) && isShownOutside(element, hidden);
    });
    if (!nextControl) {
        return null;
    }

    const between = ordered.filter((element) => {
        return follows(element, lastChip)
            && follows(nextControl, element)
            && isBareDecoration(element)
            && isShownOutside(element, hidden);
    });
    return singleOrNull(keepOutermost(between));
};

/**
 * Finds what the hidden chips leave behind: the outermost container they
 * emptied (the chip group, the prompt toolbar, its layout cell) and, where
 * the chips share a toolbar with other controls, the divider orphaned before
 * the next visible control. Nothing here depends on a class or a controller
 * id: a container is hidden only on proof that nothing else is inside.
 *
 * @param chipTargets Hidden chip elements.
 *
 * @returns Elements to hide and containers to watch; both empty when the
 * chips sit in different toolbars.
 */
export const findToolbarLeftovers = (chipTargets: readonly HTMLElement[]): ToolbarLeftovers => {
    const toolbar = chipTargets[0]?.closest<HTMLElement>(DRIVE_TOOLBAR_SELECTOR);
    if (!toolbar || chipTargets.some((target) => target.closest(DRIVE_TOOLBAR_SELECTOR) !== toolbar)) {
        return { hide: [], watch: [] };
    }

    const { container, examined } = findEmptiedContainer(toolbar, chipTargets);
    if (container?.contains(toolbar)) {
        // The divider goes with the toolbar.
        return { hide: [container], watch: examined };
    }

    const visibleChipRemains = Array.from(toolbar.querySelectorAll<HTMLElement>(DRIVE_PRIMARY_CHIP_SELECTOR))
        .some((chip) => isShownOutside(chip, chipTargets));
    const divider = visibleChipRemains ? null : findOrphanedDivider(toolbar, chipTargets, container);
    return {
        hide: [container, divider].filter((element) => element !== null),
        watch: examined,
    };
};
