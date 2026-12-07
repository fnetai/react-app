// Run with: frun test   (after fnode build)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

import { React, lib, act } from './env.mjs';

const { App, Host } = lib;
const h = React.createElement;

// The state package as the app itself sees it.
const fromWorkspace = createRequire(new URL('../.workspace/package.json', import.meta.url));
const state = await import(fromWorkspace.resolve('@fnet/react-app-state'));

const container = () => {
  const element = document.createElement('div');
  document.body.appendChild(element);
  return element;
};

const text = (element) => element.textContent;

test('the exports', () => {
  assert.equal(lib.default, App);
  assert.equal(typeof Host, 'function');
  assert.equal(lib.React, React);
});

test('an app shows one form at a time, the last one it was given', async () => {
  const app = new App();
  const element = container();
  await act(async () => { await app.init({ container: element }); });
  assert.equal(text(element), '');

  await act(async () => { await app.setActiveForm({ form: () => h('p', null, 'first'), props: { a: 1 } }); });
  assert.equal(text(element), 'first');
  assert.deepEqual(app.activeFormProps, { a: 1 });

  await act(async () => { await app.setActiveForm({ form: () => h('p', null, 'second') }); });
  assert.equal(text(element), 'second');

  await act(async () => { await app.destroy(); });
});

test('init twice keeps the first element', async () => {
  const app = new App();
  const first = container();
  const second = container();
  await act(async () => { await app.init({ container: first }); await app.init({ container: second }); });
  await act(async () => { await app.setActiveForm({ form: () => h('p', null, 'here') }); });
  assert.equal(text(first), 'here');
  assert.equal(text(second), '');
  await act(async () => { await app.destroy(); });
});

test('two apps on one page do not share a screen', async () => {
  const left = new App();
  const right = new App();
  const leftElement = container();
  const rightElement = container();

  let leftDraws = 0;
  await act(async () => { await left.init({ container: leftElement }); await right.init({ container: rightElement }); });
  await act(async () => { await left.setActiveForm({ form: () => { leftDraws++; return h('p', null, 'left'); } }); });
  await act(async () => { await right.setActiveForm({ form: () => h('p', null, 'right') }); });

  assert.equal(text(leftElement), 'left');
  assert.equal(text(rightElement), 'right');

  const before = leftDraws;
  await act(async () => { await right.setActiveForm({ form: () => h('p', null, 'right again') }); });
  assert.equal(text(rightElement), 'right again');
  assert.equal(leftDraws, before, 'a new form on the right draws nothing on the left');

  await act(async () => { await left.destroy(); await right.destroy(); });
});

test('a background: set on the element around the form, and seen through the frame', async () => {
  const app = new App();
  const element = container();
  await act(async () => { await app.init({ container: element }); });
  await act(async () => { await app.setActiveForm({ form: () => h('input', { id: 'field' }) }); });

  const host = element.firstElementChild;
  assert.equal(host.style.height, '100%');
  assert.equal(host.style.getPropertyValue('--asya-bg'), '');

  const field = element.querySelector('#field');
  field.value = 'typed';

  await act(async () => { await app.setBackgroundColor({ value: 'rgb(10, 20, 30)' }); });
  assert.equal(host.style.backgroundColor, 'rgb(10, 20, 30)');
  assert.equal(host.style.getPropertyValue('--asya-bg'), 'transparent');
  assert.equal(app.getBackgroundColor(), 'rgb(10, 20, 30)');

  await act(async () => { await app.setBackgroundImage({ value: 'https://example.com/a.png' }); });
  assert.match(host.style.backgroundImage, /a\.png/);
  assert.equal(app.getBackgroundImage(), 'https://example.com/a.png');

  assert.equal(element.querySelector('#field'), field, 'the form is the same one');
  assert.equal(field.value, 'typed', 'what was typed stays');

  await act(async () => { await app.destroy(); });
});

test('nothing is fetched unless a style sheet is named', async () => {
  const linksBefore = document.head.querySelectorAll('link').length;

  const plain = new App();
  const plainElement = container();
  await act(async () => { await plain.init({ container: plainElement }); });
  assert.equal(document.head.querySelectorAll('link').length, linksBefore);

  const styled = new App();
  const styledElement = container();
  const href = 'https://example.com/typeface.css';
  await act(async () => { await styled.init({ container: styledElement, stylesheets: [href, href] }); });
  const links = [...document.head.querySelectorAll('link[rel="stylesheet"]')].filter(link => link.getAttribute('href') === href);
  assert.equal(links.length, 1, 'named twice, added once');

  await act(async () => { await styled.destroy(); await plain.destroy(); });
  assert.equal(document.head.querySelectorAll('link').length, linksBefore, 'destroy takes it away again');
});

test('destroy takes the forms off the page, and the app can start again', async () => {
  const app = new App();
  const element = container();
  let unmounted = 0;
  const Form = () => { React.useEffect(() => () => { unmounted++; }, []); return h('p', null, 'on the page'); };

  await act(async () => { await app.init({ container: element }); });
  await act(async () => { await app.setActiveForm({ form: Form }); });
  assert.equal(text(element), 'on the page');

  await act(async () => { await app.destroy(); });
  assert.equal(text(element), '');
  assert.ok(unmounted >= 1, 'the form was unmounted');
  assert.equal(app.activeForm, null);

  await act(async () => { await app.init({ container: element }); });
  await act(async () => { await app.setActiveForm({ form: () => h('p', null, 'again') }); });
  assert.equal(text(element), 'again');
  await act(async () => { await app.destroy(); });
});

test('a form that cannot be drawn says so, and the next form is shown', async () => {
  const app = new App();
  const element = container();
  const quiet = console.error;
  console.error = () => {};

  await act(async () => { await app.init({ container: element }); });
  await act(async () => { await app.setActiveForm({ form: () => { throw new Error('no such field'); } }); });

  assert.match(text(element), /This screen could not be shown\./);
  assert.match(text(element), /no such field/);
  assert.ok(element.querySelector('[role="alert"]'));

  await act(async () => { await app.setActiveForm({ form: () => h('p', null, 'next') }); });
  console.error = quiet;
  assert.equal(text(element), 'next');

  await act(async () => { await app.destroy(); });
});

test('a form reads the state of the application, as with the earlier releases', async () => {
  const app = new App();
  const element = container();
  state.updateStore('visitor.name', 'Ada');

  const Form = () => h('p', null, state.useSelector(s => s.default.visitor.name));
  await act(async () => { await app.init({ container: element }); });
  await act(async () => { await app.setActiveForm({ form: Form }); });
  assert.equal(text(element), 'Ada');

  await act(async () => { state.updateStore('visitor.name', 'Grace'); });
  assert.equal(text(element), 'Grace');

  await act(async () => { await app.destroy(); });
  state.clearStore();
});

test('the way a flow uses it: one form after another, each given with its props inside', async () => {
  const app = new App();
  const element = container();
  await act(async () => { await app.init({ container: element }); });

  const show = (title, onNext) => {
    const formProps = { title, actionClick: onNext };
    const Form = () => h('button', { onClick: formProps.actionClick }, formProps.title);
    return app.setActiveForm({ form: Form, props: formProps });
  };

  let done = false;
  await act(async () => { await show('Step one', () => { act(() => { show('Step two', () => { done = true; }); }); }); });
  assert.equal(text(element), 'Step one');

  await act(async () => { element.querySelector('button').dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
  assert.equal(text(element), 'Step two');

  await act(async () => { element.querySelector('button').dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
  assert.equal(done, true);

  await act(async () => { await app.destroy(); });
});

// ── Mount: a piece of flow shown inside a form ─────────────────────────────────────────────

const { Mount } = lib;
const tick = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 5)); });
// A mount takes its screen away a moment after it left; the test waits for that.
const leave = async (app) => { await act(async () => { await app.destroy(); }); await tick(); };

// A piece of flow as the build makes it: a function that, given a screen as `this`, shows
// its forms there one after another and returns at the end.
const pieceOf = (titles, calls = []) => async function (...args) {
  calls.push(args);
  const answers = [];
  for (const title of titles) {
    answers.push(await new Promise(resolve => {
      this.setActiveForm({ form: () => h('button', { 'data-inner': '', onClick: () => resolve(title) }, title) });
    }));
  }
  return answers;
};

test('Mount shows a piece of flow inside the form, which keeps its place', async () => {
  const app = new App();
  const element = container();
  const done = [];
  const calls = [];
  const piece = pieceOf(['one', 'two'], calls);

  const Shell = () => h('section', null, h('h1', null, 'Shell'), h(Mount, { flow: piece, args: ['a', 1], onDone: (value) => done.push(value) }));
  await act(async () => { await app.init({ container: element }); });
  await act(async () => { await app.setActiveForm({ form: Shell }); });
  await tick();

  assert.equal(element.querySelector('h1').textContent, 'Shell');
  assert.equal(element.querySelector('[data-mount] [data-inner]').textContent, 'one', 'the first form of the piece is inside the mount');
  assert.deepEqual(calls, [['a', 1]], 'the piece was started once, with its arguments');

  await act(async () => { element.querySelector('[data-inner]').dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
  assert.equal(element.querySelector('[data-mount] [data-inner]').textContent, 'two');
  assert.equal(element.querySelector('h1').textContent, 'Shell', 'the form around it stays');

  await act(async () => { element.querySelector('[data-inner]').dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
  await tick();
  assert.deepEqual(done, [['one', 'two']], 'onDone gets what the piece returned');

  await leave(app);
});

test('two Mounts in one form have a screen each', async () => {
  const app = new App();
  const element = container();
  const Shell = () => h('div', null,
    h(Mount, { flow: pieceOf(['left']) }),
    h(Mount, { flow: pieceOf(['right']) }));

  await act(async () => { await app.init({ container: element }); });
  await act(async () => { await app.setActiveForm({ form: Shell }); });
  await tick();

  assert.deepEqual([...element.querySelectorAll('[data-mount]')].map(mount => mount.textContent), ['left', 'right']);
  await leave(app);
});

test('a Mount that is taken away takes its screen with it, and does not report afterwards', async () => {
  const app = new App();
  const element = container();
  const done = [];
  let release;
  const piece = async function () {
    await new Promise(resolve => { release = resolve; this.setActiveForm({ form: () => h('p', { 'data-inner': '' }, 'inside') }); });
    return 'late';
  };

  await act(async () => { await app.init({ container: element }); });
  await act(async () => { await app.setActiveForm({ form: () => h(Mount, { flow: piece, onDone: (value) => done.push(value) }) }); });
  await tick();
  assert.equal(element.querySelector('[data-inner]').textContent, 'inside');

  await act(async () => { await app.setActiveForm({ form: () => h('p', null, 'next form') }); });
  assert.equal(text(element), 'next form');
  assert.equal(element.querySelector('[data-inner]'), null);

  await act(async () => { release(); });
  await tick();
  assert.deepEqual(done, []);
  await leave(app);
});

test('a Mount that is taken away while its form is replaced leaves without a warning of React', async () => {
  const app = new App();
  const element = container();
  const piece = async function () {
    await new Promise(() => { this.setActiveForm({ form: () => h('p', { 'data-inner': '' }, 'inside') }); });
  };

  await act(async () => { await app.init({ container: element }); });
  await act(async () => { await app.setActiveForm({ form: () => h(Mount, { flow: piece }) }); });
  await tick();

  const said = [];
  const error = console.error;
  console.error = (...parts) => said.push(parts.map(String).join(' '));
  try {
    // The form around the mount is replaced: React takes the mount away while it draws.
    await act(async () => { await app.setActiveForm({ form: () => h('p', null, 'next form') }); });
    await tick();
  } finally {
    console.error = error;
  }

  assert.deepEqual(said, [], 'nothing is said on the console');
  assert.equal(text(element), 'next form');
  assert.equal(element.querySelector('[data-mount]'), null);
  await leave(app);
});

test('a piece of flow that fails tells onError', async () => {
  const app = new App();
  const element = container();
  const errors = [];
  const piece = async function () { throw new Error('no such step'); };

  await act(async () => { await app.init({ container: element }); });
  await act(async () => { await app.setActiveForm({ form: () => h(Mount, { flow: piece, onError: (error) => errors.push(error.message) }) }); });
  await tick();
  assert.deepEqual(errors, ['no such step']);
  await leave(app);
});

test('a screen leaves: where the browser can, the form that goes fades while the new one arrives', async () => {
  // A browser that has view transitions: the callback changes the page, and the transition ends.
  const seen = [];
  let end;
  document.startViewTransition = (update) => {
    const done = Promise.resolve().then(update);
    const finished = new Promise((resolve) => { end = resolve; });
    return { ready: done, updateCallbackDone: done, finished };
  };

  const element = container();
  const app = new App();
  await act(async () => { await app.init({ container: element }); });

  // The first form has nothing that leaves.
  await act(async () => { await app.setActiveForm({ form: () => h('p', null, 'one') }); });
  assert.equal(document.documentElement.hasAttribute('data-fnet-way'), false);
  assert.equal(text(element), 'one');

  await act(async () => {
    const shown = app.setActiveForm({ form: () => h('p', null, 'two'), props: {} });
    seen.push(document.documentElement.getAttribute('data-fnet-way'), element.style.viewTransitionName);
    await shown;
  });
  assert.deepEqual(seen, ['on', 'fnet-screen'], 'only the element of the app takes part, and it goes on');
  assert.equal(text(element), 'two', 'the form is on the screen when setActiveForm is done');
  assert.ok(document.head.querySelector('style[data-fnet-screen]'));

  await act(async () => { end(); await Promise.resolve(); });
  assert.equal(document.documentElement.hasAttribute('data-fnet-way'), false, 'tidied when the transition is over');
  assert.equal(element.style.viewTransitionName, '');

  // A form the person came back to: the one that goes leaves the other way.
  await act(async () => {
    const shown = app.setActiveForm({ form: () => h('p', null, 'one again'), props: { arrived: 'back' } });
    seen.push(document.documentElement.getAttribute('data-fnet-way'));
    await shown;
    end();
  });
  assert.equal(seen.at(-1), 'back');
  assert.equal(text(element), 'one again');

  // Asked not to move: the new form simply takes the place.
  element.setAttribute('data-fnet-motion', 'none');
  let asked = 0;
  const transitions = document.startViewTransition;
  document.startViewTransition = (update) => { asked += 1; return transitions(update); };
  await act(async () => { await app.setActiveForm({ form: () => h('p', null, 'three') }); });
  assert.equal(asked, 0);
  assert.equal(text(element), 'three');

  // A browser that fails to start one still shows the form.
  element.removeAttribute('data-fnet-motion');
  document.startViewTransition = () => { throw new Error('no'); };
  await act(async () => { await app.setActiveForm({ form: () => h('p', null, 'four') }); });
  assert.equal(text(element), 'four');
  assert.equal(document.documentElement.hasAttribute('data-fnet-way'), false);

  delete document.startViewTransition;
  await act(async () => { await app.destroy(); });
});
