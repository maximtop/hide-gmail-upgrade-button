/**
 * @file Moves arrow keys past editor menu items hidden with CSS.
 *
 * Menus in the Google editors track the current item themselves and ignore
 * CSS, so an arrow key still stops on a hidden item. In the menu bar that
 * also opens the hidden item's menu in the top left corner of the page. If
 * the mouse pointer rests there, the menu bar jumps back to File (verified
 * in live Docs and Sheets).
 */

const ARROW_KEYS: readonly string[] = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

const MENU_SELECTOR = '[role="menu"], [role="menubar"]';

const CURRENT_ITEM_ATTRIBUTE = 'aria-activedescendant';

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
    return item !== null && getComputedStyle(item).display === 'none';
};

/**
 * Repeats an arrow key once when it leaves a menu on a hidden item. Once is
 * enough because no menu has two hidden items in a row.
 *
 * The page stops the key event, so no listener can check the result after it.
 * The observer runs as soon as the menu changes its current item, before the
 * page can paint the misplaced menu or the mouse pointer can hover it.
 *
 * @param doc Document with the menus.
 *
 * @returns Function that stops the correction.
 */
export const skipHiddenMenuItems = (doc: Document): () => void => {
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
