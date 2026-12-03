import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  type ContractProps,
  type DatePickerChangeDetail,
  datePickerContract,
  datePickerScenariosFor,
  eventNames,
  propNames,
} from '@joralvmel/cosmos-core';
import type { CosmDatePicker } from '@joralvmel/cosmos-elements/date-picker';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { COSMOS_COMPONENTS, CosmDatePickerComponent } from '../src/index.js';

type TestDatePickerElement = CosmDatePicker &
  ContractProps<typeof datePickerContract, 'angular'> & { valueControlled: boolean };

@Component({
  imports: [CosmDatePickerComponent],
  template: `
    <cosm-date-picker
      [label]="label"
      [labelHidden]="labelHidden"
      [defaultValue]="defaultValue"
      [min]="min"
      [max]="max"
      [locale]="locale"
      [dateFormat]="dateFormat"
      [variant]="variant"
      [size]="size"
      [helperText]="helperText"
      [errorText]="errorText"
      [invalid]="invalid"
      [required]="required"
      [disabled]="disabled"
      [readOnly]="readOnly"
      [name]="name"
      (valueChange)="handleValueChange($event)"
    ></cosm-date-picker>
  `,
})
class HostComponent {
  label = 'Appointment date';
  labelHidden = false;
  value: string | undefined;
  defaultValue: string | undefined;
  min: string | undefined;
  max: string | undefined;
  locale: string | undefined;
  dateFormat: 'locale' | 'dd-MM-yyyy' | 'MM-dd-yyyy' | 'yyyy-MM-dd' = 'locale';
  variant: 'outlined' | 'filled' = 'outlined';
  size: 'sm' | 'md' | 'lg' = 'md';
  helperText: string | undefined;
  errorText: string | undefined;
  invalid = false;
  required = false;
  disabled = false;
  readOnly = false;
  name: string | undefined;
  valueChanges: CustomEvent<DatePickerChangeDetail>[] = [];

  handleValueChange(event: CustomEvent<DatePickerChangeDetail>): void {
    this.valueChanges.push(event);
  }
}

@Component({
  imports: [ReactiveFormsModule, CosmDatePickerComponent],
  template:
    '<cosm-date-picker label="Appointment date" [formControl]="control"></cosm-date-picker>',
})
class FormHostComponent {
  control = new FormControl<string | null | undefined>('2024-05-15', {
    validators: Validators.required,
  });
}

@Component({
  imports: [CosmDatePickerComponent],
  template: '<cosm-date-picker label="Appointment date" [value]="value"></cosm-date-picker>',
})
class BoundValueHostComponent {
  value: string | undefined;
}

afterEach(() => TestBed.resetTestingModule());

function componentOf<T>(fixture: ComponentFixture<T>): CosmDatePickerComponent {
  const host = fixture.debugElement.children[0];
  if (!host) throw new Error('Date Picker host was not rendered.');
  return host.componentInstance as CosmDatePickerComponent;
}

async function setupHost() {
  await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
  const fixture = TestBed.createComponent(HostComponent);
  fixture.detectChanges();
  await fixture.whenStable();
  const component = componentOf(fixture);
  const element = component.element as TestDatePickerElement;
  await element.updateComplete;
  return { fixture, component, element };
}

describe('CosmDatePickerComponent: shared scenarios', () => {
  for (const scenario of datePickerScenariosFor('angular')) {
    it(scenario.name, async () => {
      const { fixture, component, element } = await setupHost();
      Object.assign(component, scenario.props);
      element.valueControlled = Object.hasOwn(scenario.props, 'value');
      if (scenario.expected.error) {
        const ErrorType = scenario.expected.error === 'TypeError' ? TypeError : RangeError;
        await expect(element.updateComplete).rejects.toThrow(ErrorType);
        return;
      }
      await element.updateComplete;

      for (const [name, value] of Object.entries(scenario.props)) {
        expect((element as unknown as Record<string, unknown>)[name]).toEqual(value);
      }
      expect(element.valueControlled).toBe(Object.hasOwn(scenario.props, 'value'));
      expect(element.dateFormat).toBe(scenario.expected.dateFormat ?? 'locale');

      for (const value of scenario.expected.changes) {
        element.dispatchEvent(
          new CustomEvent<DatePickerChangeDetail>('cosm-change', {
            detail: { value },
            bubbles: true,
            composed: true,
          })
        );
      }
      expect(fixture.componentInstance.valueChanges.map(event => event.detail.value)).toEqual(
        scenario.expected.changes
      );
      expect(component.element).toBe(element);
    });
  }
});

describe('CosmDatePickerComponent', () => {
  it('forwards every contract input and joins COSMOS_COMPONENTS', async () => {
    const { component, element } = await setupHost();
    Object.assign(component, {
      label: 'Due date',
      labelHidden: true,
      value: '2024-05-15',
      defaultValue: '2024-05-14',
      min: '2024-05-01',
      max: '2024-05-31',
      locale: 'en-GB',
      dateFormat: 'dd-MM-yyyy',
      variant: 'filled',
      size: 'lg',
      helperText: 'Select a date.',
      errorText: 'Date is unavailable.',
      invalid: true,
      required: true,
      disabled: true,
      readOnly: true,
      name: 'due-date',
    });
    await element.updateComplete;

    expect(element.label).toBe('Due date');
    expect(element.labelHidden).toBe(true);
    expect(element.value).toBe('2024-05-15');
    expect(element.defaultValue).toBe('2024-05-14');
    expect(element.min).toBe('2024-05-01');
    expect(element.max).toBe('2024-05-31');
    expect(element.locale).toBe('en-GB');
    expect(element.dateFormat).toBe('dd-MM-yyyy');
    expect(element.variant).toBe('filled');
    expect(element.size).toBe('lg');
    expect(element.helperText).toBe('Select a date.');
    expect(element.errorText).toBe('Date is unavailable.');
    expect(element.invalid).toBe(true);
    expect(element.required).toBe(true);
    expect(element.disabled).toBe(true);
    expect(element.readOnly).toBe(true);
    expect(element.name).toBe('due-date');
    expect(COSMOS_COMPONENTS).toContain(CosmDatePickerComponent);

    component.value = undefined;
    expect(element.valueControlled).toBe(true);
  });

  it('treats a bound undefined value as controlled', async () => {
    await TestBed.configureTestingModule({
      imports: [BoundValueHostComponent],
    }).compileComponents();
    const fixture = TestBed.createComponent(BoundValueHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const element = componentOf(fixture).element as TestDatePickerElement;

    expect(element.value).toBeUndefined();
    expect(element.valueControlled).toBe(true);
  });

  it('re-emits the original CustomEvent', async () => {
    const { component, element } = await setupHost();
    const valueChange = vi.fn();
    component.valueChange.subscribe(valueChange);
    const event = new CustomEvent<DatePickerChangeDetail>('cosm-change', {
      detail: { value: '2024-05-16' },
      bubbles: true,
      composed: true,
    });

    element.dispatchEvent(event);

    expect(valueChange.mock.calls[0]?.[0]).toBe(event);
  });
});

describe('CosmDatePickerComponent: contract drift', () => {
  it('declares exactly the contract inputs and outputs', () => {
    const def = (
      CosmDatePickerComponent as unknown as { ɵcmp: { inputs: object; outputs: object } }
    ).ɵcmp;
    expect(Object.keys(def.inputs).sort()).toEqual(propNames(datePickerContract, 'angular').sort());
    expect(Object.keys(def.outputs)).toEqual(eventNames(datePickerContract, 'angular'));
  });
});

describe('CosmDatePickerComponent: ControlValueAccessor', () => {
  it('reads and writes date-only values, required state, touch and disabled state', async () => {
    await TestBed.configureTestingModule({ imports: [FormHostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(FormHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const component = componentOf(fixture);
    const control = fixture.componentInstance.control;
    const element = component.element as TestDatePickerElement;

    expect(control.valid).toBe(true);
    expect(element.value).toBe('2024-05-15');
    expect(element.valueControlled).toBe(true);

    const event = new CustomEvent<DatePickerChangeDetail>('cosm-change', {
      detail: { value: '2024-06-02' },
      bubbles: true,
      composed: true,
    });
    element.dispatchEvent(event);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(control.value).toBe('2024-06-02');
    expect(element.valueControlled).toBe(true);

    element.dispatchEvent(
      new CustomEvent<DatePickerChangeDetail>('cosm-change', {
        detail: { value: undefined },
        bubbles: true,
        composed: true,
      })
    );
    fixture.detectChanges();
    await fixture.whenStable();
    expect(control.value).toBeUndefined();
    expect(element.valueControlled).toBe(true);

    control.setValue(null);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(element.value).toBeUndefined();
    expect(control.invalid).toBe(true);

    control.disable();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(element.disabled).toBe(true);

    control.enable();
    element.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(control.touched).toBe(true);
    expect(element.disabled).toBe(false);
  });
});
