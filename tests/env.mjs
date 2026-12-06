// What the tests need: a DOM, React, and the package as it was built.
//
// The tests run on the built package (.workspace/dist), which is what gets published. React,
// react-dom and jsdom are taken from the same folder, so that the package and the tests share
// one React.
import { createRequire } from 'node:module';

const fromWorkspace = createRequire(new URL('../.workspace/package.json', import.meta.url));

const { JSDOM } = fromWorkspace('jsdom');
const dom = new JSDOM('<!doctype html><html><body></body></html>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

export const React = fromWorkspace('react');
export const { createRoot } = fromWorkspace('react-dom/client');
export const act = React.act || fromWorkspace('react-dom/test-utils').act;

export const lib = await import('../.workspace/dist/default/esm/index.js');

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
