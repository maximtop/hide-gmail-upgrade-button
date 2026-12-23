/**
 * @file Connects a switch in an extension view to an optional site: its state, tooltip and status line.
 */

/**
 * What a view shows for an optional site.
 */
export interface SiteViewState {
    /**
     * Position of the switch.
     */
    enabled: boolean;

    /**
     * Whether the browser grants access, or undefined when it cannot be confirmed.
     */
    hasAccess: boolean | undefined;

    /**
     * Whether the browser is asking the user or a change is being saved.
     */
    pending: boolean;

    /**
     * Message key of the refusal or failure to report, if any.
     */
    feedback: 'access_declined' | 'youtube_access_failed' | null;
}

/**
 * Handle of an optional site in an extension view.
 */
export interface SiteView {
    /**
     * Settles after the first attempt to read the state.
     */
    ready: Promise<void>;

    /**
     * Applies a deliberate press. Must run within the user's gesture: it may ask for access.
     */
    change: (enabled: boolean) => Promise<void>;
}

/**
 * Elements controlled by the state of an optional site.
 */
interface SiteSwitchElements {
    /**
     * The switch or checkbox.
     */
    input: HTMLInputElement;

    /**
     * Line that reports a refusal or a failure.
     */
    status: HTMLElement;

    /**
     * Elements that explain the access request in a tooltip until access is granted.
     */
    hinted: HTMLElement[];

    /**
     * Message key of that tooltip.
     */
    hintKey: string;
}

/**
 * Marks a switch as busy. It keeps the focus, unlike a disabled one, and
 * {@link ignorePressesWhileBusy} makes it ignore presses.
 *
 * @param input Switch to update.
 * @param busy Whether a change is in progress.
 */
export const setBusy = (input: HTMLInputElement, busy: boolean): void => {
    if (busy) {
        input.setAttribute('aria-disabled', 'true');
    } else {
        input.removeAttribute('aria-disabled');
    }
};

/**
 * Cancels presses that arrive while the switch is busy.
 *
 * @param input Switch to guard.
 */
export const ignorePressesWhileBusy = (input: HTMLInputElement): void => {
    input.addEventListener('click', (event) => {
        if (input.getAttribute('aria-disabled') === 'true') {
            event.preventDefault();
        }
    });
};

/**
 * Keeps a switch in line with an optional site and passes presses on. The
 * switch stays pending until the first state arrives.
 *
 * @param elements The switch and the elements that explain it.
 * @param createView Starts watching the site and reports each state.
 * @param onState Updates the parts of the view beyond the switch.
 *
 * @returns Handle of the site.
 */
export const connectSiteSwitch = (
    elements: SiteSwitchElements,
    createView: (render: (state: SiteViewState) => void) => SiteView,
    onState?: (state: SiteViewState) => void,
): SiteView => {
    const {
        input,
        status,
        hinted,
        hintKey,
    } = elements;

    const view = createView((state) => {
        input.checked = state.enabled;
        input.disabled = false;
        input.removeAttribute('data-pending');
        setBusy(input, state.pending);
        for (const element of hinted) {
            if (state.hasAccess) {
                element.removeAttribute('title');
            } else {
                element.title = chrome.i18n.getMessage(hintKey);
            }
        }
        const message = state.feedback ? chrome.i18n.getMessage(state.feedback) : '';
        // An unchanged line must not be announced again.
        if (status.textContent !== message) {
            status.textContent = message;
        }
        onState?.(state);
    });

    ignorePressesWhileBusy(input);
    input.addEventListener('change', () => {
        void view.change(input.checked);
    });
    return view;
};
