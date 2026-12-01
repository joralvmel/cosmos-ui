import {
  type ComboboxInputValueChangeDetail,
  type ComboboxValueChangeDetail,
  comboboxContract,
  comboboxScenarioItems,
  comboboxScenariosFor,
  eventNames,
  propNames,
} from '@joralvmel/cosmos-core';
import type { CosmCombobox } from '@joralvmel/cosmos-elements/combobox';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Combobox, type ComboboxProps, comboboxEvents } from '../src/index.js';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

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

let root: Root | undefined;
let container: HTMLElement | undefined;

const baseProps: Pick<ComboboxProps, 'label' | 'items' | 'placeholder' | 'noResultsText'> = {
  label: 'Fruit',
  items: comboboxScenarioItems,
  placeholder: 'Choose a fruit',
  noResultsText: 'No fruits found.',
};

async function render(props: ComboboxProps): Promise<CosmCombobox> {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root?.render(<Combobox {...props} />));
  return getElement();
}

async function rerender(props: ComboboxProps): Promise<CosmCombobox> {
  await act(async () => root?.render(<Combobox {...props} />));
  return getElement();
}

function getElement(): CosmCombobox {
  const element = container?.querySelector('cosm-combobox');
  if (!(element instanceof HTMLElement)) throw new Error('Combobox element was not rendered.');
  return element as CosmCombobox;
}

afterEach(async () => {
  await act(async () => root?.unmount());
  container?.remove();
  root = undefined;
  container = undefined;
});

const inputOf = (element: CosmCombobox) =>
  element.shadowRoot?.querySelector<HTMLInputElement>('[part="input"]');
const optionOf = (element: CosmCombobox, value: string) =>
  [...(element.shadowRoot?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])].find(
    option => option.dataset.value === value
  );

describe('Combobox: shared scenarios', () => {
  for (const scenario of comboboxScenariosFor('react')) {
    it(scenario.name, async () => {
      let props = { ...baseProps, ...scenario.props } as ComboboxProps;
      const valueChanges: ComboboxValueChangeDetail[] = [];
      const inputValueChanges: ComboboxInputValueChangeDetail[] = [];
      props = {
        ...props,
        onValueChange: event => valueChanges.push(event.detail),
        onInputValueChange: event => inputValueChanges.push(event.detail),
      };
      let element = await render(props);

      for (const action of scenario.actions) {
        if (action.type === 'select') {
          await act(async () => {
            inputOf(element)?.click();
            await element.updateComplete;
            optionOf(element, action.value)?.click();
          });
        } else if (action.type === 'edit-input') {
          await act(async () => {
            const input = inputOf(element);
            if (input) input.value = action.inputValue;
            input?.dispatchEvent(new InputEvent('input', { bubbles: true }));
          });
        } else if (action.type === 'set-value') {
          props = { ...props, value: action.value };
          element = await rerender(props);
        } else {
          props = { ...props, inputValue: action.inputValue };
          element = await rerender(props);
        }
        await act(async () => element.updateComplete);
      }

      expect(element.value).toBe(scenario.expected.value);
      expect(element.inputValue).toBe(scenario.expected.inputValue);
      expect(
        [...(element.shadowRoot?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])].map(
          option => option.dataset.value
        )
      ).toEqual(scenario.expected.matches);
      expect(valueChanges.map(detail => detail.value)).toEqual(scenario.expected.valueChanges);
      expect(inputValueChanges.map(detail => detail.inputValue)).toEqual(
        scenario.expected.inputValueChanges
      );
    });
  }
});

describe('Combobox: contract drift', () => {
  it('maps every contract event to its React name and DOM event', () => {
    expect(Object.keys(comboboxEvents)).toEqual(eventNames(comboboxContract, 'react'));
    expect(Object.values(comboboxEvents)).toEqual(eventNames(comboboxContract, 'dom'));
  });

  it('forwards every React contract prop to the element', async () => {
    const element = await render(baseProps);
    for (const name of propNames(comboboxContract, 'react')) {
      expect(name in element, name).toBe(true);
    }
  });

  it('forwards original CustomEvents and marks null and empty controlled props', async () => {
    const onValueChange = vi.fn<(event: CustomEvent<ComboboxValueChangeDetail>) => void>();
    const onInputValueChange =
      vi.fn<(event: CustomEvent<ComboboxInputValueChangeDetail>) => void>();
    const element = await render({
      ...baseProps,
      value: null,
      inputValue: '',
      onValueChange,
      onInputValueChange,
    });
    expect(element.valueControlled).toBe(true);
    expect(element.inputValueControlled).toBe(true);
    inputOf(element)?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
    );
    optionOf(element, 'apple')?.click();
    expect(onValueChange.mock.calls[0]?.[0]).toBeInstanceOf(CustomEvent);
    expect(onValueChange.mock.calls[0]?.[0].detail).toEqual({ value: 'apple' });
    expect(onInputValueChange.mock.calls[0]?.[0]).toBeInstanceOf(CustomEvent);
    expect(onInputValueChange.mock.calls[0]?.[0].detail).toEqual({ inputValue: 'Apple' });
    expect(element.value).toBeNull();
    expect(element.inputValue).toBe('');
  });

  it('keeps form association available through the element', async () => {
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    await act(async () =>
      root?.render(
        <form>
          <Combobox {...baseProps} name="fruit" defaultValue="apple" />
        </form>
      )
    );
    const element = getElement();
    const form = container.querySelector('form');
    expect(element.form).toBe(form);
  });
});
