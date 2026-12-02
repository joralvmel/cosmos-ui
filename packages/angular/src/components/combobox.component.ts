import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  forwardRef,
  Input,
  inject,
  Output,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import type {
  ComboboxInputValueChangeDetail,
  ComboboxItems,
  ComboboxValue,
  ComboboxValueChangeDetail,
  ContractProps,
  comboboxContract,
} from '@joralvmel/cosmos-core';
import type { CosmCombobox } from '@joralvmel/cosmos-elements/combobox';
import '@joralvmel/cosmos-elements/combobox';

type Props = ContractProps<
  typeof comboboxContract,
  'angular',
  { ComboboxItems: ComboboxItems; ComboboxValue: ComboboxValue }
>;

/**
 * Angular proxy of `<cosm-combobox>`. DOM outputs forward the original `CustomEvent`; Forms
 * integrates through `ControlValueAccessor` with an option value or null.
 *
 * ```html
 * <cosm-combobox
 *   label="Fruit"
 *   [items]="fruitOptions"
 *   placeholder="Choose a fruit"
 *   noResultsText="No fruits found."
 *   formControlName="fruit"
 * />
 * ```
 */
@Component({
  selector: 'cosm-combobox',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CosmComboboxComponent),
      multi: true,
    },
  ],
  host: {
    '(cosm-value-change)': 'handleValueChange($event)',
    '(cosm-input-value-change)': 'handleInputValueChange($event)',
    '(focusout)': 'markTouched()',
  },
})
export class CosmComboboxComponent implements ControlValueAccessor {
  readonly element: CosmCombobox = inject<ElementRef<CosmCombobox>>(ElementRef).nativeElement;

  #onChange: (value: ComboboxValue) => void = () => {};
  #onTouched: () => void = () => {};

  @Input({ required: true }) set label(value: Props['label']) {
    this.element.label = value;
  }
  @Input({ required: true }) set items(value: Props['items']) {
    this.element.items = value;
  }
  /** A direct value input is controlled; Angular Forms writes use `writeValue` instead. */
  @Input() set value(value: Props['value']) {
    this.element.valueControlled = value !== undefined;
    if (value !== undefined) this.element.value = value;
  }
  @Input() set defaultValue(value: Props['defaultValue']) {
    if (value !== undefined) this.element.defaultValue = value;
  }
  @Input() set inputValue(value: Props['inputValue']) {
    this.element.inputValueControlled = value !== undefined;
    if (value !== undefined) this.element.inputValue = value;
  }
  @Input() set defaultInputValue(value: Props['defaultInputValue']) {
    if (value !== undefined) this.element.defaultInputValue = value;
  }
  @Input({ required: true }) set placeholder(value: Props['placeholder']) {
    this.element.placeholder = value;
  }
  @Input({ required: true }) set noResultsText(value: Props['noResultsText']) {
    this.element.noResultsText = value;
  }
  @Input() set variant(value: Props['variant']) {
    this.element.variant = value ?? 'outlined';
  }
  @Input() set size(value: Props['size']) {
    this.element.size = value ?? 'md';
  }
  @Input({ transform: booleanAttribute }) set disabled(value: boolean) {
    this.element.disabled = value;
  }
  @Input({ transform: booleanAttribute }) set required(value: boolean) {
    this.element.required = value;
  }
  @Input({ transform: booleanAttribute }) set invalid(value: boolean) {
    this.element.invalid = value;
  }
  @Input() set helperText(value: Props['helperText']) {
    this.element.helperText = value ?? '';
  }
  @Input() set errorText(value: Props['errorText']) {
    this.element.errorText = value ?? '';
  }
  @Input() set name(value: Props['name']) {
    this.element.name = value;
  }

  @Output() readonly valueChange = new EventEmitter<CustomEvent<ComboboxValueChangeDetail>>();
  @Output() readonly inputValueChange = new EventEmitter<
    CustomEvent<ComboboxInputValueChangeDetail>
  >();

  handleValueChange(event: CustomEvent<ComboboxValueChangeDetail>): void {
    this.valueChange.emit(event);
    this.#onChange(event.detail.value);
  }

  handleInputValueChange(event: CustomEvent<ComboboxInputValueChangeDetail>): void {
    this.inputValueChange.emit(event);
  }

  markTouched(): void {
    this.#onTouched();
  }

  writeValue(value: ComboboxValue | undefined): void {
    this.element.value = value ?? null;
    this.element.valueControlled = false;
  }

  registerOnChange(fn: (value: ComboboxValue) => void): void {
    this.#onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.element.disabled = isDisabled;
  }
}
