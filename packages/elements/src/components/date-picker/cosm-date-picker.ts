import {
  type CalendarChangeDetail,
  type ContractProps,
  type DatePickerChangeDetail,
  datePickerContract,
  formatDatePickerValue,
  getCalendarLocaleInfo,
  isCalendarDateSelectable,
  parseCalendarDate,
  parseDatePickerInput,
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
    opacity: 1;
    /* Unset date-picker hooks leave these invalid, so Text Field keeps its own state tokens. */
    --cosm-text-field-background: var(--cosm-date-picker-background);
    --cosm-text-field-color: var(--cosm-date-picker-color);
    --cosm-text-field-border: var(--cosm-date-picker-border);
    --cosm-text-field-focus: var(--cosm-date-picker-focus);
    --cosm-text-field-radius: var(--cosm-date-picker-radius);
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
    top: calc(1.2em + var(--cosm-space-xs, 0.25rem) + var(--_height) / 2);
    z-index: 1;
    display: flex;
    transform: translateY(-50%);
    font-size: var(--cosm-text-sm, 0.875rem);
  }
  :host([label-hidden]) .popover {
    top: calc(var(--_height) / 2);
  }
  @media (hover: hover) {
    .base:where(:not([data-invalid]):not([aria-disabled='true'])):hover
      cosm-text-field::part(control) {
      border-color: var(--cosm-date-picker-border, var(--cosm-primary, oklch(0.55 0.2 268)));
    }
  }
  .base:where(:not([aria-disabled='true'])):focus-within cosm-text-field::part(control),
  .base:where(:not([aria-disabled='true'])):has(cosm-popover[open])
    cosm-text-field::part(control) {
    border-color: var(--cosm-date-picker-focus, var(--cosm-focus-ring, oklch(0.55 0.2 268)));
    background: var(
      --cosm-date-picker-background,
      var(--cosm-primary-subtle, oklch(0.94 0.024 268))
    );
    box-shadow: inset 0 0 0 1px
      var(--cosm-date-picker-focus, var(--cosm-focus-ring, oklch(0.55 0.2 268)));
  }
  .trigger {
    display: inline-grid;
    min-inline-size: calc(var(--_height) - 2px);
    min-block-size: calc(var(--_height) - 2px);
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: var(--cosm-radius-sm, 0.25rem);
    background: transparent;
    color: var(--cosm-date-picker-color, var(--cosm-fg-muted, oklch(0.48 0.01 268)));
    font: inherit;
    line-height: 0;
    cursor: pointer;
  }
  @media (hover: hover) {
    .trigger:hover:not(:disabled) {
      color: var(--cosm-primary-text, oklch(0.45 0.17 268));
    }
  }
  .trigger:disabled {
    cursor: not-allowed;
  }
  .trigger:focus-visible {
    outline: 2px solid var(--cosm-date-picker-focus, var(--cosm-focus-ring, oklch(0.55 0.2 268)));
    outline-offset: -2px;
  }
  :host([disabled]) {
    opacity: 0.58;
  }
  :host(:disabled) {
    opacity: 0.58;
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
    .base:focus-within cosm-text-field::part(control) {
      border-color: Highlight;
      outline: 2px solid Highlight;
      outline-offset: -2px;
      box-shadow: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .trigger {
      transition: none;
    }
  }
`;

/**
 * Labeled, editable date field with an anchored, non-modal localized Cosmos calendar.
 *
 * @tag cosm-date-picker
 * @slot - No content slot; use `label`, `helperText` and `errorText`.
 * @csspart base - Date field, trigger and popup relationship.
 * @csspart label - Visible or visually hidden field label.
 * @csspart input - Editable localized date value.
 * @csspart trigger - Built-in localized calendar action.
 * @csspart popup - Non-modal anchored calendar surface.
 * @csspart calendar - Existing Cosmos Calendar.
 * @csspart helper-text - Supporting text associated with the field.
 * @csspart error-text - Error description associated with the field.
 * @fires {CustomEvent<DatePickerChangeDetail>} cosm-change - Proposes a typed or calendar-selected
 * date, a clearing request, or form-reset value.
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
    dateFormat: { attribute: 'date-format' },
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
  declare dateFormat: Props['dateFormat'];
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
  #draft: string | undefined;
  #draftInvalid = false;
  #resizeObserver: ResizeObserver | undefined;

  constructor() {
    super();
    const props = datePickerContract.props;
    this.label = '';
    this.labelHidden = props.labelHidden.default;
    this.defaultValue = undefined;
    this.min = undefined;
    this.max = undefined;
    this.locale = undefined;
    this.dateFormat = props.dateFormat.default;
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
    if (typeof ResizeObserver === 'function') {
      this.#resizeObserver = new ResizeObserver(() => this.#positionPopover());
    }
  }

  override disconnectedCallback(): void {
    this.removeEventListener('invalid', this.#onInvalid);
    this.#resizeObserver?.disconnect();
    this.#resizeObserver = undefined;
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
    this.#draft = undefined;
    this.#draftInvalid = false;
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
    this.#draft = undefined;
    this.#draftInvalid = false;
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
    if (
      this.dateFormat !== 'locale' &&
      this.dateFormat !== 'dd-MM-yyyy' &&
      this.dateFormat !== 'MM-dd-yyyy' &&
      this.dateFormat !== 'yyyy-MM-dd'
    ) {
      throw new TypeError(
        'Date Picker dateFormat must be locale, dd-MM-yyyy, MM-dd-yyyy or yyyy-MM-dd.'
      );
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

    if (changed.has('value')) {
      this.#draft = undefined;
      this.#draftInvalid = false;
    } else if (
      this.#draft !== undefined &&
      (changed.has('dateFormat') ||
        changed.has('locale') ||
        changed.has('min') ||
        changed.has('max'))
    ) {
      this.#draftInvalid = this.#parseDraft().status === 'invalid';
    }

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
    const textField = this.#textField();
    if (textField && this.#resizeObserver) this.#resizeObserver.observe(textField);
    this.#positionPopover();
  }

  #setValue(value: Props['value']): void {
    const previous = this.#value;
    if (previous === value) return;
    this.#value = value;
    this.requestUpdate('value', previous);
  }

  #trigger = (): HTMLButtonElement | null =>
    this.renderRoot.querySelector<HTMLButtonElement>('[part="trigger"]');

  #textField = (): HTMLElementTagNameMap['cosm-text-field'] | null =>
    this.renderRoot.querySelector<HTMLElementTagNameMap['cosm-text-field']>('cosm-text-field');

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
    if (disabled) {
      this.#internals.setValidity({});
      return;
    }
    if (this.#draftInvalid) {
      const message =
        (this.errorText ?? '').trim() || this.#translator().t('datePicker.invalidDate');
      const anchor = this.#textField() ?? this.#trigger();
      if (anchor) this.#internals.setValidity({ badInput: true }, message, anchor);
      else this.#internals.setValidity({ badInput: true }, message);
      return;
    }
    if (!this.required || value) {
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
    const hadDraft = this.#draft !== undefined;
    this.#draft = undefined;
    this.#draftInvalid = false;
    if (this.value === value) {
      if (hadDraft) this.requestUpdate();
      return;
    }
    this.#showNativeError = false;
    if (!this.valueControlled) {
      this.#edited = true;
      this.#setValue(value);
    }
    this.#syncFormState();
    this.emit<DatePickerChangeDetail>('cosm-change', { value });
    this.#popover()?.requestClose();
  };

  #parseDraft() {
    const parsed = parseDatePickerInput(this.#draft ?? '', this.dateFormat, this.#locale());
    if (parsed.status === 'valid' && !isCalendarDateSelectable(parsed.value, this.min, this.max)) {
      return { status: 'invalid' } as const;
    }
    return parsed;
  }

  #locale(): string {
    return getCalendarLocaleInfo(this.locale).locale;
  }

  #onTextChange = (event: CustomEvent<{ value: string }>): void => {
    event.stopPropagation();
    if (this.#formIsDisabled() || this.readOnly) return;
    this.#draft = event.detail.value;
    this.#showNativeError = false;
    this.#draftInvalid = this.#parseDraft().status === 'invalid';
    const textField = this.#textField();
    if (textField) {
      textField.valueControlled = true;
      textField.value = this.#draft;
    }
    this.requestUpdate();
  };

  #commitDraft(): void {
    if (this.#draft === undefined || this.#formIsDisabled() || this.readOnly) return;
    const parsed = this.#parseDraft();
    if (parsed.status === 'invalid') {
      this.#draftInvalid = true;
      this.requestUpdate();
      this.#syncFormState();
      return;
    }
    this.#edited = true;
    this.#draftInvalid = false;
    this.#showNativeError = parsed.status === 'empty';
    const value = parsed.status === 'valid' ? parsed.value : undefined;
    if (value === this.value && parsed.status !== 'empty') {
      this.#draft = undefined;
      this.requestUpdate();
      this.#syncFormState();
      return;
    }
    if (!this.valueControlled) {
      this.#setValue(value);
      this.#draft = undefined;
    }
    this.requestUpdate();
    this.#syncFormState();
    this.emit<DatePickerChangeDetail>('cosm-change', { value });
  }

  #onTextSubmit = (event: CustomEvent): void => {
    event.stopPropagation();
    this.#commitDraft();
  };

  #onFocusOut = (): void => {
    this.#commitDraft();
  };

  #positionPopover(): void {
    const textField = this.#textField();
    const control = textField?.shadowRoot?.querySelector<HTMLElement>('[part="control"]');
    const base = this.renderRoot.querySelector<HTMLElement>('[part="base"]');
    const popover = this.#popover();
    if (!control || !base || !popover) return;
    const rect = control.getBoundingClientRect();
    if (!rect.height) return;
    const top = rect.top - base.getBoundingClientRect().top + rect.height / 2;
    popover.style.top = `${top}px`;
  }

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
    const displayedValue =
      this.#draft ??
      (value ? formatDatePickerValue(value, this.dateFormat, localeInfo.locale) : '');
    const typedError = this.#draftInvalid ? translator.t('datePicker.invalidDate') : '';
    const shownError =
      (this.errorText ?? '').trim() ||
      typedError ||
      (this.#showNativeError && this.required && !value ? translator.t('datePicker.required') : '');
    const invalid = this.invalid || this.#draftInvalid || Boolean(shownError);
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
      data-entry-invalid=${this.#draftInvalid ? 'true' : nothing}
      data-invalid=${invalid ? 'true' : nothing}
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
        .readOnly=${this.readOnly}
        .valueControlled=${true}
        @cosm-change=${this.#onTextChange}
        @cosm-submit=${this.#onTextSubmit}
        @focusout=${this.#onFocusOut}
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
