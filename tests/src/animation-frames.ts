/**
 * @file Animation frames that a test paints by hand.
 */

import { vi } from 'vitest';

/**
 * Replaces `requestAnimationFrame`, so that nothing is painted on its own.
 *
 * @returns Handles for painting a frame and for seeing whether one was requested.
 */
export const holdAnimationFrames = () => {
    let requested: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => requested.push(callback));

    return {
        isRequested: (): boolean => {
            return requested.length > 0;
        },
        paint: (): void => {
            const callbacks = requested;
            requested = [];
            callbacks.forEach((callback) => callback(0));
        },
    };
};
