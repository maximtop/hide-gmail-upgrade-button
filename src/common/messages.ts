/**
 * @file Typed contracts for messages exchanged between extension contexts.
 */

import type { CALENDAR_DISABLE_MESSAGE_TYPE } from './constants';
import type { Settings } from './settings';

/**
 * Requests that a Calendar content script stop and restore the page after
 * optional host access is revoked.
 */
export interface CalendarDisableMessage {
    /**
     * Identifies the Calendar cleanup command.
     */
    type: typeof CALENDAR_DISABLE_MESSAGE_TYPE;
}

/**
 * Requests a settings update through the background worker.
 */
export interface SaveSettingsMessage {
    /**
     * Identifies the settings write command.
     */
    type: 'save-settings';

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
export type OptionalSite = 'calendar' | 'youtube';

/**
 * Requests that the current optional site stop observing and restore native controls.
 */
export interface OptionalSiteDisableMessage {
    /**
     * Identifies the optional-site cleanup command.
     */
    type: 'disable-optional-site';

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
    type: 'reconcile-optional-site';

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
export type YouTubeActionResult = 'applied' | 'declined' | 'failed' | 'superseded';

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
export type YouTubeMessage = | { type: 'request-youtube-enable' }
    | { type: 'save-youtube-preference'; enabled: boolean; retry?: YouTubePreferenceFailure }
    | { type: 'read-youtube-preference-failure' }
    | { type: 'open-youtube-announcement'; openedAtMs: number }
    | { type: 'finish-youtube-announcement' }
    | { type: 'youtube-announcement-finished' };

/**
 * Message payloads exchanged between this extension's trusted contexts.
 */
export type ExtensionMessage = | CalendarDisableMessage
    | OptionalSiteDisableMessage
    | ReconcileOptionalSiteMessage
    | SaveSettingsMessage
    | YouTubeMessage;
