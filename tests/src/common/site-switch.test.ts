/**
 * @file The switch of an optional site: pending and busy states, tooltip and status line.
 *
 * @vitest-environment happy-dom
 */

import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { connectSiteSwitch, ignorePressesWhileBusy, setBusy } from '../../../src/common/site-switch';
import { installFakeExtension } from '../fake-extension';

import type { SiteViewState } from '../../../src/common/site-switch';

const OFF: SiteViewState = {
    enabled: false,
    hasAccess: false,
    pending: false,
    feedback: null,
};

let input: HTMLInputElement;
let label: HTMLLabelElement;
let status: HTMLElement;

beforeEach(() => {
    installFakeExtension({ hint: 'The browser will ask.', access_declined: 'Access not granted.' });
    document.body.innerHTML = '<label>Site <input type="checkbox" data-pending disabled></label><p role="status"></p>';
    input = document.querySelector('input') as HTMLInputElement;
    label = document.querySelector('label') as HTMLLabelElement;
    status = document.querySelector('p') as HTMLElement;
});

describe('a busy switch', () => {
    beforeEach(() => {
        input.disabled = false;
        ignorePressesWhileBusy(input);
    });

    it('keeps its position and reports no change until it is free again', () => {
        const onChange = vi.fn();
        input.addEventListener('change', onChange);

        setBusy(input, true);
        input.click();
        expect(input.getAttribute('aria-disabled')).toBe('true');
        expect(input.checked).toBe(false);
        expect(onChange).not.toHaveBeenCalled();

        setBusy(input, false);
        input.click();
        expect(input.hasAttribute('aria-disabled')).toBe(false);
        expect(input.checked).toBe(true);
        expect(onChange).toHaveBeenCalledOnce();
    });

    it('keeps the focus', () => {
        input.focus();
        setBusy(input, true);
        expect(document.activeElement).toBe(input);
    });
});

describe('connectSiteSwitch', () => {
    const change = vi.fn().mockResolvedValue(undefined);
    const onState = vi.fn();
    let render: (state: SiteViewState) => void;

    beforeEach(() => {
        change.mockClear();
        onState.mockClear();
        connectSiteSwitch({
            input,
            status,
            hinted: [label],
            hintKey: 'hint',
        }, (renderState) => {
            render = renderState;
            return { ready: Promise.resolve(), change };
        }, onState);
    });

    it('stays pending until the first state is known and then follows every state', () => {
        expect(input.disabled).toBe(true);
        expect(input.hasAttribute('data-pending')).toBe(true);
        expect(onState).not.toHaveBeenCalled();

        const on = { ...OFF, enabled: true, hasAccess: true };
        render(on);
        expect(input.disabled).toBe(false);
        expect(input.hasAttribute('data-pending')).toBe(false);
        expect(input.checked).toBe(true);
        expect(onState).toHaveBeenLastCalledWith(on);

        render(OFF);
        expect(input.checked).toBe(false);
        expect(onState).toHaveBeenLastCalledWith(OFF);
    });

    it('passes a press on within the gesture and ignores presses while the site is busy', () => {
        render(OFF);
        input.click();
        expect(change).toHaveBeenCalledExactlyOnceWith(true);

        render({ ...OFF, pending: true });
        input.click();
        expect(change).toHaveBeenCalledOnce();
    });

    it('explains the access request only until access is granted', () => {
        render(OFF);
        expect(label.title).toBe('The browser will ask.');

        render({ ...OFF, hasAccess: true });
        expect(label.hasAttribute('title')).toBe(false);

        render({ ...OFF, hasAccess: undefined });
        expect(label.title).toBe('The browser will ask.');
    });

    it('reports a refusal once and takes the line away afterwards', () => {
        render(OFF);
        expect(status.textContent).toBe('');

        const declined: SiteViewState = { ...OFF, feedback: 'access_declined' };
        render(declined);
        const announced = status.firstChild;
        expect(status.textContent).toBe('Access not granted.');

        // The same text node: a screen reader does not repeat it.
        render(declined);
        expect(status.firstChild).toBe(announced);

        render(OFF);
        expect(status.textContent).toBe('');
    });
});
