import {
  type DatePickerChangeDetail,
  datePickerContract,
  datePickerScenariosFor,
  eventNames,
  formatDatePickerValue,
  propNames,
} from '@joralvmel/cosmos-core';
import type { CosmDatePicker } from '@joralvmel/cosmos-elements/date-picker';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DatePicker, type DatePickerProps, datePickerEvents } from '../src/index.js';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root | undefined;
let container: HTMLElement | undefined;

async function render(props: Partial<DatePickerProps> = {}, fieldsetDisabled = false) {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () =>
    root?.render(
      <fieldset disabled={fieldsetDisabled}>
        <DatePicker label="Date" {...props} />
      </fieldset>
    )
  );
  const element = container.querySelector('cosm-date-picker') as CosmDatePicker;
  await settle(element);
  return element;
}

async function update(props: Partial<DatePickerProps>) {
  await act(async () => root?.render(<DatePicker label="Date" {...props} />));
  const element = container?.querySelector('cosm-date-picker') as CosmDatePicker;
  await settle(element);
  return element;
}

async function settle(element: CosmDatePicker) {
  await element.updateComplete;
  const popover =
    element.shadowRoot?.querySelector<HTMLElementTagNameMap['cosm-popover']>('cosm-popover');
  await popover?.updateComplete;
  const calendar =
    element.shadowRoot?.querySelector<HTMLElementTagNameMap['cosm-calendar']>('cosm-calendar');
  await calendar?.updateComplete;
  await element.updateComplete;
}

function popover(element: CosmDatePicker) {
  const result =
    element.shadowRoot?.querySelector<HTMLElementTagNameMap['cosm-popover']>('cosm-popover');
  if (!result) throw new Error('Date Picker Popover was not rendered.');
  return result;
}

function calendar(element: CosmDatePicker) {
  const result =
    element.shadowRoot?.querySelector<HTMLElementTagNameMap['cosm-calendar']>('cosm-calendar');
  if (!result) throw new Error('Date Picker Calendar was not rendered.');
  return result;
}

async function open(element: CosmDatePicker) {
  if (popover(element).open) return;
  const trigger = element.shadowRoot?.querySelector<HTMLButtonElement>('[part="trigger"]');
  if (!trigger) throw new Error('Date Picker trigger was not rendered.');
  await act(async () => trigger.click());
  await settle(element);
}

function day(element: CosmDatePicker, value: string) {
  const button = calendar(element).shadowRoot?.querySelector<HTMLButtonElement>(
    `[data-date="${value}"]`
  );
  if (!button) throw new Error(`Missing Date Picker day ${value}.`);
  return button;
}

async function performScenarioAction(
  element: CosmDatePicker,
  scenario: ReturnType<typeof datePickerScenariosFor>[number]['actions'][number]
): Promise<CosmDatePicker> {
  if (scenario.type === 'select') {
    await open(element);
    await act(async () => day(element, scenario.value).click());
  } else if (scenario.type === 'navigate') {
    await open(element);
    const selector = scenario.months < 0 ? '[part="previous"]' : '[part="next"]';
    for (let count = 0; count < Math.abs(scenario.months); count++) {
      const button = calendar(element).shadowRoot?.querySelector<HTMLElement>(
        `cosm-button${selector}`
      );
      if (!button) throw new Error('Missing Date Picker calendar navigation.');
      await act(async () => button.click());
      await settle(element);
    }
  } else if (scenario.type === 'select-month') {
    await open(element);
    const root = calendar(element).shadowRoot;
    root?.querySelector<HTMLButtonElement>('[part="month-trigger"]')?.click();
    await settle(element);
    root?.querySelector<HTMLButtonElement>(`[data-month="${scenario.month.slice(5, 7)}"]`)?.click();
    await settle(element);
  } else if (scenario.type === 'select-year') {
    await open(element);
    const root = calendar(element).shadowRoot;
    root?.querySelector<HTMLButtonElement>('[part="year-trigger"]')?.click();
    await settle(element);
    root?.querySelector<HTMLButtonElement>(`[data-year="${scenario.year}"]`)?.click();
    await settle(element);
  } else if (scenario.type === 'key') {
    await open(element);
    const current =
      calendar(element).shadowRoot?.querySelector<HTMLButtonElement>('.day[tabindex="0"]');
    if (!current) throw new Error('Missing Date Picker active day.');
    const shiftKey = scenario.key.startsWith('Shift+');
    const key = shiftKey ? scenario.key.slice('Shift+'.length) : scenario.key;
    current.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: key === 'Space' ? ' ' : key,
        shiftKey,
        bubbles: true,
      })
    );
    if (key === 'Enter' || key === 'Space') current.click();
    await settle(element);
  } else if (scenario.type === 'sync') {
    return update({ ...elementProps(element), value: scenario.value });
  } else if (scenario.type === 'reset') {
    await act(async () => element.formResetCallback());
    await settle(element);
  }
  return element;
}

function elementProps(element: CosmDatePicker): DatePickerProps {
  return {
    label: element.label,
    labelHidden: element.labelHidden,
    value: element.value,
    defaultValue: element.defaultValue,
    min: element.min,
    max: element.max,
    locale: element.locale,
    dateFormat: element.dateFormat,
    variant: element.variant,
    size: element.size,
    helperText: element.helperText,
    errorText: element.errorText,
    invalid: element.invalid,
    required: element.required,
    disabled: element.disabled,
    readOnly: element.readOnly,
    name: element.name,
  };
}

afterEach(async () => {
  await act(async () => root?.unmount());
  container?.remove();
  root = undefined;
  container = undefined;
});

describe('DatePicker: shared scenarios', () => {
  for (const scenario of datePickerScenariosFor('react').filter(item => !item.expected.error)) {
    it(scenario.name, async () => {
      const onChange = vi.fn<(event: CustomEvent<DatePickerChangeDetail>) => void>();
      let element = await render(
        { ...scenario.props, onChange },
        scenario.fieldsetDisabled ?? false
      );
      if (scenario.fieldsetDisabled) {
        element.formDisabledCallback(true);
        await settle(element);
      }
      for (const action of scenario.actions) {
        element = await performScenarioAction(element, action);
      }

      expect(element.value).toBe(scenario.expected.value);
      expect(element.dateFormat).toBe(scenario.expected.dateFormat ?? 'locale');
      expect(onChange.mock.calls.map(([event]) => event.detail.value)).toEqual(
        scenario.expected.changes
      );
      const trigger = element.shadowRoot?.querySelector<HTMLButtonElement>('[part="trigger"]');
      expect(trigger?.disabled).toBe(scenario.expected.disabled);
      if (scenario.expected.readOnly)
        expect(trigger?.getAttribute('aria-description')).toContain('read only');
      if (scenario.expected.value) {
        const input = element.shadowRoot
          ?.querySelector('cosm-text-field')
          ?.shadowRoot?.querySelector<HTMLInputElement>('input');
        expect(input?.value).toBe(
          formatDatePickerValue(
            scenario.expected.value,
            scenario.props.dateFormat,
            scenario.props.locale
          )
        );
      }
    });
  }
});

describe('DatePicker: contract drift', () => {
  it('maps every contract event to its React name', () => {
    expect(Object.keys(datePickerEvents)).toEqual(eventNames(datePickerContract, 'react'));
  });

  it('forwards every contract prop to the element', async () => {
    const element = await render();
    for (const name of propNames(datePickerContract, 'react')) {
      expect(name in element, name).toBe(true);
    }
  });
});

describe('DatePicker', () => {
  it('forwards the original CustomEvent and keeps controlled values owner-controlled', async () => {
    const onChange = vi.fn<(event: CustomEvent<DatePickerChangeDetail>) => void>();
    let element = await render({ value: '2024-05-15', onChange });
    expect(element.valueControlled).toBe(true);

    await open(element);
    await act(async () => day(element, '2024-05-16').click());
    await settle(element);

    const event = onChange.mock.calls[0]?.[0];
    expect(event).toBeInstanceOf(CustomEvent);
    expect(event?.detail).toEqual({ value: '2024-05-16' });
    expect(element.value).toBe('2024-05-15');

    element = await update({ value: '2024-05-16', onChange });
    expect(element.value).toBe('2024-05-16');
  });

  it('treats an explicitly supplied undefined value as controlled', async () => {
    const element = await render({ value: undefined });
    expect(element.valueControlled).toBe(true);
  });

  it('keeps an undefined controlled value through rerenders and form resets', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2024-05-15T12:00:00.000Z'));
    const onChange = vi.fn<(event: CustomEvent<DatePickerChangeDetail>) => void>();
    const element = await render({ value: undefined, onChange });
    await update({ value: undefined, onChange });
    expect(element.valueControlled).toBe(true);

    await open(element);
    await act(async () => day(element, '2024-05-16').click());
    await settle(element);

    expect(onChange.mock.calls.at(-1)?.[0].detail.value).toBe('2024-05-16');
    expect(element.value).toBeUndefined();

    await act(async () => element.formResetCallback());
    expect(onChange.mock.calls.at(-1)?.[0].detail.value).toBeUndefined();
    expect(element.value).toBeUndefined();
  });

  it('forwards dateFormat and commits an entered canonical date through the React event', async () => {
    const onChange = vi.fn<(event: CustomEvent<DatePickerChangeDetail>) => void>();
    const element = await render({
      dateFormat: 'dd-MM-yyyy',
      defaultValue: '2024-05-15',
      onChange,
    });
    const input = element.shadowRoot
      ?.querySelector('cosm-text-field')
      ?.shadowRoot?.querySelector<HTMLInputElement>('input');
    if (!input) throw new Error('Date Picker input was not rendered.');

    expect(input.value).toBe('15-05-2024');
    input.value = '16-05-2024';
    await act(async () => input.dispatchEvent(new Event('input', { bubbles: true })));
    await act(async () =>
      input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }))
    );
    await settle(element);

    expect(element.value).toBe('2024-05-16');
    expect(onChange.mock.calls.at(-1)?.[0].detail).toEqual({ value: '2024-05-16' });

    await act(async () =>
      root?.render(
        <fieldset disabled={false}>
          <DatePicker
            label="Date"
            dateFormat="dd-MM-yyyy"
            defaultValue="2024-05-15"
            onChange={onChange}
          />
        </fieldset>
      )
    );
    await settle(element);
    const updatedInput = element.shadowRoot
      ?.querySelector('cosm-text-field')
      ?.shadowRoot?.querySelector<HTMLInputElement>('input');
    expect(element.value).toBe('2024-05-16');
    expect(updatedInput?.value).toBe('16-05-2024');
  });
});
