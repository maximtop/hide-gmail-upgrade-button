/**
 * @file The part of `chrome` that every running content script has.
 *
 * This is a plain global rather than a `vi.stubGlobal`: observers can still fire
 * after a test has dropped its stubs, and they need to find the extension alive.
 */

Object.assign(globalThis, { chrome: { runtime: { id: 'test-extension-id' } } });
