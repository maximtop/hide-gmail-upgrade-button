/**
 * @file The YouTube switch of an extension view: the grant, the saved choice, refusals and failures.
 */

import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { MESSAGE_TYPE } from '../../../src/common/constants';
import { createYouTubeViewState } from '../../../src/common/youtube-view-state';
import { deferred } from '../deferred';
import { installFakeExtension } from '../fake-extension';

import type { SiteViewState } from '../../../src/common/site-switch';

const PREFERENCE_FAILURE = 'youtubePreferenceFailure';

const SITE_FAILURE = 'optionalSiteFailure:youtube';

const ON: SiteViewState = {
    enabled: true,
    hasAccess: true,
    pending: false,
    feedback: null,
};
const OFF: SiteViewState = { ...ON, enabled: false };
const NO_ACCESS: SiteViewState = { ...OFF, hasAccess: false };

let extension: ReturnType<typeof installFakeExtension>;
const render = vi.fn<(state: SiteViewState) => void>();

const open = async () => {
    const view = createYouTubeViewState(render);
    await view.ready;
    return view;
};

const expectState = async (state: SiteViewState): Promise<void> => {
    await vi.waitFor(() => expect(render).toHaveBeenLastCalledWith(state));
};

beforeEach(() => {
    render.mockReset();
    extension = installFakeExtension();
});

describe('opening a view', () => {
    it('shows hiding as on only with both the saved choice and the grant', async () => {
        await open();
        expect(render.mock.calls).toEqual([[NO_ACCESS]]);

        extension.setAccess('youtube', true);
        await expectState(ON);

        extension.saveSettings({ hideAskYouTube: false });
        await expectState(OFF);
    });

    it.each(['first', 'newer'])('is ready with the newer of two reads, even if the %s is slower', async (slower) => {
        const slow = deferred<void>();
        for (const [read, hasAccess] of Object.entries({ first: false, newer: true })) {
            extension.contains.mockImplementationOnce(async () => {
                await (read === slower && slow.promise);
                return hasAccess;
            });
        }
        const onReady = vi.fn();
        const ready = createYouTubeViewState(render).ready.then(onReady);
        extension.setAccess('youtube', true);
        await new Promise((resolve) => {
            setTimeout(resolve, 0);
        });
        expect(onReady).not.toHaveBeenCalled();

        slow.resolve();
        await ready;

        expect(render.mock.calls).toEqual([[ON]]);
    });

    it.each([
        { unreadable: 'grant', hasAccess: undefined },
        { unreadable: 'saved choice', hasAccess: true },
    ])('stays off with an error while the $unreadable is unreadable; a press only reads again', async ({
        hasAccess,
    }) => {
        extension.setAccess('youtube', true);
        const read = hasAccess ? extension.readStorage : extension.contains;
        read.mockRejectedValueOnce(new Error('unavailable'));
        const { change } = await open();
        expect(render.mock.calls).toEqual([[{ ...OFF, hasAccess, feedback: 'youtube_access_failed' }]]);

        await change(true);

        expect(render).toHaveBeenLastCalledWith(ON);
        expect(extension.answer).not.toHaveBeenCalled();
        expect(extension.worker.mock.calls.map(([{ type }]) => type))
            .toEqual([MESSAGE_TYPE.READ_YOUTUBE_PREFERENCE_FAILURE, MESSAGE_TYPE.READ_YOUTUBE_PREFERENCE_FAILURE]);
    });
});

describe('pressing the switch without access', () => {
    it('asks within the gesture, stays off while the browser asks and then turns on', async () => {
        const { change } = await open();
        const prompt = deferred<boolean>();
        extension.answer.mockReturnValue(prompt.promise);

        const enable = change(true);
        expect(extension.answer).toHaveBeenCalledExactlyOnceWith('youtube');
        expect(render).toHaveBeenLastCalledWith({ ...NO_ACCESS, pending: true });

        await change(true);
        expect(extension.answer).toHaveBeenCalledOnce();

        prompt.resolve(true);
        await enable;
        expect(render).toHaveBeenLastCalledWith(ON);
    });

    it('reports a refusal until the next press or a grant made elsewhere', async () => {
        const { change } = await open();
        const declined: SiteViewState = { ...NO_ACCESS, feedback: 'access_declined' };
        extension.answer.mockResolvedValue(false);

        await change(true);
        expect(render).toHaveBeenLastCalledWith(declined);

        const again = change(true);
        expect(render).toHaveBeenLastCalledWith({ ...NO_ACCESS, pending: true });
        await again;
        expect(render).toHaveBeenLastCalledWith(declined);

        extension.setAccess('youtube', true);
        await expectState(ON);
    });

    it('reports a request that could not be confirmed', async () => {
        const { change } = await open();
        extension.worker.mockRejectedValueOnce(new Error('worker stopped'));

        await change(true);

        expect(render).toHaveBeenLastCalledWith({ ...NO_ACCESS, feedback: 'youtube_access_failed' });
    });
});

describe('pressing the switch with access', () => {
    beforeEach(() => {
        extension.setAccess('youtube', true);
    });

    it('moves at once and saves without asking', async () => {
        const { change } = await open();
        const saved = deferred<string>();
        extension.worker.mockReturnValueOnce(saved.promise);

        const disable = change(false);
        expect(render).toHaveBeenLastCalledWith({ ...OFF, pending: true });
        extension.saveSettings({ hideAskYouTube: false });
        saved.resolve('applied');
        await disable;

        expect(render).toHaveBeenLastCalledWith(OFF);
        expect(extension.answer).not.toHaveBeenCalled();
    });

    it('returns to the saved choice when the change is not saved, and the next press repeats it', async () => {
        const { change } = await open();
        extension.worker.mockImplementationOnce(async () => {
            extension.store({ [PREFERENCE_FAILURE]: { enabled: false } });
            return 'failed';
        });

        await change(false);
        expect(render).toHaveBeenLastCalledWith({ ...ON, feedback: 'youtube_access_failed' });

        extension.worker.mockImplementationOnce(async () => {
            extension.store({ [PREFERENCE_FAILURE]: null });
            extension.saveSettings({ hideAskYouTube: false });
            return 'applied';
        });
        const again = change(false);
        expect(render).toHaveBeenLastCalledWith({ ...OFF, pending: true });
        await again;
        expect(render).toHaveBeenLastCalledWith(OFF);
    });

    it('drops the failure of a press once the choice is made in another view', async () => {
        const { change } = await open();
        extension.worker.mockRejectedValueOnce(new Error('worker stopped'));
        await change(false);
        expect(render).toHaveBeenLastCalledWith({ ...ON, feedback: 'youtube_access_failed' });

        extension.saveSettings({ hideAskYouTube: false });

        await expectState(OFF);
    });
});

describe('failures left by an earlier view', () => {
    beforeEach(() => {
        extension.setAccess('youtube', true);
    });

    it.each([
        { failed: false, saved: true, feedback: 'youtube_access_failed' as const },
        { failed: true, saved: false, feedback: 'youtube_access_failed' as const },
        // The write failed, but it would have changed nothing.
        { failed: true, saved: true, feedback: null },
    ])('after a failed change to $failed with $saved saved: $feedback, and nothing without access', async ({
        failed,
        saved,
        feedback,
    }) => {
        extension.saveSettings({ hideAskYouTube: saved });
        extension.store({ [PREFERENCE_FAILURE]: { enabled: failed } });

        await open();
        expect(render).toHaveBeenLastCalledWith({ ...ON, enabled: saved, feedback });

        extension.setAccess('youtube', false);
        await expectState(NO_ACCESS);
    });

    it.each([true, false])('with open tabs left behind by a change to %s, a press repeats it', async (enabled) => {
        extension.saveSettings({ hideAskYouTube: enabled });
        extension.store({ [SITE_FAILURE]: true });
        const { change } = await open();
        // The switch stands where the tabs are, so the same press is possible again.
        expect(render).toHaveBeenLastCalledWith({ ...ON, enabled: !enabled, feedback: 'youtube_access_failed' });

        extension.worker.mockImplementationOnce(async () => {
            extension.store({ [SITE_FAILURE]: false });
            return 'applied';
        });
        await change(enabled);

        expect(extension.worker).toHaveBeenCalledWith({ type: MESSAGE_TYPE.SAVE_YOUTUBE_PREFERENCE, enabled });
        expect(render).toHaveBeenLastCalledWith(enabled ? ON : OFF);
    });

    it.each([
        { record: PREFERENCE_FAILURE, failure: { enabled: false }, enabled: true },
        { record: SITE_FAILURE, failure: true, enabled: false },
    ])('come and go with $record while a view is open', async ({ record, failure, enabled }) => {
        await open();

        extension.store({ [record]: failure });
        await expectState({ ...ON, enabled, feedback: 'youtube_access_failed' });

        extension.store({ [record]: null });
        await expectState(ON);
    });

    it('show the saved choice when both a change and the work in open tabs have failed', async () => {
        extension.store({ [PREFERENCE_FAILURE]: { enabled: false }, [SITE_FAILURE]: true });

        await open();

        expect(render).toHaveBeenLastCalledWith({ ...ON, feedback: 'youtube_access_failed' });
    });

    it('does not report unfinished work in tabs the extension can no longer reach', async () => {
        extension.store({ [SITE_FAILURE]: true });
        extension.setAccess('youtube', false);

        await open();

        expect(render).toHaveBeenLastCalledWith(NO_ACCESS);
    });

    it('keeps working, and keeps a known failure, when the record cannot be read', async () => {
        extension.worker.mockResolvedValueOnce({ ok: false });
        await open();
        expect(render).toHaveBeenLastCalledWith(ON);

        const failed: SiteViewState = { ...ON, feedback: 'youtube_access_failed' };
        extension.store({ [PREFERENCE_FAILURE]: { enabled: false } });
        await expectState(failed);
        render.mockClear();
        extension.worker.mockResolvedValueOnce({ ok: false });
        extension.setAccess('youtube', true);
        await vi.waitFor(() => expect(render).toHaveBeenCalled());
        expect(render).toHaveBeenLastCalledWith(failed);
    });
});
