/**
 * @file Stand-in for the card that Google Drive opens over the icon of a file or folder, captured
 * live on 2026-12-24: the log id of the card, the numbers of its actions and the nesting of Ask
 * Gemini. Class names and labels are left out, since they change with the build and the language.
 */

import { SPARKLE_ICON } from './my-drive-fixture';

/**
 * What the card can differ in from the one with Ask Gemini.
 */
export interface CardVariant {
    /**
     * Usage log id of the card.
     */
    log?: string;

    /**
     * Number of the action that Ask Gemini has in the card.
     */
    action?: string;

    /**
     * Whether the button has the primary style.
     */
    primary?: boolean;
}

/**
 * Opens a card the way Drive does: as new nodes at the end of the page.
 *
 * @param variant Differences from the card with Ask Gemini.
 */
export const openDriveCard = (variant: CardVariant = {}): void => {
    const { log = '374885', action = '14', primary = true } = variant;
    document.querySelector('c-wiz')?.remove();
    document.body.insertAdjacentHTML('beforeend', `
        <c-wiz role="dialog" jslog="${log};" aria-hidden="false">
            <div><div>
                <div role="dialog" data-action="7">
                    <div id="card-title"><button id="card-star" data-action="10"></button></div>
                    <div id="card-preview" role="button"></div>
                    <div id="card-location"><span role="link"></span></div>
                    <div id="card-actions">
                        <span id="card-ask" data-action="${action}"><span>
                            <button type="button" data-is-primary="${primary}">
                                <svg><path d="${SPARKLE_ICON}"></path></svg><span></span>
                            </button>
                        </span></span>
                    </div>
                </div>
            </div></div>
        </c-wiz>`);
};

/**
 * Ids in the card that must stay visible whatever the extension hides.
 */
export const CARD_NEIGHBORS: readonly string[] = [
    'card-title',
    'card-star',
    'card-preview',
    'card-location',
    // The row around the button: its padding gives the card the right height.
    'card-actions',
];
