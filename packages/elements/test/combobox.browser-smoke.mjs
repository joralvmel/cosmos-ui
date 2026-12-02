/**
 * Real Chromium smoke test for the Web Component and its React/Angular wrappers.
 * Build core, elements, React and Angular before running:
 *   node packages/elements/test/combobox.browser-smoke.mjs
 * Set CHROME_PATH when Chrome is not installed at the Windows default.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';

const source = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { Combobox } from '/packages/react/dist/components/combobox.js';
import '@angular/compiler';
import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { CosmComboboxComponent } from '/packages/angular/dist/components/combobox.component.js';

const items = [
  { value: 'apple', label: 'Apple' },
  { value: 'cherry', label: 'Cherry' },
  { value: 'lime', label: 'Lime', disabled: true }
];
const common = {
  label: 'Fruit', items, placeholder: 'Search fruit', noResultsText: 'No fruits found.'
};

export async function setup() {
  const web = document.querySelector('#web-combobox');
  Object.assign(web, common);
  await web.updateComplete;

  const reactRoot = createRoot(document.querySelector('#react-root'));
  function ReactHost() {
    const [value, setValue] = React.useState(null);
    const [inputValue, setInputValue] = React.useState('');
    return React.createElement(Combobox, {
      ...common, id: 'react-combobox', value, inputValue,
      onValueChange: event => setValue(event.detail.value),
      onInputValueChange: event => setInputValue(event.detail.inputValue)
    });
  }
  reactRoot.render(React.createElement(ReactHost));
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const react = document.querySelector('#react-combobox');
  await react.updateComplete;

  class AngularHost {
    value = signal(null);
    inputValue = signal('');
    items = items;
    valueChange(event) { this.value.set(event.detail.value); }
    inputValueChange(event) { this.inputValue.set(event.detail.inputValue); }
  }
  Component({
    selector: 'combobox-host', standalone: true, imports: [CosmComboboxComponent],
    template:
      '<cosm-combobox id="angular-combobox" label="Fruit" [items]="items" ' +
      'placeholder="Search fruit" noResultsText="No fruits found." ' +
      '[value]="value()" [inputValue]="inputValue()" ' +
      '(valueChange)="valueChange($event)" (inputValueChange)="inputValueChange($event)"></cosm-combobox>'
  })(AngularHost);
  const app = await bootstrapApplication(AngularHost, {
    providers: [provideZonelessChangeDetection()]
  });
  const angular = document.querySelector('#angular-combobox');
  await angular.updateComplete;
  window.comboboxProbe = { web, react, angular, app, reactRoot };
}
`;

const plugin = {
  name: 'combobox-browser-smoke',
  resolveId(id) {
    if (id === 'virtual:combobox-browser-smoke') return '\0virtual:combobox-browser-smoke';
  },
  load(id) {
    if (id === '\0virtual:combobox-browser-smoke') return source;
  },
};

const server = await createServer({
  configFile: false,
  plugins: [plugin],
  appType: 'custom',
  server: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
});
server.middlewares.use('/probe', (_request, response) => {
  response.setHeader('content-type', 'text/html');
  response.end(
    '<!doctype html><meta charset="utf-8"><form id="web-form">' +
      '<cosm-combobox id="web-combobox" label="Fruit" placeholder="Search fruit" ' +
      'no-results-text="No fruits found." name="fruit" required></cosm-combobox></form>' +
      '<div id="react-root"></div><combobox-host></combobox-host>'
  );
});
await server.listen();
const port = server.httpServer.address().port;
const profile = await mkdtemp(join(tmpdir(), 'cosmos-combobox-smoke-'));
const executable =
  process.env.CHROME_PATH ?? 'C:\\\\Program Files\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe';
const chrome = spawn(
  executable,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] }
);
const url = await new Promise((resolve, reject) => {
  let output = '';
  const timer = setTimeout(() => reject(new Error('Chrome startup timed out')), 15000);
  chrome.stderr.on('data', chunk => {
    output += chunk.toString();
    const match = output.match(/DevTools listening on (ws:\/\/[^\s]+)/);
    if (match) {
      clearTimeout(timer);
      resolve(match[1]);
    }
  });
  chrome.once('error', reject);
  chrome.once('exit', code => reject(new Error(`Chrome exited ${code}`)));
});
const ws = new WebSocket(url);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true });
  ws.addEventListener('error', reject, { once: true });
});
let nextId = 0;
const pending = new Map();
const browserErrors = [];
ws.addEventListener('message', event => {
  const message = JSON.parse(event.data);
  if (message.method === 'Runtime.exceptionThrown') {
    const details = message.params.exceptionDetails;
    browserErrors.push(
      `${details?.text ?? 'Uncaught browser exception'}: ${
        details?.exception?.description ?? ''
      } at ${details?.url ?? ''}:${details?.lineNumber ?? 0}`
    );
  }
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    browserErrors.push(
      message.params.args?.map(argument => argument.value ?? argument.description).join(' ')
    );
  }
  const request = pending.get(message.id);
  if (!request) return;
  pending.delete(message.id);
  if (message.error) request.reject(new Error(JSON.stringify(message.error)));
  else request.resolve(message.result);
});
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });

let failures = 0;
try {
  const { targetId } = await send('Target.createTarget', {
    url: `http://127.0.0.1:${port}/probe`,
  });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  try {
    await send('Runtime.enable', {}, sessionId);
    await send('Log.enable', {}, sessionId);
    await send(
      'Emulation.setDeviceMetricsOverride',
      { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false },
      sessionId
    );
    const evaluate = async expression => {
      const result = await send(
        'Runtime.evaluate',
        { expression, awaitPromise: true, returnByValue: true },
        sessionId
      );
      if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
      return result.result.value;
    };
    const check = (name, value, ok) => {
      console.log(`${name}: ${JSON.stringify(value)}`);
      assert.ok(ok, name);
    };
    const key = async (value, code, keyCode) => {
      await send(
        'Input.dispatchKeyEvent',
        { type: 'keyDown', key: value, code, windowsVirtualKeyCode: keyCode },
        sessionId
      );
      await send(
        'Input.dispatchKeyEvent',
        { type: 'keyUp', key: value, code, windowsVirtualKeyCode: keyCode },
        sessionId
      );
      await evaluate(
        'Promise.all([comboboxProbe.web.updateComplete, comboboxProbe.react.updateComplete, comboboxProbe.angular.updateComplete])'
      );
      await evaluate('new Promise(resolve => setTimeout(resolve, 0))');
    };

    await evaluate(`(async () => {
      if (document.readyState !== 'complete') await new Promise(r => window.addEventListener('load', r, { once: true }));
      Object.assign(document.querySelector('#web-combobox'), {
        label: 'Fruit', placeholder: 'Search fruit', noResultsText: 'No fruits found.',
        items: [
          { value: 'apple', label: 'Apple' },
          { value: 'cherry', label: 'Cherry' },
          { value: 'lime', label: 'Lime', disabled: true }
        ]
      });
      await (await import('/@id/virtual:combobox-browser-smoke')).setup();
    })()`);
    const names = ['web', 'react', 'angular'];
    const elements = await evaluate(
      `(${JSON.stringify(names)}).map(name => {
        const el = comboboxProbe[name];
        const input = el.shadowRoot.querySelector('[part=input]');
        return { name, role: input.getAttribute('role'), label: input.getAttribute('aria-labelledby'),
          width: input.getBoundingClientRect().width, required: input.getAttribute('aria-required'),
          value: el.value, query: el.inputValue };
      })`
    );
    check(
      'mounted labeled input layout',
      elements,
      elements.every(item => item.role === 'combobox' && item.label && item.width > 0) &&
        elements[0].required === 'true'
    );
    const initialValidity = await evaluate(`comboboxProbe.web.checkValidity()`);
    check('required browser form validity', initialValidity, initialValidity === false);

    await evaluate(`(async () => {
      const el = comboboxProbe.web;
      el.formResetCallback();
      el.required = false;
      for (const [name, value] of Object.entries({
        '--cosm-border-strong': 'rgb(100, 100, 100)',
        '--cosm-primary': 'rgb(10, 20, 30)',
        '--cosm-focus-ring': 'rgb(40, 50, 60)',
        '--cosm-primary-subtle': 'rgb(210, 220, 230)',
        '--cosm-neutral-2': 'rgb(240, 240, 240)',
        '--cosm-danger': 'rgb(180, 20, 20)',
        '--cosm-duration-fast': '0ms'
      })) el.style.setProperty(name, value);
      await el.updateComplete;
    })()`);
    const hoverInput = async (name = 'web') => {
      const point = await evaluate(`(() => {
        const rect = comboboxProbe.${name}.shadowRoot.querySelector('[part=input]').getBoundingClientRect();
        return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
      })()`);
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point }, sessionId);
    };
    const inputStyles = (name = 'web') =>
      evaluate(`(() => {
        const el = comboboxProbe.${name};
        const input = el.shadowRoot.querySelector('[part=input]');
        const style = getComputedStyle(input);
        const popover = getComputedStyle(el.shadowRoot.querySelector('cosm-popover'));
        return { border: style.borderColor, background: style.backgroundColor,
          outline: style.outlineStyle, shadow: style.boxShadow, popoverOutline: popover.outlineStyle };
      })()`);
    await hoverInput();
    const hover = await inputStyles();
    check('enabled hover border', hover, hover.border === 'rgb(10, 20, 30)');
    await evaluate(`comboboxProbe.web.shadowRoot.querySelector('[part=input]').focus()`);
    const focused = await inputStyles();
    check(
      'focused border and fill without duplicate outline',
      focused,
      focused.border === 'rgb(40, 50, 60)' &&
        focused.background === 'rgb(210, 220, 230)' &&
        focused.outline === 'none' &&
        focused.popoverOutline === 'none' &&
        focused.shadow.includes('inset')
    );
    await evaluate(`(async () => {
      comboboxProbe.web.variant = 'filled';
      await comboboxProbe.web.updateComplete;
    })()`);
    const filledFocus = await inputStyles();
    check('filled focus background', filledFocus, filledFocus.background === 'rgb(210, 220, 230)');
    await send(
      'Emulation.setEmulatedMedia',
      { features: [{ name: 'forced-colors', value: 'active' }] },
      sessionId
    );
    const forcedColors = await inputStyles();
    check('forced-colors focus indicator', forcedColors, forcedColors.outline === 'solid');
    await send('Emulation.setEmulatedMedia', { features: [] }, sessionId);
    await evaluate(`(async () => {
      const el = comboboxProbe.web;
      el.shadowRoot.querySelector('[part=input]').blur();
      el.variant = 'outlined';
      el.invalid = true;
      await el.updateComplete;
    })()`);
    await hoverInput();
    const invalid = await inputStyles();
    check('invalid hover preserves error border', invalid, invalid.border === 'rgb(180, 20, 20)');
    await evaluate(`(async () => {
      const el = comboboxProbe.web;
      el.invalid = false;
      await el.updateComplete;
      const disabled = document.createElement('cosm-combobox');
      Object.assign(disabled, {
        label: 'Disabled fruit', items: el.items, placeholder: 'Search fruit',
        noResultsText: 'No fruits found.', disabled: true
      });
      disabled.style.cssText = el.style.cssText;
      document.body.append(disabled);
      comboboxProbe.disabled = disabled;
      await disabled.updateComplete;
    })()`);
    await hoverInput('disabled');
    const disabled = await inputStyles('disabled');
    check('disabled hover preserves border', disabled, disabled.border === 'rgb(100, 100, 100)');
    const disabledTransitions = await evaluate(`(async () => {
      const el = comboboxProbe.disabled;
      const input = el.shadowRoot.querySelector('[part=input]');
      const settle = async () => {
        await el.updateComplete;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        await el.updateComplete;
      };
      el.disabled = false;
      await settle();
      input.focus();
      const reenabled = !input.disabled && el.shadowRoot.activeElement === input;
      const fieldset = document.createElement('fieldset');
      fieldset.disabled = true;
      document.body.append(fieldset);
      fieldset.append(el);
      await settle();
      const fieldsetDisabled = input.disabled;
      el.disabled = true;
      await settle();
      el.disabled = false;
      await settle();
      const staysDisabled = input.disabled;
      fieldset.disabled = false;
      await settle();
      input.focus();
      const fieldsetReenabled = !input.disabled && el.shadowRoot.activeElement === input;
      fieldset.remove();
      return { reenabled, fieldsetDisabled, staysDisabled, fieldsetReenabled };
    })()`);
    check(
      'disabled and fieldset state transitions',
      disabledTransitions,
      Object.values(disabledTransitions).every(Boolean)
    );
    await evaluate(`(async () => {
      comboboxProbe.disabled.remove();
      comboboxProbe.web.required = true;
      await comboboxProbe.web.updateComplete;
    })()`);

    for (const name of names) {
      await evaluate(`comboboxProbe.${name}.shadowRoot.querySelector('[part=input]').focus()`);
      await key('ArrowDown', 'ArrowDown', 40);
      await key('ArrowDown', 'ArrowDown', 40);
      const active = await evaluate(`(() => {
        const el = comboboxProbe.${name}, input = el.shadowRoot.querySelector('[part=input]');
        const option = el.shadowRoot.getElementById(input.getAttribute('aria-activedescendant'));
        return { focused: el.shadowRoot.activeElement === input,
          expanded: input.getAttribute('aria-expanded'), active: option?.textContent?.trim(),
          selected: el.value };
      })()`);
      check(
        `${name} keyboard active option`,
        active,
        active.focused &&
          active.expanded === 'true' &&
          active.active === 'Cherry' &&
          active.selected === null
      );
      await key('Enter', 'Enter', 13);
      const selected = await evaluate(`({
        value: comboboxProbe.${name}.value,
        inputValue: comboboxProbe.${name}.inputValue,
        expanded: comboboxProbe.${name}.shadowRoot.querySelector('[part=input]').getAttribute('aria-expanded')
      })`);
      check(
        `${name} Enter commit`,
        selected,
        selected.value === 'cherry' &&
          selected.inputValue === 'Cherry' &&
          selected.expanded === 'false'
      );

      const noResults = await evaluate(`(async () => {
        const el = comboboxProbe.${name}, input = el.shadowRoot.querySelector('[part=input]');
        input.focus();
        input.select();
        return true;
      })()`);
      check(`${name} prepared query edit`, noResults, noResults);
      await send('Input.insertText', { text: 'zzz' }, sessionId);
      await evaluate(
        `Promise.all([comboboxProbe.${name}.updateComplete, new Promise(resolve => setTimeout(resolve, 0))])`
      );
      const filtered = await evaluate(`({
        query: comboboxProbe.${name}.inputValue,
        count: comboboxProbe.${name}.shadowRoot.querySelectorAll('[role=option]').length,
        status: comboboxProbe.${name}.shadowRoot.querySelector('[role=status]')?.textContent?.trim()
      })`);
      check(
        `${name} no-results filtering`,
        filtered,
        filtered.query === 'zzz' && filtered.count === 0 && filtered.status === 'No fruits found.'
      );
      await key('Escape', 'Escape', 27);
      const restored = await evaluate(`({
        query: comboboxProbe.${name}.inputValue,
        value: comboboxProbe.${name}.value,
        expanded: comboboxProbe.${name}.shadowRoot.querySelector('[part=input]').getAttribute('aria-expanded')
      })`);
      check(
        `${name} Escape restoration`,
        restored,
        restored.query === 'Cherry' && restored.value === 'cherry' && restored.expanded === 'false'
      );
    }

    const formData = await evaluate(`({
      valid: document.querySelector('#web-form').checkValidity(),
      value: new FormData(document.querySelector('#web-form')).get('fruit')
    })`);
    check('form submits selected value', formData, formData.valid && formData.value === 'cherry');
    check('browser console', browserErrors, browserErrors.length === 0);
    await evaluate(`comboboxProbe.reactRoot.unmount(); comboboxProbe.app.destroy()`);
  } catch (error) {
    failures++;
    console.error('Combobox Chromium smoke failed:', error);
  } finally {
    await send('Target.closeTarget', { targetId });
  }
} finally {
  ws.send(JSON.stringify({ id: ++nextId, method: 'Browser.close' }));
  await new Promise(resolve => {
    if (chrome.exitCode !== null) resolve();
    else chrome.once('exit', resolve);
    setTimeout(resolve, 3000);
  });
  await server.close();
  try {
    await rm(profile, { recursive: true, force: true });
  } catch {
    // Chrome can hold its temporary profile briefly after exiting.
  }
}
if (failures) process.exitCode = 1;
