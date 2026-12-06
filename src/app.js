import React, { StrictMode } from 'react';
import ReactDOMClient from "react-dom/client";
import { Provider } from "@fnet/react-app-state";

import Host from "./host";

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
     */
    async setActiveForm(context) {
        this.#form = context.form;
        this.#formProps = context.props;
        this.#changed({ form: true });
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
