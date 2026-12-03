import { defineContract } from '../contract.js';

/**
 * Date proposed when the user selects or enters a valid date, or `undefined` when the user clears
 * the field or a controlled form reset has no defaultValue.
 */
export interface DatePickerChangeDetail {
  value: string | undefined;
}

/**
 * A labeled, editable date field with an anchored, non-modal Cosmos calendar.
 *
 * Values and bounds are valid Gregorian dates in YYYY-MM-DD form, not timestamps. Invalid dates
 * are rejected, as are bounds where min is later than max.
 *
 * | State | Autonomous | Controlled | Event |
 * | --- | --- | --- | --- |
 * | value | Starts at defaultValue and commits enabled date selection | A supplied value waits for the owner | change |
 *
 * The field label names the date value; the built-in trigger opens the calendar.
 * The anchored popup is non-modal: opening does not move focus, trap focus or claim dialog
 * semantics. Escape and outside press request closure; focus restoration follows the anchored
 * Popover rules. The calendar retains its grid semantics and managed focus. Trigger and calendar
 * action names are supplied by Cosmos i18n using the effective locale.
 *
 * Web associates name/value with forms, participates in required validity, follows disabled
 * fieldsets, and restores defaultValue on reset for autonomous state (or proposes it when
 * controlled). Native has no HTML form association or browser-localized validation.
 */
export const datePickerContract = defineContract({
  name: 'date-picker',
  tag: 'cosm-date-picker',
  description:
    'Selects or accepts typed entry of one Gregorian date in a field with an anchored localized calendar.',
  role: 'group',
  pattern: 'https://www.w3.org/WAI/ARIA/apg/patterns/grid/',
  props: {
    label: {
      type: 'string',
      required: true,
      description:
        'Accessible name for the editable date field; the built-in calendar trigger has its own localized name.',
    },
    labelHidden: {
      type: 'boolean',
      default: false,
      reflect: true,
      description:
        'Visually hides the field label while retaining its accessible name; useful when surrounding context already supplies the visible label.',
    },
    value: {
      type: 'string',
      description:
        'Controlled selected Gregorian date in YYYY-MM-DD form; a bound value is controlled even when undefined, and a selection proposal waits for the owner to supply the accepted value.',
    },
    defaultValue: {
      type: 'string',
      description:
        'Initial autonomous selected Gregorian date in YYYY-MM-DD form; later updates do not reset selection. Web form reset restores it.',
    },
    min: {
      type: 'string',
      description:
        'Inclusive earliest selectable Gregorian date in YYYY-MM-DD form; malformed dates are rejected.',
    },
    max: {
      type: 'string',
      description:
        'Inclusive latest selectable Gregorian date in YYYY-MM-DD form; malformed dates and a value earlier than min are rejected.',
    },
    locale: {
      type: 'string',
      description:
        'BCP 47 display locale for the field date, calendar labels, week start and text direction; defaults to the environment locale.',
    },
    dateFormat: {
      type: 'enum',
      values: ['locale', 'dd-MM-yyyy', 'MM-dd-yyyy', 'yyyy-MM-dd'],
      default: 'locale',
      description:
        'Finite display and manual-input format. `locale` uses the locale numeric Gregorian order; the canonical value remains YYYY-MM-DD.',
    },
    variant: {
      type: 'enum',
      values: ['outlined', 'filled'],
      default: 'outlined',
      reflect: true,
      description: 'Outlined or filled field treatment, matching Text Field.',
    },
    size: {
      type: 'enum',
      values: ['sm', 'md', 'lg'],
      default: 'md',
      reflect: true,
      description:
        'Semantic field size matching Text Field; native controls retain at least 44-point touch targets.',
    },
    helperText: {
      type: 'string',
      description: 'Optional supporting text associated with the date field.',
    },
    errorText: {
      type: 'string',
      description:
        'Optional consumer-localized error associated with the field; a nonempty trimmed value also exposes invalid state.',
    },
    invalid: {
      type: 'boolean',
      default: false,
      reflect: true,
      description:
        'External invalid state when visible error text is supplied elsewhere, independent of browser constraints or consumer business validation.',
    },
    required: {
      type: 'boolean',
      default: false,
      reflect: true,
      description:
        'Exposes required semantics; on web, a selected date is required for native custom-element form validity.',
    },
    disabled: {
      type: 'boolean',
      default: false,
      reflect: true,
      description:
        'Disables the field, trigger and calendar interaction; on web, follows disabled fieldsets and excludes the value from form submission.',
    },
    readOnly: {
      type: 'boolean',
      default: false,
      reflect: true,
      description:
        'Prevents text editing and date selection while the field remains focusable and form-submittable on web; unlike disabled, it does not remove the value from submission.',
    },
    name: {
      type: 'string',
      reflect: true,
      platforms: ['web', 'react', 'angular'],
      description:
        'Web form field name; React Native has no HTML form association or name-based submission.',
    },
  },
  events: {
    change: {
      description:
        'Proposes a valid typed or calendar-selected date as a canonical YYYY-MM-DD value, or undefined when the user commits clearing; a controlled form reset without defaultValue may also propose undefined. Autonomous calendar selection commits immediately; typed changes commit on blur or Enter, and controlled changes wait for the owner.',
      detail: 'DatePickerChangeDetail',
      names: {
        dom: 'cosm-change',
        react: 'onChange',
        angular: 'valueChange',
        native: 'onValueChange',
      },
    },
  },
  states: [{ prop: 'value', event: 'change', defaultProp: 'defaultValue' }],
  slots: {},
  parts: {
    base: 'Field, trigger and popup relationship.',
    label: 'Visible or visually hidden accessible field label.',
    input: 'Editable date display and manual-entry field.',
    trigger: 'Built-in localized action that opens the calendar.',
    popup: 'Non-modal surface anchored to the field.',
    calendar: 'Existing Cosmos Calendar with its date grid and navigation.',
    'helper-text': 'Supporting text associated with the field.',
    'error-text': 'Error description associated with the field.',
  },
  cssProperties: {
    '--cosm-date-picker-background': 'Date field background.',
    '--cosm-date-picker-color': 'Date field text color.',
    '--cosm-date-picker-border': 'Date field boundary color.',
    '--cosm-date-picker-focus': 'Visible keyboard focus indicator color.',
    '--cosm-date-picker-radius': 'Date field corner radius.',
  },
  keyboard: [
    {
      keys: ['Tab', 'Shift+Tab'],
      action:
        'Moves focus normally between the field trigger and calendar; opening does not move focus or trap it.',
    },
    {
      keys: ['Enter', 'Space'],
      action: 'Activates the focused trigger once to request the calendar to open.',
      platforms: ['web', 'react', 'angular'],
    },
    {
      keys: ['ArrowLeft', 'ArrowRight'],
      action:
        'In the calendar grid, moves the active date by one day following visual RTL/LTR order.',
      platforms: ['web', 'react', 'angular'],
    },
    {
      keys: ['ArrowUp', 'ArrowDown'],
      action: 'In the calendar grid, moves the active date by one week.',
      platforms: ['web', 'react', 'angular'],
    },
    {
      keys: ['Home', 'End'],
      action: 'In the calendar grid, moves to the localized week start or end.',
      platforms: ['web', 'react', 'angular'],
    },
    {
      keys: ['PageUp', 'PageDown'],
      action: 'In the calendar grid, moves the active date by one month.',
      platforms: ['web', 'react', 'angular'],
    },
    {
      keys: ['Shift+PageUp', 'Shift+PageDown'],
      action: 'In the calendar grid, moves the active date by one year.',
      platforms: ['web', 'react', 'angular'],
    },
    {
      keys: ['Enter', 'Space'],
      action: 'In the calendar grid, proposes selection of the active enabled date.',
      platforms: ['web', 'react', 'angular'],
    },
    {
      keys: ['Escape'],
      action: 'Requests the anchored Popover to close.',
      platforms: ['web', 'react', 'angular'],
    },
    {
      keys: ['Android Back'],
      action: 'Requests the anchored Popover to close while open.',
      platforms: ['native'],
    },
  ],
});
