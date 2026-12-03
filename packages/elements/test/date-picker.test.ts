import {
  type DatePickerChangeDetail,
  datePickerContract,
  datePickerScenariosFor,
  eventNames,
  formatDatePickerValue,
  propNames,
} from '@joralvmel/cosmos-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CosmDatePicker } from '../src/components/date-picker/cosm-date-picker.js';
import { cleanup, fixture } from './fixture.js';

afterEach(() => {
  cleanup();
  for (const form of forms.splice(0)) form.remove();
  vi.useRealTimers();
});

const forms: HTMLFormElement[] = [];

async function createPicker(props: Partial<CosmDatePicker> = {}) {
  const element = await fixture<CosmDatePicker>(
    '<cosm-date-picker label="Date"></cosm-date-picker>'
  );
  Object.assign(element, props);
  await settle(element);
  return element;
}

async function settle(element: CosmDatePicker) {
  await element.updateComplete;
  const textField =
    element.shadowRoot?.querySelector<HTMLElementTagNameMap['cosm-text-field']>('cosm-text-field');
  await textField?.updateComplete;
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
  trigger.click();
  await settle(element);
}

function day(element: CosmDatePicker, value: string) {
  const button = calendar(element).shadowRoot?.querySelector<HTMLButtonElement>(
    `[data-date="${value}"]`
  );
  if (!button) throw new Error(`Missing Date Picker day ${value}.`);
  return button;
}

function changes(element: CosmDatePicker, listener: (value: string | undefined) => void) {
  element.addEventListener('cosm-change', event => {
    listener((event as CustomEvent<DatePickerChangeDetail>).detail.value);
  });
}

async function performAction(
  element: CosmDatePicker,
  action: { type: string } & Record<string, unknown>
) {
  if (action.type === 'select') {
    await open(element);
    day(element, action.value as string).click();
  } else if (action.type === 'navigate') {
    await open(element);
    const months = action.months as number;
    const selector = months < 0 ? '[part="previous"]' : '[part="next"]';
    for (let count = 0; count < Math.abs(months); count++) {
      const button = calendar(element).shadowRoot?.querySelector<HTMLElement>(
        `cosm-button${selector}`
      );
      if (!button) throw new Error('Missing Date Picker calendar navigation.');
      button.click();
      await settle(element);
    }
  } else if (action.type === 'select-month') {
    await open(element);
    const root = calendar(element).shadowRoot;
    root?.querySelector<HTMLButtonElement>('[part="month-trigger"]')?.click();
    await settle(element);
    root
      ?.querySelector<HTMLButtonElement>(`[data-month="${(action.month as string).slice(5, 7)}"]`)
      ?.click();
  } else if (action.type === 'select-year') {
    await open(element);
    const root = calendar(element).shadowRoot;
    root?.querySelector<HTMLButtonElement>('[part="year-trigger"]')?.click();
    await settle(element);
    root?.querySelector<HTMLButtonElement>(`[data-year="${action.year as number}"]`)?.click();
  } else if (action.type === 'key') {
    await open(element);
    const current =
      calendar(element).shadowRoot?.querySelector<HTMLButtonElement>('.day[tabindex="0"]');
    if (!current) throw new Error('Missing Date Picker active day.');
    const key = action.key as string;
    const shiftKey = key.startsWith('Shift+');
    const actualKey = shiftKey ? key.slice('Shift+'.length) : key;
    current.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: actualKey === 'Space' ? ' ' : actualKey,
        shiftKey,
        bubbles: true,
      })
    );
    if (actualKey === 'Enter' || actualKey === 'Space') current.click();
  } else if (action.type === 'sync') {
    element.value = action.value as string | undefined;
  } else if (action.type === 'reset') {
    element.formResetCallback();
  }
  await settle(element);
}

function textInput(element: CosmDatePicker): HTMLInputElement {
  const input = element.shadowRoot
    ?.querySelector('cosm-text-field')
    ?.shadowRoot?.querySelector<HTMLInputElement>('input');
  if (!input) throw new Error('Date Picker text field input was not rendered.');
  return input;
}

describe('cosm-date-picker: shared scenarios', () => {
  for (const scenario of datePickerScenariosFor('web')) {
    it(scenario.name, async () => {
      if (scenario.today) {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date(`${scenario.today}T12:00:00.000Z`));
      }

      if (scenario.expected.error) {
        const element = document.createElement('cosm-date-picker') as CosmDatePicker;
        Object.assign(element, scenario.props);
        document.body.append(element);
        const ErrorType = scenario.expected.error === 'TypeError' ? TypeError : RangeError;
        await expect(element.updateComplete).rejects.toThrow(ErrorType);
        element.remove();
        return;
      }

      const element = await createPicker(scenario.props);
      if (scenario.fieldsetDisabled) {
        element.formDisabledCallback(true);
        await settle(element);
      }
      const selected: Array<string | undefined> = [];
      changes(element, value => selected.push(value));

      for (const action of scenario.actions) {
        await performAction(element, action);
      }

      expect(element.value).toBe(scenario.expected.value);
      expect(element.dateFormat).toBe(scenario.expected.dateFormat ?? 'locale');
      expect(selected).toEqual(scenario.expected.changes);
      expect(
        element.shadowRoot?.querySelector('[part="base"]')?.getAttribute('aria-disabled')
      ).toBe(String(scenario.expected.disabled || scenario.fieldsetDisabled === true));
      const trigger = element.shadowRoot?.querySelector<HTMLButtonElement>('[part="trigger"]');
      expect(trigger?.disabled).toBe(
        scenario.expected.disabled || scenario.fieldsetDisabled === true
      );
      if (scenario.expected.value) {
        expect(textInput(element).value).toBe(
          formatDatePickerValue(
            scenario.expected.value,
            scenario.props.dateFormat,
            scenario.props.locale
          )
        );
      }
      if (scenario.expected.invalid) {
        expect(textInput(element).getAttribute('aria-invalid')).toBe('true');
      }
      if (scenario.expected.labelHidden) {
        const label = element.shadowRoot
          ?.querySelector('cosm-text-field')
          ?.shadowRoot?.querySelector('[part="label"]');
        expect(label?.classList.contains('label-hidden')).toBe(true);
      }
    });
  }
});

describe('cosm-date-picker: contract drift', () => {
  it('exposes exactly the web props of the contract', async () => {
    const element = await createPicker();
    expect(Object.keys(CosmDatePicker.properties).sort()).toEqual(
      propNames(datePickerContract, 'web').sort()
    );
    expect(element).toBeInstanceOf(CosmDatePicker);
  });

  it('dispatches the contract event with a canonical string selection detail', async () => {
    const element = await createPicker({ defaultValue: '2024-05-15' });
    const listener = vi.fn<(event: CustomEvent<DatePickerChangeDetail>) => void>();
    element.addEventListener('cosm-change', listener);
    await open(element);
    day(element, '2024-05-16').click();
    await settle(element);

    expect(eventNames(datePickerContract, 'dom')).toEqual(['cosm-change']);
    expect(listener).toHaveBeenCalledOnce();
    const event = listener.mock.calls[0]?.[0];
    expect(event).toBeInstanceOf(CustomEvent);
    expect(event?.bubbles).toBe(true);
    expect(event?.composed).toBe(true);
    expect(event?.detail).toEqual({ value: '2024-05-16' });
    expect(element.value).toBe('2024-05-16');
  });
});

describe('cosm-date-picker', () => {
  it('keeps an explicitly undefined value controlled', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2024-05-15T12:00:00.000Z'));
    const element = await createPicker({ value: undefined });
    const selected = vi.fn<(value: string | undefined) => void>();
    changes(element, selected);

    expect(element.valueControlled).toBe(true);
    await open(element);
    day(element, '2024-05-16').click();
    await settle(element);

    expect(selected).toHaveBeenCalledWith('2024-05-16');
    expect(element.value).toBeUndefined();
  });

  it('closes the calendar when the already-selected date is clicked', async () => {
    const element = await createPicker({ defaultValue: '2024-05-15' });
    await open(element);

    day(element, '2024-05-15').click();
    await settle(element);

    expect(popover(element).open).toBe(false);
  });

  it('renders the Text Field parts and localized accessible trigger and status labels', async () => {
    const element = await createPicker({
      label: 'Fecha de entrega',
      defaultValue: '2024-05-15',
      locale: 'es-ES',
      required: true,
      readOnly: true,
    });
    const trigger = element.shadowRoot?.querySelector<HTMLButtonElement>('[part="trigger"]');
    const parts = element.shadowRoot?.querySelector('cosm-text-field');

    expect(trigger?.getAttribute('aria-label')).toBe('Fecha de entrega, Elegir fecha');
    expect(trigger?.getAttribute('aria-description')).toContain('Fecha seleccionada');
    expect(trigger?.getAttribute('aria-description')).toContain('Obligatorio');
    expect(trigger?.getAttribute('aria-description')).toContain('solo lectura');
    expect(parts?.getAttribute('exportparts')).toContain('input');
    expect(element.shadowRoot?.querySelector('[part="base"]')?.getAttribute('role')).toBe('group');
  });

  it('keeps focus on the trigger when its non-modal calendar opens', async () => {
    const element = await createPicker();
    const trigger = element.shadowRoot?.querySelector<HTMLButtonElement>('[part="trigger"]');
    trigger?.focus();
    trigger?.click();
    await settle(element);

    expect(popover(element).open).toBe(true);
    expect(trigger?.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(element);
    expect(popover(element).shadowRoot?.querySelector('[part="panel"]')).not.toBeNull();
  });

  it('integrates form value, required validity, disabled fieldsets and reset behavior', async () => {
    const form = document.createElement('form');
    const element = document.createElement('cosm-date-picker') as CosmDatePicker;
    element.label = 'Appointment';
    element.name = 'appointment';
    element.defaultValue = '2024-05-15';
    element.required = true;
    form.append(element);
    document.body.append(form);
    forms.push(form);
    await settle(element);

    expect(element.form).toBe(form);
    expect(element.checkValidity()).toBe(true);
    expect(element.getAttribute('name')).toBe('appointment');
    expect(element.value).toBe('2024-05-15');

    element.formDisabledCallback(true);
    await settle(element);
    expect(element.checkValidity()).toBe(true);
    expect(element.value).toBe('2024-05-15');
    element.formDisabledCallback(false);
    await settle(element);

    element.value = '2024-05-16';
    element.valueControlled = true;
    const reset = vi.fn<(event: CustomEvent<DatePickerChangeDetail>) => void>();
    element.addEventListener('cosm-change', reset);
    element.formResetCallback();
    expect(reset.mock.calls.at(-1)?.[0].detail.value).toBe('2024-05-15');
    expect(element.value).toBe('2024-05-16');

    element.defaultValue = undefined;
    element.formResetCallback();
    expect(reset.mock.calls.at(-1)?.[0].detail.value).toBeUndefined();
  });

  it('remains invalid when required and empty, but disabled controls are valid', async () => {
    const element = await createPicker({ required: true });
    expect(element.checkValidity()).toBe(false);
    element.disabled = true;
    await settle(element);
    expect(element.checkValidity()).toBe(true);
  });

  it('rejects invalid date, locale and reversed-bound inputs', async () => {
    for (const [props, ErrorType] of [
      [{ value: '2024-02-30' }, TypeError],
      [{ locale: 'not_a_locale' }, RangeError],
      [{ dateFormat: 'custom-pattern' as never }, TypeError],
      [{ min: '2024-05-21', max: '2024-05-20' }, RangeError],
    ] as const) {
      const element = document.createElement('cosm-date-picker') as CosmDatePicker;
      element.label = 'Date';
      Object.assign(element, props);
      document.body.append(element);
      await expect(element.updateComplete).rejects.toThrow(ErrorType);
      element.remove();
    }
  });

  it('commits typed dates on blur using the selected format and keeps the value canonical', async () => {
    const element = await createPicker({
      dateFormat: 'dd-MM-yyyy',
      defaultValue: '2024-05-15',
      min: '2024-05-01',
      max: '2024-05-31',
    });
    const selected = vi.fn<(value: string | undefined) => void>();
    changes(element, selected);
    const input = textInput(element);
    input.value = '16-05-2024';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle(element);

    expect(element.value).toBe('2024-05-15');
    expect(input.value).toBe('16-05-2024');
    expect(selected).not.toHaveBeenCalled();

    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
    await settle(element);

    expect(element.value).toBe('2024-05-16');
    expect(input.value).toBe('16-05-2024');
    expect(selected).toHaveBeenCalledWith('2024-05-16');
  });

  it('keeps invalid or out-of-range drafts visible and emits no change event', async () => {
    const element = await createPicker({
      dateFormat: 'dd-MM-yyyy',
      defaultValue: '2024-05-15',
      min: '2024-05-10',
      max: '2024-05-20',
    });
    const selected = vi.fn<(value: string | undefined) => void>();
    changes(element, selected);
    const input = textInput(element);
    for (const draft of ['31-02-2024', '09-05-2024', '1-5-2024']) {
      input.value = draft;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await settle(element);
      expect(input.getAttribute('aria-invalid')).toBe('true');
      input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
      await settle(element);
      expect(input.value).toBe(draft);
      expect(element.value).toBe('2024-05-15');
    }
    expect(selected).not.toHaveBeenCalled();
  });

  it('commits typed input on Enter and allows a controlled consumer to clear', async () => {
    const element = await createPicker({
      dateFormat: 'yyyy-MM-dd',
      value: '2024-05-15',
    });
    const selected = vi.fn<(value: string | undefined) => void>();
    changes(element, selected);
    const input = textInput(element);
    input.value = '2024-05-16';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await settle(element);
    expect(selected).toHaveBeenLastCalledWith('2024-05-16');
    expect(element.value).toBe('2024-05-15');

    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
    await settle(element);
    expect(selected).toHaveBeenLastCalledWith(undefined);
    expect(element.value).toBe('2024-05-15');
    expect(input.value).toBe('');
  });
});
