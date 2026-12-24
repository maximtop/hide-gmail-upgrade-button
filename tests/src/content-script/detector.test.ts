/**
 * @vitest-environment happy-dom
 */

import {
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    findDriveFileMovesChip,
    findDriveGeminiChip,
    findDriveSelectionGemini,
    findDriveSelectionGeminiCandidates,
    findGeminiButton,
    findHideTarget,
    findToolbarLeftovers,
    findToolbarHideTarget,
    findUpgradeButton,
} from '../../../src/content-script/detector';
import { hideElement } from '../../../src/content-script/visibility';

import { FILE_MOVES_ICON, SPARKLE_ICON } from './my-drive-fixture';

/**
 * Minimal anonymized fixture of the Gmail chrome: a banner with regular
 * controls and page body content. Gmail markup is intentionally not copied —
 * only the semantics the detector relies on are reproduced.
 *
 * @param bannerExtraHtml Extra markup injected into the banner.
 * @param bodyExtraHtml Extra markup injected outside the banner.
 */
const renderPage = (bannerExtraHtml: string, bodyExtraHtml = ''): void => {
    document.body.innerHTML = `
        <div role="banner">
            <button aria-label="Search"></button>
            <button aria-label="Settings"></button>
            ${bannerExtraHtml}
        </div>
        <main>
            <span>Upgrade your plan today — read more</span>
            <a href="#">Upgrade</a>
            ${bodyExtraHtml}
        </main>
    `;
};

describe('findUpgradeButton', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
    });

    it('finds a single link labeled Upgrade inside the banner', () => {
        renderPage('<a id="target" href="https://example.test/upgrade"><span>Upgrade</span></a>');

        expect(findUpgradeButton(document)?.id).toBe('target');
    });

    it('finds a button via aria-label regardless of case and extra whitespace', () => {
        renderPage('<button id="target" aria-label="  UPGRADE "></button>');

        expect(findUpgradeButton(document)?.id).toBe('target');
    });

    it('treats a link wrapping an inner role=button as one candidate and returns the outermost', () => {
        renderPage('<a id="outer" href="#"><span role="button">Upgrade</span></a>');

        expect(findUpgradeButton(document)?.id).toBe('outer');
    });

    it('returns null when the button is absent', () => {
        renderPage('');

        expect(findUpgradeButton(document)).toBeNull();
    });

    it('returns null when several unrelated candidates match (ambiguity is a safe no-op)', () => {
        renderPage('<a href="#">Upgrade</a><button>Upgrade</button>');

        expect(findUpgradeButton(document)).toBeNull();
    });

    it('ignores matches outside the banner, e.g. email content mentioning Upgrade', () => {
        renderPage('', '<button id="in-body">Upgrade</button>');

        expect(findUpgradeButton(document)).toBeNull();
    });

    it('ignores banner elements that only mention upgrade within longer text', () => {
        renderPage('<a href="#">Upgrade your storage now</a>');

        expect(findUpgradeButton(document)).toBeNull();
    });

    it('ignores non-clickable banner elements labeled Upgrade', () => {
        renderPage('<span>Upgrade</span>');

        expect(findUpgradeButton(document)).toBeNull();
    });

    it('ignores hidden responsive duplicates, like the real Drive/Docs markup', () => {
        renderPage(`
            <button id="visible" role="link">Upgrade</button>
            <button role="link" aria-label="Upgrade" style="display: none;"></button>
        `);

        expect(findUpgradeButton(document)?.id).toBe('visible');
    });

    it('ignores candidates inside a display-none wrapper', () => {
        renderPage(`
            <button id="visible" role="link">Upgrade</button>
            <div style="display: none;"><button role="link">Upgrade</button></div>
        `);

        expect(findUpgradeButton(document)?.id).toBe('visible');
    });

    it('matches a hidden duplicate when no visible button mounted yet (pre-mount phase)', () => {
        renderPage(
            '<div id="cell"><button id="dup" role="link" aria-label="Upgrade" style="display: none;"></button></div>',
        );

        expect(findUpgradeButton(document)?.id).toBe('dup');
    });

    it('does not re-detect elements inside a wrapper the extension already hid', () => {
        renderPage(`
            <div data-hgub-hidden="upgrade" style="display: none;">
                <button role="link" aria-label="Upgrade"></button>
            </div>
        `);

        expect(findUpgradeButton(document)).toBeNull();
    });

    it('finds a button[role=link] with an unknown localized label (structural fallback)', () => {
        renderPage('<button id="target" role="link"><span>Улучшить</span></button>');

        expect(findUpgradeButton(document)?.id).toBe('target');
    });

    it('prefers the labeled match when both a labeled element and a button[role=link] exist', () => {
        renderPage('<button id="labeled">Upgrade</button><button id="structural" role="link">Премиум</button>');

        expect(findUpgradeButton(document)?.id).toBe('labeled');
    });

    it('returns null when several button[role=link] candidates exist without a label match', () => {
        renderPage('<button role="link">Улучшить</button><button role="link">Премиум</button>');

        expect(findUpgradeButton(document)).toBeNull();
    });

    it('ignores button[role=link] outside the banner', () => {
        renderPage('', '<button id="in-body" role="link">Читать далее</button>');

        expect(findUpgradeButton(document)).toBeNull();
    });

    it('matches the real Gmail markup shape: nested spans inside button[role=link]', () => {
        renderPage(`
            <button id="target" role="link" data-tooltip-enabled="true" aria-describedby="tt">
                <span><span>Upgrade</span></span>
            </button>
        `);

        expect(findUpgradeButton(document)?.id).toBe('target');
    });
});

describe('findGeminiButton', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
    });

    it('finds the button by its exact aria-label', () => {
        renderPage('<button id="target" aria-label="Ask Gemini"></button>');

        expect(findGeminiButton(document)?.id).toBe('target');
    });

    it('finds a localized button via the untranslated product-name fragment', () => {
        renderPage('<button id="target" aria-label="Спросить Gemini"></button>');

        expect(findGeminiButton(document)?.id).toBe('target');
    });

    it('finds the Docs editor variant labeled Try Gemini', () => {
        renderPage('<button id="target" aria-label="Try Gemini"></button>');

        expect(findGeminiButton(document)?.id).toBe('target');
    });

    it('returns null when the button is absent', () => {
        renderPage('');

        expect(findGeminiButton(document)).toBeNull();
    });

    it('returns null when several candidates mention gemini without an exact label match', () => {
        renderPage('<button aria-label="Gemini settings"></button><button aria-label="Открыть Gemini"></button>');

        expect(findGeminiButton(document)).toBeNull();
    });

    it('prefers the exact label when a second element merely mentions gemini', () => {
        renderPage(
            '<button id="exact" aria-label="Ask Gemini"></button><button aria-label="Gemini settings"></button>',
        );

        expect(findGeminiButton(document)?.id).toBe('exact');
    });

    it('ignores gemini mentions outside the banner', () => {
        renderPage('', '<button aria-label="Ask Gemini"></button>');

        expect(findGeminiButton(document)).toBeNull();
    });
});

describe.each([
    {
        name: 'findUpgradeButton',
        find: findUpgradeButton,
        labeled: '<button id="labeled" aria-label="Upgrade"></button>',
        fallback: '<button id="fallback" role="link">Actualizar</button>',
    },
    {
        name: 'findGeminiButton',
        find: findGeminiButton,
        labeled: '<button id="labeled" aria-label="Ask Gemini"></button>',
        fallback: '<button id="fallback" aria-label="Preguntar a Gemini"></button>',
    },
])('$name among displayed and hidden candidates', ({ find, labeled, fallback }) => {
    const hide = (html: string): string => {
        return `<div style="display: none">${html}</div>`;
    };

    it.each([
        ['a displayed fallback match over a hidden labeled one', fallback + hide(labeled), 'fallback'],
        ['a hidden labeled match over a hidden fallback one', hide(fallback) + hide(labeled), 'labeled'],
        ['a hidden fallback match when it is the only one', hide(fallback), 'fallback'],
        ['nothing when two are displayed and one is hidden', labeled + labeled + hide(labeled), undefined],
    ])('picks %s', (_name, html, expected) => {
        renderPage(html);

        expect(find(document)?.id).toBe(expected);
    });

    it('reads computed styles only for matching controls and their ancestors', () => {
        renderPage(`<div id="other-cell"><button aria-label="Apps"></button></div><div id="cell">${labeled}</div>`);
        const getStyle = vi.spyOn(window, 'getComputedStyle');

        expect(find(document)?.id).toBe('labeled');

        const button = document.getElementById('labeled');
        const read = getStyle.mock.calls.map(([element]) => element);
        getStyle.mockRestore();
        expect(read).toContain(button);
        expect(read.filter((element) => !element.contains(button))).toEqual([]);
    });
});

describe('findHideTarget', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
    });

    /**
     * Overrides the reported width of an element — happy-dom performs no
     * layout, so geometry is stubbed where the climb must be width-limited.
     *
     * @param element Element to patch.
     * @param width Reported width in pixels.
     */
    const stubWidth = (element: HTMLElement, width: number): void => {
        vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({ width } as DOMRect);
    };

    it('climbs single-purpose wrappers up to the row item, like the real Upgrade markup', () => {
        document.body.innerHTML = `
            <div role="banner">
                <div id="row">
                    <button aria-label="Settings"></button>
                    <div id="row-item"><span><span><div id="touch-wrap">
                        <button id="btn" role="link">Upgrade</button>
                    </div></span></span></div>
                </div>
            </div>
        `;

        const target = findHideTarget(document.getElementById('btn') as HTMLElement);

        expect(target.id).toBe('row-item');
    });

    it('stops at an ancestor wider than the button', () => {
        document.body.innerHTML = `
            <div role="banner">
                <div id="wide"><div id="narrow"><button id="btn">Upgrade</button></div></div>
            </div>
        `;
        stubWidth(document.getElementById('btn') as HTMLElement, 100);
        stubWidth(document.getElementById('narrow') as HTMLElement, 104);
        stubWidth(document.getElementById('wide') as HTMLElement, 500);

        const target = findHideTarget(document.getElementById('btn') as HTMLElement);

        expect(target.id).toBe('narrow');
    });

    it('never hides a wrapper containing other clickable controls', () => {
        document.body.innerHTML = `
            <div role="banner">
                <div id="shared"><button id="btn">Upgrade</button><button aria-label="Settings"></button></div>
            </div>
        `;

        const target = findHideTarget(document.getElementById('btn') as HTMLElement);

        expect(target.id).toBe('btn');
    });

    it('returns the button itself when it sits directly in the banner', () => {
        document.body.innerHTML = '<div role="banner"><button id="btn">Upgrade</button></div>';

        const target = findHideTarget(document.getElementById('btn') as HTMLElement);

        expect(target.id).toBe('btn');
    });

    it('climbs past hidden duplicate clickables, like the real Drive cell', () => {
        document.body.innerHTML = `
            <div role="banner">
                <button aria-label="Settings"></button>
                <div id="cell"><div id="inner">
                    <button id="btn" role="link">Upgrade</button>
                    <button role="link" aria-label="Upgrade" style="display: none;"></button>
                </div></div>
            </div>
        `;

        const target = findHideTarget(document.getElementById('btn') as HTMLElement);

        expect(target.id).toBe('cell');
    });
});

describe('prehide selector alignment', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
    });

    it('the upgrade prehide selector matches what the detector finds', () => {
        renderPage('<button id="target" role="link"><span>Upgrade</span></button>');

        const detected = findUpgradeButton(document);
        const bySelector = document.querySelector(':is(header, [role="banner"]) button[role="link"]');

        expect(detected).not.toBeNull();
        expect(bySelector).toBe(detected);
    });

    it('the gemini prehide selector matches what the detector finds', () => {
        renderPage('<button id="target" aria-label="Try Gemini"></button>');

        const detected = findGeminiButton(document);
        const selector = ':is(header, [role="banner"]) :is(a, button, [role="button"], [role="link"])'
            + '[aria-label*="gemini" i]';
        const bySelector = document.querySelector(selector);

        expect(detected).not.toBeNull();
        expect(bySelector).toBe(detected);
    });
});

/**
 * My Drive toolbar reduced to the semantics the chip detectors read.
 *
 * @param chipsHtml Chip markup placed before the divider and filters.
 * @param outsideHtml Markup placed outside the toolbar.
 */
const renderToolbar = (chipsHtml: string, outsideHtml = ''): void => {
    document.body.innerHTML = `
        <div role="toolbar" id="toolbar">
            <div id="chips">${chipsHtml}</div>
            <div></div>
            <div id="filters"><button id="type" data-is-primary="false">Type</button></div>
        </div>
        ${outsideHtml}
    `;
};

const geminiChip = (id: string): string => {
    return `<span id="${id}-wrap" data-onramp="1459">`
        + `<button id="${id}" data-is-primary="true">Ask Gemini</button></span>`;
};

const fileMovesChip = (id: string, label = 'Suggest file moves', icon = FILE_MOVES_ICON): string => {
    return `<span id="${id}-wrap"><button id="${id}" data-is-primary="true">`
        + `<svg><path d="${icon}"></path></svg>${label}</button></span>`;
};

describe('findDriveGeminiChip', () => {
    it('finds the single primary chip inside the Gemini onramp of the toolbar', () => {
        renderToolbar(geminiChip('target') + fileMovesChip('moves'));

        expect(findDriveGeminiChip(document)?.id).toBe('target');
    });

    it('returns null when two chips match (ambiguity is a safe no-op)', () => {
        renderToolbar(geminiChip('first') + geminiChip('second'));

        expect(findDriveGeminiChip(document)).toBeNull();
    });

    it('ignores the onramp outside a toolbar and non-primary buttons', () => {
        renderToolbar(
            '<span data-onramp="1459"><button data-is-primary="false">Ask Gemini</button></span>',
            geminiChip('outside'),
        );

        expect(findDriveGeminiChip(document)).toBeNull();
    });

    it('ignores a chip that is not displayed, so a hidden copy causes no ambiguity', () => {
        renderToolbar(`${geminiChip('target')}<div style="display: none;">${geminiChip('stale')}</div>`);

        expect(findDriveGeminiChip(document)?.id).toBe('target');
    });
});

describe('findDriveSelectionGemini', () => {
    const action = '<div role="button" aria-describedby="-9-ai-mode-badge">'
        + '<svg><path d="M480-80q0-83-31.5-156T363-363"></path></svg></div>';

    it('matches the selection action independently of native copies, labels and filter chips', () => {
        renderToolbar(geminiChip('filter'), `
            <div role="toolbar" jscontroller="pMM9Xc">
                <div aria-hidden="true">${action}</div><div style="display:none">${action}</div>
                <div id="selected">${action}</div>
                ${action.replace('-9-ai-mode-badge', 'unrelated')}
                ${action.replace('M480-80', 'M0-80')}
            </div>
            <div role="toolbar" aria-hidden="true">${action}</div>`);

        expect(findDriveSelectionGemini(document)?.parentElement?.id).toBe('selected');
        document.body.insertAdjacentHTML('beforeend', `<div role="toolbar">${action}</div>`);
        expect(findDriveSelectionGemini(document)).toBeNull();
        expect(findDriveGeminiChip(document)?.id).toBe('filter');
    });
});

describe('findDriveFileMovesChip', () => {
    it('finds the primary chip drawn with the file-moves icon, whatever its label', () => {
        renderToolbar(geminiChip('gemini') + fileMovesChip('target', 'Suggérer des déplacements'));

        expect(findDriveFileMovesChip(document)?.id).toBe('target');
    });

    it('ignores primary chips with another icon and filters', () => {
        renderToolbar(fileMovesChip('other', 'Suggest file moves', 'M480-80q0-83-31.5-156T363-363'));

        expect(findDriveFileMovesChip(document)).toBeNull();
    });

    it('returns null when two chips match', () => {
        renderToolbar(fileMovesChip('first') + fileMovesChip('second'));

        expect(findDriveFileMovesChip(document)).toBeNull();
    });
});

describe('findToolbarHideTarget', () => {
    it('climbs to the chip wrapper and stops before a wrapper shared with another chip', () => {
        renderToolbar(geminiChip('gemini') + fileMovesChip('moves'));

        expect(findToolbarHideTarget(document.getElementById('gemini') as HTMLElement).id).toBe('gemini-wrap');
    });

    it('stops below a wrapper that holds a chip Drive does not display right now', () => {
        renderToolbar(`${geminiChip('gemini')}<div style="display: none;">${fileMovesChip('moves')}</div>`);

        expect(findToolbarHideTarget(document.getElementById('gemini') as HTMLElement).id).toBe('gemini-wrap');
    });

    it('never climbs to the toolbar itself', () => {
        document.body.innerHTML = '<div role="toolbar" id="toolbar"><span id="wrap">'
            + '<button id="chip" data-is-primary="true"></button></span></div>';

        expect(findToolbarHideTarget(document.getElementById('chip') as HTMLElement).id).toBe('wrap');
    });
});

describe('findToolbarLeftovers', () => {
    const byId = (id: string): HTMLElement => {
        return (id === 'divider' ? document.querySelector('#chips + div') : document.getElementById(id)) as HTMLElement;
    };

    /**
     * Hides elements the way the watcher does and returns them.
     *
     * @param ids Element ids.
     *
     * @returns The hidden elements.
     */
    const hide = (...ids: string[]): HTMLElement[] => {
        return ids.map((id) => {
            hideElement(byId(id), 'chip');
            return byId(id);
        });
    };

    describe('separate prompt cell', () => {
        let targets: HTMLElement[];

        beforeEach(() => {
            document.body.innerHTML = `
                <div id="cell" class="z39Ete">
                    <div id="toolbar" role="toolbar" jscontroller="U0qJ6">
                        <div id="chips">${geminiChip('gemini')}${fileMovesChip('moves')}</div>
                        <div class="ubU3wd"></div>
                    </div>
                </div>
                <button>Type</button>`;
            targets = hide('gemini-wrap', 'moves-wrap');
        });

        it('returns the entire cell when only hidden chips and their divider remain', () => {
            expect(findToolbarLeftovers(targets).hide).toEqual([byId('cell')]);
        });

        it.each(['cell', 'toolbar', 'chips'])('keeps the cell for text directly in %s', (id) => {
            byId(id).append('Drive label');
            expect(findToolbarLeftovers(targets).hide).not.toContain(byId('cell'));
        });

        it.each(['cell', 'toolbar', 'chips', 'divider'])('keeps the cell for extra content in %s', (id) => {
            byId(id).insertAdjacentHTML('beforeend', '<span role="status">Loading</span>');
            expect(findToolbarLeftovers(targets).hide).not.toContain(byId('cell'));
        });

        it.each([
            ['cell', 'class', 'other'],
            ['toolbar', 'jscontroller', 'other'],
            ['divider', 'class', 'other'],
            ['divider', 'role', 'separator'],
        ])('collapses the cell when %s has %s="%s"', (id, attribute, value) => {
            byId(id).setAttribute(attribute, value);
            expect(findToolbarLeftovers(targets).hide).toEqual([byId('cell')]);
        });

        it('collapses the spent group and divider while preserving the following button', () => {
            byId('toolbar').insertAdjacentHTML('beforeend', '<button>More</button>');
            expect(findToolbarLeftovers(targets).hide).toEqual([byId('chips'), byId('divider')]);
        });
    });

    it('finds the single empty element between the chips and the next control', () => {
        renderToolbar(geminiChip('gemini') + fileMovesChip('moves'));

        expect(findToolbarLeftovers(hide('gemini-wrap', 'moves-wrap')).hide).toContain(byId('divider'));
    });

    it('finds the divider after the only chip a locale has', () => {
        renderToolbar(geminiChip('gemini'));

        expect(findToolbarLeftovers(hide('gemini-wrap')).hide).toContain(byId('divider'));
    });

    it('keeps the divider while a primary chip stays visible', () => {
        renderToolbar(geminiChip('gemini') + fileMovesChip('moves'));

        expect(findToolbarLeftovers(hide('gemini-wrap')).hide).not.toContain(byId('divider'));
    });

    it('ignores a primary chip that is not displayed', () => {
        renderToolbar(`${geminiChip('gemini')}<div style="display: none;">${fileMovesChip('moves')}</div>`);

        expect(findToolbarLeftovers(hide('gemini-wrap')).hide).toContain(byId('divider'));
    });

    it('hides no divider when several empty elements could be it', () => {
        renderToolbar(geminiChip('gemini') + fileMovesChip('moves'));
        byId('divider').insertAdjacentHTML('afterend', '<span></span>');

        expect(findToolbarLeftovers(hide('gemini-wrap', 'moves-wrap')).hide).not.toContain(byId('divider'));
    });

    it('collapses the emptied toolbar when nothing follows the chips', () => {
        document.body.innerHTML = `<div role="toolbar">${geminiChip('gemini')}<div></div></div>`;

        expect(findToolbarLeftovers(hide('gemini-wrap')).hide).toEqual([document.querySelector('[role="toolbar"]')]);
    });

    it('returns nothing for chips in different toolbars', () => {
        document.body.innerHTML = `<div role="toolbar">${geminiChip('gemini')}<i></i><button>Type</button></div>`
            + `<div role="toolbar">${fileMovesChip('moves')}<i></i><button>Type</button></div>`;

        expect(findToolbarLeftovers(hide('gemini-wrap', 'moves-wrap')).hide).toEqual([]);
    });
});

describe('findToolbarLeftovers above and around the toolbar', () => {
    const el = (id: string): HTMLElement => {
        return document.getElementById(id) as HTMLElement;
    };

    it('stops at a wrapper with a second child above the toolbar, even an empty one', () => {
        document.body.innerHTML = '<div id="row"><div id="cell"><div id="tb" role="toolbar">'
            + '<div id="group"><span id="a"></span></div><div></div></div></div><div></div></div>';

        expect(findToolbarLeftovers([el('a')]).hide).toEqual([el('cell')]);
    });

    it('stops below a landmark or a custom element that holds only the toolbar', () => {
        document.body.innerHTML = '<main><drive-box><div id="tb" role="toolbar">'
            + '<div id="group"><span id="a"></span></div></div></drive-box></main>';

        expect(findToolbarLeftovers([el('a')]).hide).toEqual([el('tb')]);
    });

    it('hides the group and the orphaned divider where filters share the toolbar', () => {
        document.body.innerHTML = '<div id="tb" role="toolbar"><div id="group"><span id="a"></span></div>'
            + '<div class="line"></div><button id="type">Type</button></div>';

        expect(findToolbarLeftovers([el('a')]).hide).toEqual([el('group'), document.querySelector('.line')]);
    });
});

describe('findDriveSelectionGeminiCandidates', () => {
    const ids = (): string[] => {
        return findDriveSelectionGeminiCandidates(document).map((action) => action.id);
    };

    it('includes a toolbar action with a single Gemini signal, displayed or not', () => {
        document.body.innerHTML = `<div role="toolbar" style="display: none;">
            <div id="badge" role="button" aria-describedby="tip -3-ai-mode-badge"></div>
            <div id="sparkle" role="button"><svg><path d="${SPARKLE_ICON}"></path></svg></div>
            <div id="brand" role="button" aria-label="Gemini settings"></div>
        </div>`;

        expect(ids()).toEqual(['badge', 'sparkle', 'brand']);
    });

    it('leaves out header actions, actions without a signal and actions outside a toolbar', () => {
        document.body.innerHTML = `
            <div role="banner">
                <div role="toolbar"><div id="header" role="button" aria-label="Ask Gemini"></div></div>
            </div>
            <div role="toolbar"><div id="share" role="button" aria-label="Share"></div></div>
            <div id="loose" role="button" aria-label="Ask Gemini"></div>`;

        expect(ids()).toEqual([]);
    });
});
