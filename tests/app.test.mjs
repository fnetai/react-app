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
