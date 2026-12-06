import React from 'react';
import App from './app';

/**
 * A place in a form where a piece of flow is shown.
 *
 * A form step shows one form in place of the one before it. A form can also keep its place
 * and let a piece of the flow run inside itself: it gets that piece as a function (a prop
 * written as m::<name> in the flow), and gives it to Mount. Mount opens a screen of its own
 * in the form, an App like the one the flow has for the whole page, and runs the function
 * with that screen. The form steps of the piece are shown there, one after another, and when
 * the piece returns, `onDone` gets what it returned.
 *
 *   flow      the function to run: a prop of the form written as m::<name> in the flow
 *   args      what to call it with (a list)
 *   onDone    called with what the piece of flow returned
 *   onError   called with what it failed with
 *   style     for the element the piece is shown in
 *
 * A form can have several Mounts: each has its own screen.
 */
export default function Mount({ flow, args, onDone, onError, style }) {
  const element = React.useRef(null);

  // The newest callbacks, without starting the flow again when a form is drawn again.
  const latest = React.useRef({});
  latest.current = { args, onDone, onError };

  React.useEffect(() => {
    if (typeof flow !== 'function') return undefined;

    const app = new App();
    let gone = false;

    // Started a moment later, so that a mount which is taken away at once (React draws a
    // component twice while developing) does not start the piece of flow twice.
    const timer = setTimeout(async () => {
      try {
        await app.init({ container: element.current });
        // The screen is given as `this`: the function of the flow shows its forms there.
        const value = await flow.apply(app, latest.current.args || []);
        if (!gone) latest.current.onDone?.(value);
      } catch (error) {
        if (gone) return;
        if (latest.current.onError) latest.current.onError(error);
        else console.error(error);
      }
    }, 0);

    return () => {
      gone = true;
      clearTimeout(timer);
      // The screen is taken away a moment later. The mount leaves while React is drawing
      // (the form around it is being replaced), and React cannot take a root away in the
      // middle of that. The element of the mount is off the page by then already.
      setTimeout(() => app.destroy(), 0);
    };
  }, [flow]);

  return <div ref={element} data-mount="" style={style} />;
}
