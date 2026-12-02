import {
  type ComboboxInputValueChangeDetail,
  type ComboboxValueChangeDetail,
  comboboxContract,
  comboboxScenarioItems,
  comboboxScenariosFor,
  eventNames,
  propNames,
} from '@joralvmel/cosmos-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CosmCombobox } from '../src/components/combobox/cosm-combobox.js';

// happy-dom throws for a slotted focus target when a nested shadow root has no active descendant.
const shadowActiveElement = Object.getOwnPropertyDescriptor(ShadowRoot.prototype, 'activeElement');
if (shadowActiveElement?.get) {
  Object.defineProperty(ShadowRoot.prototype, 'activeElement', {
    configurable: true,
    get() {
      try {
        return shadowActiveElement.get?.call(this);
      } catch {
        return null;
      }
    },
  });
}

const mounted: CosmCombobox[] = [];

async function createCombobox(props: Partial<CosmCombobox> = {}): Promise<CosmCombobox> {
  const element = document.createElement('cosm-combobox') as CosmCombobox;
  Object.assign(
    element,
    {
      label: 'Fruit',
      items: comboboxScenarioItems,
      placeholder: 'Choose a fruit',
      noResultsText: 'No fruits found.',
    },
    props
  );
  element.valueControlled = props.value !== undefined;
  element.inputValueControlled = props.inputValue !== undefined;
  document.body.append(element);
  mounted.push(element);
  await element.updateComplete;
  await element.updateComplete;
  return element;
}

afterEach(() => {
  for (const element of mounted.splice(0)) element.remove();
});

const inputOf = (element: CosmCombobox) =>
  element.shadowRoot?.querySelector<HTMLInputElement>('[part="input"]');
const optionOf = (element: CosmCombobox, value: string) =>
  [...(element.shadowRoot?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])].find(
    option => option.dataset.value === value
  );

describe('cosm-combobox: shared scenarios', () => {
  for (const scenario of comboboxScenariosFor('web')) {
    it(scenario.name, async () => {
      const element = await createCombobox(scenario.props);
      const valueChanges: (string | null)[] = [];
      const inputValueChanges: string[] = [];
      element.addEventListener('cosm-value-change', event => {
        valueChanges.push((event as CustomEvent<ComboboxValueChangeDetail>).detail.value);
      });
      element.addEventListener('cosm-input-value-change', event => {
        inputValueChanges.push(
          (event as CustomEvent<ComboboxInputValueChangeDetail>).detail.inputValue
        );
      });

      for (const action of scenario.actions) {
        if (action.type === 'select') {
          inputOf(element)?.click();
          await element.updateComplete;
          optionOf(element, action.value)?.click();
        } else if (action.type === 'edit-input') {
          const input = inputOf(element);
          if (input) input.value = action.inputValue;
          input?.dispatchEvent(new InputEvent('input', { bubbles: true }));
        } else if (action.type === 'set-value') {
          element.valueControlled = true;
          element.value = action.value;
        } else {
          element.inputValueControlled = true;
          element.inputValue = action.inputValue;
        }
        await element.updateComplete;
        await Promise.resolve();
      }

      expect(element.value).toBe(scenario.expected.value);
      expect(element.inputValue).toBe(scenario.expected.inputValue);
      expect(
        [...(element.shadowRoot?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])].map(
          option => option.dataset.value
        )
      ).toEqual(scenario.expected.matches);
      expect(valueChanges).toEqual(scenario.expected.valueChanges);
      expect(inputValueChanges).toEqual(scenario.expected.inputValueChanges);
    });
  }
});

describe('cosm-combobox: contract drift', () => {
  it('exposes exactly the web props of the contract', () => {
    expect(Object.keys(CosmCombobox.properties).sort()).toEqual(
      propNames(comboboxContract, 'web').sort()
    );
  });

  it('dispatches the contract events as original composed CustomEvents', async () => {
    const element = await createCombobox();
    const valueListener = vi.fn<(event: CustomEvent<ComboboxValueChangeDetail>) => void>();
    const queryListener = vi.fn<(event: CustomEvent<ComboboxInputValueChangeDetail>) => void>();
    element.addEventListener('cosm-value-change', valueListener);
    element.addEventListener('cosm-input-value-change', queryListener);
    inputOf(element)?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
    );
    optionOf(element, 'apple')?.click();

    expect(eventNames(comboboxContract, 'dom')).toEqual([
      'cosm-value-change',
      'cosm-input-value-change',
    ]);
    expect(valueListener).toHaveBeenCalledOnce();
    expect(valueListener.mock.calls[0]?.[0].detail).toEqual({ value: 'apple' });
    expect(valueListener.mock.calls[0]?.[0].bubbles).toBe(true);
    expect(valueListener.mock.calls[0]?.[0].composed).toBe(true);
    expect(queryListener).toHaveBeenCalledOnce();
    expect(queryListener.mock.calls[0]?.[0].detail).toEqual({ inputValue: 'Apple' });
  });
});

describe('cosm-combobox', () => {
  it('renders labeled combobox, filtering status, and associated descriptions', async () => {
    const element = await createCombobox({
      required: true,
      invalid: true,
      helperText: 'Choose a fruit.',
      errorText: 'A fruit is required.',
      variant: 'filled',
      size: 'lg',
    });
    const input = inputOf(element);
    expect(input?.getAttribute('role')).toBe('combobox');
    expect(input?.getAttribute('aria-labelledby')).toContain('label');
    expect(input?.getAttribute('aria-required')).toBe('true');
    expect(input?.getAttribute('aria-invalid')).toBe('true');
    expect(input?.getAttribute('aria-describedby')).toContain('helper');
    expect(input?.getAttribute('aria-describedby')).toContain('error');
    expect(element.shadowRoot?.querySelector('[part="helper-text"]')?.textContent?.trim()).toBe(
      'Choose a fruit.'
    );
    expect(element.shadowRoot?.querySelector('[part="error-text"]')?.textContent?.trim()).toBe(
      'A fruit is required.'
    );
    expect(element.getAttribute('variant')).toBe('filled');

    if (input) input.value = 'nope';
    input?.dispatchEvent(new InputEvent('input', { bubbles: true }));
    await element.updateComplete;
    expect(element.shadowRoot?.querySelector('[role="status"]')?.textContent).toBe(
      'No fruits found.'
    );
    expect(element.shadowRoot?.querySelectorAll('[role="option"]')).toHaveLength(0);
  });

  it('keeps focus in the input and moves the active descendant without committing', async () => {
    const element = await createCombobox();
    const input = inputOf(element);
    input?.focus();
    input?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await element.updateComplete;
    await Promise.resolve();
    expect(input?.getAttribute('aria-expanded')).toBe('true');
    expect(input?.getAttribute('aria-activedescendant')).toBe(optionOf(element, 'apple')?.id);
    expect(element.shadowRoot?.activeElement).toBe(input);
    expect(element.value).toBeNull();

    input?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await element.updateComplete;
    expect(input?.getAttribute('aria-activedescendant')).toBe(optionOf(element, 'cherry')?.id);
    expect(element.value).toBeNull();

    input?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await element.updateComplete;
    expect(element.value).toBe('cherry');
    expect(element.inputValue).toBe('Cherry');
    expect(input?.getAttribute('aria-expanded')).toBe('false');
    expect(element.shadowRoot?.activeElement).toBe(input);
  });

  it('skips disabled options, restores on Escape and restores on blur', async () => {
    const element = await createCombobox({ defaultValue: 'apple' });
    const input = inputOf(element);
    if (input) input.value = 'ch';
    input?.dispatchEvent(new InputEvent('input', { bubbles: true }));
    await element.updateComplete;
    input?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await element.updateComplete;
    expect(element.inputValue).toBe('Apple');
    expect(element.value).toBe('apple');

    input?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await element.updateComplete;
    if (input) input.value = 'li';
    input?.dispatchEvent(new InputEvent('input', { bubbles: true }));
    await element.updateComplete;
    input?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await element.updateComplete;
    expect(input?.hasAttribute('aria-activedescendant')).toBe(false);

    if (input) input.value = 'xyz';
    input?.dispatchEvent(new InputEvent('input', { bubbles: true }));
    await element.updateComplete;
    input?.dispatchEvent(
      new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body })
    );
    await element.updateComplete;
    expect(element.inputValue).toBe('Apple');
    expect(element.value).toBe('apple');
  });

  it('supports form value, required validation, reset, and form-disabled state', async () => {
    const form = document.createElement('form');
    const element = await createCombobox({ name: 'fruit', required: true, defaultValue: 'apple' });
    form.append(element);
    document.body.append(form);
    expect(element.form).toBe(form);
    expect(element.checkValidity()).toBe(true);

    const input = inputOf(element);
    if (input) input.value = '';
    input?.dispatchEvent(new InputEvent('input', { bubbles: true }));
    await element.updateComplete;
    input?.click();
    await element.updateComplete;
    optionOf(element, 'cherry')?.click();
    await element.updateComplete;
    expect(element.value).toBe('cherry');
    element.formResetCallback();
    await element.updateComplete;
    expect(element.value).toBe('apple');
    expect(element.inputValue).toBe('Apple');

    element.value = null;
    element.valueControlled = false;
    await element.updateComplete;
    expect(inputOf(element)?.getAttribute('aria-required')).toBe('true');
    element.formDisabledCallback(true);
    await element.updateComplete;
    expect(inputOf(element)?.disabled).toBe(true);
    element.formDisabledCallback(false);
    await element.updateComplete;
    expect(inputOf(element)?.disabled).toBe(false);
    form.remove();
  });

  it('rejects duplicate values, unknown selected values, and whitespace errors are ignored', async () => {
    const element = await createCombobox({ errorText: '   ' });
    expect(element.shadowRoot?.querySelector('[part="error-text"]')).toBeNull();
    expect(inputOf(element)?.getAttribute('aria-invalid')).toBe('false');
    element.items = [
      { value: 'same', label: 'One' },
      { value: 'same', label: 'Two' },
    ];
    await expect(element.updateComplete).rejects.toThrow(/must be unique/);

    const fresh = await createCombobox();
    fresh.value = 'missing';
    await expect(fresh.updateComplete).rejects.toThrow(/must be null or match/);
  });
});
