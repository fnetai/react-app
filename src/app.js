import React, { StrictMode } from 'react';
import ReactDOMClient from "react-dom/client";
import { flushSync } from "react-dom";
import { Provider } from "@fnet/react-app-state";

import Host from "./host";

/*
 * A SCREEN LEAVES. When a form takes the place of another, the one that goes fades out, a
 * little in the direction the person is going, while the new one arrives. The browser does
 * it (a view transition): it keeps a picture of the element of the app as it was, and
 * shows it over the new screen for a moment. Only that element takes part; the rest of the
 * page is not touched and can be clicked.
 *
 * Where the browser cannot do it, for a person who asked for less motion, and inside an
 * element that says data-fnet-motion="none", the new form simply takes the place.
 */
const SCREEN = 'fnet-screen';
const WAY = 'data-fnet-way';

const STYLE = `
html[${WAY}] { view-transition-name: none; }
html[${WAY}]::view-transition { pointer-events: none; }
html[${WAY}]::view-transition-group(${SCREEN}) { animation: none; }
html[${WAY}]::view-transition-old(${SCREEN}) { animation: 180ms ease-in both fnet-screen-leaves; }
html[${WAY}]::view-transition-new(${SCREEN}) { animation: 180ms ease-out both fnet-screen-comes; }
html[${WAY}="back"]::view-transition-old(${SCREEN}) { animation-name: fnet-screen-leaves-back; }
@keyframes fnet-screen-leaves { to { opacity: 0; transform: translateY(-0.5rem); } }
@keyframes fnet-screen-leaves-back { to { opacity: 0; transform: translateY(0.5rem); } }
@keyframes fnet-screen-comes { from { opacity: 0; } }
`;

// The transition that runs now, of whichever app on the page: one at a time.
let running = null;

const canLeave = (container) => {
    if (typeof document === 'undefined' || typeof document.startViewTransition !== 'function') return false;
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (!container?.isConnected || container.closest?.('[data-fnet-motion="none"]')) return false;
    return true;
};

const addStyle = () => {
    if (document.head.querySelector('style[data-fnet-screen]')) return;
    const style = document.createElement('style');
    style.setAttribute('data-fnet-screen', '');
    style.textContent = STYLE;
    document.head.appendChild(style);
};

/**
 * The application a flow shows its forms in.
 *
 * A flow with form steps makes one App, gives it the element of the page to draw in
 * (`init`), and then says, step by step, which form is on the screen (`setActiveForm`).
 * The App owns that element: one form at a time, a background if one is asked for, and
 * nothing else.
 *
 * What is on the screen is kept by the App itself, not in a store that is shared. Two
 * Apps on one page, a flow shown inside another, do not draw each other again.
 */
export default class App {
    #container;
    #root;

    #form;
    #formProps;
    #backgroundImage;
    #backgroundColor;

    // What the host draws from: a new object whenever something on the screen changes.
    #screen = { version: 0, form: 0 };
    #listeners = new Set();

    #headElements = [];

    /**
     * Take the element to draw in.
     *
     * @param {Object} options
     * @param {Element} options.container - The element of the page the forms are drawn in.
     * @param {string[]} [options.stylesheets] - Addresses of style sheets to add to the page
     *   (a typeface, for instance). Nothing is fetched unless it is named here.
     */
    async init(options = {}) {
        if (this.#container) return; // Already initialized

        this.#container = options.container;

        for (const href of options.stylesheets || []) this.#addStylesheet(href);

        await this.renderApp();
    }

    #addStylesheet(href) {
        const known = [...document.head.querySelectorAll('link[rel="stylesheet"]')].some(link => link.getAttribute('href') === href);
        if (known) return;

        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        document.head.appendChild(link);
        this.#headElements.push(link);
    }

    async renderApp() {
        this.#root = ReactDOMClient.createRoot(this.#container);
        this.#root.render(
            <StrictMode>
                <Provider>
                    <Host app={this} />
                </Provider>
            </StrictMode>
        );
    }

    #changed({ form = false } = {}) {
        this.#screen = { version: this.#screen.version + 1, form: this.#screen.form + (form ? 1 : 0) };
        for (const listener of [...this.#listeners]) listener();
    }

    /** Hear when what is on the screen changes. Returns the function that stops it. */
    subscribe = (listener) => {
        this.#listeners.add(listener);
        return () => this.#listeners.delete(listener);
    }

    /** What the host draws from. The same object until something on the screen changes. */
    getScreen = () => this.#screen;

    /**
     * Show a form. It takes the place of the one that was on the screen.
     *
     * @param {Object} context
     * @param {Function} context.form - The component to show.
     * @param {Object} [context.props] - Its props, kept for whoever asks (`activeFormProps`).
     *   `arrived: 'back'` in them says that the person came back to this form: the one that
     *   goes then leaves the other way.
     */
    async setActiveForm(context) {
        const change = () => {
            this.#form = context.form;
            this.#formProps = context.props;
            this.#changed({ form: true });
        };

        // The first form has nothing that leaves.
        if (!this.#form || !canLeave(this.#container)) return change();

        const container = this.#container;
        const root = document.documentElement;
        let transition;

        // Whatever happens to the transition, the form is shown, once.
        let shown = false;
        const show = () => {
            if (shown) return;
            shown = true;
            flushSync(change);
        };

        const tidy = () => {
            container.style.viewTransitionName = '';
            // A newer transition has taken the page over: the way it goes is its to say.
            if (running !== null && running !== transition) return;
            running = null;
            root.removeAttribute(WAY);
        };

        try {
            addStyle();
            root.setAttribute(WAY, context.props?.arrived === 'back' ? 'back' : 'on');
            container.style.viewTransitionName = SCREEN;
            transition = document.startViewTransition(show);
            running = transition;
        }
        catch {
            tidy();
            return show();
        }

        // A transition that the browser skips (another one started, the page is hidden) is
        // not an error: the form is on the screen either way.
        transition.ready?.catch?.(() => {});
        transition.finished?.then?.(tidy, tidy);

        try { await transition.updateCallbackDone; }
        catch { /* the form could not be drawn: the host says so on the screen */ }
        show();
    }

    get activeForm() {
        return this.#form;
    }

    get activeFormProps() {
        return this.#formProps;
    }

    async setBackgroundImage(context) {
        this.#backgroundImage = context.value;
        this.#changed();
    }

    getBackgroundImage() {
        return this.#backgroundImage;
    }

    async setBackgroundColor(context) {
        this.#backgroundColor = context.value;
        this.#changed();
    }

    getBackgroundColor() {
        return this.#backgroundColor;
    }

    /** Take the forms off the page and give the element back as it was found. */
    async destroy() {
        this.#root?.unmount();
        this.#root = null;

        this.#headElements.forEach(element => element.remove());
        this.#headElements = [];

        this.#listeners.clear();
        this.#container = null;
        this.#form = null;
        this.#formProps = null;
        this.#backgroundImage = null;
        this.#backgroundColor = null;
        this.#screen = { version: 0, form: 0 };
    }
}
