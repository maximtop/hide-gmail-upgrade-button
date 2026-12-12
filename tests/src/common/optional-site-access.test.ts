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

    it('changes Calendar access synchronously and confirms permission after an operation error', async () => {
        const render = vi.fn();
        const calendarAccess = createCalendarAccess(render);
        request.mockRejectedValue(new Error('request error'));
        contains.mockResolvedValueOnce(true).mockResolvedValueOnce(false);

        const enable = calendarAccess.change(true);
        expect(request).toHaveBeenCalledExactlyOnceWith(calendar);
        await expect(enable).resolves.toBe(true);
        expect(render).toHaveBeenLastCalledWith(true);

        const disable = calendarAccess.change(false);
        expect(remove).toHaveBeenCalledExactlyOnceWith(calendar);
        await expect(disable).resolves.toBe(false);
        expect(render).toHaveBeenLastCalledWith(false);
        expect(contains.mock.calls).toEqual([[calendar], [calendar]]);
    });

    it('restores the previous Calendar choice if a gesture cannot be confirmed', async () => {
        const render = vi.fn();
        const calendarAccess = createCalendarAccess(render);
        contains.mockRejectedValueOnce(new Error('read failed'));

        await expect(calendarAccess.change(false)).resolves.toBeUndefined();
        expect(render).toHaveBeenCalledExactlyOnceWith(true);
    });

    it('ignores a stale initial read and a Calendar event while a gesture is pending', async () => {
        const render = vi.fn();
        const calendarAccess = createCalendarAccess(render);
        let resolveRead!: (value: boolean) => void;
        contains.mockReturnValueOnce(new Promise<boolean>((resolve) => {
            resolveRead = resolve;
        })).mockResolvedValueOnce(true);
        const initial = calendarAccess.refresh();
        const enable = calendarAccess.change(true);
        onAdded.addListener.mock.calls[0]?.[0](calendar);
        await enable;
        resolveRead(false);
        await initial;

        expect(render).toHaveBeenCalledExactlyOnceWith(true);
        expect(contains).toHaveBeenCalledTimes(2);
    });

    it('notifies only for the subscribed origin and unregisters both listeners', () => {
        const onChange = vi.fn();
        const unsubscribe = subscribeToOptionalSiteAccess('youtube', onChange);
        const added = onAdded.addListener.mock.calls[0]?.[0];
        const removed = onRemoved.addListener.mock.calls[0]?.[0];

        added(calendar);
        removed({});
        expect(onChange).not.toHaveBeenCalled();
        added(youtube);
        removed(youtube);
        expect(onChange).toHaveBeenCalledTimes(2);

        unsubscribe();
        expect(onAdded.removeListener).toHaveBeenCalledWith(added);
        expect(onRemoved.removeListener).toHaveBeenCalledWith(removed);
    });

    it('reports the local failure flag for the requested site only', async () => {
        get.mockResolvedValue({ 'optionalSiteFailure:youtube': true });

        await expect(readOptionalSiteFailure('calendar')).resolves.toBe(false);
        await expect(readOptionalSiteFailure('youtube')).resolves.toBe(true);
        expect(get.mock.calls).toEqual([['optionalSiteFailure:calendar'], ['optionalSiteFailure:youtube']]);
    });
});
