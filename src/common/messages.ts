/**
 * @file Typed contracts for messages exchanged between extension contexts.
 */

import type { MESSAGE_TYPE, OPTIONAL_SITE, SITE_RESULT } from './constants';
import type { Settings } from './settings';

/**
 * Requests that a Calendar content script stop and restore the page after
 * optional host access is revoked.
 */
export interface CalendarDisableMessage {
    /**
     * Identifies the Calendar cleanup command.
     */
    type: typeof MESSAGE_TYPE.DISABLE_GOOGLE_CALENDAR;
}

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
    patch: Partial<Settings>;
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
 * Asks the background to align registration and open-tab state for a site.
 */
export interface ReconcileOptionalSiteMessage {
    /**
     * Identifies the optional-site reconciliation command.
     */
    type: typeof MESSAGE_TYPE.RECONCILE_OPTIONAL_SITE;

    /**
     * Site whose activation state should be reconciled.
     */
    site: OptionalSite;

    /**
     * Retry tab work for the site's current activation state.
     */
    retry?: boolean;
}

/**
 * Outcome of a deliberate attempt to change the YouTube preference.
 */
export type YouTubeActionResult = typeof SITE_RESULT.APPLIED
    | typeof SITE_RESULT.DECLINED
    | typeof SITE_RESULT.FAILED
    | typeof SITE_RESULT.SUPERSEDED;

/**
 * An unresolved write and the preference active when it was attempted.
 */
export interface YouTubePreferenceFailure {
    /**
     * The choice the user attempted to set.
     */
    enabled: boolean;

    /**
     * The stored preference at the time of the failed write.
     */
    previous: boolean;
}

/**
 * Distinguishes a confirmed preference failure record from an unreadable one.
 */
export type YouTubePreferenceFailureResponse = { ok: true; failure: YouTubePreferenceFailure | null } | { ok: false };

/**
 * Commands and notifications for YouTube's optional grant, preference and discovery.
 */
export type YouTubeMessage = { type: typeof MESSAGE_TYPE.REQUEST_YOUTUBE_ENABLE }
    | { type: typeof MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE; enabled: boolean; retry?: YouTubePreferenceFailure }
    | { type: typeof MESSAGE_TYPE.READ_YOUTUBE_PREFERENCE_FAILURE }
    | { type: typeof MESSAGE_TYPE.OPEN_YOUTUBE_ANNOUNCEMENT; openedAtMs: number }
    | { type: typeof MESSAGE_TYPE.FINISH_YOUTUBE_ANNOUNCEMENT }
    | { type: typeof MESSAGE_TYPE.YOUTUBE_ANNOUNCEMENT_FINISHED };

/**
 * Message payloads exchanged between this extension's trusted contexts.
 */
export type ExtensionMessage = CalendarDisableMessage
    | OptionalSiteDisableMessage
    | ReconcileOptionalSiteMessage
    | SaveSettingsMessage
    | YouTubeMessage;
