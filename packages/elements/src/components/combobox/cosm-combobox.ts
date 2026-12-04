import {
  type ComboboxInputValueChangeDetail,
  type ComboboxItems,
  type ComboboxOption,
  type ComboboxValue,
  type ComboboxValueChangeDetail,
  comboboxContract,
  getComboboxMatches,
  getListboxInitialActive,
  getListboxOptions,
  moveListboxActive,
  validateComboboxInputValue,
  validateComboboxValue,
} from '@joralvmel/cosmos-core';
import { css, html, LitElement, nothing } from 'lit';
import { CosmElement } from '../../internal/cosm-element.js';
import { define } from '../../internal/define.js';
import { boxSizing, focusRing } from '../../internal/styles.js';
import '../popover/cosm-popover.js';

type Props = Required<
  import('@joralvmel/cosmos-core').ContractProps<
    typeof comboboxContract,
    'web',
    { ComboboxItems: ComboboxItems; ComboboxValue: ComboboxValue }
  >
>;
export type ComboboxVariant = NonNullable<Props['variant']>;
export type ComboboxSize = NonNullable<Props['size']>;

let instance = 0;

const styles = css`
  :host {
    display: block;
    min-width: 0;
    color: var(--cosm-fg, oklch(0.24 0.01 268));
    font-family: var(--cosm-font-sans, system-ui, sans-serif);
  }
  .base {
    display: grid;
    min-width: 0;
    gap: var(--cosm-space-xs, 0.25rem);
  }
  .label {
    color: var(--cosm-fg, oklch(0.24 0.01 268));
    font-size: var(--cosm-text-sm, 0.875rem);
    font-weight: var(--cosm-weight-medium, 500);
  }
  cosm-popover {
    display: block;
    min-width: 0;
    width: 100%;
    --cosm-popover-padding: var(--cosm-space-xs, 0.25rem);
    --cosm-popover-radius: var(
      --cosm-combobox-radius,
      var(--cosm-radius-md, 0.5rem)
    );
  }
  cosm-popover:focus-visible {
    outline: none;
  }
  cosm-popover::part(panel) {
    min-width: min(100%, 12rem);
    padding: var(--cosm-space-xs, 0.25rem);
    border-color: var(--cosm-border-strong, oklch(0.64 0.01 268));
  }
  cosm-popover::part(body) {
    overflow: auto;
  }
  .input {
    box-sizing: border-box;
    display: block;
    width: 100%;
    min-width: 0;
    min-height: var(--_control-height, var(--cosm-control-md, 2.5rem));
    padding: var(--cosm-space-xs, 0.25rem) var(--cosm-space-md, 0.75rem);
    border: 1px solid
      var(--cosm-combobox-border, var(--cosm-border-strong, oklch(0.64 0.01 268)));
    border-radius: var(--cosm-combobox-radius, var(--cosm-radius-md, 0.5rem));
    background: var(--cosm-combobox-background, var(--cosm-bg, oklch(0.985 0.007 268)));
    color: var(--cosm-combobox-color, var(--cosm-fg, oklch(0.24 0.01 268)));
    font: inherit;
    font-size: var(--_font-size, var(--cosm-text-md, 1rem));
    transition: border-color var(--cosm-duration-fast, 120ms) var(--cosm-easing-standard, ease);
  }
  :host([variant='filled']) .input {
    background: var(--cosm-combobox-background, var(--cosm-neutral-2, oklch(0.96 0.008 268)));
  }
  .input::placeholder {
    color: var(--cosm-fg-muted, oklch(0.48 0.01 268));
    opacity: 1;
  }
  .input[aria-invalid='true'] {
    border-color: var(--cosm-danger, oklch(0.55 0.16 19));
  }
  @media (hover: hover) {
    .input:hover:where(:not(:disabled)):where(:not([aria-invalid='true'])) {
      border-color: var(--cosm-combobox-border, var(--cosm-primary, oklch(0.55 0.2 268)));
    }
  }
  :host .input:focus {
    border-color: var(--cosm-combobox-focus, var(--cosm-focus-ring, oklch(0.55 0.2 268)));
    outline: none;
    background: var(
      --cosm-combobox-background,
      var(--cosm-primary-subtle, oklch(0.94 0.024 268))
    );
    box-shadow: inset 0 0 0 1px
      var(--cosm-combobox-focus, var(--cosm-focus-ring, oklch(0.55 0.2 268)));
  }
  .input:disabled {
    cursor: not-allowed;
  }
  :host([disabled]) {
    opacity: 0.58;
  }
  :host(:disabled) {
    opacity: 0.58;
  }
  :host([size='sm']) {
    --_control-height: var(--cosm-control-sm, 2rem);
    --_font-size: var(--cosm-text-sm, 0.875rem);
  }
  :host([size='md']) {
    --_control-height: var(--cosm-control-md, 2.5rem);
    --_font-size: var(--cosm-text-md, 1rem);
  }
  :host([size='lg']) {
    --_control-height: var(--cosm-control-lg, 3rem);
    --_font-size: var(--cosm-text-lg, 1.125rem);
  }
  .listbox {
    display: grid;
    max-height: min(20rem, 50vh);
    gap: var(--cosm-space-2xs, 0.125rem);
    overflow: auto;
  }
  .option {
    display: flex;
    min-height: var(--_option-height, var(--_control-height, 2.5rem));
    align-items: center;
    padding: var(--cosm-space-xs, 0.25rem) var(--cosm-space-sm, 0.5rem);
    border-radius: var(--cosm-radius-sm, 0.25rem);
    color: var(--cosm-fg, oklch(0.24 0.01 268));
    cursor: pointer;
    font-size: var(--_font-size, var(--cosm-text-md, 1rem));
  }
  .option[data-active='true']:not([aria-disabled='true']):not([aria-selected='true']) {
    background: var(
      --cosm-combobox-option-active-background,
      var(--cosm-neutral-2, oklch(0.96 0.008 268))
    );
  }
  @media (hover: hover) {
    .option:hover:not([aria-disabled='true']):not([aria-selected='true']) {
      background: var(
        --cosm-combobox-option-active-background,
        var(--cosm-neutral-2, oklch(0.96 0.008 268))
      );
    }
  }
  .option[aria-selected='true'] {
    background: var(--cosm-primary-subtle, oklch(0.94 0.024 268));
    color: var(--cosm-primary-text, oklch(0.45 0.17 268));
    font-weight: var(--cosm-weight-semibold, 600);
  }
  .option[aria-disabled='true'] {
    color: var(--cosm-fg-muted, oklch(0.48 0.01 268));
    cursor: not-allowed;
    opacity: 0.55;
  }
  .no-results,
  .helper-text,
  .error-text {
    font-size: var(--cosm-text-sm, 0.875rem);
  }
  .no-results {
    padding: var(--cosm-space-sm, 0.5rem);
    color: var(--cosm-fg-muted, oklch(0.48 0.01 268));
  }
  .helper-text {
    color: var(--cosm-fg-muted, oklch(0.48 0.01 268));
  }
  .error-text {
    color: var(--cosm-danger, oklch(0.55 0.2 25));
  }
  @media (prefers-reduced-motion: reduce) {
    .input,
    .option {
      scroll-behavior: auto;
      transition: none;
    }
  }
  @media (forced-colors: active) {
    :host .input:focus {
      border-color: Highlight;
      outline: 2px solid Highlight;
      outline-offset: -2px;
      box-shadow: none;
    }
    .option[data-active='true'] {
      outline: 1px solid Highlight;
    }
  }
`;

/**
 * Labeled editable single-selection combobox with static prefix filtering and Web form behavior.
 *
 * @tag cosm-combobox
 * @csspart base - Field wrapper.
 * @csspart label - Visible accessible label.
 * @csspart input - Editable combobox input.
 * @csspart popup - Anchored filtered-options surface.
 * @csspart listbox - Single-selection filtered option collection.
 * @csspart option - Option row with active, selected and disabled states.
 * @csspart helper-text - Supporting text.
 * @csspart error-text - Error description.
 * @fires {CustomEvent<ComboboxValueChangeDetail>} cosm-value-change - Proposes a selected option.
 * @fires {CustomEvent<ComboboxInputValueChangeDetail>} cosm-input-value-change - Proposes query text.
 * @cssprop --cosm-combobox-background - Input background.
 * @cssprop --cosm-combobox-color - Input text color.
 * @cssprop --cosm-combobox-border - Input boundary color.
 * @cssprop --cosm-combobox-focus - Visible keyboard focus indicator color.
 * @cssprop --cosm-combobox-radius - Input and popup corner radius.
 * @cssprop --cosm-combobox-option-active-background - Active option background.
 */
export class CosmCombobox extends CosmElement {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override properties = {
    label: { type: String },
    items: { attribute: false },
    value: { attribute: false, noAccessor: true },
    defaultValue: { attribute: false },
    inputValue: { noAccessor: true },
    defaultInputValue: { attribute: 'default-input-value' },
    placeholder: { type: String },
    noResultsText: { type: String, attribute: 'no-results-text' },
    variant: { reflect: true },
    size: { reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    invalid: { type: Boolean, reflect: true },
    helperText: { type: String, attribute: 'helper-text' },
    errorText: { type: String, attribute: 'error-text' },
    name: { type: String, reflect: true },
  };

  static override styles = [boxSizing, focusRing, styles];

  declare label: Props['label'];
  declare items: Props['items'];
  declare defaultValue: Props['defaultValue'] | undefined;
  declare defaultInputValue: Props['defaultInputValue'] | undefined;
  declare placeholder: Props['placeholder'];
  declare noResultsText: Props['noResultsText'];
  declare variant: ComboboxVariant;
  declare size: ComboboxSize;
  declare disabled: Props['disabled'];
  declare required: Props['required'];
  declare invalid: Props['invalid'];
  declare helperText: Props['helperText'];
  declare errorText: Props['errorText'];
  declare name: Props['name'] | undefined;

  /** Set by adapters to distinguish a bound selected value, including null, from autonomous state. */
  valueControlled = false;
  /** Set by adapters to distinguish a bound query, including the empty string, from autonomous state. */
  inputValueControlled = false;

  readonly #internals: ElementInternals | undefined;
  readonly #id = `cosm-combobox-${++instance}`;
  #value: ComboboxValue = null;
  #inputValue = '';
  #formDisabled = false;
  #initialized = false;
  #open = false;
  #activeValue: string | null = null;
  #editing = false;
  #showNativeError = false;

  get value(): ComboboxValue {
    return this.#value;
  }

  set value(value: ComboboxValue | undefined) {
    this.valueControlled = value !== undefined;
    this.#setValue(value ?? null);
  }

  get inputValue(): string {
    return this.#inputValue;
  }

  set inputValue(value: string | undefined) {
    this.inputValueControlled = value !== undefined;
    this.#setInputValue(value ?? '');
  }

  constructor() {
    super();
    const props = comboboxContract.props;
    this.label = '';
    this.items = [];
    this.defaultValue = undefined;
    this.defaultInputValue = undefined;
    this.placeholder = '';
    this.noResultsText = '';
    this.variant = props.variant.default as ComboboxVariant;
    this.size = props.size.default as ComboboxSize;
    this.disabled = props.disabled.default;
    this.required = props.required.default;
    this.invalid = props.invalid.default;
    this.helperText = '';
    this.errorText = '';
    this.name = undefined;
    this.#internals =
      typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('invalid', this.#onInvalid);
  }

  override disconnectedCallback(): void {
    this.removeEventListener('invalid', this.#onInvalid);
    this.#open = false;
    super.disconnectedCallback();
  }

  get form(): HTMLFormElement | null {
    return this.#internals?.form ?? this.closest('form');
  }

  override focus(options?: FocusOptions): void {
    this.#input()?.focus(options);
  }

  checkValidity(): boolean {
    return this.#internals?.checkValidity() ?? true;
  }

  reportValidity(): boolean {
    this.#showNativeError = true;
    this.requestUpdate();
    this.#syncFormState();
    return this.#internals?.reportValidity() ?? true;
  }

  formDisabledCallback(disabled: boolean): void {
    if (this.#formDisabled === disabled) return;
    this.#formDisabled = disabled;
    const pending = this.isUpdatePending;
    this.requestUpdate();
    // Attribute reflection can invoke this callback during an ongoing Lit update.
    if (pending) queueMicrotask(() => this.requestUpdate());
  }

  formResetCallback(): void {
    this.#showNativeError = false;
    const resetValue = this.defaultValue ?? null;
    const resetInputValue = this.defaultInputValue ?? this.#optionForValue(resetValue)?.label ?? '';
    if (this.valueControlled) this.#proposeValue(resetValue);
    else this.#setValue(resetValue);
    if (this.inputValueControlled) this.#proposeInputValue(resetInputValue);
    else this.#setInputValue(resetInputValue);
  }

  formStateRestoreCallback(state: string | File | FormData): void {
    if (typeof state !== 'string') return;
    const restoredValue = state || null;
    const options = getListboxOptions(this.items);
    validateComboboxValue(restoredValue, options, 'value');
    this.#showNativeError = false;
    if (this.valueControlled) this.#proposeValue(restoredValue);
    else this.#setValue(restoredValue);
    const restoredQuery = this.#optionForValue(restoredValue)?.label ?? '';
    if (this.inputValueControlled) this.#proposeInputValue(restoredQuery);
    else this.#setInputValue(restoredQuery);
  }

  protected override willUpdate(): void {
    this.#validateProps();
    const options = getListboxOptions(this.items);
    if (options.length === 0) throw new TypeError('Combobox requires at least one option.');
    validateComboboxValue(this.value, options, 'value');
    validateComboboxValue(this.defaultValue ?? null, options, 'defaultValue');
    if (this.defaultInputValue !== undefined) {
      validateComboboxInputValue(this.defaultInputValue, 'defaultInputValue');
    }
    validateComboboxInputValue(this.inputValue, 'inputValue');

    if (!this.#initialized) {
      const initialValue = this.valueControlled ? this.value : (this.defaultValue ?? null);
      if (!this.valueControlled) this.#setValue(initialValue);
      const initialQuery = this.inputValueControlled
        ? this.inputValue
        : (this.defaultInputValue ?? this.#optionForValue(initialValue)?.label ?? '');
      if (!this.inputValueControlled) this.#setInputValue(initialQuery);
      this.#initialized = true;
    }
    if (
      !this.#activeValue ||
      !options.some(option => option.value === this.#activeValue && !option.disabled)
    ) {
      this.#activeValue = getListboxInitialActive(options, this.value ? [this.value] : []);
    }
    if (this.disabled || this.#formDisabled) this.#setOpen(false);
  }

  protected override updated(): void {
    this.#syncFormState();
  }

  #validateProps(): void {
    for (const [name, value] of [
      ['label', this.label],
      ['placeholder', this.placeholder],
      ['noResultsText', this.noResultsText],
    ] as const) {
      if (typeof value !== 'string' || !value.trim()) {
        throw new TypeError(`Combobox requires a non-empty ${name}.`);
      }
    }
    if (!['outlined', 'filled'].includes(this.variant)) {
      throw new TypeError('Combobox variant must be outlined or filled.');
    }
    if (!['sm', 'md', 'lg'].includes(this.size)) {
      throw new TypeError('Combobox size must be sm, md, or lg.');
    }
    for (const [name, value] of [
      ['disabled', this.disabled],
      ['required', this.required],
      ['invalid', this.invalid],
    ] as const) {
      if (typeof value !== 'boolean') throw new TypeError(`Combobox ${name} must be a boolean.`);
    }
    if (
      typeof this.helperText !== 'string' ||
      typeof this.errorText !== 'string' ||
      (typeof this.name !== 'string' && this.name !== undefined)
    ) {
      throw new TypeError('Combobox helperText, errorText and name must be strings.');
    }
  }

  #input = (): HTMLInputElement | null =>
    this.renderRoot.querySelector<HTMLInputElement>('[part="input"]');

  #popover = (): HTMLElementTagNameMap['cosm-popover'] | null =>
    this.renderRoot.querySelector('cosm-popover');

  #optionForValue(value: ComboboxValue): ComboboxOption | undefined {
    return value === null
      ? undefined
      : getListboxOptions(this.items).find(option => option.value === value);
  }

  #setValue(value: ComboboxValue): void {
    const previous = this.#value;
    if (previous === value) return;
    this.#value = value;
    this.requestUpdate('value', previous);
    if (!this.#editing && !this.inputValueControlled && this.#initialized) {
      this.#setInputValue(this.#optionForValue(value)?.label ?? '');
    }
  }

  #setInputValue(value: string): void {
    const previous = this.#inputValue;
    if (previous === value) return;
    this.#inputValue = value;
    this.requestUpdate('inputValue', previous);
    this.#activeValue = this.#initialActive(this.#matches(value));
  }

  #matches(query = this.inputValue): readonly ComboboxOption[] {
    return getComboboxMatches(
      getListboxOptions(this.items),
      query,
      this.closest('[lang]')?.getAttribute('lang') || undefined
    );
  }

  #initialActive(options: readonly ComboboxOption[]): string | null {
    return getListboxInitialActive(options, this.value ? [this.value] : []);
  }

  #setOpen(open: boolean, updatePopover = true): void {
    if (this.#open === open) return;
    this.#open = open;
    if (open && !this.#activeValue) this.#activeValue = this.#initialActive(this.#matches());
    this.requestUpdate();
    if (!updatePopover) return;
    const popover = this.#popover();
    if (open) {
      if (popover && !popover.open) this.#input()?.click();
    } else if (popover?.open) {
      popover.requestClose();
    }
  }

  #syncFormState(): void {
    if (!this.#internals) return;
    const disabled = this.disabled || this.#formDisabled;
    const selected = this.#optionForValue(this.value);
    const selectedDisabled = selected?.disabled === true;
    this.#internals.setFormValue(
      disabled || selectedDisabled ? null : (this.value ?? null),
      this.value ?? ''
    );
    if (disabled || !this.required || (this.value !== null && !selectedDisabled)) {
      this.#internals.setValidity({});
      return;
    }
    const input = this.#input();
    this.#internals.setValidity(
      { valueMissing: true },
      this.errorText.trim() || 'Please select an option.',
      input ?? undefined
    );
  }

  #proposeValue(value: ComboboxValue): void {
    if (value === this.value || this.disabled || this.#formDisabled) return;
    this.#showNativeError = false;
    if (!this.valueControlled) this.#setValue(value);
    this.emit<ComboboxValueChangeDetail>('cosm-value-change', { value });
    if (this.valueControlled) this.#syncFormState();
  }

  #proposeInputValue(inputValue: string): void {
    if (inputValue === this.inputValue || this.disabled || this.#formDisabled) return;
    if (!this.inputValueControlled) this.#setInputValue(inputValue);
    this.emit<ComboboxInputValueChangeDetail>('cosm-input-value-change', { inputValue });
    if (this.inputValueControlled) {
      const input = this.#input();
      if (input && input.value !== this.inputValue) input.value = this.inputValue;
    }
  }

  #restoreCommittedQuery(): void {
    this.#editing = false;
    this.#proposeInputValue(this.#optionForValue(this.value)?.label ?? '');
  }

  #select(value: string): void {
    const option = getListboxOptions(this.items).find(candidate => candidate.value === value);
    if (!option || option.disabled || this.disabled || this.#formDisabled) return;
    this.#editing = true;
    this.#proposeValue(value);
    this.#proposeInputValue(option.label);
    this.#editing = false;
    this.#setOpen(false);
    this.#input()?.focus();
  }

  #onInput = (event: InputEvent): void => {
    if (this.disabled || this.#formDisabled) return;
    const input = event.currentTarget as HTMLInputElement;
    this.#editing = true;
    this.#proposeInputValue(input.value);
    this.#activeValue = this.#initialActive(this.#matches());
    this.#setOpen(true);
  };

  #onKeyDown = (event: KeyboardEvent): void => {
    if (this.disabled || this.#formDisabled || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key === 'Escape') {
      if (this.#open || this.inputValue !== (this.#optionForValue(this.value)?.label ?? '')) {
        event.preventDefault();
        event.stopPropagation();
        this.#restoreCommittedQuery();
        this.#setOpen(false);
      }
      return;
    }
    const options = this.#matches();
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!this.#open) {
        this.#activeValue = this.#initialActive(options);
        this.#setOpen(true);
        return;
      }
      this.#activeValue = moveListboxActive(
        options,
        this.#activeValue,
        event.key as 'ArrowDown' | 'ArrowUp'
      );
      this.requestUpdate();
      return;
    }
    if (event.key === 'Enter' && this.#open && this.#activeValue) {
      event.preventDefault();
      this.#select(this.#activeValue);
    }
  };

  #onOptionPointerDown = (event: PointerEvent): void => {
    event.preventDefault();
  };

  #onOptionClick = (event: MouseEvent): void => {
    const option = (event.currentTarget as HTMLElement).dataset.value;
    if (option) this.#select(option);
  };

  #onOptionPointerMove = (event: PointerEvent): void => {
    const element = event.currentTarget as HTMLElement;
    const option = element.dataset.value;
    if (option && !element.hasAttribute('aria-disabled') && this.#activeValue !== option) {
      this.#activeValue = option;
      this.requestUpdate();
    }
  };

  #onPopoverChange = (event: CustomEvent<{ open: boolean; reason?: string }>): void => {
    if (!event.detail.open) {
      if (event.detail.reason === 'escape' || event.detail.reason === 'outside') {
        this.#restoreCommittedQuery();
      }
      this.#setOpen(false, false);
      return;
    }
    this.#setOpen(true, false);
  };

  #onFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget;
    if (
      next === this ||
      (next instanceof Node && (this.contains(next) || this.renderRoot.contains(next)))
    ) {
      return;
    }
    this.#restoreCommittedQuery();
    this.#setOpen(false);
  };

  #onInvalid = (): void => {
    this.#showNativeError = true;
    this.requestUpdate();
  };

  protected override render() {
    const options = this.#matches();
    const visibleError = this.errorText.trim() ? this.errorText : '';
    const isInvalid = this.invalid || Boolean(visibleError) || this.#showNativeError;
    const descriptionIds =
      [this.helperText ? `${this.#id}-helper` : '', visibleError ? `${this.#id}-error` : '']
        .filter(Boolean)
        .join(' ') || nothing;
    const activeOption = options.find(option => option.value === this.#activeValue);

    return html`
      <div part="base" class="base">
        <label id="${this.#id}-label" for="${this.#id}-input" part="label" class="label">
          ${this.label}
        </label>
        <cosm-popover
          @cosm-open-change=${(event: CustomEvent<{ open: boolean; reason?: string }>) =>
            this.#onPopoverChange(event)}
        >
          <input
            slot="trigger"
            id="${this.#id}-input"
            part="input"
            class="input"
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-haspopup="listbox"
            aria-expanded=${String(this.#open)}
            aria-controls="${this.#id}-listbox"
            aria-activedescendant=${activeOption ? `${this.#id}-option-${options.indexOf(activeOption)}` : nothing}
            aria-labelledby="${this.#id}-label"
            aria-describedby=${descriptionIds}
            aria-invalid=${String(isInvalid)}
            aria-required=${String(this.required)}
            .value=${this.inputValue}
            .placeholder=${this.placeholder}
            ?disabled=${this.disabled || this.#formDisabled}
            autocomplete="off"
            spellcheck="false"
            @input=${this.#onInput}
            @keydown=${this.#onKeyDown}
            @focusout=${this.#onFocusOut}
          />
          <div part="popup">
            <div
              id="${this.#id}-listbox"
              part="listbox"
              class="listbox"
              role="listbox"
              aria-labelledby="${this.#id}-label"
              ?hidden=${!this.#open || options.length === 0}
            >
              ${options.map(
                (option, index) => html`
                  <div
                    id="${this.#id}-option-${index}"
                    part="option"
                    class="option"
                    role="option"
                    data-value=${option.value}
                    data-active=${String(option.value === this.#activeValue)}
                    aria-selected=${String(option.value === this.value)}
                    aria-disabled=${option.disabled ? 'true' : nothing}
                    @pointerdown=${this.#onOptionPointerDown}
                    @pointermove=${this.#onOptionPointerMove}
                    @click=${this.#onOptionClick}
                  >${option.label}</div>
                `
              )}
            </div>
            ${
              this.#open && !options.length
                ? html`<div class="no-results" role="status" aria-live="polite">${this.noResultsText}</div>`
                : nothing
            }
          </div>
        </cosm-popover>
        ${
          this.helperText
            ? html`<div id="${this.#id}-helper" part="helper-text" class="helper-text">
              ${this.helperText}
            </div>`
            : nothing
        }
        ${
          visibleError
            ? html`<div id="${this.#id}-error" part="error-text" class="error-text">
              ${visibleError}
            </div>`
            : nothing
        }
      </div>
    `;
  }
}

define('cosm-combobox', CosmCombobox);

declare global {
  interface HTMLElementTagNameMap {
    'cosm-combobox': CosmCombobox;
  }
  interface HTMLElementEventMap {
    'cosm-value-change': CustomEvent<ComboboxValueChangeDetail>;
    'cosm-input-value-change': CustomEvent<ComboboxInputValueChangeDetail>;
  }
}
