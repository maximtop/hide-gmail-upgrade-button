/**
 * @file YouTube document activation and teardown through the content script.
 *
 * @vitest-environment happy-dom
 */

import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { MESSAGE_TYPE } from '../../../src/common/constants';
import { YOUTUBE_PREHIDE_CSS } from '../../../src/youtube/prehide';

const SEARCH_PATH = 'M19 0a5 5 0 01-5 5 5 5 0 015 5 5 5 0 015-5 5 5 0 01-5-5Zm-8 2a9 9 0'
    + ' 105.641 16.013c.044.07.094.135.152.194l3.5 3.5a1 1 0 001.414-1.414l-3.5-3.5a1.001'
    + ' 1.001 0 00-.194-.152A8.96 8.96 0 0019.945 12H17.93a7 7 0 11-5.99-7.938l1.675-1.676A9 9 0 0011 2Z';
const EXTENSION_ID = 'test-extension';
const CLEANUP_MESSAGE = { type: MESSAGE_TYPE.DISABLE_OPTIONAL_SITE, site: 'youtube' };

type RuntimeMessageListener = (message: unknown, sender: chrome.runtime.MessageSender) => void;

const addListener = vi.fn<(listener: RuntimeMessageListener) => void>();
const removeListener = vi.fn<(listener: RuntimeMessageListener) => void>();
const listeners = new Set<RuntimeMessageListener>();

const dispatchMessage = (message: unknown, id = EXTENSION_ID): void => {
    listeners.forEach((listener) => listener(message, { id }));
};

describe('YouTube content script lifecycle', () => {
    let cell: HTMLElement;

    beforeEach(() => {
        vi.resetModules();
        vi.stubGlobal('location', { hostname: 'www.youtube.com' });
        addListener.mockReset().mockImplementation((listener) => {
            listeners.add(listener);
        });
        removeListener.mockReset().mockImplementation((listener) => {
            listeners.delete(listener);
        });
        vi.stubGlobal('chrome', {
            runtime: {
                id: EXTENSION_ID,
                onMessage: { addListener, removeListener },
            },
        });
        const packaged = document.createElement('style');
        packaged.textContent = YOUTUBE_PREHIDE_CSS;
        document.head.append(packaged);
        document.body.innerHTML = `
            <ytd-masthead id="masthead" role="banner"><div id="container"><div id="center">
                <yt-searchbox role="search"><div class="ytSearchboxComponentInputWrapper">
                    <div class="ytSearchboxComponentInputContainer"><div class="ytSearchboxComponentInputBox">
                        <form><input></form>
                        <div id="ask" client-ve-type="307188" style="display:inline-flex;color:red">
                            <button-view-model><button aria-label="YouTube fragen">
                                <svg viewBox="0 0 24 24"><path d="${SEARCH_PATH}"></path></svg>
                            </button></button-view-model>
                        </div>
                        <button-view-model><button>Search</button></button-view-model>
                    </div></div>
                </div></yt-searchbox>
            </div></div></ytd-masthead>
        `;
        cell = document.getElementById('ask')!;
    });

    afterEach(() => {
        dispatchMessage(CLEANUP_MESSAGE);
        listeners.clear();
        document.head.replaceChildren();
        document.body.replaceChildren();
        vi.unstubAllGlobals();
    });

    it('restores native styles and accepts one clean reinjection after disable', async () => {
        const nativeStylesheet = new CSSStyleSheet();
        nativeStylesheet.replaceSync('#ask { font-weight: bold; }');
        document.adoptedStyleSheets = [nativeStylesheet];
        const stylesBefore = cell.getAttribute('style');
        await import('../../../src/youtube');

        expect(getComputedStyle(cell).display).toBe('none');
        expect(cell.getAttribute('style')).toBe(stylesBefore);

        vi.resetModules();
        await import('../../../src/youtube');
        expect(addListener).toHaveBeenCalledTimes(1);
        expect(getComputedStyle(cell).display).toBe('none');

        cell.style.display = 'grid';
        dispatchMessage(CLEANUP_MESSAGE);
        expect(getComputedStyle(cell).display).toBe('grid');
        expect(getComputedStyle(cell).fontWeight).toBe('bold');
        expect(cell.style.color).toBe('red');
        expect(document.adoptedStyleSheets).toEqual([nativeStylesheet]);
        expect(removeListener).toHaveBeenCalledExactlyOnceWith(addListener.mock.calls[0]?.[0]);

        vi.resetModules();
        await import('../../../src/youtube');
        expect(addListener).toHaveBeenCalledTimes(2);
        expect(getComputedStyle(cell).display).toBe('none');
        dispatchMessage(CLEANUP_MESSAGE);
        expect(getComputedStyle(cell).display).toBe('grid');
        document.adoptedStyleSheets = [];
    });

    it('ignores cleanup from another extension or for another optional site', async () => {
        await import('../../../src/youtube');
        dispatchMessage(CLEANUP_MESSAGE, 'another-extension');
        dispatchMessage({ ...CLEANUP_MESSAGE, site: 'calendar' });
        dispatchMessage(null);

        expect(getComputedStyle(cell).display).toBe('none');
        expect(listeners.size).toBe(1);
        expect(removeListener).not.toHaveBeenCalled();
    });

    it('does not start for other hostnames', async () => {
        vi.stubGlobal('location', { hostname: 'music.youtube.com' });
        await import('../../../src/youtube');

        expect(getComputedStyle(cell).display).toBe('inline-flex');
        expect(addListener).not.toHaveBeenCalled();

        vi.stubGlobal('location', { hostname: 'www.youtube.com' });
        vi.resetModules();
        await import('../../../src/youtube');
        expect(getComputedStyle(cell).display).toBe('none');
    });

    it('leaves a queued pass inert after stop', async () => {
        await import('../../../src/youtube');
        expect(getComputedStyle(cell).display).toBe('none');
        const replacement = cell.cloneNode(true) as HTMLElement;
        cell.replaceWith(replacement);
        document.dispatchEvent(new Event('yt-navigate-finish'));

        dispatchMessage(CLEANUP_MESSAGE);
        await new Promise((resolve) => {
            setTimeout(resolve, 0);
        });
        expect(getComputedStyle(replacement).display).toBe('inline-flex');

        replacement.style.display = 'flex';
        document.dispatchEvent(new Event('yt-navigate-finish'));
        await new Promise((resolve) => {
            setTimeout(resolve, 0);
        });
        expect(getComputedStyle(replacement).display).toBe('flex');
    });
});
