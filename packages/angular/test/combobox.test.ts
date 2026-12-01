import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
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
import { afterEach, describe, expect, it, vi } from 'vitest';
import { COSMOS_COMPONENTS, CosmComboboxComponent } from '../src/index.js';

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

@Component({
  imports: [CosmComboboxComponent],
  template: `
    <cosm-combobox
      [label]="label"
      [items]="items"
      [value]="value"
      [defaultValue]="defaultValue"
      [inputValue]="inputValue"
      [defaultInputValue]="defaultInputValue"
      [placeholder]="placeholder"
      [noResultsText]="noResultsText"
      [variant]="variant"
      [size]="size"
      [disabled]="disabled"
      [required]="required"
      [invalid]="invalid"
      [helperText]="helperText"
      [errorText]="errorText"
      [name]="name"
      (valueChange)="handleValueChange($event)"
      (inputValueChange)="handleInputValueChange($event)"
    ></cosm-combobox>
  `,
})
class HostComponent {
  label = 'Fruit';
  items = comboboxScenarioItems;
  value: string | null | undefined;
  defaultValue: string | null | undefined;
  inputValue: string | undefined;
  defaultInputValue: string | undefined;
  placeholder = 'Choose a fruit';
  noResultsText = 'No fruits found.';
  variant: 'outlined' | 'filled' = 'outlined';
  size: 'sm' | 'md' | 'lg' = 'md';
  disabled = false;
  required = false;
  invalid = false;
  helperText = '';
  errorText = '';
  name = '';
  valueChanges: CustomEvent<ComboboxValueChangeDetail>[] = [];
  inputValueChanges: CustomEvent<ComboboxInputValueChangeDetail>[] = [];

  handleValueChange(event: CustomEvent<ComboboxValueChangeDetail>) {
    this.valueChanges.push(event);
  }

  handleInputValueChange(event: CustomEvent<ComboboxInputValueChangeDetail>) {
    this.inputValueChanges.push(event);
  }
}

@Component({
  imports: [ReactiveFormsModule, CosmComboboxComponent],
  template: `
    <cosm-combobox
      label="Fruit"
      [items]="items"
      placeholder="Choose a fruit"
      noResultsText="No fruits found."
      [formControl]="control"
    ></cosm-combobox>
  `,
})
class FormHostComponent {
  items = comboboxScenarioItems;
  control = new FormControl<string | null>(null, { validators: Validators.required });
}

afterEach(() => TestBed.resetTestingModule());

const optionOf = (element: CosmCombobox, value: string) =>
  [...(element.shadowRoot?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])].find(
    option => option.dataset.value === value
  );
const inputOf = (element: CosmCombobox) =>
  element.shadowRoot?.querySelector<HTMLInputElement>('[part="input"]');

function componentOf<T>(fixture: ComponentFixture<T>): CosmComboboxComponent {
  const host = fixture.debugElement.children[0];
  if (!host) throw new Error('Combobox host was not rendered.');
  return host.componentInstance as CosmComboboxComponent;
}

describe('CosmComboboxComponent: shared scenarios', () => {
  for (const scenario of comboboxScenariosFor('angular')) {
    it(scenario.name, async () => {
      await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
      const fixture = TestBed.createComponent(HostComponent);
      Object.assign(fixture.componentInstance, scenario.props);
      fixture.detectChanges();
      await fixture.whenStable();
      const component = componentOf(fixture);
      await component.element.updateComplete;

      for (const action of scenario.actions) {
        if (action.type === 'select') {
          inputOf(component.element)?.click();
          await component.element.updateComplete;
          optionOf(component.element, action.value)?.click();
        } else if (action.type === 'edit-input') {
          const input = inputOf(component.element);
          if (input) input.value = action.inputValue;
          input?.dispatchEvent(new InputEvent('input', { bubbles: true }));
        } else if (action.type === 'set-value') {
          fixture.componentInstance.value = action.value;
          fixture.detectChanges();
          await fixture.whenStable();
        } else {
          fixture.componentInstance.inputValue = action.inputValue;
          fixture.detectChanges();
          await fixture.whenStable();
        }
        await component.element.updateComplete;
      }

      expect(component.element.value).toBe(scenario.expected.value);
      expect(component.element.inputValue).toBe(scenario.expected.inputValue);
      expect(
        [
          ...(component.element.shadowRoot?.querySelectorAll<HTMLElement>('[role="option"]') ?? []),
        ].map(option => option.dataset.value)
      ).toEqual(scenario.expected.matches);
      expect(fixture.componentInstance.valueChanges.map(event => event.detail.value)).toEqual(
        scenario.expected.valueChanges
      );
      expect(
        fixture.componentInstance.inputValueChanges.map(event => event.detail.inputValue)
      ).toEqual(scenario.expected.inputValueChanges);
    });
  }
});

describe('CosmComboboxComponent', () => {
  it('forwards props, emits original DOM events, and joins COSMOS_COMPONENTS', async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const component = componentOf(fixture);
    component.variant = 'filled';
    component.size = 'lg';
    component.required = true;
    component.noResultsText = 'No choices.';
    fixture.detectChanges();
    await fixture.whenStable();
    await component.element.updateComplete;
    expect(component.element.variant).toBe('filled');
    expect(component.element.size).toBe('lg');
    expect(component.element.required).toBe(true);
    expect(component.element.noResultsText).toBe('No choices.');
    expect(COSMOS_COMPONENTS).toContain(CosmComboboxComponent);

    const valueChange = vi.fn();
    const inputValueChange = vi.fn();
    component.valueChange.subscribe(valueChange);
    component.inputValueChange.subscribe(inputValueChange);
    const valueEvent = new CustomEvent<ComboboxValueChangeDetail>('cosm-value-change', {
      detail: { value: 'apple' },
      bubbles: true,
      composed: true,
    });
    const inputEvent = new CustomEvent<ComboboxInputValueChangeDetail>('cosm-input-value-change', {
      detail: { inputValue: 'ap' },
      bubbles: true,
      composed: true,
    });
    component.element.dispatchEvent(valueEvent);
    component.element.dispatchEvent(inputEvent);
    expect(valueChange.mock.calls[0]?.[0]).toBe(valueEvent);
    expect(inputValueChange.mock.calls[0]?.[0]).toBe(inputEvent);
  });
});

describe('CosmComboboxComponent: contract drift', () => {
  it('declares exactly the contract inputs and outputs', () => {
    const def = (CosmComboboxComponent as unknown as { ɵcmp: { inputs: object; outputs: object } })
      .ɵcmp;
    expect(Object.keys(def.inputs).sort()).toEqual(propNames(comboboxContract, 'angular').sort());
    expect(Object.keys(def.outputs)).toEqual(eventNames(comboboxContract, 'angular'));
  });
});

describe('CosmComboboxComponent: ControlValueAccessor', () => {
  it('writes and reads selected values, required state, touch and disabled state', async () => {
    await TestBed.configureTestingModule({ imports: [FormHostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(FormHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const component = componentOf(fixture);
    const control = fixture.componentInstance.control;
    expect(control.invalid).toBe(true);
    expect(component.element.value).toBeNull();

    const input = inputOf(component.element);
    if (input) input.value = '';
    input?.dispatchEvent(new InputEvent('input', { bubbles: true }));
    await component.element.updateComplete;
    input?.click();
    await component.element.updateComplete;
    optionOf(component.element, 'cherry')?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(control.value).toBe('cherry');
    expect(control.valid).toBe(true);

    control.setValue(null);
    fixture.detectChanges();
    await fixture.whenStable();
    await component.element.updateComplete;
    expect(component.element.value).toBeNull();

    control.disable();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(component.element.disabled).toBe(true);
    control.enable();
    control.markAsUntouched();
    component.element.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(control.touched).toBe(true);
  });
});
