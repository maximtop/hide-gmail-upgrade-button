/**
 * @file Host permissions and content-script assets for optional integrations.
 */

import {
    CALENDAR_CONTENT_SCRIPT_ID,
    CALENDAR_HOSTNAME,
    CALENDAR_URL_PATTERN,
    CONTENT_SCRIPT_FILE,
    OPTIONAL_SITE,
    PREHIDE_STYLESHEET_FILE,
    YOUTUBE_CONTENT_SCRIPT_FILE,
    YOUTUBE_HOSTNAME,
    YOUTUBE_PREHIDE_STYLESHEET_FILE,
    YOUTUBE_URL_PATTERN,
} from './constants';

import type { OptionalSite } from './messages';
import type { Settings } from './settings';

/**
 * Assets and activation conditions of an optional integration.
 */
interface OptionalSiteDefinition {
    /**
     * Host checked by the content script.
     */
    host: string;

    /**
     * Exact host permission and tab match pattern.
     */
    origin: string;

    /**
     * Persistent dynamic content-script registration ID.
     */
    id: string;

    /**
     * Site-specific script file emitted by the build.
     */
    scriptFile: string;

    /**
     * Site-specific stylesheet emitted by the build.
     */
    stylesheetFile: string;

    /**
     * Preference required in addition to the browser grant, when applicable.
     */
    settingKey?: keyof Settings;
}

/**
 * The permission gates and distinct script registrations for each optional site.
 */
export const OPTIONAL_SITES: Readonly<Record<OptionalSite, OptionalSiteDefinition>> = {
    [OPTIONAL_SITE.CALENDAR]: {
        host: CALENDAR_HOSTNAME,
        origin: CALENDAR_URL_PATTERN,
        id: CALENDAR_CONTENT_SCRIPT_ID,
        scriptFile: CONTENT_SCRIPT_FILE,
        stylesheetFile: PREHIDE_STYLESHEET_FILE,
    },
    [OPTIONAL_SITE.YOUTUBE]: {
        host: YOUTUBE_HOSTNAME,
        origin: YOUTUBE_URL_PATTERN,
        id: 'youtube-ask',
        scriptFile: YOUTUBE_CONTENT_SCRIPT_FILE,
        stylesheetFile: YOUTUBE_PREHIDE_STYLESHEET_FILE,
        settingKey: 'hideAskYouTube',
    },
};

/**
 * Local storage entries for unresolved registration or open-tab work.
 */
export const OPTIONAL_SITE_FAILURE_KEYS: Readonly<Record<OptionalSite, string>> = {
    [OPTIONAL_SITE.CALENDAR]: 'optionalSiteFailure:calendar',
    [OPTIONAL_SITE.YOUTUBE]: 'optionalSiteFailure:youtube',
};
