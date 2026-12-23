/**
 * @file Shared harness for tests that run the hiding watcher on a stubbed
 * Google Drive page: timing helpers, the location and Navigation API stubs
 * and the strong `WeakRef` stand-in the observers need.
 */

import { vi } from 'vitest';

/**
 * How long a test waits for observer callbacks and the checks they queue.
 */
export const WAIT_MS = 20;

/**
 * Waits for the given time.
 *
 * @param ms Milliseconds to wait.
 *
 * @returns Promise resolved after the wait.
 */
export const sleep = (ms: number = WAIT_MS): Promise<void> => {
    return new Promise((resolve) => {
        setTimeout(resolve, ms);
    });
};

/**
 * happy-dom keeps each MutationObserver listener behind a WeakRef, so a
 * garbage collection in the middle of a test silences the observer. A strong
 * stand-in keeps the listener alive.
 */
export class StrongRef<T> {
    readonly #value: T;

    constructor(value: T) {
        this.#value = value;
    }

    deref(): T {
        return this.#value;
    }
}

/**
 * Handle of the stubbed Drive page.
 */
export interface DrivePage {
    /**
     * Stubbed `window.location`; tests may change its fields.
     */
    location: { hostname: string; pathname: string };

    /**
     * Stubbed `window.navigation`.
     */
    navigation: EventTarget;

    /**
     * Moves the page to another route the way Drive does: history only, no
     * DOM change.
     *
     * @param pathname New path.
     */
    navigate(pathname: string): void;
}

/**
 * Stubs the globals a Drive page test needs. Undo with
 * `vi.unstubAllGlobals()`.
 *
 * @param pathname Initial path.
 *
 * @returns The stubbed page.
 */
export const stubDrivePage = (pathname = '/drive/u/0/my-drive'): DrivePage => {
    const location = { hostname: 'drive.google.com', pathname };
    const navigation = new EventTarget();
    vi.stubGlobal('location', location);
    vi.stubGlobal('navigation', navigation);
    vi.stubGlobal('WeakRef', StrongRef);
    return {
        location,
        navigation,
        navigate: (next: string): void => {
            location.pathname = next;
            navigation.dispatchEvent(new Event('currententrychange'));
        },
    };
};
