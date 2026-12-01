/**
 * Real Chromium smoke test. Run after building React and Angular:
 * node packages/elements/test/dialog.browser-smoke.mjs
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
import { flushSync } from 'react-dom';
import '@angular/compiler';
import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Dialog } from '/packages/react/dist/components/dialog.js';
import { CosmDialogComponent } from '/packages/angular/dist/components/dialog.component.js';

export async function react() {
  const state = { open: false, cancel: false, events: [] };
  const root = createRoot(document.querySelector('#root'));
  const draw = () => flushSync(() => root.render(React.createElement(Dialog, {
    open: state.open, size: 'sm', responsiveFullscreen: true,
    onOpenChange: e => {
      if (state.cancel && !e.detail.open) e.preventDefault();
      state.events.push({ open: e.detail.open, reason: e.detail.reason, cancelable: e.cancelable, canceled: e.defaultPrevented });
    }
  }, React.createElement('h2', { slot: 'title' }, 'React dialog title'),
     React.createElement('button', { id: 'first' }, 'Continue'))));
  draw();
  const el = document.querySelector('cosm-dialog');
  await el.updateComplete;
  window.probe = { el, state, first: document.querySelector('#first'),
    setOpen: v => { state.open = v; draw(); }, setCancel: v => { state.cancel = v; } };
}
export async function angular() {
  class Host {
    constructor() { this.open = signal(false); this.cancel = false; this.events = []; }
    onChange(e) {
      if (this.cancel && !e.detail.open) e.preventDefault();
      this.events.push({ open: e.detail.open, reason: e.detail.reason, cancelable: e.cancelable, canceled: e.defaultPrevented });
    }
  }
  Component({ selector: 'dialog-host', standalone: true, imports: [CosmDialogComponent],
    template: '<cosm-dialog [open]="open()" size="sm" [responsiveFullscreen]="true" (openChange)="onChange($event)"><h2 slot="title">Angular dialog title</h2><button id="first">Continue</button></cosm-dialog>' })(Host);
  const app = await bootstrapApplication(Host, { providers: [provideZonelessChangeDetection()] });
  const state = app.components[0].instance, el = document.querySelector('cosm-dialog');
  await el.updateComplete;
  window.probe = { el, state, first: document.querySelector('#first'),
    setOpen: v => { state.open.set(v); app.tick(); }, setCancel: v => { state.cancel = v; } };
}
`;
const plugin = {
  name: 'dialog-browser-smoke',
  resolveId(id) {
    if (id === 'virtual:dialog-browser-smoke') return '\0virtual:dialog-browser-smoke';
  },
  load(id) {
    if (id === '\0virtual:dialog-browser-smoke') return source;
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
    '<!doctype html><button id="invoker">Open</button><div id="root"></div><dialog-host></dialog-host>'
  );
});
await server.listen();
const port = server.httpServer.address().port;
const profile = await mkdtemp(join(tmpdir(), 'cosmos-dialog-smoke-'));
const executable =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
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
ws.addEventListener('message', event => {
  const message = JSON.parse(event.data);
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
  const version = await send('Browser.getVersion');
  console.log(`Browser: ${version.product}; ${version.userAgent}`);
  for (const framework of ['react', 'angular']) {
    const { targetId } = await send('Target.createTarget', {
      url: `http://127.0.0.1:${port}/probe`,
    });
    try {
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      await send(
        'Emulation.setDeviceMetricsOverride',
        { width: 1200, height: 800, deviceScaleFactor: 1, mobile: false },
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
        console.log(`${framework} ${name}: ${JSON.stringify(value)}`);
        assert.ok(ok, `${framework}: ${name}`);
      };
      const key = async (value, code, keyCode) => {
        const text = value === 'Enter' ? '\r' : undefined;
        await send(
          'Input.dispatchKeyEvent',
          {
            type: 'keyDown',
            key: value,
            code,
            windowsVirtualKeyCode: keyCode,
            text,
            unmodifiedText: text,
          },
          sessionId
        );
        await send(
          'Input.dispatchKeyEvent',
          { type: 'keyUp', key: value, code, windowsVirtualKeyCode: keyCode },
          sessionId
        );
      };
      await evaluate(`(async () => {
        if (document.readyState !== 'complete') await new Promise(r => window.addEventListener('load', r, { once: true }));
        await (await import('/@id/virtual:dialog-browser-smoke')).${framework}();
      })()`);
      const initial = await evaluate(`(async () => {
        probe.el.requestOpen(); await probe.el.updateComplete;
        return { open: probe.el.open, controlled: probe.el.openControlled, last: probe.state.events.at(-1) };
      })()`);
      check(
        'controlled false',
        initial,
        !initial.open && initial.controlled && initial.last.reason === 'action'
      );
      const opened = await evaluate(`(async () => {
        document.querySelector('#invoker').focus(); probe.setOpen(true); await probe.el.updateComplete;
        return { open: probe.el.open, modal: probe.el.shadowRoot.querySelector('dialog').matches(':modal'),
          focus: document.activeElement === probe.first,
          width: probe.el.shadowRoot.querySelector('[part=base]').getBoundingClientRect().width };
      })()`);
      check(
        'opening',
        opened,
        opened.open && opened.modal && opened.focus && opened.width > 0 && opened.width <= 400
      );
      const sizes = await evaluate(`(async () => {
        const base = () => probe.el.shadowRoot.querySelector('[part=base]').getBoundingClientRect().width;
        const fill = document.createElement('style');
        fill.textContent = 'cosm-dialog::part(base) { width: 100%; }';
        document.head.append(fill);
        await probe.el.updateComplete;
        const small = base();
        probe.el.size = 'lg'; await probe.el.updateComplete;
        const large = base();
        probe.el.style.setProperty('--cosm-dialog-max-width', '720px'); await probe.el.updateComplete;
        const custom = base();
        probe.el.style.removeProperty('--cosm-dialog-max-width'); probe.el.size = 'sm';
        await probe.el.updateComplete;
        const restored = base();
        fill.remove(); await probe.el.updateComplete;
        const content = base();
        return { small, large, custom, restored, content };
      })()`);
      check(
        'width via size, --cosm-dialog-max-width and ::part(base)',
        sizes,
        Math.abs(sizes.small - 400) < 1 &&
          Math.abs(sizes.large - 960) < 1 &&
          Math.abs(sizes.custom - 720) < 1 &&
          Math.abs(sizes.restored - 400) < 1 &&
          sizes.content < 400
      );
      const ax = await send('Accessibility.getFullAXTree', {}, sessionId);
      const names = ax.nodes
        .filter(node => node.role?.value === 'dialog')
        .map(node => node.name?.value);
      const name = `${framework === 'react' ? 'React' : 'Angular'} dialog title`;
      check('accessible name', names, names.includes(name));
      const inert = await evaluate(
        `(document.querySelector('#invoker').focus(), document.activeElement === probe.first)`
      );
      check('background inert', inert, inert);
      await key('Tab', 'Tab', 9);
      const wrap = await evaluate(
        `probe.el.shadowRoot.activeElement?.getAttribute('part') === 'close'`
      );
      check('Tab wrap', wrap, wrap);
      await evaluate(`(probe.first.focus(), probe.setCancel(true))`);
      await key('Escape', 'Escape', 27);
      const veto = await evaluate(`({
        open: probe.el.open, modal: probe.el.shadowRoot.querySelector('dialog').matches(':modal'),
        focus: document.activeElement === probe.first, last: probe.state.events.at(-1)
      })`);
      check(
        'canceled Escape',
        veto,
        veto.open && veto.modal && veto.focus && veto.last.canceled && veto.last.reason === 'escape'
      );
      await evaluate(`probe.setCancel(false)`);
      await key('Escape', 'Escape', 27);
      const proposal = await evaluate(`({ open: probe.el.open, last: probe.state.events.at(-1) })`);
      check(
        'controlled Escape',
        proposal,
        proposal.open && proposal.last.reason === 'escape' && !proposal.last.canceled
      );
      const closed = await evaluate(`(async () => {
        probe.setOpen(false); await probe.el.updateComplete;
        return { open: probe.el.open, restored: document.activeElement === document.querySelector('#invoker') };
      })()`);
      check('owner close', closed, !closed.open && closed.restored);
      await evaluate(`(async () => { probe.setOpen(true); await probe.el.updateComplete; })()`);
      await send(
        'Emulation.setDeviceMetricsOverride',
        { width: 639, height: 800, deviceScaleFactor: 1, mobile: false },
        sessionId
      );
      await evaluate('new Promise(r => setTimeout(r, 100))');
      const small = await evaluate(`({
        fullscreen: probe.el.shadowRoot.querySelector('dialog').hasAttribute('data-fullscreen'),
        modal: probe.el.shadowRoot.querySelector('dialog').matches(':modal')
      })`);
      check('width 639', small, small.fullscreen && small.modal);
      await send(
        'Emulation.setDeviceMetricsOverride',
        { width: 640, height: 800, deviceScaleFactor: 1, mobile: false },
        sessionId
      );
      await evaluate('new Promise(r => setTimeout(r, 100))');
      const boundary = await evaluate(`({
        fullscreen: probe.el.shadowRoot.querySelector('dialog').hasAttribute('data-fullscreen'),
        modal: probe.el.shadowRoot.querySelector('dialog').matches(':modal'),
        transform: probe.el.shadowRoot.querySelector('[part=base]').style.transform
      })`);
      check('width 640', boundary, !boundary.fullscreen && boundary.modal && !boundary.transform);
    } catch (error) {
      failures++;
      console.error(`${framework} failed:`, error);
    } finally {
      await send('Target.closeTarget', { targetId });
    }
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
