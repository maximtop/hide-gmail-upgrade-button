/**
 * @file Typed contracts for messages exchanged between extension contexts.
 */

import type { MESSAGE_TYPE, OPTIONAL_SITE, SITE_RESULT } from './constants';
import type { Settings } from './settings';

/**
 * Requests a settings update through the background worker.
 */
export interface SaveSettingsMessage {
    /**
     * Identifies the settings write command.
     */
    type: typeof MESSAGE_TYPE.SAVE_SETTINGS;

    /**
     * Preferences to update.
     */
    patch: Partial<Omit<Settings, 'hideAskYouTube'>>;
}

/**
 * Confirms an operation without an additional payload.
 */
export interface OkResponse {
    /**
     * Whether the requested operation succeeded.
     */
    ok: boolean;
}

/**
 * Confirms a settings write and returns the saved preferences on success.
 */
export type SaveSettingsResponse = { ok: true; settings: Settings } | { ok: false };

/**
 * Host integrations managed through optional extension access.
 */
export type OptionalSite = typeof OPTIONAL_SITE[keyof typeof OPTIONAL_SITE];

/**
 * Requests that the current optional site stop observing and restore native controls.
 */
export interface OptionalSiteDisableMessage {
    /**
     * Identifies the optional-site cleanup command.
     */
    type: typeof MESSAGE_TYPE.DISABLE_OPTIONAL_SITE;

    /**
     * The site that must restore its native controls.
     */
    site: OptionalSite;
}

/**
 * Outcome of a deliberate attempt to change the YouTube preference.
 */
export type YouTubeActionResult = typeof SITE_RESULT.APPLIED
    | typeof SITE_RESULT.DECLINED
    | typeof SITE_RESULT.FAILED;

/**
 * A YouTube choice that could not be saved.
 */
export interface YouTubePreferenceFailure {
    /**
     * The choice the user attempted to set.
     */
    enabled: boolean;
}

/**
 * Distinguishes a confirmed preference failure record from an unreadable one.
 */
export type YouTubePreferenceFailureResponse = { ok: true; failure: YouTubePreferenceFailure | null } | { ok: false };

/**
 * Commands for YouTube's optional grant, preference and discovery.
 */
export type YouTubeMessage = { type: typeof MESSAGE_TYPE.REQUEST_YOUTUBE_ENABLE }
    | { type: typeof MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE; enabled: boolean }
    | { type: typeof MESSAGE_TYPE.READ_YOUTUBE_PREFERENCE_FAILURE }
    | { type: typeof MESSAGE_TYPE.FINISH_YOUTUBE_ANNOUNCEMENT };

/**
 * Message payloads exchanged between this extension's trusted contexts.
 */
export type ExtensionMessage = OptionalSiteDisableMessage | SaveSettingsMessage | YouTubeMessage;
