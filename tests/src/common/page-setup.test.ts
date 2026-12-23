/**
 * @file Localization and the first animated frame of an extension page.
 *
 * @vitest-environment happy-dom
 */

import {
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import messages from '../../../src/_locales/en/messages.json';
import { enableTransitions, localizePage } from '../../../src/common/page-setup';
import { holdAnimationFrames } from '../animation-frames';
import { installFakeExtension } from '../fake-extension';
import { renderPage } from '../render-page';

describe('localizePage', () => {
    it('takes the texts, names, tooltips, language and direction from the served catalog', () => {
        installFakeExtension({
            locale_code: 'he',
            locale_dir: 'rtl',
            heading: 'כותרת',
            name: 'שם',
            hint: 'רמז',
        });
        document.body.innerHTML = '<h1 data-i18n="heading"></h1>'
            + '<label data-i18n-title="hint"><input data-i18n-aria-label="name"></label>';

        localizePage();

        expect(document.documentElement.lang).toBe('he');
        expect(document.documentElement.dir).toBe('rtl');
        expect(document.querySelector('h1')?.textContent).toBe('כותרת');
        expect(document.querySelector('input')?.getAttribute('aria-label')).toBe('שם');
        expect(document.querySelector('label')?.title).toBe('רמז');
    });

    it.each(['popup', 'onboarding'] as const)('leaves no text of the %s page without a translation', (entry) => {
        const missing = vi.fn<(key: string) => void>();
        installFakeExtension(new Proxy({}, {
            get: (_texts, key: string) => {
                if (!(key in messages)) {
                    missing(key);
                }
                return messages[key as keyof typeof messages]?.message;
            },
        }));
        renderPage(entry);

        localizePage();

        expect(missing).not.toHaveBeenCalled();
        expect(document.querySelector('h1')?.textContent).toContain('Hide Upgrade Button');
    });
});

describe('enableTransitions', () => {
    it('waits until the initial state has been on screen for one frame', () => {
        document.body.className = '';
        const { paint } = holdAnimationFrames();

        enableTransitions();
        expect(document.body.classList.contains('interactive')).toBe(false);

        paint();
        expect(document.body.classList.contains('interactive')).toBe(false);

        paint();
        expect(document.body.classList.contains('interactive')).toBe(true);
    });
});
