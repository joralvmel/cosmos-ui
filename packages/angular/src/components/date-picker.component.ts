import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  forwardRef,
  Input,
  inject,
  type OnChanges,
  Output,
  type SimpleChanges,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import type {
  ContractProps,
  DatePickerChangeDetail,
  datePickerContract,
} from '@joralvmel/cosmos-core';
import type { CosmDatePicker } from '@joralvmel/cosmos-elements/date-picker';
import '@joralvmel/cosmos-elements/date-picker';

type Props = ContractProps<typeof datePickerContract, 'angular'>;
type DatePickerElement = CosmDatePicker &
  Pick<
    Props,
    | 'label'
    | 'labelHidden'
    | 'value'
    | 'defaultValue'
    | 'min'
    | 'max'
    | 'locale'
    | 'dateFormat'
    | 'variant'
    | 'size'
    | 'helperText'
    | 'errorText'
    | 'invalid'
    | 'required'
    | 'disabled'
    | 'readOnly'
    | 'name'
  > & { valueControlled: boolean };

/**
 * Angular proxy of `<cosm-date-picker>`. The `valueChange` output forwards the original DOM
 * event; Angular Forms integrates through `ControlValueAccessor`.
 *
 * ```html
 * <cosm-date-picker
 *   label="Appointment date"
 *   [formControl]="appointmentDate"
 *   (valueChange)="onDateProposal($event.detail.value)"
 * />
 * ```
 */
@Component({
  selector: 'cosm-date-picker',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CosmDatePickerComponent),
      multi: true,
    },
  ],
  host: {
    '(cosm-change)': 'handleValueChange($event)',
    '(focusout)': 'markTouched()',
  },
})
export class CosmDatePickerComponent implements ControlValueAccessor, OnChanges {
  readonly element: CosmDatePicker = inject<ElementRef<CosmDatePicker>>(ElementRef).nativeElement;
  #datePicker = this.element as DatePickerElement;

  #onChange: (value: string | undefined) => void = () => {};
  #onTouched: () => void = () => {};
  #formsManagedValue = false;

  @Input({ required: true }) set label(value: Props['label']) {
    this.#datePicker.label = value;
  }
  @Input({ transform: booleanAttribute }) set labelHidden(value: boolean) {
    this.#datePicker.labelHidden = value;
  }
  /** A direct value input is controlled; Angular Forms writes use `writeValue` instead. */
  @Input() set value(value: Props['value']) {
    this.#datePicker.value = value;
  }
  @Input() set defaultValue(value: Props['defaultValue']) {
    this.#datePicker.defaultValue = value;
  }
  @Input() set min(value: Props['min']) {
    this.#datePicker.min = value;
  }
  @Input() set max(value: Props['max']) {
    this.#datePicker.max = value;
  }
  @Input() set locale(value: Props['locale']) {
    this.#datePicker.locale = value;
  }
  @Input() set dateFormat(value: Props['dateFormat']) {
    this.#datePicker.dateFormat = value ?? 'locale';
  }
  @Input() set variant(value: Props['variant']) {
    this.#datePicker.variant = value ?? 'outlined';
  }
  @Input() set size(value: Props['size']) {
    this.#datePicker.size = value ?? 'md';
  }
  @Input() set helperText(value: Props['helperText']) {
    this.#datePicker.helperText = value ?? '';
  }
  @Input() set errorText(value: Props['errorText']) {
    this.#datePicker.errorText = value ?? '';
  }
  @Input({ transform: booleanAttribute }) set invalid(value: boolean) {
    this.#datePicker.invalid = value;
  }
  @Input({ transform: booleanAttribute }) set required(value: boolean) {
    this.#datePicker.required = value;
  }
  @Input({ transform: booleanAttribute }) set disabled(value: boolean) {
    this.#datePicker.disabled = value;
  }
  @Input({ transform: booleanAttribute }) set readOnly(value: boolean) {
    this.#datePicker.readOnly = value;
  }
  @Input() set name(value: Props['name']) {
    this.#datePicker.name = value;
  }

  @Output() readonly valueChange = new EventEmitter<CustomEvent<DatePickerChangeDetail>>();

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.value && !this.#formsManagedValue) this.#datePicker.valueControlled = true;
  }

  handleValueChange(event: CustomEvent<DatePickerChangeDetail>): void {
    this.valueChange.emit(event);
    if (this.#formsManagedValue) this.#datePicker.value = event.detail.value;
    this.#onChange(event.detail.value);
  }

  markTouched(): void {
    this.#onTouched();
  }

  writeValue(value: string | null | undefined): void {
    this.#formsManagedValue = true;
    this.#datePicker.valueControlled = false;
    this.#datePicker.value = value ?? undefined;
  }

  registerOnChange(fn: (value: string | undefined) => void): void {
    this.#formsManagedValue = true;
    this.#onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.#datePicker.disabled = isDisabled;
  }
}
