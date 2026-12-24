/**
 * @file Moves arrow keys past menu items hidden with CSS.
 *
 * Menus in the Google editors track the current item themselves and ignore
 * CSS, so an arrow key still stops on a hidden item. In the menu bar that
 * also opens the hidden item's menu in the top left corner of the page. If
 * the mouse pointer rests there, the menu bar jumps back to File (verified
 * in live Docs and Sheets).
 *
 * Drive menus move the keyboard focus itself from item to item. A hidden item cannot take it, so
 * the focus stays where it was, and every next press fails the same way (verified on live Drive).
 */

const ARROW_UP_KEY = 'ArrowUp';

const VERTICAL_ARROW_KEYS: readonly string[] = [ARROW_UP_KEY, 'ArrowDown'];

const ARROW_KEYS: readonly string[] = [...VERTICAL_ARROW_KEYS, 'ArrowLeft', 'ArrowRight'];

const MENU_SELECTOR = '[role="menu"], [role="menubar"]';

/**
 * Menu or submenu that owns a Drive item. Unlike `MENU_SELECTOR`, it leaves menu bars out.
 */
const DRIVE_MENU_SELECTOR = '[role="menu"]';

const CURRENT_ITEM_ATTRIBUTE = 'aria-activedescendant';

const MENU_ITEM_SELECTOR = '[role^="menuitem"]';

/**
 * Checks whether CSS hides an item from the user.
 *
 * @param item Menu item.
 *
 * @returns Whether the item is hidden.
 */
const isHiddenItem = (item: Element): boolean => {
    return getComputedStyle(item).display === 'none';
};

/**
 * Checks whether a menu has stopped on an item the user cannot see.
 *
 * @param menu Menu or menu bar holding the keyboard focus.
 *
 * @returns Whether CSS hides the current item.
 */
const isOnHiddenItem = (menu: Element): boolean => {
    const id = menu.getAttribute(CURRENT_ITEM_ATTRIBUTE);
    const item = id ? menu.ownerDocument.getElementById(id) : null;
    return item !== null && isHiddenItem(item);
};

/**
 * Repeats an arrow key once when it leaves an editor menu on a hidden item. Once is
 * enough because no editor menu has two hidden items in a row.
 *
 * The page stops the key event, so no listener can check the result after it.
 * The observer runs as soon as the menu changes its current item, before the
 * page can paint the misplaced menu or the mouse pointer can hover it.
 *
 * @param doc Document with the editor menus.
 *
 * @returns Function that stops the correction.
 */
export const skipHiddenEditorMenuItems = (doc: Document): () => void => {
    let observer: MutationObserver | null = null;

    /**
     * Follows the menu that receives an arrow key until its current item changes.
     *
     * @param event Key press on its way to the page.
     */
    const handleKeyDown = (event: KeyboardEvent): void => {
        observer?.disconnect();
        const menu = event.target;
        // A repeated key is not trusted, so it never causes another repeat.
        if (
            !event.isTrusted
            || !ARROW_KEYS.includes(event.key)
            || !(menu instanceof Element)
            || !menu.matches(MENU_SELECTOR)
        ) {
            return;
        }
        observer = new MutationObserver((_records, current) => {
            current.disconnect();
            if (isOnHiddenItem(menu)) {
                menu.dispatchEvent(new KeyboardEvent(event.type, event));
            }
        });
        observer.observe(menu, { attributes: true, attributeFilter: [CURRENT_ITEM_ATTRIBUTE] });
    };

    doc.addEventListener('keydown', handleKeyDown, true);
    return () => {
        observer?.disconnect();
        doc.removeEventListener('keydown', handleKeyDown, true);
    };
};

/**
 * Lists the items an arrow key can reach from the focused one, nearest first. Drive passes over
 * disabled items. Items of submenus are inside the same element but belong to another menu.
 *
 * @param item Focused item.
 * @param key Arrow key, up or down.
 *
 * @returns Items ahead, hidden ones included.
 */
const getItemsAhead = (item: HTMLElement, key: string): HTMLElement[] => {
    const menu = item.closest(DRIVE_MENU_SELECTOR);
    const items = Array.from(menu?.querySelectorAll<HTMLElement>(MENU_ITEM_SELECTOR) ?? [])
        .filter((candidate) => candidate.closest(DRIVE_MENU_SELECTOR) === menu);
    const index = items.indexOf(item);
    const ahead = key === ARROW_UP_KEY ? items.slice(0, index).reverse() : items.slice(index + 1);
    return ahead.filter((candidate) => candidate.getAttribute('aria-disabled') !== 'true');
};

/**
 * Takes over an arrow key in a Drive menu when the next item is hidden, and focuses the visible
 * one after it. Drive reads the focused item on every press, so it goes on from there.
 *
 * @param doc Document with the menus.
 *
 * @returns Function that stops the correction.
 */
export const skipHiddenDriveMenuItems = (doc: Document): () => void => {
    /**
     * Moves the focus past hidden items; any other press is left to Drive.
     *
     * @param event Key press on its way to the page.
     */
    const handleKeyDown = (event: KeyboardEvent): void => {
        const item = event.target;
        if (
            !VERTICAL_ARROW_KEYS.includes(event.key)
            || !(item instanceof HTMLElement)
            || !item.matches(MENU_ITEM_SELECTOR)
        ) {
            return;
        }
        const ahead = getItemsAhead(item, event.key);
        const next = ahead.find((candidate) => !isHiddenItem(candidate));
        if (next && next !== ahead[0]) {
            event.preventDefault();
            event.stopImmediatePropagation();
            next.focus();
        }
    };

    doc.addEventListener('keydown', handleKeyDown, true);
    return () => {
        doc.removeEventListener('keydown', handleKeyDown, true);
    };
};
