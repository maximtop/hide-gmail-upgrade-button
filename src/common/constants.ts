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
 * Google Drive hostname: the toolbar controls are hidden only there.
 */
export const DRIVE_HOSTNAME = 'drive.google.com';

/**
 * My Drive and individual folders share the prompt chips before the filters.
 */
export const DRIVE_FILES_PATH_PATTERN = /^\/drive\/(?:u\/\d+\/)?(?:my-drive|folders\/[^/]+)\/?$/;

/**
 * Every section of Drive, such as Home, My Drive, Recent, Shared with me and the search results.
 */
export const DRIVE_SECTION_PATH_PREFIX = '/drive/';

/**
 * Drive views by the toolbars they can show: My Drive and folders, and every other section.
 */
export const DRIVE_ROUTE = {
    FILES: 'files',
    OTHER: 'other',
} as const;

/**
 * Drive marks its prompt chips and the main action of the file card as primary buttons.
 */
const DRIVE_PRIMARY_BUTTON_SELECTOR = 'button[data-is-primary="true"]';

/**
 * The clock with a sparkle distinguishes Catch up from ordinary file actions.
 */
const CATCH_UP_ICON_SELECTOR = 'path[d^="M480-480Zm0-400"][d*="M219-39q-6"]';

/**
 * Catch up can appear in multiple rows as well as the selection toolbar.
 */
const DRIVE_ACTION_SELECTOR = ':is([role="toolbar"], [role="row"]) :is(button, [role="button"])';

/**
 * Matches both English labels and the locale-independent Catch up icon.
 */
export const DRIVE_CATCH_UP_SELECTOR = [
    `${DRIVE_ACTION_SELECTOR}[aria-label="Catch me up"]`,
    `${DRIVE_ACTION_SELECTOR}[aria-label="Catch up"]`,
    `${DRIVE_ACTION_SELECTOR}:has(${CATCH_UP_ICON_SELECTOR})`,
].join(', ');

/**
 * Ask Gemini in the menus of Drive files and folders, by the id Drive gives the action in its own
 * usage log. The id is the same for files, folders and selections in every Drive section. Neither
 * the sparkle nor `data-key` would do: other actions draw a sparkle, and the key depends on the menu.
 */
const DRIVE_MENU_GEMINI_ITEM_SELECTOR = '[role="menuitem"][jslog^="258207;"]';

/**
 * Matches that item and, when it is alone between two separators, the second of them. In a group
 * with Suggest file moves or Create an audio overview both separators stay.
 */
export const DRIVE_MENU_GEMINI_SELECTOR = [
    `[role="menu"] > ${DRIVE_MENU_GEMINI_ITEM_SELECTOR}`,
    `[role="menu"] > [role="separator"] + ${DRIVE_MENU_GEMINI_ITEM_SELECTOR} + [role="separator"]`,
].join(', ');

/**
 * Ask Gemini in the card that opens over the icon of a Drive file or folder. The button itself has
 * no log id, so three signs identify it: the log id of the card, the number Drive gives the action
 * inside the card, and the primary style. The number belongs to the wrapper, which collapses
 * with the button. The row around it stays: with its padding, the card is exactly as tall as the
 * one Drive shows for files without this action.
 */
export const DRIVE_CARD_GEMINI_SELECTOR = '[role="dialog"][jslog^="374885;"] '
    + `[data-action="14"]:has(${DRIVE_PRIMARY_BUTTON_SELECTOR})`;

/**
 * Gemini in the menu bar. Docs and Sheets share this ID in every UI language.
 */
export const DOCS_GEMINI_MENU_SELECTOR = '#docs-menubar > #docs-gemini-menu[role="menuitem"]';

/**
 * Sheets uses a generated element ID but keeps the action name across menu
 * openings. Fill columns with Gemini shares the class and icon, not the name.
 */
export const SHEETS_ANALYZE_SELECTOR = '[role="menu"] > .ai-standard-menu-item[role="menuitem"][name="w1074"]';

/**
 * Document editor prefix, including account-specific paths.
 */
export const DOCUMENT_PATH_PREFIX = '/document/';

/**
 * Spreadsheet editor prefix, including account-specific paths.
 */
export const SPREADSHEET_PATH_PREFIX = '/spreadsheets/';

/**
 * Drive toolbar containing prompts and filters or selection actions.
 */
export const DRIVE_TOOLBAR_SELECTOR = '[role="toolbar"]';

/**
 * Ask Gemini chip in the My Drive and folder toolbars. Verified on live My Drive: one
 * match each in English, French, Spanish and German.
 */
export const DRIVE_GEMINI_CHIP_SELECTOR = `${DRIVE_TOOLBAR_SELECTOR} `
    + `[data-onramp="1459"] ${DRIVE_PRIMARY_BUTTON_SELECTOR}`;

/**
 * Actions of a Drive toolbar that are not native buttons: the selection
 * toolbar draws Share, Download and its Gemini action this way. Native
 * `<button>` chips do not match.
 */
export const DRIVE_TOOLBAR_ACTION_SELECTOR = `${DRIVE_TOOLBAR_SELECTOR} [role="button"]`;

/**
 * Ending of the id a Gemini action refers to in `aria-describedby`. The id
 * has a generated prefix, and the attribute is an id list.
 */
export const DRIVE_AI_BADGE_ID_SUFFIX = '-ai-mode-badge';

/**
 * How many of the three Gemini signals (badge reference, sparkle icon, brand
 * name in the label) a toolbar action needs to be hidden.
 */
export const DRIVE_SELECTION_GEMINI_MIN_SIGNALS = 2;

/**
 * Sparkle path on the selection action, independent of the Drive locale.
 */
export const DRIVE_SELECTION_GEMINI_ICON_SELECTOR = 'svg path[d^="M480-80q0-83-31.5-156T363-363"]';

/**
 * Primary chips of My Drive and folder toolbars; the filters are not primary.
 */
export const DRIVE_PRIMARY_CHIP_SELECTOR = `${DRIVE_TOOLBAR_SELECTOR} ${DRIVE_PRIMARY_BUTTON_SELECTOR}`;

/**
 * Icon path that tells the Suggest file moves chip apart from the other
 * primary chips without relying on its translated label (verified in
 * English; the chip was absent in three other locales).
 */
export const DRIVE_FILE_MOVES_ICON_SELECTOR = 'svg path[d^="M160-640v400-480 80ZM700-40"]';

/**
 * Attributes that show or hide a Drive panel or control: a change on a
 * candidate or one of its ancestors can reveal a chip.
 */
export const DRIVE_VISIBILITY_ATTRIBUTES: readonly string[] = ['class', 'style', 'hidden', 'aria-hidden'];

/**
 * Attributes observed on Drive. The watcher checks the mutation target
 * before it runs the toolbar detectors. Visibility attributes can signal a
 * panel switch. Other attributes identify controls and toolbars.
 */
export const DRIVE_TOOLBAR_MATCHING_ATTRIBUTES: readonly string[] = [
    'role',
    ...DRIVE_VISIBILITY_ATTRIBUTES,
    'aria-describedby',
    'aria-label',
    'data-onramp',
    'data-is-primary',
    'd',
];

/**
 * Feature id used to hide what the hidden Drive chips leave behind: their
 * emptied containers and the divider.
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
 * Site identifiers shared by permission checks, registrations and cleanup messages.
 */
export const OPTIONAL_SITE = {
    CALENDAR: 'calendar',
    YOUTUBE: 'youtube',
} as const;

/**
 * Outcomes of optional host requests and the preference changes they enable.
 */
export const SITE_RESULT = {
    GRANTED: 'granted',
    DECLINED: 'declined',
    FAILED: 'failed',
    APPLIED: 'applied',
} as const;

/**
 * Message identifiers shared by extension views, the worker and content scripts.
 */
export const MESSAGE_TYPE = {
    SAVE_SETTINGS: 'save-settings',
    DISABLE_OPTIONAL_SITE: 'disable-optional-site',
    REQUEST_YOUTUBE_ENABLE: 'request-youtube-enable',
    SAVE_YOUTUBE_PREFERENCE: 'save-youtube-preference',
    READ_YOUTUBE_PREFERENCE_FAILURE: 'read-youtube-preference-failure',
    FINISH_YOUTUBE_ANNOUNCEMENT: 'finish-youtube-announcement',
} as const;

/**
 * Popup page file name, as emitted by the build.
 */
export const POPUP_PAGE_FILE = 'popup.html';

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
 *
 * Keep this name, {@link ORIGINAL_DISPLAY_ATTRIBUTE} and `CONTEXT_ATTRIBUTE` in `watcher.ts`.
 * After an update the new script finds by them what the previous one did to the page, and in
 * Chrome the scripts of 0.5.0 to 0.7.0 keep running in open tabs. With other names Drive tabs
 * freeze, because the two scripts undo each other forever, or old rules stay in the page.
 */
export const HIDDEN_MARKER_ATTRIBUTE = 'data-hgub-hidden';

/**
 * Attribute preserving the element's original inline `display` value so that
 * restoring returns the element to its exact pre-hide state.
 * Keep the name, see {@link HIDDEN_MARKER_ATTRIBUTE}.
 */
export const ORIGINAL_DISPLAY_ATTRIBUTE = 'data-hgub-original-display';

/**
 * Desktop YouTube hostname eligible for the optional script.
 */
export const YOUTUBE_HOSTNAME = 'www.youtube.com';

/**
 * Optional desktop YouTube origin declared in the manifest.
 */
export const YOUTUBE_URL_PATTERN = 'https://www.youtube.com/*';

/**
 * Persistent registration ID for the optional desktop YouTube script.
 */
export const YOUTUBE_CONTENT_SCRIPT_ID = 'youtube-ask';

/**
 * Bundled optional YouTube content script.
 */
export const YOUTUBE_CONTENT_SCRIPT_FILE = 'youtube-content-script.js';

/**
 * Generated prehide stylesheet used by the optional YouTube content script.
 */
export const YOUTUBE_PREHIDE_STYLESHEET_FILE = 'youtube-prehide.css';

/**
 * Whether the toolbar icon still announces YouTube hiding with its NEW badge.
 */
export const YOUTUBE_ANNOUNCEMENT_STATE = {
    PENDING: 'pending',
    FINISHED: 'finished',
} as const;

/**
 * Local storage entry of that marker. Versions before 0.8 could also leave a timestamp there.
 */
export const YOUTUBE_ANNOUNCEMENT_STORAGE_KEY = 'youtubeAnnouncement';

/**
 * Local storage entry for an unresolved attempt to set the YouTube preference.
 */
export const YOUTUBE_PREFERENCE_FAILURE_STORAGE_KEY = 'youtubePreferenceFailure';
