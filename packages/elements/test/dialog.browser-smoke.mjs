/**
 * Real Chromium smoke test for Dialog through the React and Angular wrappers.
 * Build core, elements, React and Angular first, then run:
 *   node packages/elements/test/dialog.browser-smoke.mjs
 */
import { runBrowserSmoke } from '../../../tools/browser/smoke.mjs';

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

await runBrowserSmoke({
  name: 'dialog',
  source,
  html: '<button id="invoker">Open</button><div id="root"></div><dialog-host></dialog-host>',
  targets: ['react', 'angular'],
  async test({ target, evaluate, key, check, viewport, accessibilityTree }) {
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
    const names = (await accessibilityTree())
      .filter(node => node.role?.value === 'dialog')
      .map(node => node.name?.value);
    const name = `${target === 'react' ? 'React' : 'Angular'} dialog title`;
    check('accessible name', names, names.includes(name));
    const inert = await evaluate(
      `(document.querySelector('#invoker').focus(), document.activeElement === probe.first)`
    );
    check('background inert', inert, inert);
    await key('Tab');
    const wrap = await evaluate(
      `probe.el.shadowRoot.activeElement?.getAttribute('part') === 'close'`
    );
    check('Tab wrap', wrap, wrap);
    await evaluate(`(probe.first.focus(), probe.setCancel(true))`);
    await key('Escape');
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
    await key('Escape');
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
    await viewport({ width: 639, height: 800 });
    const small = await evaluate(`({
      fullscreen: probe.el.shadowRoot.querySelector('dialog').hasAttribute('data-fullscreen'),
      modal: probe.el.shadowRoot.querySelector('dialog').matches(':modal')
    })`);
    check('width 639', small, small.fullscreen && small.modal);
    await viewport({ width: 640, height: 800 });
    const boundary = await evaluate(`({
      fullscreen: probe.el.shadowRoot.querySelector('dialog').hasAttribute('data-fullscreen'),
      modal: probe.el.shadowRoot.querySelector('dialog').matches(':modal'),
      transform: probe.el.shadowRoot.querySelector('[part=base]').style.transform
    })`);
    check('width 640', boundary, !boundary.fullscreen && boundary.modal && !boundary.transform);
  },
});
