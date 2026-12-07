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
  flow uses it, every method, how one screen changes into the next (a view transition, in
  ten ways with a name: slide, fade, push, scroll, zoom, cards, flip, reveal, blur, none, or
  one of the page's own), what stays in its place while the screens change
  (`data-fnet-stays`), backgrounds, style sheets, two Apps on one page, what happens when a form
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
  - "Which transitions between form screens does @fnet/react-app have?"
  - "How do I choose the transition of a form screen?"
  - "How do I write a transition of my own between the screens of a flow?"
  - "How do I keep an element in place while the screens of a flow change?"
  - "How do I move a picture from one form screen to the next (shared element)?"
  - "What is data-fnet-stays?"
  - "What is data-fnet-brings?"
  - "How do I make the back button of the browser go back one form in a flow?"
  - "How does the swipe back of a phone work with the forms of a flow?"
  - "What does init({ history: true }) of @fnet/react-app do?"
  - "Why does the forward button of the browser do nothing in a flow?"
  - "What is data-fnet-back?"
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
  - "transition prop of a form"
  - "slide fade push scroll zoom cards flip reveal blur none"
  - "data-fnet-transition data-fnet-way"
  - "data-fnet-stays fnet-stays view-transition-name"
  - "shared element transition between form screens"
  - "::view-transition-old(fnet-screen)"
  - "init history true"
  - "browser back button history pushState popstate"
  - "data-fnet-back"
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

When a form takes the place of another, the one that goes does not vanish: the screens
change into each other (from 0.1.25; with a choice of how from 0.1.26).

- **The browser does it**, with a view transition (`document.startViewTransition`). It
  keeps a picture of the element of the App as it was and shows it with the new screen for
  a moment, each moved or faded as the transition says.
- **The form that comes says how**, in its props: `transition: 'push'`. Nothing said is
  `slide`. A flow writes the prop for every form step with `features: transition` (the
  forms reference of the Flownet CLI).
- **A transition knows which way the person goes.** `arrived: 'back'` in the props of the
  form that comes says that the person came back to it (a flow with `features: back: true`
  says so); the screens then change the other way round.
- **Only the element of the App takes part.** The rest of the page is not part of the
  picture and can be clicked while it runs. Two Apps on one page, or a flow mounted in a
  form, each change their own element. A screen that moves far is kept inside that element.
- **The new form is on the screen when `setActiveForm` is done**, as before.
- **The first form** has nothing that leaves, and is simply shown.
- **No transition, and the new form simply takes the place**: with `transition: 'none'` (or
  `false`); in a browser without view transitions; for a person who asked for less motion
  (`prefers-reduced-motion: reduce`); when the browser skips or refuses one; and inside an
  element that says `data-fnet-motion="none"` (on the container or anything around it),
  which is how a page turns it off.

### The transitions

| `transition` | Going on | Coming back | Takes |
| --- | --- | --- | --- |
| `slide` (or nothing) | the one that goes fades out and moves half a rem up, the new one fades in | it moves down instead | 180 ms |
| `fade` | one fades into the other | the same | 260 ms |
| `push` | the next screen comes in from the far side and covers the one before, which moves a third of the way the other way and darkens a little: a phone going from a list to one of its rows | the screen on top is pulled away to the side it came from, and the one under it comes back | 500 ms |
| `scroll` | the next screen comes up from below while the one before goes up and out, like the next page of a column | both go down | 520 ms |
| `zoom` | going on is going in: the one before grows towards the person and is gone, the next one comes from a little smaller | the one that goes shrinks away, the one before comes from a little larger | 420 ms |
| `cards` | the next screen is laid over the one before like a card from below, with round corners until it lies; the one under it steps back and darkens | the card is taken off downwards, the one under it comes forward | 520 ms |
| `flip` | the screen turns over about its upright middle, and the next one is on its back | it turns the other way | 640 ms |
| `reveal` | the next screen opens in a circle from where the person pressed (the button), over the one before | the screen closes into the place that was pressed (the arrow of the way back) | 560 ms, 480 back |
| `blur` | the one before goes out of focus and fades, the next one comes into focus | the same | 380 ms |
| `none` | the new form takes the place | | |

- The ones that move far or settle (`push`, `scroll`, `zoom`, `cards`, `reveal`) use one
  curve: quick to start, long to settle, no bounce (`cubic-bezier(0.32, 0.72, 0, 1)`).
- **Sides follow the direction of the text.** Where lines run from right to left (the
  computed `direction` of the element of the App), `push` and `flip` are mirrored.
- **Where the person pressed** is the last press of the pointer inside the element of the
  App. After a key was pressed (Enter sent the answer) it is the middle of the element the
  keyboard is in, and without one the middle of the screen.

### A transition of the page's own

A name that is none of the above is put on the page as it is, and the page's own style
sheet says what the two pictures do:

```css
html[data-fnet-transition="mine"]::view-transition-old(fnet-screen) { animation: 300ms both mine-out; }
html[data-fnet-transition="mine"]::view-transition-new(fnet-screen) { animation: 300ms both mine-in; }
html[data-fnet-transition="mine"][data-fnet-way="back"]::view-transition-old(fnet-screen) { animation-name: mine-out-back; }
```

`--fnet-go` is `1` going on and `-1` coming back, `--fnet-dir` is `1` or `-1` with the
direction of the text; a keyframe can be written once with them
(`translateX(calc(100% * var(--fnet-go)))`). Without rules for the name, the browser fades
one into the other.

### What stays

Something that is the same thing on both screens should not leave and arrive: the arrow of
the way back, how far, a picture the next question is still about. A form marks it:

```html
<img data-fnet-stays="product" src="..." />
```

The App gives each marked thing in its element a name of its own in the transition,
`fnet-stays-<key>`, on the screen that goes and on the one that comes. The browser then
takes it out of the picture of the screen and moves it from its place and size on the one
to its place and size on the other (420 ms, the curve above), fading one into the other,
while the screens change around it. A thing only one of the two screens has fades in or
out where it is.

- The frame of the forms (`@fnet/react-layout-asya` 0.2.7) marks the arrow of the way back
  (`asya-back`) and how far (`asya-progress`), so with any transition they hold their
  place.
- **A key once on a screen.** With the same key twice, the first one stays and the other
  is part of the screen.
- **What a flow mounted in the form shows is that flow's own** (inside `[data-mount]`): its
  App names it when its own screens change.
- A style sheet can say more with the name: `::view-transition-old(fnet-stays-product)`,
  `::view-transition-group(.fnet-stays)` for all of them.

### What is on the page while it runs

| On | Is | Until |
| --- | --- | --- |
| `<html>` | `data-fnet-way` (`on` or `back`), `data-fnet-transition` (the name), `--fnet-go`, `--fnet-dir`; with `reveal` also `--fnet-x`, `--fnet-y`, `--fnet-r` (the place and how far the farthest corner is, in pixels) | the transition is over |
| the element of the App | `view-transition-name: fnet-screen` | the transition is over |
| each thing that stays | `view-transition-name: fnet-stays-<key>`, `view-transition-class: fnet-stays` | the transition is over |
| the element of the App | `data-fnet-brings="<name>"`: the App brings this screen in itself, so the frame of the form does not also arrive on its own. Not with `slide`, which is the frame's arrival and the App's leaving together, as in 0.1.25 | the next form |
| `<head>` | `style[data-fnet-screen]`, added once | |

Checked in Chrome with the gallery flow of `fnetai/cli` (`fnet-reference`
`form/36.yml`, where the transition is picked on the screen): each of the nine was run going
on and coming back, stopped half way, and the two pictures read from the page (where they
were, how see-through, how clipped); the arrow and how far were in groups of their own;
the page was tidied afterwards. How it looks while it runs was not seen: the tool that
looks at the browser gives no picture during a view transition. Not tried: Safari, Firefox,
a phone.

## The back of the browser

A person on a phone goes back with the back of the browser, or with a swipe from the edge,
not with an arrow on the page. Told to, the App makes that lead the way back of its flow
(from 0.1.27):

```js
await app.init({ container, history: true });
```

A flow says it with `features: history: true` (the forms reference of the Flownet CLI).
Without it the history of the browser is not touched, and its back leaves the page.

- **Going on adds an entry.** Every form that comes going on and has a way back
  (`actionBack` in its props) adds an entry to the history of the browser, at the same
  address. The person had just pressed something to get there, so the browser counts the
  entry as theirs (Chrome passes over entries a page adds on its own).
- **Back in the browser takes one off and leads back.** The element marked `data-fnet-back`
  on the screen is clicked for the person (the arrow of the frame,
  `@fnet/react-layout-asya` 0.2.8), so the answer as it is, sent or not, goes with it as
  with the arrow. Of several, the innermost is taken: a question in a group before the
  group; with flows side by side, the one the keyboard is in. A form that marks nothing
  has the `actionBack` of its props called.
- **The arrow and the browser stay together.** When the person presses the arrow on the
  page (a form comes with `arrived: 'back'` that the browser did not lead to), one entry
  is taken off here.
- **A flow that is come back into counts once.** When a form that shows a flow in itself
  comes back, the flow inside may come back at once to the screen it was left at (the
  Flownet CLI does that for a mounted flow): the first form of the new App inside, with
  `arrived: 'back'`. That is the same going back, and no second entry is taken off (from
  0.1.28; with 0.1.27 the browser was one entry short after it, and its back left the page
  one screen early).
- **Forward leads nowhere.** A screen is reached by answering the one before, so the
  browser is put back where it was.
- **Where the flow has no way back, back leaves the page**, in one press: from the first
  screen, and from a screen after a door that closed (`back: false` in the flow). Entries
  of the flow that are left in the history are passed over.
- **One history for the page.** Every App on the page tells what came, also the Apps of
  flows mounted in a form, and they are counted together. Only the App the page starts
  needs `history: true`.
- The entry is `history.state` with what was there and `fnetBack` (how many entries the
  flow has added), so a page with a router of its own sees its state unchanged and the
  same address.

Checked in Chrome with the back and forward of the browser itself (`fnet-reference`
`form/37.yml` of `fnetai/cli`): three questions answered with the keyboard, back twice
without touching the page (the second question with its unsent word, then the first),
forward (nothing), the arrow on the page (one entry less), and back from the last screen
after its door closed (the page before, in one press). Not tried: Safari, Firefox, the
swipe of a real phone.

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

## What changed in 0.1.26

| | 0.1.25 | 0.1.26 |
| --- | --- | --- |
| how the screens change | one way: the one that goes fades out | `transition` in the props of the form that comes: ten names, or one of the page's own |
| a form that says nothing | fades out, half a rem up or down | the same (`slide`) |
| the style rules | on `html[data-fnet-way]` | on `html[data-fnet-transition="<name>"]`; `data-fnet-way` is still set |
| what is the same on both screens | part of the picture that leaves | `data-fnet-stays` keeps it in its place |
| on the element of the App | | `data-fnet-brings` with a transition other than `slide` |

## What changed in 0.1.27

| | 0.1.26 | 0.1.27 |
| --- | --- | --- |
| the back of the browser | leaves the page | with `init({ history: true })`: leads the way back of the flow |
| without `history: true` | | as 0.1.26: the history is not touched |

## Limits

- **One form at a time in a screen.** The App keeps no stack of screens; the flow decides
  what comes next, also when that is the screen before (a flow with `features: back: true`
  keeps the screens it showed, see the forms reference of the Flownet CLI). A form that needs more
  at once mounts pieces of flow in itself.
- **The App does not pass props.** A form is given as a component that holds them.
- **React 18 or later.**
- **A mounted piece of flow cannot be stopped.** A Mount that leaves while its piece waits
  leaves that piece waiting (see "Mount").
- **The back of the browser goes one screen for each press.** A jump over several entries
  (a long press on the back button) leads back once; the arrow leads the rest.
- **A reload starts the flow again**, with the entries it had added still in the history:
  back then passes over them and leaves the page.
- **A transition cannot be stopped half way.** A second form that comes while one runs
  ends the first transition and starts its own.
- **`flip` and `reveal` need the whole screen in the picture.** Inside a small element on a
  large page they still work, but are made for a screen that is the page.
- **A person who asked for less motion gets no transition at all**, not a quieter one.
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
| the screens change with a plain fade though a name was given | the name is not one of the ten, and the page has no rules for it | check the spelling; or write the rules (see "A transition of the page's own") |
| the back of the browser leaves the page though the screen has an arrow | the App was not told to keep it | `features: history: true` on the flow, or `init({ history: true })` |
| the back of the browser needs two presses | the form does not mark its way back and its `actionBack` does nothing the first time | mark the button `data-fnet-back`; with the frame, update to `@fnet/react-layout-asya` 0.2.8 |
| nothing moves between the screens | the person asked for less motion, the browser has no view transitions, or something around the app says `data-fnet-motion="none"` | expected; `document.startViewTransition` tells whether the browser can |
| the arrow of the way back slides away with the screen | the frame is older than `@fnet/react-layout-asya` 0.2.7 and marks nothing | update the frame |
| a picture set as the background is not seen behind a form | the frame of the form paints its own background (`@fnet/react-layout-asya` 0.2 with an App before 0.1.22) | update `@fnet/react-app` |

## Tests

`fnode build`, then `frun test`: `tests/app.test.mjs` runs on the built package with React
and a DOM (jsdom) from the workspace of the project, where `frun test` runs them.
