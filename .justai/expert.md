---
tags:
  - react-app
  - flownet
  - index
  - form
  - ux

summary: |
  The index for `@fnet/react-app` (repo `fnetai/react-app`): the application a Flownet flow
  shows its forms in, one element of the page and one form at a time. It names the reference
  document and the tests.

queries:
  # Questions
  - "What is the fnetai/react-app repo?"
  - "Where is the documentation of @fnet/react-app?"
  - "Which version of @fnet/react-app do these documents describe?"

  # Noun/keyword phrases
  - "Index of @fnet/react-app documents"
  - "fnetai/react-app documents"

  # Imperative/task forms
  - "Find the document for the host of the forms of a flow"
---

# `@fnet/react-app`

The application a flow shows its forms in. A flow with form steps makes one App, gives it the
element of the page to draw in, and says step by step which form is on the screen. The App
owns that element: one form at a time, a background if one is asked for, and nothing else.

The documents describe `@fnet/react-app` 0.1.25, built with the Flownet CLI after 1.28.0 and
run with React 18.3.

## Documents

| Document | Holds |
| --- | --- |
| `expert/reference/react-app.md` | the reference: what the App is for, how a flow uses it, the methods, how a screen leaves when the next one comes, backgrounds, style sheets, two Apps on one page, `Mount` (a piece of flow shown inside a form), a form that cannot be drawn, use without a flow, what changed from 0.1.21, limits, symptoms |

The frame of a screen is `@fnet/react-layout-asya`; the state of the application is
`@fnet/react-app-state`. The form step of a flow is in the forms reference of the Flownet CLI.

## Sources

| Folder | Holds |
| --- | --- |
| `src/` | `app.js` (the App), `host.js` (what it draws, with the boundary around a form), `mount.js` (`Mount`), `index.js` |
| `tests/` | `app.test.mjs`: Apps mounted in a DOM |
