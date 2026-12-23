/**
 * @file Build-time transforms applied to static extension resources while
 * they are copied into the per-browser output directory.
 */

import {
    BROWSER_TARGETS,
    CHANNEL_ENVS,
    CHROMIUM_STRICT_MIN_VERSION,
    DEV_NAME_SUFFIX,
    FIREFOX_STRICT_MIN_VERSION,
    GECKO_ID,
    SAFARI_APP_ICON_SIZE,
    SAFARI_STRICT_MIN_VERSION,
} from '../constants';

import type { BrowserTarget, ChannelEnv } from '../constants';

const JSON_INDENT = 4;

/**
 * Options for {@link updateManifest}.
 */
interface UpdateManifestOptions {
    /**
     * Browser the manifest is produced for.
     */
    browser: BrowserTarget;

    /**
     * Extension version taken from package.json.
     */
    version: string;
}

/**
 * Background entry as emitted by the build.
 */
const BACKGROUND_FILE = 'background.js';

const CHROMIUM_FIELDS = {
    background: { service_worker: BACKGROUND_FILE },
    minimum_chrome_version: CHROMIUM_STRICT_MIN_VERSION,
};

/**
 * What each browser needs in the manifest beyond the shared part.
 */
const BROWSER_FIELDS: Record<BrowserTarget, Record<string, unknown>> = {
    [BROWSER_TARGETS.CHROME]: CHROMIUM_FIELDS,
    [BROWSER_TARGETS.EDGE]: CHROMIUM_FIELDS,
    [BROWSER_TARGETS.FIREFOX]: {
        // Firefox MV3 runs background as an event page, not a service worker.
        background: { scripts: [BACKGROUND_FILE] },
        browser_specific_settings: {
            gecko: {
                id: GECKO_ID,
                strict_min_version: FIREFOX_STRICT_MIN_VERSION,
                data_collection_permissions: {
                    required: ['none'],
                },
            },
        },
    },
    [BROWSER_TARGETS.SAFARI]: {
        // Safari accepts a service worker too. The event page is a choice, not a
        // requirement: the background then runs the same way as in Firefox.
        background: { scripts: [BACKGROUND_FILE] },
        browser_specific_settings: {
            safari: {
                strict_min_version: SAFARI_STRICT_MIN_VERSION,
            },
        },
    },
};

/**
 * Finalizes the static manifest for a concrete browser: stamps the version and
 * adds the background entry, the minimum supported version and the settings in
 * the shape of that browser. Safari also gets a large icon for its app.
 *
 * @param content Raw contents of src/manifest.json.
 * @param options Browser target and extension version.
 *
 * @returns Serialized manifest JSON.
 */
export const updateManifest = (content: Buffer | string, options: UpdateManifestOptions): string => {
    const manifest = JSON.parse(content.toString()) as Record<string, unknown>;

    manifest.version = options.version;
    Object.assign(manifest, BROWSER_FIELDS[options.browser]);

    if (options.browser === BROWSER_TARGETS.SAFARI) {
        manifest.icons = {
            ...manifest.icons as Record<string, string>,
            [SAFARI_APP_ICON_SIZE]: `assets/icons/icon-${SAFARI_APP_ICON_SIZE}.png`,
        };
    }

    return JSON.stringify(manifest, null, JSON_INDENT);
};

/**
 * Replaces entries of a message catalog with those written for one browser and
 * adds the ones only that browser uses.
 *
 * @param content Shared `_locales/<lang>/messages.json` file.
 * @param overrides Catalog of the same language with only the differing entries.
 *
 * @returns Serialized messages JSON.
 */
export const overrideMessages = (content: Buffer | string, overrides: Buffer | string): string => {
    return JSON.stringify({
        ...JSON.parse(content.toString()) as object,
        ...JSON.parse(overrides.toString()) as object,
    }, null, JSON_INDENT);
};

/**
 * Appends the dev channel suffix to the localized extension name so that a
 * dev build installed next to a store build is distinguishable.
 *
 * @param content Raw contents of a `_locales/<lang>/messages.json` file.
 * @param buildEnv Current build channel.
 *
 * @returns Serialized messages JSON.
 */
export const updateLocalesName = (content: Buffer | string, buildEnv: ChannelEnv): string => {
    const messages = JSON.parse(content.toString()) as Record<string, { message: string }>;

    if (buildEnv === CHANNEL_ENVS.DEV && messages.name?.message) {
        messages.name.message += DEV_NAME_SUFFIX;
    }

    return JSON.stringify(messages, null, JSON_INDENT);
};
