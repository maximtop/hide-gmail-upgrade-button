/**
 * @file Controllable storage and permission responses for popup tests.
 */

/**
 * Creates a promise that a test can resolve after observing pending state.
 *
 * @returns Pending promise and its resolver.
 */
export const deferred = <T>(): { promise: Promise<T>; resolve: (value: T) => void } => {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>((complete) => {
        resolve = complete;
    });
    return { promise, resolve };
};
