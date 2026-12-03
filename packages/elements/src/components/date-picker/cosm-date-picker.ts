import {
  type CalendarChangeDetail,
  type ContractProps,
  type DatePickerChangeDetail,
  datePickerContract,
  formatCalendarDate,
  getCalendarLocaleInfo,
  parseCalendarDate,
  validateCalendarBounds,
} from '@joralvmel/cosmos-core';
import { createTranslator, datePickerMessages, type Translator } from '@joralvmel/cosmos-i18n';
import { calendarDays } from '@joralvmel/cosmos-icons/calendar-days';
import { css, html, LitElement, nothing } from 'lit';
import { CosmElement } from '../../internal/cosm-element.js';
import { define } from '../../internal/define.js';
import { boxSizing, focusRing } from '../../internal/styles.js';
import '../calendar/cosm-calendar.js';
import '../icon/cosm-icon.js';
import '../popover/cosm-popover.js';
import '../text-field/cosm-text-field.js';

type Props = ContractProps<typeof datePickerContract, 'web'>;

const styles = css`
  :host {
    --_height: var(--cosm-control-md, 2.5rem);
    --_font-size: var(--cosm-text-sm, 0.875rem);
    --_label-offset: calc(var(--cosm-text-sm, 0.875rem) + var(--cosm-space-xs, 0.25rem));
    display: inline-block;
    inline-size: 20ch;
    min-inline-size: 0;
    max-inline-size: 100%;
    color: var(--cosm-date-picker-color, var(--cosm-fg, oklch(0.24 0.01 268)));
    font-family: var(--cosm-font-sans, system-ui, sans-serif);
  }
  :host([size='sm']) {
    --_height: var(--cosm-control-sm, 2rem);
    --_font-size: var(--cosm-text-xs, 0.75rem);
  }
  :host([size='lg']) {
    --_height: var(--cosm-control-lg, 3rem);
    --_font-size: var(--cosm-text-md, 1rem);
  }
  .base {
    position: relative;
    min-inline-size: 0;
  }
  cosm-text-field {
    display: block;
    inline-size: 100%;
    --cosm-text-field-background: var(
      --cosm-date-picker-background,
      var(--cosm-bg, oklch(0.985 0.007 268))
    );
    --cosm-text-field-color: var(--cosm-date-picker-color, var(--cosm-fg, currentColor));
    --cosm-text-field-border: var(
      --cosm-date-picker-border,
      var(--cosm-border-strong, oklch(0.64 0.01 268))
    );
    --cosm-text-field-focus: var(
      --cosm-date-picker-focus,
      var(--cosm-primary, oklch(0.55 0.2 268))
    );
    --cosm-text-field-radius: var(
      --cosm-date-picker-radius,
      var(--cosm-radius-md, 0.5rem)
    );
  }
  cosm-text-field::part(control) {
    padding-inline-end: calc(var(--_height) + var(--cosm-space-sm, 0.5rem));
  }
  cosm-text-field::part(input) {
    min-inline-size: 0;
    font-size: var(--_font-size);
  }
  .popover {
    position: absolute;
    inset-inline-end: var(--cosm-space-2xs, 0.125rem);
    top: calc(var(--_label-offset) + var(--_height) / 2);
    z-index: 1;
    transform: translateY(-50%);
  }
  :host([label-hidden]) .popover {
    top: calc(var(--_height) / 2);
  }
  .trigger {
    display: inline-grid;
    min-inline-size: var(--_height);
    min-block-size: var(--_height);
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: var(--cosm-date-picker-radius, var(--cosm-radius-sm, 0.25rem));
    background: transparent;
    color: var(--cosm-date-picker-color, var(--cosm-fg, currentColor));
    cursor: pointer;
  }
  .trigger:hover:not(:disabled) {
    background: var(--cosm-neutral-3, color-mix(in oklab, currentColor 10%, transparent));
  }
  .trigger:disabled {
    color: var(--cosm-fg-muted, currentColor);
    cursor: not-allowed;
  }
  .trigger:focus-visible {
    outline: 2px solid var(--cosm-date-picker-focus, var(--cosm-focus-ring, currentColor));
    outline-offset: 2px;
  }
  .calendar {
    min-inline-size: 20rem;
    max-inline-size: min(100vw - 2rem, 24rem);
  }
  @media (max-width: 24rem) {
    .calendar {
      min-inline-size: 0;
    }
  }
  @media (forced-colors: active) {
    .trigger:focus-visible {
      outline-color: Highlight;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .trigger {
      transition: none;
    }
  }
`;

/**
 * Labeled, read-only date value with an anchored, non-modal localized Cosmos calendar.
 *
 * @tag cosm-date-picker
 * @slot - No content slot; use `label`, `helperText` and `errorText`.
 * @csspart base - Date field, trigger and popup relationship.
 * @csspart label - Visible or visually hidden field label.
 * @csspart input - Read-only localized date value.
 * @csspart trigger - Built-in localized calendar action.
 * @csspart popup - Non-modal anchored calendar surface.
 * @csspart calendar - Existing Cosmos Calendar.
 * @csspart helper-text - Supporting text associated with the field.
 * @csspart error-text - Error description associated with the field.
 * @fires {CustomEvent<DatePickerChangeDetail>} cosm-change - Proposes a date selection or reset value.
 * @cssprop --cosm-date-picker-background - Date field background.
 * @cssprop --cosm-date-picker-color - Date field text color.
 * @cssprop --cosm-date-picker-border - Date field boundary color.
 * @cssprop --cosm-date-picker-focus - Visible keyboard focus indicator color.
 * @cssprop --cosm-date-picker-radius - Date field corner radius.
 */
export class CosmDatePicker extends CosmElement {
  static formAssociated = true;
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };
  static override properties = {
    label: {},
    labelHidden: { type: Boolean, reflect: true, attribute: 'label-hidden' },
    value: { attribute: false, noAccessor: true },
    defaultValue: { attribute: 'default-value' },
    min: {},
    max: {},
    locale: {},
    variant: { reflect: true },
    size: { reflect: true },
    helperText: { attribute: 'helper-text' },
    errorText: { attribute: 'error-text' },
    invalid: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    readOnly: { type: Boolean, reflect: true, attribute: 'read-only' },
    name: { reflect: true },
  };

  static override styles = [boxSizing, focusRing, styles];

  declare label: Props['label'];
  declare labelHidden: Props['labelHidden'];
  declare defaultValue: Props['defaultValue'];
  declare min: Props['min'];
  declare max: Props['max'];
  declare locale: Props['locale'];
  declare variant: Props['variant'];
  declare size: Props['size'];
  declare helperText: Props['helperText'];
  declare errorText: Props['errorText'];
  declare invalid: Props['invalid'];
  declare required: Props['required'];
  declare disabled: Props['disabled'];
  declare readOnly: Props['readOnly'];
  declare name: Props['name'];

  /** Set by adapters to distinguish a bound `value` from autonomous state. */
  valueControlled = false;

  readonly #internals: ElementInternals | undefined;
  #value: Props['value'];
  #formDisabled = false;
  #initialized = false;
  #edited = false;
  #showNativeError = false;

  constructor() {
    super();
    const props = datePickerContract.props;
    this.label = '';
    this.labelHidden = props.labelHidden.default;
    this.defaultValue = undefined;
    this.min = undefined;
    this.max = undefined;
    this.locale = undefined;
    this.variant = props.variant.default;
    this.size = props.size.default;
    this.helperText = '';
    this.errorText = '';
    this.invalid = props.invalid.default;
    this.required = props.required.default;
    this.disabled = props.disabled.default;
    this.readOnly = props.readOnly.default;
    this.name = undefined;
    this.#value = undefined;
    this.#internals =
      typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('invalid', this.#onInvalid);
  }

  override disconnectedCallback(): void {
    this.removeEventListener('invalid', this.#onInvalid);
    super.disconnectedCallback();
  }

  /** The associated form, if any. */
  get form(): HTMLFormElement | null {
    return this.#internals?.form ?? this.closest('form');
  }

  /** Focuses the built-in calendar trigger. */
  override focus(options?: FocusOptions): void {
    this.#trigger()?.focus(options);
  }

  /** Checks the custom-element form validity. */
  checkValidity(): boolean {
    return (
      this.#internals?.checkValidity() ??
      (this.#formIsDisabled() || !this.required || this.value !== undefined)
    );
  }

  /** Checks validity and asks the browser to present its localized constraint message. */
  reportValidity(): boolean {
    this.#showNativeError = true;
    this.requestUpdate();
    this.#syncFormState();
    return this.#internals?.reportValidity() ?? this.checkValidity();
  }

  get value(): Props['value'] {
    return this.#value;
  }

  set value(value: Props['value']) {
    this.valueControlled = true;
    this.#setValue(value);
  }

  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    this.requestUpdate();
  }

  formResetCallback(): void {
    this.#showNativeError = false;
    this.#edited = false;
    this.#popover()?.requestClose();
    if (this.valueControlled) {
      this.emit<DatePickerChangeDetail>('cosm-change', { value: this.defaultValue });
      return;
    }
    this.#setValue(this.defaultValue);
    this.#syncFormState();
  }

  formStateRestoreCallback(state: string | File | FormData): void {
    if (typeof state !== 'string') return;
    const value = state || undefined;
    if (value !== undefined) parseCalendarDate(value);
    this.#showNativeError = false;
    if (this.valueControlled) {
      this.emit<DatePickerChangeDetail>('cosm-change', { value });
      return;
    }
    this.#setValue(value);
    this.#syncFormState();
  }

  protected override willUpdate(changed: Map<PropertyKey, unknown>): void {
    if (typeof this.label !== 'string' || !this.label.trim()) {
      throw new TypeError('Date Picker requires a non-empty label.');
    }
    if (this.variant !== 'outlined' && this.variant !== 'filled') {
      throw new TypeError('Date Picker variant must be outlined or filled.');
    }
    if (this.size !== 'sm' && this.size !== 'md' && this.size !== 'lg') {
      throw new TypeError('Date Picker size must be sm, md or lg.');
    }
    for (const [name, value] of [
      ['labelHidden', this.labelHidden],
      ['invalid', this.invalid],
      ['required', this.required],
      ['disabled', this.disabled],
      ['readOnly', this.readOnly],
    ] as const) {
      if (typeof value !== 'boolean') throw new TypeError(`Date Picker ${name} must be a boolean.`);
    }
    if (
      typeof this.helperText !== 'string' ||
      typeof this.errorText !== 'string' ||
      (typeof this.name !== 'string' && this.name !== undefined)
    ) {
      throw new TypeError('Date Picker helperText, errorText and name must be strings.');
    }
    validateCalendarBounds(this.min, this.max);
    getCalendarLocaleInfo(this.locale);
    if (this.defaultValue !== undefined) parseCalendarDate(this.defaultValue);
    if (this.value !== undefined) parseCalendarDate(this.value);

    if (!this.#initialized) {
      this.#initialized = true;
      if (!this.valueControlled) this.#setValue(this.defaultValue);
    } else if (changed.has('defaultValue') && !this.valueControlled && !this.#edited) {
      this.#setValue(this.defaultValue);
    }

    if (this.disabled || this.#formDisabled) this.#popover()?.requestClose();
  }

  protected override updated(): void {
    this.#syncFormState();
  }

  #setValue(value: Props['value']): void {
    const previous = this.#value;
    if (previous === value) return;
    this.#value = value;
    this.requestUpdate('value', previous);
  }

  #trigger = (): HTMLButtonElement | null =>
    this.renderRoot.querySelector<HTMLButtonElement>('[part="trigger"]');

  #popover = (): HTMLElementTagNameMap['cosm-popover'] | null =>
    this.renderRoot.querySelector<HTMLElementTagNameMap['cosm-popover']>('cosm-popover');

  #formIsDisabled(): boolean {
    return this.disabled || this.#formDisabled;
  }

  #translator(): Translator {
    const locale = getCalendarLocaleInfo(this.locale).locale;
    const language = new Intl.Locale(locale).language;
    const messages =
      language === 'es' ? datePickerMessages.es : language === 'en' ? datePickerMessages.en : {};
    return createTranslator(locale, messages, datePickerMessages.en);
  }

  #syncFormState(): void {
    if (!this.#internals) return;
    const disabled = this.#formIsDisabled();
    const value = this.value ?? '';
    this.#internals.setFormValue(disabled ? null : value, value);
    if (disabled || !this.required || value) {
      this.#internals.setValidity({});
      return;
    }
    const message = (this.errorText ?? '').trim() || this.#translator().t('datePicker.required');
    const trigger = this.#trigger();
    if (trigger) this.#internals.setValidity({ valueMissing: true }, message, trigger);
    else this.#internals.setValidity({ valueMissing: true }, message);
  }

  #onInvalid = (): void => {
    this.#showNativeError = true;
    this.requestUpdate();
  };

  #onCalendarChange = (event: CustomEvent<CalendarChangeDetail>): void => {
    event.stopPropagation();
    if (this.#formIsDisabled() || this.readOnly) return;
    const value = event.detail.value;
    if (this.value === value) return;
    this.#showNativeError = false;
    if (!this.valueControlled) {
      this.#edited = true;
      this.#setValue(value);
    }
    this.#syncFormState();
    this.emit<DatePickerChangeDetail>('cosm-change', { value });
    this.#popover()?.requestClose();
  };

  #onCalendarClick = (event: MouseEvent): void => {
    const selectedDay = event
      .composedPath()
      .some(
        target =>
          target instanceof HTMLButtonElement &&
          Boolean(target.dataset.date) &&
          !target.disabled &&
          target.getAttribute('aria-disabled') !== 'true'
      );
    if (selectedDay) this.#popover()?.requestClose();
  };

  protected override render() {
    const localeInfo = getCalendarLocaleInfo(this.locale);
    const translator = this.#translator();
    const value = this.value;
    const displayedValue = value ? formatCalendarDate(value, localeInfo.locale) : '';
    const shownError =
      (this.errorText ?? '').trim() ||
      (this.#showNativeError && this.required && !value ? translator.t('datePicker.required') : '');
    const invalid = this.invalid || Boolean(shownError);
    const disabled = this.#formIsDisabled();
    const triggerDescription = [
      value ? translator.t('datePicker.selectedDate', { date: displayedValue }) : undefined,
      this.helperText || undefined,
      shownError || (invalid ? translator.t('datePicker.invalid') : undefined),
      this.required ? translator.t('datePicker.required') : undefined,
      this.readOnly ? translator.t('datePicker.readOnly') : undefined,
    ]
      .filter(Boolean)
      .join('. ');
    const actionLabel = translator.t('datePicker.action');
    return html`<div
      part="base"
      class="base"
      role="group"
      dir=${localeInfo.direction}
      aria-disabled=${disabled ? 'true' : 'false'}
      aria-readonly=${this.readOnly ? 'true' : 'false'}
    >
      <cosm-text-field
        exportparts="label,input,helper-text,error-text"
        .label=${this.label}
        .labelHidden=${this.labelHidden}
        .value=${displayedValue}
        .variant=${this.variant}
        .size=${this.size}
        .helperText=${this.helperText}
        .errorText=${shownError}
        .invalid=${invalid}
        .required=${this.required}
        .disabled=${disabled}
        .readOnly=${true}
      ></cosm-text-field>
      <cosm-popover
        class="popover"
        side="bottom"
        align="start"
        .arrow=${false}
        exportparts="panel:popup"
      >
        <button
          slot="trigger"
          part="trigger"
          class="trigger"
          type="button"
          aria-label=${`${this.label}, ${actionLabel}`}
          aria-description=${triggerDescription || nothing}
          ?disabled=${disabled}
        >
          <cosm-icon .icon=${calendarDays} size="sm" aria-hidden="true"></cosm-icon>
        </button>
        <div part="calendar" class="calendar">
          <cosm-calendar
            .value=${value}
            .valueControlled=${this.valueControlled || value !== undefined}
            .min=${this.min}
            .max=${this.max}
            .locale=${localeInfo.locale}
            .disabled=${disabled || this.readOnly}
            @cosm-change=${this.#onCalendarChange}
            @click=${this.#onCalendarClick}
          ></cosm-calendar>
        </div>
      </cosm-popover>
    </div>`;
  }
}

define('cosm-date-picker', CosmDatePicker);

declare global {
  interface HTMLElementTagNameMap {
    'cosm-date-picker': CosmDatePicker;
  }
}
