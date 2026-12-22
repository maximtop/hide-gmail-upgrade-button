/**
 * @file Stand-in for the menus of the Google editors. Like the live ones, it
 * reads `keyCode`, stops the event, moves through every item whatever CSS says
 * about it and reports the current item in `aria-activedescendant`.
 */

const KEY_CODES: Record<string, number> = {
    End: 35,
    ArrowLeft: 37,
    ArrowUp: 38,
    ArrowRight: 39,
    ArrowDown: 40,
};

const CURRENT_ITEM_ATTRIBUTE = 'aria-activedescendant';

/**
 * Reads the id of the item a menu currently stands on.
 *
 * @param menu Menu element.
 *
 * @returns Item id, or null before the first move.
 */
export const currentItem = (menu: HTMLElement): string | null => {
    return menu.getAttribute(CURRENT_ITEM_ATTRIBUTE);
};

/**
 * Makes the menu answer to arrow keys and End.
 *
 * @param menu Menu element with its items inside.
 * @param firstItem Id of the item to start from.
 *
 * @returns Every key press the menu receives, in order.
 */
export const enableMenuKeys = (menu: HTMLElement, firstItem: string): KeyboardEvent[] => {
    const received: KeyboardEvent[] = [];
    menu.setAttribute(CURRENT_ITEM_ATTRIBUTE, firstItem);
    menu.addEventListener('keydown', (event) => {
        // The page keeps the key from listeners further up.
        event.stopPropagation();
        received.push(event);
        const items = Array.from(menu.querySelectorAll('[role="menuitem"]'), ({ id }) => id);
        const index = items.indexOf(currentItem(menu) ?? '');
        const next = {
            [KEY_CODES.End as number]: items.length - 1,
            [KEY_CODES.ArrowLeft as number]: index - 1,
            [KEY_CODES.ArrowUp as number]: index - 1,
            [KEY_CODES.ArrowRight as number]: index + 1,
            [KEY_CODES.ArrowDown as number]: index + 1,
        }[event.keyCode];
        const item = next === undefined ? undefined : items[(next + items.length) % items.length];
        if (item) {
            menu.setAttribute(CURRENT_ITEM_ATTRIBUTE, item);
        }
    });
    return received;
};

/**
 * Presses a key the way a user does.
 *
 * @param target Focused element.
 * @param key Key name.
 */
export const pressKey = (target: HTMLElement, key: string): void => {
    const event = new KeyboardEvent('keydown', {
        key,
        code: key,
        keyCode: KEY_CODES[key] ?? 0,
        bubbles: true,
        cancelable: true,
    });
    // Only the browser can create a trusted event.
    Object.defineProperty(event, 'isTrusted', { value: true });
    target.dispatchEvent(event);
};
