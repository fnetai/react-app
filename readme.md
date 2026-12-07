# @fnet/react-app

The application a Flownet flow shows its forms in: one element of the page, one form at a
time.

```js
import App from '@fnet/react-app';

const app = new App();
await app.init({ container: document.getElementById('app') });

await app.setActiveForm({ form: () => <Welcome onStart={next} /> });   // shown
await app.setActiveForm({ form: () => <Question onAnswer={done} /> }); // takes its place

await app.setBackgroundImage({ value: 'https://example.com/hall.jpg' });
await app.destroy();
```

A flow with form steps does this by itself: the build writes an engine that makes the App
and shows the form of each step as the flow reaches it.

- Each App keeps what is on its screen: two Apps on one page do not draw each other.
- Nothing is fetched unless it is named (`init({ container, stylesheets: [...] })`).
- A form that cannot be drawn shows a message, not an empty page.
- `destroy()` unmounts and gives the element back.
- Screens change into each other with a view transition of the browser; the form that
  comes says how (`transition`: `slide`, `fade`, `push`, `scroll`, `zoom`, `cards`, `flip`,
  `reveal`, `blur`, `none`, or a name of the page's own). What is the same thing on both
  screens stays in its place (`data-fnet-stays`).
- `init({ container, history: true })`: the back of the browser, and the swipe back of a
  phone, lead the way back of the flow, one screen for each press.
- `Mount` shows a piece of flow inside a form, which keeps its place: a header that stays
  while the questions change, two flows side by side.

The reference:
[.justai/expert/reference/react-app.md](https://github.com/fnetai/react-app/blob/main/.justai/expert/reference/react-app.md).
