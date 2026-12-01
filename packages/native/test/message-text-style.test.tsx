import { radioGroupScenarioOptions } from '@joralvmel/cosmos-core';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import {
  Checkbox,
  type CheckboxProps,
  RadioGroup,
  type RadioGroupProps,
  Switch,
  type SwitchProps,
  Textarea,
  type TextareaProps,
  TextField,
  type TextFieldProps,
} from '../src/index.js';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root | undefined;
let container: HTMLElement | undefined;

const helperText = 'Supporting helper text.';
const helperTextStyle = { color: 'rebeccapurple', fontSize: 23 };
const errorText = 'Supporting error text.';
const errorTextStyle = { color: 'darkorange', fontSize: 19 };

async function render(element: ReactNode) {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root?.render(element));
}

afterEach(async () => {
  await act(async () => root?.unmount());
  container?.remove();
});

function styleOfText(text: string) {
  const node = Array.from(container?.querySelectorAll<HTMLElement>('[data-style]') ?? []).find(
    element => element.textContent === text
  );
  return JSON.parse(node?.getAttribute('data-style') ?? '{}') as Record<string, unknown>;
}

const helperCases: [string, () => ReactNode][] = [
  [
    'Checkbox',
    () => <Checkbox label="Accept" helperText={helperText} helperTextStyle={helperTextStyle} />,
  ],
  [
    'RadioGroup',
    () => (
      <RadioGroup
        label="Contact"
        options={radioGroupScenarioOptions}
        helperText={helperText}
        helperTextStyle={helperTextStyle}
      />
    ),
  ],
  [
    'Switch',
    () => <Switch label="Notify" helperText={helperText} helperTextStyle={helperTextStyle} />,
  ],
  [
    'TextField',
    () => <TextField label="Email" helperText={helperText} helperTextStyle={helperTextStyle} />,
  ],
  [
    'Textarea',
    () => <Textarea label="Message" helperText={helperText} helperTextStyle={helperTextStyle} />,
  ],
];

const errorCases: [string, () => ReactNode][] = [
  [
    'Checkbox',
    () => <Checkbox label="Accept" errorText={errorText} errorTextStyle={errorTextStyle} />,
  ],
  [
    'RadioGroup',
    () => (
      <RadioGroup
        label="Contact"
        options={radioGroupScenarioOptions}
        errorText={errorText}
        errorTextStyle={errorTextStyle}
      />
    ),
  ],
  [
    'TextField',
    () => <TextField label="Email" errorText={errorText} errorTextStyle={errorTextStyle} />,
  ],
  [
    'Textarea',
    () => <Textarea label="Message" errorText={errorText} errorTextStyle={errorTextStyle} />,
  ],
];

describe('message text style props (native)', () => {
  for (const [name, element] of helperCases) {
    it(`${name} applies helperTextStyle to the helper text after themed defaults`, async () => {
      await render(element());
      const style = styleOfText(helperText);
      expect(style.color).toBe('rebeccapurple');
      expect(style.fontSize).toBe(23);
    });
  }

  for (const [name, element] of errorCases) {
    it(`${name} applies errorTextStyle to the error text after themed defaults`, async () => {
      await render(element());
      const style = styleOfText(errorText);
      expect(style.color).toBe('darkorange');
      expect(style.fontSize).toBe(19);
    });
  }

  it('no longer accepts the former help and error style props', () => {
    // @ts-expect-error helpTextStyle was renamed to helperTextStyle.
    const checkbox: CheckboxProps = { label: 'Accept', helpTextStyle: helperTextStyle };
    // @ts-expect-error helpTextStyle was renamed to helperTextStyle.
    const radio: RadioGroupProps = { label: 'Contact', options: [], helpTextStyle: {} };
    // @ts-expect-error helpTextStyle was renamed to helperTextStyle.
    const toggle: SwitchProps = { label: 'Notify', helpTextStyle: {} };
    // @ts-expect-error helpStyle was renamed to helperTextStyle.
    const field: TextFieldProps = { label: 'Email', helpStyle: {} };
    // @ts-expect-error helpStyle was renamed to helperTextStyle.
    const area: TextareaProps = { label: 'Message', helpStyle: {} };
    // @ts-expect-error errorStyle was renamed to errorTextStyle.
    const fieldError: TextFieldProps = { label: 'Email', errorStyle: {} };
    // @ts-expect-error errorStyle was renamed to errorTextStyle.
    const areaError: TextareaProps = { label: 'Message', errorStyle: {} };
    expect([checkbox, radio, toggle, field, area, fieldError, areaError]).toHaveLength(7);
  });
});
