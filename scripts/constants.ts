/**
 * @file Shared build constants: browser targets, build channels and extension identifiers.
 */

export const BROWSER_TARGETS = {
    CHROME: 'chrome',
    EDGE: 'edge',
    FIREFOX: 'firefox',
    SAFARI: 'safari',
} as const;

/**
 * Browser a bundle is produced for.
 */
export type BrowserTarget = typeof BROWSER_TARGETS[keyof typeof BROWSER_TARGETS];

export const ALL_BROWSER_TARGETS: BrowserTarget[] = Object.values(BROWSER_TARGETS);

export const CHANNEL_ENVS = {
    DEV: 'dev',
    RELEASE: 'release',
} as const;

/**
 * Build channel: `dev` produces unminified builds with a "(Dev)" name suffix,
 * `release` produces the builds that get published.
 */
export type ChannelEnv = typeof CHANNEL_ENVS[keyof typeof CHANNEL_ENVS];

export const ALL_CHANNEL_ENVS: ChannelEnv[] = Object.values(CHANNEL_ENVS);

export const FIREFOX_STRICT_MIN_VERSION = '128.0';

/**
 * Drive row actions and popup hover styles use the CSS :has() selector.
 */
export const CHROMIUM_STRICT_MIN_VERSION = '105';

/**
 * Calendar and YouTube support uses `scripting.registerContentScripts` with
 * `persistAcrossSessions`, which Safari has had since 16.4.
 */
export const SAFARI_STRICT_MIN_VERSION = '16.4';

/**
 * Icon size only Safari's package carries: Apple's packager scales the largest
 * icon up to the size of an app icon, and 128 px comes out blurry.
 */
export const SAFARI_APP_ICON_SIZE = 512;

export const DEV_NAME_SUFFIX = ' (Dev)';

/**
 * Public store listing each browser package is published to, or null while
 * there is none. The onboarding page links to the listing of the package it
 * ships in, since that is where the user installed it from (Chrome Web Store
 * packages installed in Edge still come from the Chrome build).
 */
export const STORE_LISTING_URLS: Record<BrowserTarget, string | null> = {
    [BROWSER_TARGETS.CHROME]: 'https://chromewebstore.google.com/detail/flakajdfnklpgiefoffmecgbfbckmpcb',
    [BROWSER_TARGETS.EDGE]: 'https://microsoftedge.microsoft.com/addons/detail/oifpjlhikjiifjlcihandpghdiechhik',
    [BROWSER_TARGETS.FIREFOX]: 'https://addons.mozilla.org/firefox/addon/hide-upgrade-gmail-drive-docs/',
    [BROWSER_TARGETS.SAFARI]: null,
};

/**
 * Toolbar the onboarding page draws to show how to pin the extension, or null
 * for a browser that puts the button on the toolbar itself: Safari does.
 */
export const ONBOARDING_TOOLBARS: Record<BrowserTarget, 'chromium' | 'firefox' | null> = {
    [BROWSER_TARGETS.CHROME]: 'chromium',
    [BROWSER_TARGETS.EDGE]: 'chromium',
    [BROWSER_TARGETS.FIREFOX]: 'firefox',
    [BROWSER_TARGETS.SAFARI]: null,
};

/**
 * Whether installing the extension grants its required sites. Safari grants
 * none, so its onboarding page asks for them.
 */
export const GRANTS_SITES_ON_INSTALL: Record<BrowserTarget, boolean> = {
    [BROWSER_TARGETS.CHROME]: true,
    [BROWSER_TARGETS.EDGE]: true,
    [BROWSER_TARGETS.FIREFOX]: true,
    [BROWSER_TARGETS.SAFARI]: false,
};

// The store deployment code (scripts/deploy) owns the release constants; the build keeps
// importing them from here.
export {
    GECKO_ID,
    RELEASE_ASSET_PREFIX,
    RELEASE_TAG_PATTERN,
    STORE_UPLOAD_DIRECTORY,
} from './deploy/constants';
