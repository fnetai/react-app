---
tags:
  - react-app
  - host
  - form
  - app
  - ux
  - react
  - flownet
  - reference

summary: |
  The reference for `@fnet/react-app`: the application a Flownet flow shows its forms in. A
  flow with form steps makes one App, gives it the element of the page to draw in, and says
  step by step which form is on the screen. The document covers what the App is for, how a
  flow uses it, every method, how a screen leaves when the next one comes (a view
  transition), backgrounds, style sheets, two Apps on one page, what happens when a form
  cannot be drawn, using it without a flow, what changed from 0.1.21, the limits
  and the symptoms.

queries:
  # Questions
  - "What is @fnet/react-app?"
  - "How does a flow show a form on a page?"
  - "What does setActiveForm do?"
  - "How does one form screen change into the next in a Flownet flow?"
  - "Is there a transition between the screens of a flow?"
  - "How do I turn off the animation between form screens?"
  - "Does a flow use the View Transitions API?"
  - "How does the app of a flow change from one form to the next?"
  - "How do I give the app of a flow a background image?"
  - "Does a Flownet app load fonts from Google?"
  - "Can two flows with forms be on one page?"
  - "What happens when a form throws an error?"
  - "How do I use @fnet/react-app without a flow?"
  - "How do I remove a Flownet app from a page?"
  - "How do I show a flow inside a form?"
  - "How do I mount a flow in a part of the screen?"
  - "How do I keep a header on the screen while the questions change?"
  - "Can two flows run side by side on one screen?"

  # Noun/keyword phrases
  - "@fnet/react-app"
  - "App init container"
  - "setActiveForm form props"
  - "setBackgroundImage setBackgroundColor"
  - "app.destroy"
  - "host of the forms"
  - "stylesheets option"
  - "error boundary of a form"
  - "createApp container"
  - "Mount flow onDone"
  - "mount a sub flow"
  - "m:: function with a screen of its own"

  # Imperative/task forms
  - "Show a form in an element of a page"
  - "Put a picture behind the forms of a flow"
  - "Mount two Flownet apps on one page"
  - "Add a typeface to a Flownet app"
  - "Take a Flownet app off the page"

  # Symptoms
  - "This screen could not be shown."
  - "Objects are not valid as a React child (found: [object Promise])"
  - "the page of the flow is empty"
  - "the app loads fonts.googleapis.com"
  - "the form lost what was typed when the background changed"
  - "the Material Icons font is not loaded"
---

# `@fnet/react-app`

The reference for `@fnet/react-app` 0.1.25, built with the Flownet CLI after 1.28.0 and run
with React 18.3. Each statement is a test in `tests/app.test.mjs`, which mounts Apps in a DOM.

## What it is for

A flow can have form steps: screens that are shown to a person and waited for. Something
has to own the page while the flow runs: draw the form of the step that is waiting, put the
next one in its place when the flow goes on, and take everything away at the end.

That is the App. It knows nothing about flows and nothing about what a form looks like. It
has one job: **one element of the page, one form at a time.**

The three parts of a screen in Flownet, and who owns which:

| Part | Is | Node |
| --- | --- | --- |
| the host | the element of the page, and which form is in it | `@fnet/react-app` |
| the frame | the title, the words, the buttons of one screen | `@fnet/react-layout-asya` |
| the content | what the person answers with | a form: `@fnet/form-*`, or a component of the project |

## How a flow uses it

The engine of a built flow does this (`template/fnet/node/src/default/engine.js.njk` and
`macros/block-run-form.js.njk` of the Flownet CLI):

```js
import { App } from '@fnet/react-app';

const app = new App();
await app.init({ container });            // the element createApp({ container }) was given

// for each form step, when the flow reaches it:
const formProps = { ...props, form, actionClick };   // what the flow wrote, and two more
const Form = () => React.createElement(formLib, formProps);
await app.setActiveForm({ form: Form, props: formProps });
// ... the step waits until the form calls actionClick ...
```

So a form comes to the App as a component that already holds its props. The App draws it
with none.

## The methods

| Method | Does |
| --- | --- |
| `init({ container, stylesheets? })` | takes the element to draw in. A second `init` is ignored |
| `setActiveForm({ form, props? })` | shows `form` in place of the form that was there. `props` are kept for `activeFormProps`, not passed; `arrived: 'back'` in them is read for the way the screen leaves (see "A screen leaves") |
| `activeForm`, `activeFormProps` | the form on the screen, and the props it was given with |
| `setBackgroundImage({ value })`, `getBackgroundImage()` | the address of a picture behind the forms |
| `setBackgroundColor({ value })`, `getBackgroundColor()` | a colour behind the forms |
| `subscribe(listener)`, `getScreen()` | for the host: hear when the screen changes, and an object that is new whenever it does |
| `destroy()` | unmounts the forms, removes the style sheets it added, forgets the element. The App can `init` again |

The package also exports `Mount` (see below), `Host` (the component the App draws) and
`React`, and `App` is the default export.

## One form at a time

- A form that is shown starts clean: its state is new, also when the same component is
  given a second time.
- Changing the background does not start the form again. What was typed stays.
- The element the App draws in is as high as the container (`height: 100%`). The page gives
  the container its height; the page a build writes makes it as high as the visible screen.

## A screen leaves

When a form takes the place of another, the one that goes does not vanish: it fades out
while the new one arrives (from 0.1.25).

- **The browser does it**, with a view transition (`document.startViewTransition`). It
  keeps a picture of the element of the App as it was and shows it over the new screen for
  180 milliseconds, fading, and moving half a rem in the direction the person is going: up
  when the flow goes on, down when the person came back (`arrived: 'back'` in the props
  the form was given with; a flow with `features: back: true` says so).
- **Only the element of the App takes part.** The rest of the page is not part of the
  picture and can be clicked while it runs. Two Apps on one page, or a flow mounted in a
  form, each change their own element.
- **The new form is on the screen when `setActiveForm` is done**, as before. The form that
  arrives has its own way of arriving, which is the frame's (`@fnet/react-layout-asya`).
- **The first form** has nothing that leaves, and is simply shown.
- **No transition, and the new form simply takes the place**: in a browser without view
  transitions; for a person who asked for less motion (`prefers-reduced-motion: reduce`);
  when the browser skips or refuses one; and inside an element that says
  `data-fnet-motion="none"` (on the container or anything around it), which is how a page
  turns it off.

While a transition runs, the page has `data-fnet-way` (`on` or `back`) on its root element
and `view-transition-name: fnet-screen` on the element of the App; both are taken away when
it is over. The style it needs is added to the head once (`style[data-fnet-screen]`).

Checked in Chrome with a flow of three questions (`fnet-reference` `form/25.yml` of
`fnetai/cli`): going on and coming back each ran the leaving and the arriving that belong
to it, the root element and the container were tidied afterwards, and the keyboard was in
the field of the new screen. How it looks while it runs was not seen: the tool that looks
at the browser gives no picture during a view transition. Not tried: Safari, Firefox, a
phone.

## A background

```js
await app.setBackgroundImage({ value: 'https://example.com/hall.jpg' });
await app.setBackgroundColor({ value: '#102030' });
```

The picture covers the element, centred. When the App has a background it also sets
`--asya-bg: transparent` on its element, so that the frame of a form
(`@fnet/react-layout-asya` 0.2), which paints a background of its own, lets it show.

## Style sheets

The App fetches nothing by itself. A typeface or any other style sheet is named:

```js
await app.init({ container, stylesheets: ['https://example.com/typeface.css'] });
```

Each address is added to the page once, and `destroy` removes the ones this App added.

## Two Apps on one page

Each App keeps what is on its screen itself. Two Apps on one page, each with its container,
do not draw each other again: a new form in one draws nothing in the other.

The state of the application (`@fnet/react-app-state`) is a different thing and is shared:
the App wraps its forms in the `Provider` of that package, so a form can read and write it
with the hooks, as before.

## Mount: a piece of flow inside a form

A form step shows one form in place of the one before it. A form can also keep its place
and let a piece of the flow run inside itself. That is mounting.

The form gets the piece as a function, and gives it to `Mount`:

```jsx
import Layout from '@fnet/react-layout-asya';
import { Mount } from '@fnet/react-app';

export default function Shell({ title, questions, actionAnswer }) {
  return (
    <Layout title={title}>
      <Mount flow={questions} onDone={actionAnswer} />
    </Layout>
  );
}
```

In the flow the function is a prop written as `m::<name>`, a piece of flow:

```yaml
- survey:
    form: shell
    props:
      title: Your visit
      m::questions:
        call: questions          # a flow of the same file, with form steps of its own
    result: answers
```

A flow does not need a form of its own for this: `@fnet/form-group` is such a form,
published (a title that stays over a flow, or several flows side by side; `fnetai/form-group`).
The form above shows what it is made of.

`Mount` opens a screen of its own in the form (an App, like the one the flow has for the
whole page) and runs the function with that screen. The form steps of the piece are shown
there, one after another, while the form around them stays. When the piece returns,
`onDone` gets what it returned.

| Prop of `Mount` | Is |
| --- | --- |
| `flow` | the function to run: a prop of the form written as `m::<name>` in the flow |
| `args` | a list: what to call it with |
| `onDone` | called with what the piece of flow returned |
| `onError` | called with what it failed with; without it the error goes to the console |
| `style` | for the element the piece is shown in |

- **Several Mounts** in one form have a screen each: two pieces of flow run side by side,
  and the person answers them in any order. The form decides when it is done, for example
  when each piece has returned (`fnet-reference` `form/15.yml` and `src/panes.js` in
  `fnetai/cli`).
- **A Mount that is taken away** (the form is replaced) takes its screen with it, and
  `onDone` is not called afterwards. The screen is taken away a moment after the mount left,
  not while React is still drawing the form that replaces it (until 0.1.23 it was taken
  away at once, and React warned `Attempted to synchronously unmount a root while React was
  already rendering`).
- **The piece of flow itself is not stopped.** Steps that are already running finish. A form
  step of the piece that was waiting for its answer keeps waiting, and nobody can answer it
  any more: the piece never returns. A page does not notice. A program that runs the flow
  in a DOM under Node or Bun (a test) is kept running by that wait and has to end itself.
  (Read from the code a build writes for a waiting step, not run.) So a form that mounts a
  piece lets it end before it leaves: `onDone` is the place to call `actionAnswer`.
- The piece is started once, also where React draws a component twice while developing.
- The screens of the piece are frames inside the frame of the form; `@fnet/react-layout-asya`
  0.2.4 draws such a frame as content, without a background, padding or height of its own.

How the function knows its screen: `Mount` calls it with the App as `this`
(`flow.apply(app, args)`). A function of a flow built with the Flownet CLI after 1.28.0 shows
the forms of its steps in the App it was called with; one built before shows them in place
of the form that is on the screen.

## A form that cannot be drawn

A form that throws while it is drawn does not leave an empty page. The App shows

```
This screen could not be shown.
<the message of the error>
```

with the role `alert`, and writes the error to the console. The next form the flow shows is
drawn normally.

The usual cause in a flow: `form:` names a file that holds a function and not a component,
which React reports as `Objects are not valid as a React child (found: [object Promise])`.

## Without a flow

```js
import App from '@fnet/react-app';

const app = new App();
await app.init({ container: document.getElementById('app') });
await app.setActiveForm({ form: () => <Welcome onStart={next} /> });
```

Anything that shows one screen after another can use it; the flow is only the usual caller.

## What changed from 0.1.21

| | 0.1.21 | 0.1.22 |
| --- | --- | --- |
| which form is on the screen | a number in the shared store (`formVersion`), read by every App on the page | kept by each App |
| fonts | Roboto fetched from `fonts.googleapis.com` on every `init`. The Material Icons font was meant to be fetched too and never was: both links used one id, so the second was skipped | nothing is fetched; `stylesheets` names what to add |
| a form that throws | an empty page | a message, and the next form is shown |
| `destroy()` | removed the font link; the forms stayed mounted | unmounts |
| a change of the background | drew the form again, the same instance | the same |
| with a background | | `--asya-bg: transparent` on the element |
| the picture | repeated from the top left, at its own size | covers, centred |
| new | | `stylesheets`, `subscribe`, `getScreen` |

For a caller, the methods and what they take are the same. What a person may notice:

- A form made with Material UI asked for Roboto. Without the fetch it is drawn in the next
  typeface of its list (Helvetica or Arial). A page that wants Roboto names its style sheet.
- `formVersion` is no longer written to the shared store. Nothing but the host read it.

## Limits

- **One form at a time in a screen.** The App keeps no stack of screens; the flow decides
  what comes next, also when that is the screen before (a flow with `features: back: true`
  keeps the screens it showed, see the forms reference of the Flownet CLI). A form that needs more
  at once mounts pieces of flow in itself.
- **The App does not pass props.** A form is given as a component that holds them.
- **React 18 or later.**
- **A mounted piece of flow cannot be stopped.** A Mount that leaves while its piece waits
  leaves that piece waiting (see "Mount").
- The tests of this package run in jsdom, not in a browser. Flows mounted in the form of
  another flow were played in jsdom (`fnet-reference` `form/13.yml` to `form/16.yml` in
  `fnetai/cli`); one of them, two flows side by side (`form/15.yml`), was also gone through
  by hand in Chrome with 0.1.24, with nothing on the console.

## Symptoms

| Symptom | Cause | Do |
| --- | --- | --- |
| `This screen could not be shown.` and a message | the form threw while it was drawn | read the message; in a flow, check that `form:` names a component |
| the page is empty | no form was given yet, or the container has no height | `setActiveForm`; give the container a height |
| the typeface changed to Helvetica or Arial | 0.1.22 no longer fetches Roboto | `stylesheets: [...]`, or a form that uses the system typeface |
| a picture set as the background is not seen behind a form | the frame of the form paints its own background (`@fnet/react-layout-asya` 0.2 with an App before 0.1.22) | update `@fnet/react-app` |

## Tests

`fnode build`, then `frun test`: `tests/app.test.mjs` runs on the built package with React
and a DOM (jsdom) from `.workspace`.
