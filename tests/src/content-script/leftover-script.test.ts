/**
 * @file Tests for a Drive tab that stayed open while version 0.7.0 was
 * updated. Chrome leaves the old script running there, and it has no check that
 * would stop it. Firefox removes the script but not what it did to the page.
 *
 * @vitest-environment happy-dom
 */

import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    onTestFinished,
    vi,
} from 'vitest';

import { DEFAULT_SETTINGS } from '../../../src/common/settings';
import { createHidingWatcher } from '../../../src/content-script/watcher';

import { sleep, stubDrivePage } from './drive-page';
import { renderLiveMyDrive } from './my-drive-fixture';

import type { HidingWatcher } from '../../../src/content-script/watcher';

/**
 * Two scripts that keep undoing each other never let a timer run, so the old
 * one gives up here. Otherwise the test would hang instead of failing.
 */
const MAX_ANSWERS = 20;

const GEMINI = { id: 'gemini-wrap', featureId: 'gemini-drive-toolbar' };

const FILE_MOVES = { id: 'moves-wrap', featureId: 'drive-file-moves' };

const byId = (id: string): HTMLElement => {
    return document.getElementById(id) as HTMLElement;
};

const isShown = (id: string): boolean => {
    return getComputedStyle(byId(id)).display !== 'none';
};

/**
 * Hides an element the way 0.7.0 does.
 *
 * @param element Element to hide.
 * @param featureId Feature the element is hidden for.
 */
const hideLikeOldScript = (element: HTMLElement, featureId: string): void => {
    element.setAttribute('data-hgub-original-display', '');
    element.setAttribute('data-hgub-hidden', featureId);
    element.style.setProperty('display', 'none');
};

/**
 * Stands in for the script of 0.7.0. It no longer hears about settings, so
 * it keeps hiding one chip. Like the real one, it answers a change made by anyone
 * else: it restores every marked element, hides its own chip again and puts
 * its own rules back.
 *
 * @param chip Chip that was chosen before the update.
 * @param chip.id Element id.
 * @param chip.featureId Feature the chip is hidden for.
 * @param rules Rules of its stylesheet.
 *
 * @returns Function that tells how many times it has answered.
 */
const startOldScript = ({ id, featureId }: typeof GEMINI, rules: string): (() => number) => {
    const chip = byId(id);
    const sheet = document.createElement('style');
    sheet.setAttribute('data-hgub-context', 'hideGemini');
    let answers = 0;

    const apply = (): void => {
        document.querySelectorAll<HTMLElement>('[data-hgub-hidden]').forEach((element) => {
            element.style.removeProperty('display');
            element.removeAttribute('data-hgub-hidden');
        });
        hideLikeOldScript(chip, featureId);
        if (sheet.textContent !== rules) {
            sheet.textContent = rules;
        }
        if (!sheet.isConnected) {
            document.head.append(sheet);
        }
    };

    const observer = new MutationObserver((records) => {
        if (records.every(({ target }) => target === chip)) {
            return;
        }
        answers += 1;
        apply();
        observer.takeRecords();
        if (answers === MAX_ANSWERS) {
            observer.disconnect();
        }
    });
    apply();
    observer.observe(document, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['style'],
    });
    onTestFinished(() => {
        observer.disconnect();
    });
    return () => answers;
};

describe('a Drive tab left open since 0.7.0', () => {
    let watcher: HidingWatcher;

    /**
     * Runs the new script in the open tab, as the background does right
     * after the update.
     */
    const update = (): void => {
        watcher = createHidingWatcher(document, () => true);
        watcher.start();
    };

    beforeEach(() => {
        stubDrivePage();
        renderLiveMyDrive({ name: 'live' });
        byId('files').insertAdjacentHTML(
            'beforeend',
            '<div role="row"><button id="catch-up" aria-label="Catch me up"></button></div>',
        );
    });

    afterEach(() => {
        watcher.stop();
        document.head.replaceChildren();
        document.body.replaceChildren();
        vi.unstubAllGlobals();
    });

    it.each([
        { old: GEMINI, chosen: FILE_MOVES, settings: { ...DEFAULT_SETTINGS, hideGemini: false } },
        { old: FILE_MOVES, chosen: GEMINI, settings: { ...DEFAULT_SETTINGS, hideFileMoves: false } },
    ])('survives when the old script hides $old.id and the popup now hides $chosen.id', async ({ old, settings }) => {
        const answers = startOldScript(old, '');
        update();
        await sleep();
        watcher.applySettings(settings);
        await sleep();

        expect(answers()).toBeGreaterThan(0);
        expect(answers()).toBeLessThan(MAX_ANSWERS);
        // The old script has the last word until the tab is reloaded.
        expect(isShown(old.id)).toBe(false);
    });

    it('survives when the new version has other rules than the old one', async () => {
        const answers = startOldScript(GEMINI, '.rule-of-the-old-version { display: none; }');
        update();
        await sleep();

        expect(answers()).toBeGreaterThan(0);
        expect(answers()).toBeLessThan(MAX_ANSWERS);
        expect(isShown('catch-up')).toBe(false);
    });

    it('brings back what the old script hid once that script is gone', () => {
        hideLikeOldScript(byId(GEMINI.id), GEMINI.featureId);
        document.head.innerHTML = '<style data-hgub-context="hideGemini">#catch-up { display: none; }</style>';
        update();
        expect(isShown(GEMINI.id)).toBe(false);
        expect(isShown('catch-up')).toBe(false);

        watcher.applySettings({ ...DEFAULT_SETTINGS, hideGemini: false });

        expect(isShown(GEMINI.id)).toBe(true);
        expect(isShown('catch-up')).toBe(true);
    });
});
