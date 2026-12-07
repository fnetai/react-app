import React, { StrictMode } from 'react';
import ReactDOMClient from "react-dom/client";
import { flushSync } from "react-dom";
import { Provider } from "@fnet/react-app-state";

import Host from "./host";
import { keep, release, came } from "./back";

/*
 * A SCREEN LEAVES, AND ANOTHER COMES. When a form takes the place of another, the browser
 * does the change (a view transition): it keeps a picture of the element of the app as it
 * was, and shows it with the new screen for a moment. Only that element takes part; the
 * rest of the page is not touched and can be clicked.
 *
 * HOW it changes is said by the form that comes, in its props (`transition`):
 *
 *   slide    the one that goes fades out, a little in the direction the person is going
 *            (the one without a name: what happens when nothing is said)
 *   fade     one fades into the other
 *   push     the next screen comes in from the side and pushes the one before under it,
 *            as a phone goes from a list to one of its rows; back, it is pulled away again
 *   scroll   the next screen comes up from below as the one before goes up, like the next
 *            page of a column; back, the other way
 *   zoom     going on is going in: the one before grows towards the person and is gone,
 *            the next one comes from behind it; back, the other way
 *   cards    the next screen is laid over the one before like a card from below, and the
 *            one before steps back; back, the card is taken off
 *   flip     the screen turns over like a card, and the next one is on its back
 *   reveal   the next screen opens in a circle from where the person pressed; back, the
 *            screen closes into the place that was pressed
 *   blur     the one before goes out of focus, the next one comes into it
 *   none     the new form simply takes the place
 *
 * Any other name is put on the page as it is (data-fnet-transition on <html>), and the
 * page says in its own style sheet what ::view-transition-old(fnet-screen) and
 * ::view-transition-new(fnet-screen) do under that name.
 *
 * WHAT STAYS. Something that is the same thing on both screens (the way back, how far, a
 * picture the next question is about) is marked data-fnet-stays="<key>" by the form. It
 * is then not part of the picture of the screen: the browser moves it from its place on
 * the one screen to its place on the other, while the screens change around it. Its name
 * in the transition is fnet-stays-<key>, for a style sheet that wants to say more.
 *
 * Where the browser cannot do it, for a person who asked for less motion, and inside an
 * element that says data-fnet-motion="none", the new form simply takes the place.
 */
const SCREEN = 'fnet-screen';
const WAY = 'data-fnet-way';
const HOW = 'data-fnet-transition';
const BRINGS = 'data-fnet-brings';
const STAYS = 'data-fnet-stays';

// Quick to start, long to settle, without a bounce; and the same curve the other way.
const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const EASE_IN = 'cubic-bezier(1, 0, 0.68, 0.28)';

// The transitions whose screens are whole while they move (they do not fade through each
// other), and move far: they are kept inside the element of the app.
const WHOLE = ['push', 'scroll', 'cards', 'flip', 'reveal'].map(name => `[${HOW}="${name}"]`).join(',');

const old = (how, more = '') => `html[${HOW}="${how}"]${more}::view-transition-old(${SCREEN})`;
const now = (how, more = '') => `html[${HOW}="${how}"]${more}::view-transition-new(${SCREEN})`;
const BACK = `[${WAY}="back"]`;

/*
 * --fnet-go is 1 when the person goes on and -1 when back; --fnet-dir is 1 where lines run
 * from left to right and -1 where from right to left. A transition that is the same the
 * other way round is written once with them.
 */
const STYLE = `
html[${WAY}] { view-transition-name: none; --fnet-go: 1; }
html[${WAY}="back"] { --fnet-go: -1; }
html[${WAY}]::view-transition { pointer-events: none; }
html[${WAY}]::view-transition-group(${SCREEN}) { animation: none; }
html[${WAY}]:is(${WHOLE})::view-transition-group(${SCREEN}) { overflow: clip; }
html[${WAY}]:is(${WHOLE})::view-transition-old(${SCREEN}),
html[${WAY}]:is(${WHOLE})::view-transition-new(${SCREEN}) { mix-blend-mode: normal; }
html[${WAY}]::view-transition-group(.fnet-stays) { animation-duration: 420ms; animation-timing-function: ${EASE}; }

${old('slide')} { animation: 180ms ease-in both fnet-screen-leaves; }
${now('slide')} { animation: 180ms ease-out both fnet-screen-comes; }
${old('slide', BACK)} { animation-name: fnet-screen-leaves-back; }
@keyframes fnet-screen-leaves { to { opacity: 0; transform: translateY(-0.5rem); } }
@keyframes fnet-screen-leaves-back { to { opacity: 0; transform: translateY(0.5rem); } }
@keyframes fnet-screen-comes { from { opacity: 0; } }

${old('fade')} { animation: 260ms ease both fnet-fade-out; }
${now('fade')} { animation: 260ms ease both fnet-fade-in; }
@keyframes fnet-fade-out { to { opacity: 0; } }
@keyframes fnet-fade-in { from { opacity: 0; } }

${old('push')} { animation: 500ms ${EASE} both fnet-push-under; }
${now('push')} { animation: 500ms ${EASE} both fnet-push-over; box-shadow: 0 0 2.5rem rgba(0, 0, 0, 0.16); }
${old('push', BACK)} { animation-name: fnet-push-off; z-index: 1; box-shadow: 0 0 2.5rem rgba(0, 0, 0, 0.16); }
${now('push', BACK)} { animation-name: fnet-push-back; box-shadow: none; }
@keyframes fnet-push-under { to { transform: translateX(calc(-30% * var(--fnet-dir, 1))); filter: brightness(0.92); } }
@keyframes fnet-push-over { from { transform: translateX(calc(100% * var(--fnet-dir, 1))); } }
@keyframes fnet-push-off { to { transform: translateX(calc(100% * var(--fnet-dir, 1))); } }
@keyframes fnet-push-back { from { transform: translateX(calc(-30% * var(--fnet-dir, 1))); filter: brightness(0.92); } }

${old('scroll')} { animation: 520ms ${EASE} both fnet-scroll-out; }
${now('scroll')} { animation: 520ms ${EASE} both fnet-scroll-in; }
@keyframes fnet-scroll-out { to { transform: translateY(calc(-100% * var(--fnet-go, 1))); } }
@keyframes fnet-scroll-in { from { transform: translateY(calc(100% * var(--fnet-go, 1))); } }

${old('zoom')} { animation: 420ms ${EASE} both fnet-zoom-out; }
${now('zoom')} { animation: 420ms ${EASE} both fnet-zoom-in; }
@keyframes fnet-zoom-out { to { opacity: 0; transform: scale(calc(1 + 0.08 * var(--fnet-go, 1))); } }
@keyframes fnet-zoom-in { from { opacity: 0; transform: scale(calc(1 - 0.08 * var(--fnet-go, 1))); } }

${old('cards')} { animation: 520ms ${EASE} both fnet-cards-under; }
${now('cards')} { animation: 520ms ${EASE} both fnet-cards-over; box-shadow: 0 0 2.5rem rgba(0, 0, 0, 0.2); }
${old('cards', BACK)} { animation-name: fnet-cards-off; z-index: 1; box-shadow: 0 0 2.5rem rgba(0, 0, 0, 0.2); }
${now('cards', BACK)} { animation-name: fnet-cards-back; box-shadow: none; }
@keyframes fnet-cards-under { to { transform: scale(0.94); filter: brightness(0.86); border-radius: 1.25rem; } }
@keyframes fnet-cards-over { from { transform: translateY(100%); border-radius: 1.25rem; } }
@keyframes fnet-cards-off { to { transform: translateY(100%); border-radius: 1.25rem; } }
@keyframes fnet-cards-back { from { transform: scale(0.94); filter: brightness(0.86); border-radius: 1.25rem; } }

${old('flip')}, ${now('flip')} { backface-visibility: hidden; }
${old('flip')} { animation: 640ms cubic-bezier(0.65, 0, 0.35, 1) both fnet-flip-out; }
${now('flip')} { animation: 640ms cubic-bezier(0.65, 0, 0.35, 1) both fnet-flip-in; }
@keyframes fnet-flip-out {
  from { transform: perspective(100rem) rotateY(0deg); }
  to { transform: perspective(100rem) rotateY(calc(-180deg * var(--fnet-go, 1) * var(--fnet-dir, 1))); }
}
@keyframes fnet-flip-in {
  from { transform: perspective(100rem) rotateY(calc(180deg * var(--fnet-go, 1) * var(--fnet-dir, 1))); }
  to { transform: perspective(100rem) rotateY(0deg); }
}

${old('reveal')} { animation: 560ms linear both fnet-reveal-waits; }
${now('reveal')} { animation: 560ms ${EASE} both fnet-reveal-opens; }
${old('reveal', BACK)} { animation: 480ms ${EASE_IN} both fnet-reveal-closes; z-index: 1; }
${now('reveal', BACK)} { animation: 480ms linear both fnet-reveal-waits; }
@keyframes fnet-reveal-waits { from, to { opacity: 1; } }
@keyframes fnet-reveal-opens {
  from { clip-path: circle(0px at var(--fnet-x, 50%) var(--fnet-y, 50%)); }
  to { clip-path: circle(var(--fnet-r, 150%) at var(--fnet-x, 50%) var(--fnet-y, 50%)); }
}
@keyframes fnet-reveal-closes {
  from { clip-path: circle(var(--fnet-r, 150%) at var(--fnet-x, 50%) var(--fnet-y, 50%)); }
  to { clip-path: circle(0px at var(--fnet-x, 50%) var(--fnet-y, 50%)); }
}

${old('blur')} { animation: 380ms ease both fnet-blur-out; }
${now('blur')} { animation: 380ms ease both fnet-blur-in; }
@keyframes fnet-blur-out { to { opacity: 0; filter: blur(0.75rem); transform: scale(1.03); } }
@keyframes fnet-blur-in { from { opacity: 0; filter: blur(0.75rem); transform: scale(0.97); } }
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

// How the screen changes: the name the form gave, `slide` when it gave none, and nothing
// for a form that asks for no transition (none, false).
const howOf = (said) => {
    if (said === false || said === 'none') return null;
    if (typeof said !== 'string' || said.trim() === '') return 'slide';
    return said.trim();
};

/*
 * WHERE THE PERSON PRESSED LAST, for a screen that opens from there. A press of the
 * pointer is kept; a key that was pressed after it means the person is at the keyboard,
 * and the place is then the element the keyboard is in.
 */
let pressed = null;
let watching = false;

const watchPresses = () => {
    if (watching || typeof document === 'undefined') return;
    watching = true;
    document.addEventListener('pointerdown', (event) => { pressed = { x: event.clientX, y: event.clientY }; }, { capture: true, passive: true });
    document.addEventListener('keydown', () => { pressed = null; }, { capture: true, passive: true });
};

// The place a screen opens from, in the element of the app, and how far its farthest
// corner is from there.
const openingOf = (container) => {
    const box = container.getBoundingClientRect();
    const inside = (x, y) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;

    let x = box.left + box.width / 2;
    let y = box.top + box.height / 2;

    if (pressed && inside(pressed.x, pressed.y)) ({ x, y } = pressed);
    else {
        const active = document.activeElement;
        if (active && active !== document.body && container.contains(active)) {
            const at = active.getBoundingClientRect();
            if (at.width || at.height) { x = at.left + at.width / 2; y = at.top + at.height / 2; }
        }
    }

    x -= box.left;
    y -= box.top;
    const r = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y));
    return { x, y, r };
};

// What stays, among what an app shows: the things marked data-fnet-stays in its element,
// each key once. What a flow inside the form shows (a mount) is that flow's own.
const staysIn = (container) => {
    const home = container.closest('[data-mount]');
    const found = new Map();
    for (const element of container.querySelectorAll(`[${STAYS}]`)) {
        if (element.closest('[data-mount]') !== home) continue;
        const key = (element.getAttribute(STAYS) || '').replace(/[^a-zA-Z0-9_-]/g, '-');
        if (key && !found.has(key)) found.set(key, element);
    }
    return found;
};

const name = (staying) => {
    for (const [key, element] of staying) {
        element.style.viewTransitionName = `fnet-stays-${key}`;
        element.style.viewTransitionClass = 'fnet-stays';
    }
};

const unname = (staying) => {
    for (const element of staying.values()) {
        element.style.viewTransitionName = '';
        element.style.viewTransitionClass = '';
    }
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
     * @param {boolean} [options.history] - true: the back of the browser (and the swipe back
     *   of a phone) leads the way back of the flow shown here, one screen for each press
     *   (see back.js). Without it the history of the browser is not touched.
     */
    async init(options = {}) {
        if (this.#container) return; // Already initialized

        this.#container = options.container;

        for (const href of options.stylesheets || []) this.#addStylesheet(href);

        watchPresses();
        if (options.history === true) keep(this.#container);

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
     *   `arrived: 'back'` in them says that the person came back to this form: the screens
     *   then change the other way. `transition` in them says how the screens change (slide
     *   when it is not said; see the top of this file).
     */
    async setActiveForm(context) {
        const container = this.#container;
        const how = howOf(context.props?.transition);
        const leaves = !!this.#form && !!how && canLeave(container);

        const change = () => {
            // A screen that the app brings in itself does not also arrive on its own: the
            // frame of the form reads this (the one without a name is the frame's and the
            // app's together, as it always was).
            if (leaves && how !== 'slide') container?.setAttribute?.(BRINGS, how);
            else container?.removeAttribute?.(BRINGS);

            this.#form = context.form;
            this.#formProps = context.props;
            this.#changed({ form: true });
        };

        // What the keeper of the back of the browser is told, once the form is on the screen.
        // (first: the first form of this app. One that came back at once is a flow that is
        // come back into, inside a form that came back itself: one going back, not two.)
        const first = !this.#form;
        const tell = () => came(container, { back: context.props?.arrived === 'back', way: context.props?.actionBack, first });

        // The first form has nothing that leaves.
        if (!leaves) {
            change();
            return tell();
        }

        const root = document.documentElement;
        let transition;
        let staying = new Map();

        // Whatever happens to the transition, the form is shown, once.
        let shown = false;
        const show = () => {
            if (shown) return;
            shown = true;
            flushSync(change);
        };

        const tidy = () => {
            container.style.viewTransitionName = '';
            unname(staying);
            // A newer transition has taken the page over: the way it goes is its to say.
            if (running !== null && running !== transition) return;
            running = null;
            root.removeAttribute(WAY);
            root.removeAttribute(HOW);
            for (const property of ['--fnet-dir', '--fnet-x', '--fnet-y', '--fnet-r']) root.style.removeProperty(property);
        };

        try {
            addStyle();
            root.setAttribute(WAY, context.props?.arrived === 'back' ? 'back' : 'on');
            root.setAttribute(HOW, how);
            root.style.setProperty('--fnet-dir', window.getComputedStyle(container).direction === 'rtl' ? '-1' : '1');

            if (how === 'reveal') {
                const { x, y, r } = openingOf(container);
                root.style.setProperty('--fnet-x', `${x}px`);
                root.style.setProperty('--fnet-y', `${y}px`);
                root.style.setProperty('--fnet-r', `${r}px`);
            }

            container.style.viewTransitionName = SCREEN;
            staying = staysIn(container);
            name(staying);

            transition = document.startViewTransition(() => {
                show();
                // The same things on the new screen take the names over.
                unname(staying);
                staying = staysIn(container);
                name(staying);
            });
            running = transition;
        }
        catch {
            tidy();
            show();
            return tell();
        }

        // A transition that the browser skips (another one started, the page is hidden) is
        // not an error: the form is on the screen either way.
        transition.ready?.catch?.(() => {});
        transition.finished?.then?.(tidy, tidy);

        try { await transition.updateCallbackDone; }
        catch { /* the form could not be drawn: the host says so on the screen */ }
        show();
        tell();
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
        this.#container?.removeAttribute?.(BRINGS);
        if (this.#container) release(this.#container);
        this.#container = null;
        this.#form = null;
        this.#formProps = null;
        this.#backgroundImage = null;
        this.#backgroundColor = null;
        this.#screen = { version: 0, form: 0 };
    }
}
