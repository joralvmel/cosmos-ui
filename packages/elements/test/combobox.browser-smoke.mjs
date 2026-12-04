/**
 * Real Chromium smoke test for the Web Component and its React/Angular wrappers.
 * Build core, elements, React and Angular before running:
 *   node packages/elements/test/combobox.browser-smoke.mjs
 */
import { runBrowserSmoke } from '../../../tools/browser/smoke.mjs';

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
  const web = document.createElement('cosm-combobox');
  Object.assign(web, common, { id: 'web-combobox', name: 'fruit', required: true });
  document.querySelector('#web-form').append(web);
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

await runBrowserSmoke({
  name: 'combobox',
  source,
  html:
    '<meta charset="utf-8"><form id="web-form"></form>' +
    '<div id="react-root"></div><combobox-host></combobox-host>',
  targets: ['setup'],
  viewport: { width: 1100, height: 800 },
  async test({ evaluate, key, check, send }) {
    const press = async value => {
      await key(value);
      await evaluate(
        'Promise.all([comboboxProbe.web.updateComplete, comboboxProbe.react.updateComplete, comboboxProbe.angular.updateComplete])'
      );
      await evaluate('new Promise(resolve => setTimeout(resolve, 0))');
    };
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
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point });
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
    await send('Emulation.setEmulatedMedia', {
      features: [{ name: 'forced-colors', value: 'active' }],
    });
    const forcedColors = await inputStyles();
    check('forced-colors focus indicator', forcedColors, forcedColors.outline === 'solid');
    await send('Emulation.setEmulatedMedia', { features: [] });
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
      await press('ArrowDown');
      await press('ArrowDown');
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
      await press('Enter');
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
      await send('Input.insertText', { text: 'zzz' });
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
      await press('Escape');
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
    await evaluate(`comboboxProbe.reactRoot.unmount(); comboboxProbe.app.destroy()`);
  },
});
