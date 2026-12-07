/*
 * THE BACK OF THE BROWSER. A person on a phone goes back with the back of the browser, or
 * with a swipe from the edge, not with an arrow on the page. An app that is told to keep it
 * (init with history: true) makes that lead the way back of its flow, one screen for each
 * press, and leave the page when the flow has no way back.
 *
 * How: every screen that comes going on, and has a way back, adds an entry to the history
 * of the browser (the same address; the person had just pressed something, so the browser
 * counts the entry as theirs). When the person goes back, the browser takes one entry off,
 * and the way back of the screen is taken for them: the element marked data-fnet-back is
 * clicked, as if they had pressed the arrow, so the answer as it is goes with it. When the
 * person presses the arrow, an entry is taken off here, so the two stay together.
 *
 * Forward in the browser leads nowhere: a screen is reached by answering the one before.
 * The browser is put back where it was.
 *
 * One history for the page: every app on it tells what came (also the apps of flows
 * mounted in a form), and they are counted together.
 */
const MARK = 'fnetBack';
const WAY = '[data-fnet-back]';

// The elements of the apps that keep the back of the browser.
const kept = new Set();

// How many of our entries the browser is above the one the flow started at.
let depth = 0;

// Moves in the history made here: their popstate is not the person's.
let own = [];

// The person went back in the browser, and the flow is being led back: until its screen
// comes. `last` is the way back of the last screen that came with one, for a form that
// did not mark its button.
let leading = null;
let last = null;

const depthOf = (state) => (state !== null && typeof state === 'object' && Number.isInteger(state[MARK]) ? state[MARK] : 0);
const stateAt = (at) => ({ ...(window.history.state !== null && typeof window.history.state === 'object' ? window.history.state : {}), [MARK]: at });

const go = (by) => {
    own.push(Date.now());
    window.history.go(by);
};

const add = () => {
    depth += 1;
    window.history.pushState(stateAt(depth), '');
};

// The ways back on the page, in the order of the page.
const ways = () => {
    const found = [];
    for (const element of kept) {
        if (element.isConnected) found.push(...element.querySelectorAll(WAY));
    }
    return found.filter(way => way.disabled !== true);
};

// The one to take: the innermost, which is the last on the page (a question in a group
// before the group). With flows side by side, the one the keyboard is in.
const pick = (found) => {
    const active = document.activeElement;
    if (active && active !== document.body) {
        const near = found.filter(way => {
            const home = way.closest('[data-mount]');
            return !home || home.contains(active);
        });
        if (near.length > 0) return near[near.length - 1];
    }
    return found[found.length - 1];
};

const lead = (take) => {
    clearTimeout(leading);
    // No screen came back (the way led nowhere): the entry is added again, so that the
    // browser and the flow agree.
    leading = setTimeout(() => {
        leading = null;
        if (kept.size > 0 && (ways().length > 0 || last)) add();
    }, 1500);
    take();
};

const onPop = (event) => {
    const to = depthOf(event.state);

    own = own.filter(at => Date.now() - at < 1500);
    if (own.length > 0) {
        own.shift();
        depth = to;
        return;
    }

    if (kept.size === 0 || to === depth) return;

    // Forward: put the browser back where it was.
    if (to > depth) return go(depth - to);

    depth = to;
    const way = pick(ways());
    if (way) return lead(() => way.click());
    if (last) return lead(last);

    // The flow has no way back from here: the person leaves the page, as they asked. The
    // entries of ours that are left under this one are passed over.
    go(-(to + 1));
};

/** An app keeps the back of the browser for what is shown in its element. */
export const keep = (element) => {
    if (typeof window === 'undefined' || !window.history?.pushState) return;
    if (kept.size === 0) {
        depth = depthOf(window.history.state);
        window.addEventListener('popstate', onPop);
    }
    kept.add(element);
};

/** It lets go of it: when the last one has, the history is the page's alone again. */
export const release = (element) => {
    if (!kept.delete(element) || kept.size > 0) return;
    window.removeEventListener('popstate', onPop);
    clearTimeout(leading);
    leading = null;
    last = null;
    own = [];
};

/**
 * A screen came, in an app whose element is `element`.
 *
 * @param {Object} screen
 * @param {boolean} screen.back - The person came back to it.
 * @param {Function} [screen.way] - Its way back, when it has one.
 * @param {boolean} [screen.first] - It is the first form of its app.
 */
export const came = (element, screen) => {
    if (kept.size === 0 || ![...kept].some(other => other === element || other.contains(element))) return;

    last = typeof screen.way === 'function' ? () => screen.way() : null;

    if (screen.back) {
        // The first form of an app, and the person came back to it: a flow shown inside a
        // form (mounted) is come back into, with the form around it. That form told already.
        if (screen.first) return;

        // Led here by the back of the browser: its entry is off already.
        if (leading !== null) {
            clearTimeout(leading);
            leading = null;
            return;
        }
        // The person pressed the arrow: the entry of the screen that was left goes too.
        if (depth > 0) go(-1);
        return;
    }

    clearTimeout(leading);
    leading = null;
    if (last) add();
};
