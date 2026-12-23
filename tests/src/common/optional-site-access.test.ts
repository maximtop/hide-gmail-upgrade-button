/**
 * @file Optional site permission requests, confirmation and notifications.
 */

import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    createCalendarAccess,
    readOptionalSiteAccess,
    readOptionalSiteFailure,
    requestOptionalSiteAccess,
    subscribeToOptionalSiteAccess,
} from '../../../src/common/optional-site-access';
import { deferred } from '../deferred';

import type { SiteViewState } from '../../../src/common/site-switch';

const calendar = { origins: ['https://calendar.google.com/*'] };
const youtube = { origins: ['https://www.youtube.com/*'] };
const contains = vi.fn();
const request = vi.fn();
const remove = vi.fn();
const onAdded = { addListener: vi.fn(), removeListener: vi.fn() };
const onRemoved = { addListener: vi.fn(), removeListener: vi.fn() };
const get = vi.fn();

describe('optional-site access', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        contains.mockResolvedValue(false);
        get.mockResolvedValue({});
        vi.stubGlobal('chrome', {
            permissions: {
                contains,
                request,
                remove,
                onAdded,
                onRemoved,
            },
            storage: { local: { get } },
        });
    });

    it('reads each exact origin independently', async () => {
        contains.mockResolvedValueOnce(true).mockResolvedValueOnce(false);

        await expect(readOptionalSiteAccess('calendar')).resolves.toBe(true);
        await expect(readOptionalSiteAccess('youtube')).resolves.toBe(false);
        expect(contains.mock.calls).toEqual([[calendar], [youtube]]);
    });

    it('requests before yielding and confirms an accepted request', async () => {
        request.mockResolvedValue(true);
        contains.mockResolvedValue(true);

        const result = requestOptionalSiteAccess('youtube');

        expect(request).toHaveBeenCalledExactlyOnceWith(youtube);
        expect(contains).not.toHaveBeenCalled();
        await expect(result).resolves.toBe('granted');
        expect(contains).toHaveBeenCalledExactlyOnceWith(youtube);
    });

    it('reports a decline even if access is granted separately before confirmation', async () => {
        request.mockResolvedValue(false);
        contains.mockResolvedValue(true);

        await expect(requestOptionalSiteAccess('youtube')).resolves.toBe('declined');
        expect(contains).toHaveBeenCalledExactlyOnceWith(youtube);
    });

    it('re-reads after a request error and distinguishes confirmed access from failure', async () => {
        request.mockRejectedValue(new Error('request error'));
        contains.mockResolvedValueOnce(true).mockResolvedValueOnce(false).mockRejectedValueOnce('read error');

        await expect(requestOptionalSiteAccess('youtube')).resolves.toBe('granted');
        await expect(requestOptionalSiteAccess('youtube')).resolves.toBe('failed');
        await expect(requestOptionalSiteAccess('youtube')).resolves.toBe('failed');
        expect(contains).toHaveBeenCalledTimes(3);
    });

    it('reports failure when an accepted request is not confirmed', async () => {
        request.mockResolvedValue(true);

        await expect(requestOptionalSiteAccess('youtube')).resolves.toBe('failed');
    });

    it('notifies only for the subscribed origin', () => {
        const onChange = vi.fn();
        subscribeToOptionalSiteAccess('youtube', onChange);
        const added = onAdded.addListener.mock.calls[0]?.[0];
        const removed = onRemoved.addListener.mock.calls[0]?.[0];

        added(calendar);
        removed({});
        expect(onChange).not.toHaveBeenCalled();
        added(youtube);
        removed(youtube);
        expect(onChange).toHaveBeenCalledTimes(2);
    });

    it('reports the local failure flag for the requested site only', async () => {
        get.mockResolvedValue({ 'optionalSiteFailure:youtube': true });

        await expect(readOptionalSiteFailure('calendar')).resolves.toBe(false);
        await expect(readOptionalSiteFailure('youtube')).resolves.toBe(true);
        expect(get.mock.calls).toEqual([['optionalSiteFailure:calendar'], ['optionalSiteFailure:youtube']]);
    });

    describe('Calendar in a view', () => {
        const OFF: SiteViewState = {
            enabled: false,
            hasAccess: false,
            pending: false,
            feedback: null,
        };
        const ON: SiteViewState = { ...OFF, enabled: true, hasAccess: true };
        const ASKING: SiteViewState = { ...OFF, pending: true };
        const render = vi.fn();

        const open = async () => {
            const view = createCalendarAccess(render);
            await view.ready;
            return view;
        };

        it('is ready once the grant is known and follows changes made elsewhere', async () => {
            await open();
            expect(render.mock.calls).toEqual([[OFF]]);
            expect(contains).toHaveBeenCalledExactlyOnceWith(calendar);

            contains.mockResolvedValue(true);
            onAdded.addListener.mock.calls[0]?.[0](youtube);
            onAdded.addListener.mock.calls[0]?.[0](calendar);
            await vi.waitFor(() => expect(render).toHaveBeenLastCalledWith(ON));
            expect(contains).toHaveBeenCalledTimes(2);

            contains.mockResolvedValue(false);
            onRemoved.addListener.mock.calls[0]?.[0](calendar);
            await vi.waitFor(() => expect(render).toHaveBeenLastCalledWith(OFF));
        });

        it('shows nothing while the grant cannot be read', async () => {
            contains.mockRejectedValue(new Error('read failed'));

            await open();

            expect(render).not.toHaveBeenCalled();
        });

        it('asks within the gesture, stays off while the browser asks and then turns on', async () => {
            const { change } = await open();
            const prompt = deferred<boolean>();
            request.mockReturnValue(prompt.promise);

            const enable = change(true);
            expect(request).toHaveBeenCalledExactlyOnceWith(calendar);
            expect(render).toHaveBeenLastCalledWith(ASKING);

            contains.mockResolvedValue(true);
            prompt.resolve(true);
            await enable;
            expect(render).toHaveBeenLastCalledWith(ON);
        });

        it('reports a refusal until the next press or a grant made elsewhere', async () => {
            const { change } = await open();
            const declined = { ...OFF, feedback: 'access_declined' };
            request.mockResolvedValue(false);

            await change(true);
            expect(render).toHaveBeenLastCalledWith(declined);

            const again = change(true);
            expect(render).toHaveBeenLastCalledWith(ASKING);
            await again;
            expect(render).toHaveBeenLastCalledWith(declined);

            contains.mockResolvedValue(true);
            onAdded.addListener.mock.calls[0]?.[0](calendar);
            await vi.waitFor(() => expect(render).toHaveBeenLastCalledWith(ON));
        });

        it('turns off at once and gives the access back to the browser', async () => {
            contains.mockResolvedValueOnce(true);
            const { change } = await open();

            const disable = change(false);
            expect(remove).toHaveBeenCalledExactlyOnceWith(calendar);
            expect(render).toHaveBeenLastCalledWith(ASKING);
            await disable;
            expect(render).toHaveBeenLastCalledWith(OFF);
        });

        it.each([
            { operation: request, enabled: true, after: ON },
            { operation: remove, enabled: false, after: OFF },
        ])('believes the grant, not the error, when a change to $enabled is reported as failed', async ({
            operation,
            enabled,
            after,
        }) => {
            contains.mockResolvedValueOnce(!enabled).mockResolvedValue(enabled);
            const { change } = await open();
            operation.mockRejectedValue(new Error('reported after the change'));

            await change(enabled);

            expect(render).toHaveBeenLastCalledWith(after);
        });

        it.each([
            { enabled: true, after: { ...OFF, feedback: 'access_declined' } },
            { enabled: false, after: ON },
        ])('keeps the previous grant when a change to $enabled cannot be confirmed', async ({ enabled, after }) => {
            contains.mockResolvedValueOnce(!enabled).mockRejectedValue(new Error('read failed'));
            const { change } = await open();

            await change(enabled);

            expect(render).toHaveBeenLastCalledWith(after);
        });

        it('ignores reads that a press has overtaken', async () => {
            const slow = deferred<boolean>();
            contains.mockReturnValueOnce(slow.promise).mockResolvedValue(true);
            const { ready, change } = createCalendarAccess(render);
            const prompt = deferred<boolean>();
            request.mockReturnValue(prompt.promise);

            const enable = change(true);
            onAdded.addListener.mock.calls[0]?.[0](calendar);
            expect(contains).toHaveBeenCalledOnce();
            prompt.resolve(true);
            await enable;
            slow.resolve(false);
            await ready;

            expect(render.mock.calls).toEqual([[ASKING], [ON]]);
        });
    });
});
