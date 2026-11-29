/**
 * @file My Drive toolbar fixture based on the structure captured
 * live in MT-174 and MT-176 (one account, English, 2026-11-29), with knobs
 * for alternate toolbar structures and labels.
 */

export const SPARKLE_ICON = 'M480-80q0-83-31.5-156T363-363q-54-54-127-85.5T80-480q83 0 156-31.5T363-597';

export const FILE_MOVES_ICON = 'M160-640v400-480 80ZM700-40l-56-56 63-64H560v-80h147l-63-64 56-56 160 160L700-40Z';

export const SHARE_ICON = 'M720-80q-50 0-85-35t-35-85';

export const DISABLED_ACTION_LABEL = 'The shortcuts selected are not accessible';

export interface Labels {
    ask: string;
    moves: string;
    clear: string;
    selected: string;
    share: string;
    filters: string[];
}

export const EN: Labels = {
    ask: 'Ask Gemini',
    moves: 'Suggest file moves',
    clear: 'Clear selection',
    selected: '1 selected',
    share: 'Share',
    filters: ['Type', 'People', 'Modified', 'Source'],
};

export const FR: Labels = {
    ask: 'Demander à Gemini',
    moves: 'Suggérer des déplacements de fichiers',
    clear: 'Effacer la sélection',
    selected: '1 élément sélectionné',
    share: 'Partager',
    filters: ['Type', 'Contacts', 'Date de modification', 'Source'],
};

export const RU: Labels = {
    ask: 'Спросить Gemini',
    moves: 'Предложить перемещение файлов',
    clear: 'Отменить выбор',
    selected: 'Выбрано: 1',
    share: 'Открыть доступ',
    filters: ['Тип', 'Люди', 'Изменено', 'Источник'],
};

/**
 * A hypothetical locale that transliterates the brand name, so the label
 * carries no "gemini" fragment at all.
 */
export const NO_BRAND: Labels = {
    ask: 'اسأل جيميني',
    moves: 'اقتراح نقل الملفات',
    clear: 'محو التحديد',
    selected: 'تم تحديد 1',
    share: 'مشاركة',
    filters: ['النوع', 'الأشخاص', 'تاريخ التعديل', 'المصدر'],
};

export interface Variant {
    /**
     * Human-readable variant name.
     */
    name: string;

    /**
     * Generated class names: as captured, replaced by other names, or removed.
     */
    classes?: 'live' | 'renamed' | 'none';

    /**
     * `jscontroller` of the prompt toolbar; null removes the attribute.
     */
    promptController?: string | null;

    /**
     * `jscontroller` of the selection toolbar; null removes the attribute.
     */
    selectionController?: string | null;

    labels?: Labels;

    /**
     * Chips the prompt toolbar holds.
     */
    chips?: readonly ('gemini' | 'moves')[];

    /**
     * Extra single-child wrapper between the cell and the prompt toolbar.
     */
    cellWrapper?: boolean;

    /**
     * Extra single-child wrapper between the prompt toolbar and the chip group.
     */
    groupWrapper?: boolean;

    /**
     * Extra attributes of the divider element.
     */
    dividerAttributes?: string;

    /**
     * Inner markup of the divider element.
     */
    dividerContent?: string;

    /**
     * `aria-describedby` of the selection action; null removes the attribute.
     */
    badge?: string | null;

    /**
     * Icon path of the selection action.
     */
    selectionIcon?: string;

    /**
     * Chips, divider and filters in one toolbar, as the first PR fixture assumed.
     */
    combinedToolbar?: boolean;

    /**
     * Markup appended inside the named container.
     */
    extra?: Partial<Record<'cell' | 'prompt-toolbar' | 'group' | 'selection-actions' | 'body', string>>;
}

/**
 * State class Drive puts on the filter panel while a selection is active.
 */
const PANEL_INACTIVE_CLASS = 'eLNT1d';

const rename = (token: string): string => {
    return `x${Array.from(token).reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 99991, 7).toString(36)}`;
};

/**
 * Applies the class knob to a class list.
 *
 * @param variant Variant under test.
 * @param tokens Captured class names.
 *
 * @returns A `class` attribute, or an empty string.
 */
const cls = (variant: Variant, tokens: string): string => {
    if (variant.classes === 'none') {
        return '';
    }
    const list = tokens.split(' ').map((token) => (variant.classes === 'renamed' ? rename(token) : token));
    return ` class="${list.join(' ')}"`;
};

/**
 * Class Drive toggles on the filter panel, after the class knob.
 *
 * @param variant Variant under test.
 *
 * @returns The class name.
 */
export const inactiveClass = (variant: Variant): string => {
    return variant.classes === 'renamed' ? rename(PANEL_INACTIVE_CLASS) : PANEL_INACTIVE_CLASS;
};

const controller = (value: string | null | undefined, fallback: string): string => {
    if (value === null) {
        return '';
    }
    return ` jscontroller="${value ?? fallback}"`;
};

const chipButton = (variant: Variant, id: string, icon: string, label: string): string => {
    return `<span><span${cls(variant, 'Rju2Ue-fi Rju2Ue-fi-Qu-R')} style="--ae-generative-ai-chip-icon-size: 20px;">`
        + `<span${cls(variant, 'Rju2Ue-AnTmuf')}><span${cls(variant, 'Rju2Ue-bRctvc-oa')}>`
        + `<button id="${id}"${cls(variant, 'Rju2Ue-jPmIDe')} data-is-primary="true">`
        + `<svg><path d="${icon}"></path></svg><span>${label}</span></button>`
        + '</span></span></span></span>';
};

const promptGroup = (variant: Variant, labels: Labels): string => {
    const chips = variant.chips ?? ['gemini', 'moves'];
    const gemini = chips.includes('gemini')
        ? `<div id="gemini-wrap"${cls(variant, 'yyG0C')} jscontroller="oi2yyd" data-onramp="1459">`
            + `${chipButton(variant, 'gemini', SPARKLE_ICON, labels.ask)}<div></div></div>`
        : '';
    const moves = chips.includes('moves')
        ? `<div id="moves-wrap">${chipButton(variant, 'moves', FILE_MOVES_ICON, labels.moves)}</div>`
        : '';
    const group = `<div id="group"${cls(variant, 'mHNgJc')}>${gemini}${moves}${variant.extra?.group ?? ''}</div>`;
    return variant.groupWrapper ? `<div id="group-wrapper">${group}</div>` : group;
};

const filterButtons = (variant: Variant, labels: Labels): string => {
    return labels.filters.map((label, index) => {
        return `<div id="filter-${index}" role="button" aria-haspopup="true" aria-label="${label}"`
            + `${cls(variant, 'glX3de frsiVb CNlAe')}>${label}</div>`;
    }).join('');
};

const promptArea = (variant: Variant, labels: Labels): string => {
    // No id: the live divider carries a class and nothing else.
    const divider = `<div${cls(variant, 'ubU3wd')}${variant.dividerAttributes ?? ''}>`
        + `${variant.dividerContent ?? ''}</div>`;
    if (variant.combinedToolbar) {
        return `<div id="prompt-toolbar" role="toolbar" aria-label="Filters"${cls(variant, 'CUYsae')}>`
            + `${promptGroup(variant, labels)}${divider}`
            + `<div id="filters">${filterButtons(variant, labels)}</div></div>`;
    }
    const toolbar = `<div id="prompt-toolbar" role="toolbar"${cls(variant, 'FFw9Se-fi-FCjw3e AW2YDb')}`
        + `${controller(variant.promptController, 'U0qJ6')}>${promptGroup(variant, labels)}${divider}`
        + `${variant.extra?.['prompt-toolbar'] ?? ''}</div>`;
    const inner = variant.cellWrapper ? `<div id="cell-wrapper">${toolbar}</div>` : toolbar;
    return `<div id="cell"${cls(variant, 'z39Ete')}>${inner}${variant.extra?.cell ?? ''}</div>`
        + `<div${cls(variant, 'Qmw1xc')}></div>`
        + `<div id="filters-cell"${cls(variant, 'Kc6R8c SQaXIc')} jscontroller="QqzHZb"><drive-collection>`
        + `<div id="filters" role="toolbar" aria-label="Filters"${cls(variant, 'CUYsae')}>`
        + `${filterButtons(variant, labels)}</div></drive-collection></div>`;
};

const selectionAction = (variant: Variant, id: string, attributes: string, icon: string): string => {
    return `<div${cls(variant, 'a-s-tb-sc-Ja-Q a-s-tb-sc-Ja-Q-Nm')}><div${cls(variant, 'a-s-tb-sc-Ja-Q-x')}>`
        + `<div id="${id}" role="button"${cls(variant, 'h-sb-Ic h-R-d a-c-d')} tabindex="0"${attributes}>`
        + `<svg><path d="${icon}"></path></svg></div></div></div>`;
};

const selectionToolbar = (variant: Variant, labels: Labels): string => {
    const badge = variant.badge === null ? '' : ` aria-describedby="${variant.badge ?? '-18-ai-mode-badge'}"`;
    const ask = selectionAction(
        variant,
        'ask',
        ` aria-label="${DISABLED_ACTION_LABEL}" aria-disabled="true"${badge}`,
        variant.selectionIcon ?? SPARKLE_ICON,
    );
    return `<div id="selection" role="toolbar"${cls(variant, 'uEnUtd')}`
        + `${controller(variant.selectionController, 'pMM9Xc')} aria-hidden="true" style="display: none;">`
        + `<div id="selection-actions"${cls(variant, 'a-s-tb-sc-Ja a-s-tb-Kg')}>`
        + `<div${cls(variant, 'a-s-tb-sc-Ja-Q')}><div${cls(variant, 'WpZLE')}>`
        + `<div><button id="clear" aria-label="${labels.clear}"></button></div>`
        + `<div id="count"${cls(variant, 'zstEje')}>${labels.selected}</div></div></div>${
            ask
        }${selectionAction(variant, 'share', ` aria-label="${labels.share} ⌥⌘A"`, SHARE_ICON)
        }${selectionAction(variant, 'download', ' aria-label="Download"', SHARE_ICON)
        }${variant.extra?.['selection-actions'] ?? ''}</div></div>`;
};

/**
 * Renders the page for a variant.
 *
 * @param variant Variant under test.
 */
export const renderLiveMyDrive = (variant: Variant): void => {
    const labels = variant.labels ?? EN;
    document.body.innerHTML = `
        <style>.${inactiveClass(variant)} { display: none; }</style>
        <div role="banner"><button id="search" aria-label="Search in Drive"></button></div>
        <div id="bar"${cls(variant, 'a-Va-Ba')}>
            <div id="filter-panel"${cls(variant, 'hWG7gb')}>${promptArea(variant, labels)}</div>
        </div>
        ${selectionToolbar(variant, labels)}
        <main id="files"><div role="row"><button id="open-folder">Folder for sharing</button></div></main>
        ${variant.extra?.body ?? ''}
    `;
};

/**
 * Switches the page to the "one folder selected" state the way Drive does:
 * a class on the filter panel, and class, style and ARIA changes on the
 * selection toolbar and its Gemini action.
 *
 * @param variant Variant under test.
 */
export const selectFolder = (variant: Variant): void => {
    const labels = variant.labels ?? EN;
    document.getElementById('filter-panel')?.classList.add(inactiveClass(variant));
    const selection = document.getElementById('selection') as HTMLElement;
    selection.style.display = '';
    selection.setAttribute('aria-hidden', 'false');
    const ask = document.getElementById('ask');
    ask?.setAttribute('aria-label', labels.ask);
    ask?.setAttribute('aria-disabled', 'false');
};

/**
 * Clears the selection the way Drive does.
 *
 * @param variant Variant under test.
 */
export const clearSelection = (variant: Variant): void => {
    const selection = document.getElementById('selection') as HTMLElement;
    selection.style.display = 'none';
    selection.setAttribute('aria-hidden', 'true');
    const ask = document.getElementById('ask');
    ask?.setAttribute('aria-label', DISABLED_ACTION_LABEL);
    ask?.setAttribute('aria-disabled', 'true');
    document.getElementById('filter-panel')?.classList.remove(inactiveClass(variant));
};

/**
 * Checks whether the extension hid the element or one of its ancestors.
 *
 * @param id Element id.
 *
 * @returns Whether the element is hidden by the extension.
 */
export const isHidden = (id: string): boolean => {
    const element = id === 'divider'
        ? document.querySelector('#group + div, #group-wrapper + div, #chips + div')
        : document.getElementById(id);
    return Boolean(element?.closest('[data-hgub-hidden]'));
};

/**
 * Ids that must stay visible whatever the extension hides.
 */
export const BYSTANDERS: readonly string[] = [
    'search', 'filter-0', 'filter-1', 'filter-2', 'filter-3', 'filters', 'filters-cell', 'filter-panel', 'bar',
    'clear', 'count', 'share', 'download', 'selection', 'open-folder', 'files',
];
