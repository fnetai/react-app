// What the tests need: a DOM, React, and the package as it was built.
//
// The tests run on the built package, which is what gets published. They are run in the
// workspace of the project (`frun test` is `fnode node --test`, and the CLI knows where that
// is), so the built package, React, react-dom and jsdom are found from the folder the tests
// are started in, and the package and the tests share one React.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const fromWorkspace = createRequire(join(process.cwd(), 'package.json'));

const { JSDOM } = fromWorkspace('jsdom');
const dom = new JSDOM('<!doctype html><html><body></body></html>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

export const React = fromWorkspace('react');
export const { createRoot } = fromWorkspace('react-dom/client');
export const act = React.act || fromWorkspace('react-dom/test-utils').act;

export const lib = await import(pathToFileURL(join(process.cwd(), 'dist/default/esm/index.js')).href);

/**
 * Draw an element into a new container. Returns the container's text, a way to run writes
 * with the drawing they cause, and a way to take the element away.
 */
export async function draw(element) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(element));

  return {
    text: () => container.textContent,
    during: (writes) => act(async () => { writes(); }),
    remove: () => act(async () => { root.unmount(); container.remove(); })
  };
}
