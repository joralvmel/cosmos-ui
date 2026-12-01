import {
  comboboxContract,
  comboboxScenarioItems,
  comboboxScenariosFor,
  eventNames,
  propNames,
} from '@joralvmel/cosmos-core';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Platform } from 'react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Combobox,
  type ComboboxProps,
  CosmosThemeProvider,
  comboboxPropNames,
  PopoverProvider,
} from '../src/index.js';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root | undefined;
let container: HTMLDivElement | undefined;
const base: ComboboxProps = {
  label: 'Fruit',
  items: comboboxScenarioItems,
  placeholder: 'Choose a fruit',
  noResultsText: 'No fruits found.',
};

async function render(node: ReactNode) {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root?.render(node));
}

async function update(props: ComboboxProps) {
  const tree = (
    <CosmosThemeProvider>
      <PopoverProvider>
        <Combobox {...props} testID="subject" />
      </PopoverProvider>
    </CosmosThemeProvider>
  );
  if (!root) await render(tree);
  else await act(async () => root?.render(tree));
}

const input = () => container?.querySelector<HTMLInputElement>('[data-testid="subject-input"]');
const option = (value: string) =>
  container?.querySelector<HTMLButtonElement>(`[data-testid="subject-listbox-option-${value}"]`);
async function open() {
  await act(async () => {
    const node = input();
    node?.focus();
    node?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
  });
}
async function edit(text: string) {
  const node = input();
  if (!node) throw new Error('Missing input');
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(node, text);
    node.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
async function dismiss() {
  await act(async () =>
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  );
}
async function nextFrame() {
  await act(async () => {
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  });
}

afterEach(async () => {
  await act(async () => root?.unmount());
  container?.remove();
  root = undefined;
  container = undefined;
  Object.assign(Platform, { OS: 'web' });
});

describe('Combobox (native): shared scenarios', () => {
  for (const scenario of comboboxScenariosFor('native')) {
    it(scenario.name, async () => {
      const onValueChange = vi.fn();
      const onInputValueChange = vi.fn();
      let props = {
        ...base,
        ...scenario.props,
        onValueChange,
        onInputValueChange,
      } as ComboboxProps;
      await update(props);
      if (!props.disabled) await open();
      for (const action of scenario.actions) {
        if (action.type === 'edit-input') {
          if (!props.disabled) await edit(action.inputValue);
        } else if (action.type === 'select') {
          if (props.disabled) continue;
          if (!option(action.value)) {
            // A selected label filters out other choices; emulate clearing it before activation.
            await edit('');
            onInputValueChange.mockClear();
          }
          await act(async () => option(action.value)?.click());
        } else if (action.type === 'set-value') {
          props = { ...props, value: action.value };
          await update(props);
        } else {
          props = { ...props, inputValue: action.inputValue };
          await update(props);
        }
      }

      expect(input()?.value).toBe(scenario.expected.inputValue);
      expect(onValueChange.mock.calls.map(([detail]) => detail.value)).toEqual(
        scenario.expected.valueChanges
      );
      expect(onInputValueChange.mock.calls.map(([detail]) => detail.inputValue)).toEqual(
        scenario.expected.inputValueChanges
      );

      // Reopen for inspection without changing either state.
      if (props.disabled) {
        props = { ...props, disabled: false };
        await update(props);
      }
      await open();
      expect(
        comboboxScenarioItems.filter(item => option(item.value)).map(item => item.value)
      ).toEqual(scenario.expected.matches);
      if (scenario.expected.matches.length === 0)
        expect(container?.textContent).toContain(base.noResultsText);

      // A dismissal restores the committed label, exposing value ownership separately from query.
      if (props.inputValue === undefined) {
        await edit('unmatched');
        await dismiss();
        const selected = comboboxScenarioItems.find(item => item.value === scenario.expected.value);
        expect(input()?.value).toBe(selected?.label ?? '');
      }
    });
  }
});

describe('Combobox (native): contract drift', () => {
  it('handles exactly the native props and callbacks', () => {
    expect([...comboboxPropNames].sort()).toEqual(propNames(comboboxContract, 'native').sort());
    const callbacks: (keyof ComboboxProps)[] = ['onValueChange', 'onInputValueChange'];
    expect(callbacks.sort()).toEqual(eventNames(comboboxContract, 'native').sort());
  });
});

describe('Combobox (native)', () => {
  it('exposes autonomous selection independently of filtering and allows reactivation', async () => {
    Object.assign(Platform, { OS: 'android' });
    const onValueChange = vi.fn();
    const onInputValueChange = vi.fn();
    await update({
      ...base,
      defaultValue: 'apple',
      defaultInputValue: '',
      onValueChange,
      onInputValueChange,
    });
    await open();
    expect(option('apple')?.getAttribute('data-role')).toBe('button');
    expect(option('apple')?.getAttribute('aria-selected')).toBe('true');
    expect(option('cherry')?.getAttribute('aria-selected')).not.toBe('true');
    expect(option('lime')?.getAttribute('aria-disabled')).toBe('true');
    await act(async () => option('lime')?.click());
    expect(onValueChange).not.toHaveBeenCalled();

    await edit('ch');
    expect(option('apple')).toBeNull();
    expect(option('cherry')?.getAttribute('aria-selected')).not.toBe('true');
    await edit('');
    expect(option('apple')?.getAttribute('aria-selected')).toBe('true');
    await act(async () => option('apple')?.click());
    expect(input()?.value).toBe('Apple');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onInputValueChange).toHaveBeenLastCalledWith({ inputValue: 'Apple' });

    await open();
    await edit('');
    await act(async () => option('cherry')?.click());
    expect(onValueChange).toHaveBeenCalledWith({ value: 'cherry' });
    await open();
    await edit('');
    expect(option('apple')?.getAttribute('aria-selected')).not.toBe('true');
    expect(option('cherry')?.getAttribute('aria-selected')).toBe('true');
  });

  it('exposes controlled selection only after the owner updates it', async () => {
    const onValueChange = vi.fn();
    const props = { ...base, value: 'apple', inputValue: '', onValueChange };
    await update(props);
    await open();
    expect(option('apple')?.getAttribute('aria-selected')).toBe('true');
    expect(option('cherry')?.getAttribute('aria-selected')).toBe('false');
    await act(async () => option('cherry')?.click());
    expect(onValueChange).toHaveBeenCalledWith({ value: 'cherry' });
    await open();
    expect(option('apple')?.getAttribute('aria-selected')).toBe('true');
    expect(option('cherry')?.getAttribute('aria-selected')).toBe('false');
    await update({ ...props, value: 'cherry' });
    expect(option('apple')?.getAttribute('aria-selected')).toBe('false');
    expect(option('cherry')?.getAttribute('aria-selected')).toBe('true');
    await update({ ...props, value: null });
    expect(option('apple')?.getAttribute('aria-selected')).toBe('false');
    expect(option('cherry')?.getAttribute('aria-selected')).toBe('false');
  });

  it('syncs an uncontrolled query when a controlled selection changes externally', async () => {
    await update({ ...base, value: 'apple' });
    expect(input()?.value).toBe('Apple');
    await edit('ch');
    expect(input()?.value).toBe('ch');
    await update({ ...base, value: 'cherry' });
    expect(input()?.value).toBe('Cherry');
  });

  it('exposes a combobox role and restores its committed label on Escape on web', async () => {
    await update({ ...base, defaultValue: 'apple' });
    expect(input()?.getAttribute('role')).toBe('combobox');
    await edit('unmatched');
    expect(container?.textContent).toContain(base.noResultsText);
    await act(async () =>
      input()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    );
    expect(input()?.value).toBe('Apple');
    expect(container?.textContent).not.toContain(base.noResultsText);
  });

  it('restores the committed label and closes when focus leaves the combobox', async () => {
    await update({ ...base, defaultValue: 'apple' });
    await open();
    await edit('ch');
    await act(async () => input()?.blur());
    expect(input()?.value).toBe('Apple');
    expect(document.querySelector('[data-testid="subject-popup"]')).toBeNull();
  });

  it('navigates and selects with web keyboard input, restores focus, and closes on Tab', async () => {
    const onValueChange = vi.fn();
    await update({ ...base, onValueChange });
    await open();
    const inputFocus = vi.fn();
    input()?.addEventListener('focus', inputFocus);
    await act(async () =>
      input()?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
      )
    );
    expect(document.activeElement).toBe(option('apple'));

    await act(async () =>
      option('apple')?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
      )
    );
    await nextFrame();
    expect(onValueChange).toHaveBeenCalledWith({ value: 'apple' });
    expect(input()?.value).toBe('Apple');
    expect(document.querySelector('[data-testid="subject-popup"]')).toBeNull();
    expect(inputFocus).toHaveBeenCalled();

    await open();
    await edit('');
    await act(async () =>
      input()?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true })
      )
    );
    expect(document.activeElement).toBe(option('cherry'));
    await act(async () =>
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      )
    );
    await nextFrame();
    expect(input()?.value).toBe('Apple');
    expect(inputFocus).toHaveBeenCalledTimes(2);

    await open();
    await act(async () =>
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      )
    );
    expect(document.querySelector('[data-testid="subject-popup"]')).toBeNull();
  });

  it('filters locale-aware prefixes, announces no results, and refuses disabled options', async () => {
    const onValueChange = vi.fn();
    await update({
      ...base,
      items: [{ value: 'e', label: 'Éclair' }, ...comboboxScenarioItems],
      onValueChange,
    });
    await open();
    await edit('ec');
    expect(option('e')).toBeTruthy();
    expect(option('apple')).toBeNull();
    await edit('xyz');
    expect(container?.querySelector('[aria-live="polite"]')?.textContent).toBe('No fruits found.');
    await edit('li');
    expect(option('lime')?.disabled).toBe(true);
    await act(async () => option('lime')?.click());
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('exposes localizable help and errors, required and disabled semantics and 44pt targets', async () => {
    await update({
      ...base,
      label: 'Fruit (required)',
      required: true,
      helperText: 'Choose a fruit.',
      errorText: 'Fruit is required.',
      size: 'sm',
    });
    const node = input();
    expect(node?.getAttribute('aria-label')).toBe('Fruit (required)');
    expect(node?.getAttribute('aria-description')).toContain('Choose a fruit.');
    expect(node?.getAttribute('aria-description')).toContain('Fruit is required.');
    expect(node?.getAttribute('aria-required')).toBe('true');
    expect(node?.getAttribute('aria-invalid')).toBe('true');
    expect(JSON.parse(node?.getAttribute('data-style') ?? '{}').minHeight).toBeGreaterThanOrEqual(
      44
    );
    await open();
    expect(
      JSON.parse(option('apple')?.getAttribute('data-style') ?? '{}').minHeight
    ).toBeGreaterThanOrEqual(44);
    await update({ ...base, disabled: true });
    expect(input()?.readOnly).toBe(true);
    expect(input()?.getAttribute('aria-disabled')).toBe('true');
  });

  it('retains independently controlled null and empty-string ownership', async () => {
    const onValueChange = vi.fn();
    const onInputValueChange = vi.fn();
    await update({ ...base, value: null, inputValue: '', onValueChange, onInputValueChange });
    await open();
    await edit('ch');
    expect(input()?.value).toBe('');
    await act(async () => option('cherry')?.click());
    expect(onValueChange).toHaveBeenCalledWith({ value: 'cherry' });
    expect(onInputValueChange).toHaveBeenLastCalledWith({ inputValue: 'Cherry' });
    expect(input()?.value).toBe('');
  });
});
