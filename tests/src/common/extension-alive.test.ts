import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { isExtensionAlive } from '../../../src/common/extension-alive';

describe('isExtensionAlive', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it.each([
        { state: 'a running extension', chrome: { runtime: { id: 'test-extension-id' } }, alive: true },
        { state: 'a script cut off from its extension', chrome: { runtime: {} }, alive: false },
        { state: 'a script without the runtime API', chrome: {}, alive: false },
    ])('tells $state', ({ chrome, alive }) => {
        vi.stubGlobal('chrome', chrome);

        expect(isExtensionAlive()).toBe(alive);
    });
});
