/**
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

import { DEFAULT_SETTINGS } from '../../../src/common/settings';
import { createHidingWatcher } from '../../../src/content-script/watcher';

import type { HidingWatcher } from '../../../src/content-script/watcher';

const WAIT_MS = 20;

const sleep = (ms: number) => {
    return new Promise((resolve) => {
        setTimeout(resolve, ms);
    });
};

const upgradeButtonHtml = (id: string) => {
    return `<button id="${id}" role="link"><span>Upgrade</span></button>`;
};

const geminiButtonHtml = (id: string) => {
    return `<button id="${id}" aria-label="Ask Gemini"></button>`;
};

describe('createHidingWatcher', () => {
    let watcher: HidingWatcher;
    let banner: HTMLElement;

    const isHidden = (id: string): boolean => {
        const el = document.getElementById(id);
        return el !== null && el.style.display === 'none';
    };

    beforeEach(() => {
        document.body.innerHTML = '<div role="banner"><button aria-label="Settings"></button></div><main></main>';
        banner = document.querySelector('[role="banner"]') as HTMLElement;
        watcher = createHidingWatcher(document, () => true);
    });

    afterEach(() => {
        watcher.stop();
        vi.unstubAllGlobals();
    });

    it('hides both feature buttons that are already present when started', () => {
        banner.insertAdjacentHTML('beforeend', upgradeButtonHtml('upgrade') + geminiButtonHtml('gemini'));

        watcher.start();

        expect(isHidden('upgrade')).toBe(true);
        expect(isHidden('gemini')).toBe(true);
    });

    it('hides buttons that appear late', async () => {
        watcher.start();

        banner.insertAdjacentHTML('beforeend', upgradeButtonHtml('upgrade') + geminiButtonHtml('gemini'));

        await vi.waitFor(() => {
            expect(isHidden('upgrade')).toBe(true);
            expect(isHidden('gemini')).toBe(true);
        });
    });

    it('hides a recreated button after the previous one was removed', async () => {
        banner.insertAdjacentHTML('beforeend', upgradeButtonHtml('first'));
        watcher.start();

        (document.getElementById('first') as HTMLElement).remove();
        banner.insertAdjacentHTML('beforeend', upgradeButtonHtml('second'));

        await vi.waitFor(() => {
            expect(isHidden('second')).toBe(true);
        });
    });

    it('re-applies hiding when the page rewrites the inline style of a hidden button', async () => {
        banner.insertAdjacentHTML('beforeend', upgradeButtonHtml('upgrade'));
        watcher.start();

        const button = document.getElementById('upgrade') as HTMLElement;
        button.style.display = '';
        (document.querySelector('main') as HTMLElement).appendChild(document.createElement('div'));

        await vi.waitFor(() => {
            expect(isHidden('upgrade')).toBe(true);
        });
    });

    it('restores a button when its feature is switched off and re-hides on switch-on', () => {
        banner.insertAdjacentHTML('beforeend', upgradeButtonHtml('upgrade') + geminiButtonHtml('gemini'));
        watcher.start();

        watcher.applySettings({ ...DEFAULT_SETTINGS, hideUpgrade: false });

        expect(isHidden('upgrade')).toBe(false);
        expect(isHidden('gemini')).toBe(true);

        watcher.applySettings(DEFAULT_SETTINGS);

        expect(isHidden('upgrade')).toBe(true);
    });

    it('adds a prehide override style for switched-off features and removes it on re-enable', () => {
        watcher.start();

        watcher.applySettings({ ...DEFAULT_SETTINGS, hideUpgrade: false });

        const override = document.querySelector('style[data-hgub-prehide-override="upgrade"]');
        expect(override).not.toBeNull();
        expect(override?.textContent).toContain('visibility: visible');
        expect(document.querySelector('style[data-hgub-prehide-override="gemini"]')).toBeNull();

        watcher.applySettings(DEFAULT_SETTINGS);

        expect(document.querySelector('style[data-hgub-prehide-override="upgrade"]')).toBeNull();
    });

    it('does not hide anything while every feature is off, even after mutations', async () => {
        watcher.applySettings({

            hideUpgrade: false,
            hideGemini: false,
            hideFileMoves: false,
            hideAskYouTube: false,
        });
        watcher.start();

        banner.insertAdjacentHTML('beforeend', upgradeButtonHtml('upgrade') + geminiButtonHtml('gemini'));
        await sleep(WAIT_MS);

        expect(isHidden('upgrade')).toBe(false);
        expect(isHidden('gemini')).toBe(false);
    });

    it('does not react to mutations after stop', async () => {
        watcher.start();
        watcher.stop();

        banner.insertAdjacentHTML('beforeend', upgradeButtonHtml('late'));
        await sleep(WAIT_MS);

        expect(isHidden('late')).toBe(false);
    });

    it('lets go of a tab that stayed open while the extension was updated', async () => {
        let alive = true;
        watcher = createHidingWatcher(document, () => alive);
        watcher.start();
        // The browser cuts the old script off from the extension but leaves it running.
        alive = false;

        banner.insertAdjacentHTML('beforeend', upgradeButtonHtml('upgrade') + geminiButtonHtml('gemini'));
        await sleep(WAIT_MS);

        expect(isHidden('upgrade')).toBe(false);
        expect(isHidden('gemini')).toBe(false);
    });

    it('keeps a button hidden that the script before it had already hidden', async () => {
        banner.insertAdjacentHTML('beforeend', upgradeButtonHtml('upgrade'));
        watcher.start();
        watcher.stop();
        watcher = createHidingWatcher(document, () => true);
        watcher.start();
        expect(isHidden('upgrade')).toBe(true);

        (document.getElementById('upgrade') as HTMLElement).style.display = 'flex';
        (document.querySelector('main') as HTMLElement).appendChild(document.createElement('div'));
        await sleep(WAIT_MS);
        expect(isHidden('upgrade')).toBe(true);

        watcher.applySettings({ ...DEFAULT_SETTINGS, hideUpgrade: false });
        expect(isHidden('upgrade')).toBe(false);
    });

    it('start is idempotent and restart after stop resumes hiding', async () => {
        watcher.start();
        watcher.start();
        watcher.stop();
        watcher.start();

        banner.insertAdjacentHTML('beforeend', upgradeButtonHtml('late'));

        await vi.waitFor(() => {
            expect(isHidden('late')).toBe(true);
        });
    });

    it('collapses a staged cell mounted with only a hidden duplicate, before the visible button arrives', async () => {
        watcher.start();

        // Drive mounts the header cell with a hidden duplicate first...
        banner.insertAdjacentHTML(
            'beforeend',
            '<div id="cell"><button role="link" aria-label="Upgrade" style="display: none;"></button></div>',
        );
        await vi.waitFor(() => {
            expect(isHidden('cell')).toBe(true);
        });

        // ...and mounts the visible button into the already collapsed cell.
        const cell = document.getElementById('cell') as HTMLElement;
        cell.insertAdjacentHTML('beforeend', upgradeButtonHtml('late'));
        await sleep(WAIT_MS);

        expect(isHidden('cell')).toBe(true);
        expect(document.querySelectorAll('[data-hgub-hidden]').length).toBe(1);
    });

    it('reaches a stable state without observer feedback loops', async () => {
        banner.insertAdjacentHTML('beforeend', upgradeButtonHtml('upgrade') + geminiButtonHtml('gemini'));
        watcher.start();
        await sleep(WAIT_MS);

        const snapshot = document.body.innerHTML;
        await sleep(WAIT_MS);

        expect(document.body.innerHTML).toBe(snapshot);
    });
});
