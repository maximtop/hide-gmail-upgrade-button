/**
 * @file Reconciles popup choices after rejected writes without overwriting newer edits.
 */

import type { SaveSettingsMessage } from '../common/messages';
import type { Settings } from '../common/settings';

/**
 * Persistence and rendering callbacks for one popup instance.
 */
interface ChoiceWriterOptions {
    /**
     * Sends a patch to the background writer and updates the display cache.
     */
    save: (patch: SaveSettingsMessage['patch']) => Promise<void>;

    /**
     * Reads saved choices with a local cache fallback.
     */
    load: () => Promise<Settings | null>;

    /**
     * Applies a recovered snapshot to the view and cache.
     */
    onRecovered: (settings: Settings) => void;
}

/**
 * Waits for outstanding writes before reading back rejected choices. A later
 * gesture supersedes that read and retries recovery after its own write.
 *
 * @param options Persistence and recovery callbacks.
 *
 * @returns A writer for individual or grouped choices.
 */
export const createChoiceWriter = (options: ChoiceWriterOptions) => {
    const { save, load, onRecovered } = options;
    let pendingWrites = 0;
    let revision = 0;
    let needsRefresh = false;

    return async (patch: SaveSettingsMessage['patch']): Promise<void> => {
        revision += 1;
        pendingWrites += 1;
        try {
            await save(patch);
        } catch (error) {
            console.debug('Could not save popup choices:', error);
            needsRefresh = true;
        } finally {
            pendingWrites -= 1;
        }
        if (pendingWrites === 0 && needsRefresh) {
            const beforeRead = revision;
            const saved = await load();
            if (saved && beforeRead === revision) {
                needsRefresh = false;
                onRecovered(saved);
            }
        }
    };
};
