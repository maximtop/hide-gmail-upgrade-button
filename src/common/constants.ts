/**
 * @file Runtime constants shared across extension entrypoints.
 */

/**
 * Accessible labels the Upgrade button is known to carry, lowercase.
 * The detector matches the whole normalized label, never a substring, so
 * elements that merely mention "upgrade" in longer text are not touched.
 * Unknown locales simply produce no match — the extension safely does nothing.
 */
export const UPGRADE_BUTTON_LABELS: readonly string[] = [
    'upgrade',
];

/**
 * Accessible labels the Gemini button is known to carry, lowercase.
 * Matched against the whole normalized label first. "Ask Gemini" is the
 * Gmail wording; "Try Gemini" is what the Docs editor uses (verified live).
 */
export const GEMINI_BUTTON_LABELS: readonly string[] = [
    'ask gemini',
    'try gemini',
];

/**
 * Product-name fragment for the locale-independent Gemini fallback:
 * "Gemini" is a brand name and stays untranslated in localized Gmail UIs.
 */
export const GEMINI_NAME_FRAGMENT = 'gemini';

/**
 * Google Docs hostname: the subscription promo banner is hidden only there,
 * since the same banner component carries storage warnings elsewhere.
 */
export const DOCS_HOSTNAME = 'docs.google.com';

/**
 * Locale-independent marker of a Google subscription promo: its graphic is
 * served from this gstatic path (verified on the Docs Gemini offer banner).
 */
export const SUBSCRIPTION_PROMO_IMAGE_SELECTOR = 'img[src*="gstatic.com/subscriptions/"]';

/**
 * Google Drive hostname: the My Drive toolbar chips are hidden only there.
 */
export const DRIVE_HOSTNAME = 'drive.google.com';

/**
 * Path of the My Drive page, with or without the account index segment
 * (`/drive/my-drive`, `/drive/u/1/my-drive`). The toolbar chips are hidden
 * only on this route; other Drive pages reuse the same toolbar.
 */
export const MY_DRIVE_PATH_PATTERN = /^\/drive\/(?:u\/\d+\/)?my-drive\/?$/;

/**
 * Container of the My Drive chips and filters (Type, People, Modified).
 */
export const DRIVE_TOOLBAR_SELECTOR = '[role="toolbar"]';

/**
 * Layout cell around the prompt toolbar. This obfuscated class was verified on live My Drive.
 * If Drive renames it, the empty cell keeps its gap.
 */
export const DRIVE_PROMPT_CELL_SELECTOR = 'div.z39Ete';

/**
 * Prompt toolbar before the separate filter row. This obfuscated controller was verified on live My Drive.
 * If Drive renames it, the empty cell keeps its gap.
 */
export const DRIVE_PROMPT_TOOLBAR_SELECTOR = '[role="toolbar"][jscontroller="U0qJ6"]';

/**
 * Empty divider in the prompt toolbar. This obfuscated class was verified on live My Drive.
 * If Drive renames it, the empty cell keeps its gap.
 */
export const DRIVE_PROMPT_DIVIDER_SELECTOR = 'div.ubU3wd:empty:not([role]):not([tabindex])';

/**
 * Ask Gemini chip in the My Drive toolbar. Verified on live My Drive: one
 * match each in English, French, Spanish and German.
 */
export const DRIVE_GEMINI_CHIP_SELECTOR = '[role="toolbar"] [data-onramp="1459"] button[data-is-primary="true"]';

/**
 * The My Drive selection toolbar uses a role button with a Gemini badge
 * description and the sparkle icon. The description ID has a generated prefix.
 */
export const DRIVE_SELECTION_GEMINI_SELECTOR = '[role="toolbar"][jscontroller="pMM9Xc"] '
    + '[role="button"][aria-describedby$="-ai-mode-badge"]';

/**
 * Sparkle path on the selection action, independent of the Drive locale.
 */
export const DRIVE_SELECTION_GEMINI_ICON_SELECTOR = 'svg path[d^="M480-80q0-83-31.5-156T363-363"]';

/**
 * Primary chips of the My Drive toolbar; the filters are not primary.
 */
export const DRIVE_PRIMARY_CHIP_SELECTOR = '[role="toolbar"] button[data-is-primary="true"]';

/**
 * Icon path that tells the Suggest file moves chip apart from the other
 * primary chips without relying on its translated label (verified in
 * English; the chip was absent in three other locales).
 */
export const DRIVE_FILE_MOVES_ICON_SELECTOR = 'svg path[d^="M160-640v400-480 80ZM700-40"]';

/**
 * Attributes observed on Drive. The watcher checks the mutation target
 * before it runs the toolbar detectors. Class and aria-hidden changes can
 * signal a panel switch. Other attributes identify controls and toolbars.
 */
export const DRIVE_TOOLBAR_MATCHING_ATTRIBUTES: readonly string[] = [
    'role',
    'tabindex',
    'class',
    'aria-hidden',
    'aria-describedby',
    'jscontroller',
    'data-onramp',
    'data-is-primary',
    'd',
];

/**
 * Feature id used to hide the My Drive chip divider or its empty prompt cell.
 */
export const DRIVE_CHIP_DIVIDER_ID = 'drive-chip-divider';

/**
 * How often the route is polled where the Navigation API is missing: the
 * page's `history.pushState` calls are invisible to the content script's
 * isolated world otherwise.
 */
export const ROUTE_POLL_INTERVAL_MS = 500;

/**
 * How much wider than the target button an ancestor may be while still
 * counting as its layout wrapper (accounts for wrapper padding/margins).
 */
export const WRAPPER_WIDTH_TOLERANCE_PX = 16;

/**
 * URL patterns of the required Google apps — mirror the manifest
 * `content_scripts.matches` and `host_permissions`, so programmatic
 * injection never reaches beyond what the user already granted.
 * docs.google.com covers the Docs/Sheets/Slides editors and their home
 * screens.
 */
export const REQUIRED_URL_PATTERNS: readonly string[] = [
    'https://mail.google.com/*',
    'https://drive.google.com/*',
    'https://docs.google.com/*',
];

/**
 * Optional Google Calendar origin. It deliberately stays out of the static
 * content-script matches and required host permissions so adding Calendar in
 * an update never disables existing installations pending re-approval.
 */
export const CALENDAR_URL_PATTERN = 'https://calendar.google.com/*';

/**
 * Google Calendar hostname used to scope cleanup messages that may be
 * broadcast after the optional host permission has already been removed.
 */
export const CALENDAR_HOSTNAME = 'calendar.google.com';

/**
 * Stable id of the dynamically registered Google Calendar content script.
 */
export const CALENDAR_CONTENT_SCRIPT_ID = 'google-calendar';

/**
 * Runtime message sent before optional Calendar access is removed so an
 * already-running content script can restore the page immediately.
 */
export const CALENDAR_DISABLE_MESSAGE_TYPE = 'disable-google-calendar';

/**
 * Onboarding page file name, as emitted by the build.
 */
export const ONBOARDING_PAGE_FILE = 'onboarding.html';

/**
 * GitHub issue form for reporting buttons that reappeared.
 */
export const BUTTON_REPORT_FORM_URL = 'https://github.com/maximtop/hide-gmail-upgrade-button/issues/new'
    + '?template=button-came-back.yml';

/**
 * Bundled content script file name, as emitted by the build.
 */
export const CONTENT_SCRIPT_FILE = 'content-script.js';

/**
 * Pre-paint stylesheet emitted by the build and paired with the content
 * script for both required and optional hosts.
 */
export const PREHIDE_STYLESHEET_FILE = 'prehide.css';

/**
 * Marker attribute set on an element hidden by this extension.
 * Also serves as the idempotency guard for repeated hide calls.
 */
export const HIDDEN_MARKER_ATTRIBUTE = 'data-hgub-hidden';

/**
 * Attribute preserving the element's original inline `display` value so that
 * restoring returns the element to its exact pre-hide state.
 */
export const ORIGINAL_DISPLAY_ATTRIBUTE = 'data-hgub-original-display';
