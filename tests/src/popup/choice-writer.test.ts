/**
 * @file Verifies recovery ordering with delayed storage operations.
 */

import {
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { DEFAULT_SETTINGS } from '../../../src/common/settings';
import { createChoiceWriter } from '../../../src/popup/choice-writer';
import { deferred } from '../deferred';

import type { Settings } from '../../../src/common/settings';

const edit = { hideGemini: false };
const confirmed = { ...DEFAULT_SETTINGS, ...edit };

describe('createChoiceWriter', () => {
    it('leaves the current selection untouched after a successful save', async () => {
        const save = vi.fn().mockResolvedValue(undefined);
        const load = vi.fn();
        const onRecovered = vi.fn();
        const write = createChoiceWriter({ save, load, onRecovered });
        await write(edit);
        expect(save).toHaveBeenCalledWith(edit);
        expect(load).not.toHaveBeenCalled();
        expect(onRecovered).not.toHaveBeenCalled();
    });

    it('waits for an overlapping write before recovering a failed edit', async () => {
        const pending = deferred<void>();
        const save = vi.fn().mockReturnValueOnce(pending.promise).mockRejectedValueOnce(new Error('failed'));
        const load = vi.fn().mockResolvedValue(confirmed);
        const onRecovered = vi.fn();
        const write = createChoiceWriter({ save, load, onRecovered });
        const first = write(edit);
        await write({ hideUpgrade: false });
        expect(load).not.toHaveBeenCalled();
        pending.resolve();
        await first;
        expect(load).toHaveBeenCalledTimes(1);
        expect(onRecovered).toHaveBeenCalledWith(confirmed);
    });

    it('ignores an older recovery read that finishes after a later edit', async () => {
        const stale = deferred<Settings>();
        const save = vi.fn().mockRejectedValueOnce(new Error('failed')).mockResolvedValue(undefined);
        const load = vi.fn().mockReturnValueOnce(stale.promise).mockResolvedValueOnce(confirmed);
        const onRecovered = vi.fn();
        const write = createChoiceWriter({ save, load, onRecovered });
        const first = write({ hideUpgrade: false });
        await vi.waitFor(() => expect(load).toHaveBeenCalledOnce());
        await write(edit);
        stale.resolve(DEFAULT_SETTINGS);
        await first;
        expect(onRecovered).toHaveBeenCalledExactlyOnceWith(confirmed);
    });

    it('retries recovery when no saved or cached state was available', async () => {
        const save = vi.fn().mockRejectedValueOnce(new Error('failed')).mockResolvedValue(undefined);
        const load = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(confirmed);
        const onRecovered = vi.fn();
        const write = createChoiceWriter({ save, load, onRecovered });
        await write({ hideUpgrade: false });
        expect(onRecovered).not.toHaveBeenCalled();
        await write(edit);
        expect(onRecovered).toHaveBeenCalledExactlyOnceWith(confirmed);
    });
});
