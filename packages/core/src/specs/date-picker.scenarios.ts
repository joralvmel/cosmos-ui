import type { Platform } from '../contract.js';
import type { CalendarKey } from './calendar.scenarios.js';

export type DatePickerAction =
  | { type: 'select'; value: string; source: 'pointer' | 'touch' }
  | { type: 'key'; key: CalendarKey }
  | { type: 'navigate'; months: number }
  | { type: 'select-month'; month: string }
  | { type: 'select-year'; year: number }
  | { type: 'sync'; value: string | undefined }
  | { type: 'reset' };

export interface DatePickerScenario {
  name: string;
  props: {
    label: string;
    labelHidden?: boolean;
    value?: string;
    defaultValue?: string;
    min?: string;
    max?: string;
    locale?: string;
    dateFormat?: 'locale' | 'dd-MM-yyyy' | 'MM-dd-yyyy' | 'yyyy-MM-dd';
    variant?: 'outlined' | 'filled';
    size?: 'sm' | 'md' | 'lg';
    helperText?: string;
    errorText?: string | undefined;
    invalid?: boolean;
    required?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    name?: string;
  };
  /** Fixed clock date for deterministic today and initial-month expectations. */
  today?: string;
  /** Simulates an ancestor disabled fieldset on web. */
  fieldsetDisabled?: boolean;
  actions: readonly DatePickerAction[];
  expected: {
    value: string | undefined;
    changes: readonly (string | undefined)[];
    month?: string;
    activeDate?: string | undefined;
    today?: string;
    disabled: boolean;
    readOnly: boolean;
    invalid: boolean;
    labelHidden?: boolean;
    helperText?: string;
    errorText?: string;
    /** Native web constraint-validity expectation when required is relevant. */
    valid?: boolean;
    /** Value submitted for name, or null when the field is omitted from submission. */
    formValue?: string | null;
    /** Locale metadata relevant to localized labels and calendar layout. */
    locale?: string;
    dateFormat?: 'locale' | 'dd-MM-yyyy' | 'MM-dd-yyyy' | 'yyyy-MM-dd';
    firstDay?: number;
    direction?: 'ltr' | 'rtl';
    variant?: 'outlined' | 'filled';
    size?: 'sm' | 'md' | 'lg';
    /** Invalid date, locale, or reversed-bound configuration fails during validation. */
    error?: 'TypeError' | 'RangeError';
  };
  platforms?: readonly Platform[];
}

const may = { defaultValue: '2024-05-15', locale: 'en-US' };
const commonExpected = {
  disabled: false,
  readOnly: false,
  invalid: false,
} as const;

/**
 * Deterministic contract expectations for selection, ownership, bounds, locale and web forms.
 * Popup visibility, dismissal and focus restoration remain Popover behavior and are covered by
 * the shared Popover scenarios rather than introducing a public Date Picker open state.
 */
export const datePickerScenarios: readonly DatePickerScenario[] = [
  {
    name: 'defaultValue initializes selection and the selected month',
    props: { label: 'Date', ...may },
    today: '2024-05-01',
    actions: [],
    expected: {
      value: '2024-05-15',
      changes: [],
      month: '2024-05-01',
      activeDate: '2024-05-15',
      today: '2024-05-01',
      ...commonExpected,
      variant: 'outlined',
      size: 'md',
    },
  },
  {
    name: 'without a value the current month and today are shown without selecting today',
    props: { label: 'Date', locale: 'en-US' },
    today: '2024-05-15',
    actions: [],
    expected: {
      value: undefined,
      changes: [],
      month: '2024-05-01',
      activeDate: '2024-05-15',
      today: '2024-05-15',
      ...commonExpected,
    },
  },
  {
    name: 'dateFormat is finite and defaults to locale display',
    props: { label: 'Date', defaultValue: '2024-05-15', dateFormat: 'locale', locale: 'en-GB' },
    today: '2024-05-01',
    actions: [],
    expected: {
      value: '2024-05-15',
      changes: [],
      month: '2024-05-01',
      activeDate: '2024-05-15',
      today: '2024-05-01',
      ...commonExpected,
      dateFormat: 'locale',
    },
  },
  {
    name: 'labelHidden retains the required accessible field name',
    props: { label: 'Appointment date', labelHidden: true, locale: 'en-US' },
    today: '2024-05-15',
    actions: [],
    expected: {
      value: undefined,
      changes: [],
      month: '2024-05-01',
      activeDate: '2024-05-15',
      today: '2024-05-15',
      ...commonExpected,
      labelHidden: true,
    },
  },
  {
    name: 'autonomous pointer selection commits and proposes an enabled date',
    props: { label: 'Date', ...may },
    today: '2024-05-01',
    actions: [{ type: 'select', value: '2024-05-16', source: 'pointer' }],
    expected: {
      value: '2024-05-16',
      changes: ['2024-05-16'],
      month: '2024-05-01',
      activeDate: '2024-05-16',
      today: '2024-05-01',
      ...commonExpected,
    },
    platforms: ['web', 'react', 'angular'],
  },
  {
    name: 'native touch selection commits and proposes an enabled date',
    props: { label: 'Date', ...may },
    today: '2024-05-01',
    actions: [{ type: 'select', value: '2024-05-16', source: 'touch' }],
    expected: {
      value: '2024-05-16',
      changes: ['2024-05-16'],
      month: '2024-05-01',
      activeDate: '2024-05-16',
      today: '2024-05-01',
      ...commonExpected,
    },
    platforms: ['native'],
  },
  {
    name: 'controlled selection proposes a date and waits for the owner',
    props: { label: 'Date', value: '2024-05-15', locale: 'en-US' },
    today: '2024-05-01',
    actions: [{ type: 'select', value: '2024-05-16', source: 'pointer' }],
    expected: {
      value: '2024-05-15',
      changes: ['2024-05-16'],
      month: '2024-05-01',
      activeDate: '2024-05-16',
      today: '2024-05-01',
      ...commonExpected,
    },
    platforms: ['web', 'react', 'angular'],
  },
  {
    name: 'controlled selection follows the value accepted by the owner',
    props: { label: 'Date', value: '2024-05-15', locale: 'en-US' },
    today: '2024-05-01',
    actions: [
      { type: 'select', value: '2024-05-16', source: 'pointer' },
      { type: 'sync', value: '2024-05-16' },
    ],
    expected: {
      value: '2024-05-16',
      changes: ['2024-05-16'],
      month: '2024-05-01',
      activeDate: '2024-05-16',
      today: '2024-05-01',
      ...commonExpected,
    },
    platforms: ['web', 'react', 'angular'],
  },
  {
    name: 'native controlled touch selection proposes and waits for owner acceptance',
    props: { label: 'Date', value: '2024-05-15', locale: 'en-US' },
    today: '2024-05-01',
    actions: [
      { type: 'select', value: '2024-05-16', source: 'touch' },
      { type: 'sync', value: '2024-05-16' },
    ],
    expected: {
      value: '2024-05-16',
      changes: ['2024-05-16'],
      month: '2024-05-01',
      activeDate: '2024-05-16',
      today: '2024-05-01',
      ...commonExpected,
    },
    platforms: ['native'],
  },
  {
    name: 'month navigation preserves the selected date',
    props: { label: 'Date', ...may },
    today: '2024-05-01',
    actions: [{ type: 'navigate', months: 1 }],
    expected: {
      value: '2024-05-15',
      changes: [],
      month: '2024-06-01',
      activeDate: '2024-06-15',
      today: '2024-05-01',
      ...commonExpected,
    },
  },
  {
    name: 'direct month and year selection changes the view without changing selection',
    props: { label: 'Date', ...may },
    today: '2024-05-01',
    actions: [
      { type: 'select-month', month: '2024-08-01' },
      { type: 'select-year', year: 2025 },
    ],
    expected: {
      value: '2024-05-15',
      changes: [],
      month: '2025-08-01',
      today: '2024-05-01',
      ...commonExpected,
    },
  },
  {
    name: 'inclusive minimum and maximum dates remain selectable',
    props: { label: 'Date', ...may, min: '2024-05-10', max: '2024-05-20' },
    today: '2024-05-01',
    actions: [
      { type: 'select', value: '2024-05-10', source: 'pointer' },
      { type: 'select', value: '2024-05-20', source: 'pointer' },
    ],
    expected: {
      value: '2024-05-20',
      changes: ['2024-05-10', '2024-05-20'],
      month: '2024-05-01',
      activeDate: '2024-05-20',
      today: '2024-05-01',
      ...commonExpected,
    },
    platforms: ['web', 'react', 'angular'],
  },
  {
    name: 'native touch cannot select dates outside inclusive bounds',
    props: { label: 'Date', ...may, min: '2024-05-10', max: '2024-05-20' },
    today: '2024-05-01',
    actions: [
      { type: 'select', value: '2024-05-09', source: 'touch' },
      { type: 'select', value: '2024-05-21', source: 'touch' },
    ],
    expected: {
      value: '2024-05-15',
      changes: [],
      month: '2024-05-01',
      activeDate: '2024-05-15',
      today: '2024-05-01',
      ...commonExpected,
    },
    platforms: ['native'],
  },
  {
    name: 'keyboard selection cannot commit a date below min',
    props: { label: 'Date', defaultValue: '2024-05-10', min: '2024-05-10', locale: 'en-US' },
    today: '2024-05-01',
    actions: [
      { type: 'key', key: 'ArrowLeft' },
      { type: 'key', key: 'Enter' },
    ],
    expected: {
      value: '2024-05-10',
      changes: [],
      month: '2024-05-01',
      activeDate: '2024-05-09',
      today: '2024-05-01',
      ...commonExpected,
    },
    platforms: ['web', 'react', 'angular'],
  },
  {
    name: 'disabled web field and calendar ignore selection and omit form value',
    props: { label: 'Date', ...may, disabled: true },
    today: '2024-05-01',
    actions: [{ type: 'select', value: '2024-05-16', source: 'pointer' }],
    expected: {
      value: '2024-05-15',
      changes: [],
      month: '2024-05-01',
      activeDate: undefined,
      today: '2024-05-01',
      disabled: true,
      readOnly: false,
      invalid: false,
      formValue: null,
    },
    platforms: ['web', 'react', 'angular'],
  },
  {
    name: 'disabled native field and calendar ignore touch selection',
    props: { label: 'Date', ...may, disabled: true },
    today: '2024-05-01',
    actions: [{ type: 'select', value: '2024-05-16', source: 'touch' }],
    expected: {
      value: '2024-05-15',
      changes: [],
      month: '2024-05-01',
      activeDate: undefined,
      today: '2024-05-01',
      disabled: true,
      readOnly: false,
      invalid: false,
    },
    platforms: ['native'],
  },
  {
    name: 'native read-only field prevents touch selection',
    props: { label: 'Date', ...may, readOnly: true },
    today: '2024-05-01',
    actions: [{ type: 'select', value: '2024-05-16', source: 'touch' }],
    expected: {
      value: '2024-05-15',
      changes: [],
      month: '2024-05-01',
      activeDate: '2024-05-15',
      today: '2024-05-01',
      disabled: false,
      readOnly: true,
      invalid: false,
    },
    platforms: ['native'],
  },
  {
    name: 'read-only field prevents selection but remains form-submittable',
    props: { label: 'Date', ...may, readOnly: true, name: 'appointment' },
    today: '2024-05-01',
    actions: [{ type: 'select', value: '2024-05-16', source: 'pointer' }],
    expected: {
      value: '2024-05-15',
      changes: [],
      month: '2024-05-01',
      activeDate: '2024-05-15',
      today: '2024-05-01',
      disabled: false,
      readOnly: true,
      invalid: false,
      formValue: '2024-05-15',
    },
    platforms: ['web', 'react', 'angular'],
  },
  {
    name: 'disabled fieldset disables the control and omits its form value',
    props: { label: 'Date', ...may, name: 'appointment' },
    fieldsetDisabled: true,
    today: '2024-05-01',
    actions: [{ type: 'select', value: '2024-05-16', source: 'pointer' }],
    expected: {
      value: '2024-05-15',
      changes: [],
      month: '2024-05-01',
      activeDate: undefined,
      today: '2024-05-01',
      disabled: true,
      readOnly: false,
      invalid: false,
      formValue: null,
    },
    platforms: ['web', 'react', 'angular'],
  },
  {
    name: 'required validity is false without a selected date',
    props: { label: 'Date', required: true, name: 'appointment', locale: 'en-US' },
    today: '2024-05-01',
    actions: [],
    expected: {
      value: undefined,
      changes: [],
      month: '2024-05-01',
      activeDate: '2024-05-01',
      today: '2024-05-01',
      ...commonExpected,
      valid: false,
      formValue: '',
    },
    platforms: ['web', 'react', 'angular'],
  },
  {
    name: 'required validity is true when a date is selected',
    props: { label: 'Date', defaultValue: '2024-05-15', required: true, locale: 'en-US' },
    today: '2024-05-01',
    actions: [],
    expected: {
      value: '2024-05-15',
      changes: [],
      month: '2024-05-01',
      activeDate: '2024-05-15',
      today: '2024-05-01',
      ...commonExpected,
      valid: true,
    },
    platforms: ['web', 'react', 'angular'],
  },
  {
    name: 'nonempty errorText exposes invalid state',
    props: { label: 'Date', ...may, errorText: 'Choose a valid date.' },
    today: '2024-05-01',
    actions: [],
    expected: {
      value: '2024-05-15',
      changes: [],
      month: '2024-05-01',
      activeDate: '2024-05-15',
      today: '2024-05-01',
      ...commonExpected,
      invalid: true,
      errorText: 'Choose a valid date.',
    },
  },
  {
    name: 'whitespace-only errorText does not expose invalid state',
    props: { label: 'Date', ...may, errorText: '   ' },
    today: '2024-05-01',
    actions: [],
    expected: {
      value: '2024-05-15',
      changes: [],
      month: '2024-05-01',
      activeDate: '2024-05-15',
      today: '2024-05-01',
      ...commonExpected,
      errorText: undefined,
    },
  },
  {
    name: 'invalid exposes external invalid state when error text is supplied elsewhere',
    props: { label: 'Date', ...may, invalid: true },
    today: '2024-05-01',
    actions: [],
    expected: {
      value: '2024-05-15',
      changes: [],
      month: '2024-05-01',
      activeDate: '2024-05-15',
      today: '2024-05-01',
      ...commonExpected,
      invalid: true,
    },
  },
  {
    name: 'autonomous form reset restores defaultValue',
    props: { label: 'Date', defaultValue: '2024-05-15', name: 'appointment' },
    today: '2024-05-01',
    actions: [{ type: 'select', value: '2024-05-16', source: 'pointer' }, { type: 'reset' }],
    expected: {
      value: '2024-05-15',
      changes: ['2024-05-16'],
      month: '2024-05-01',
      activeDate: '2024-05-15',
      today: '2024-05-01',
      ...commonExpected,
      formValue: '2024-05-15',
    },
    platforms: ['web', 'react', 'angular'],
  },
  {
    name: 'controlled form reset proposes defaultValue without committing it',
    props: {
      label: 'Date',
      value: '2024-05-16',
      defaultValue: '2024-05-15',
      name: 'appointment',
    },
    today: '2024-05-01',
    actions: [{ type: 'reset' }],
    expected: {
      value: '2024-05-16',
      changes: ['2024-05-15'],
      month: '2024-05-01',
      activeDate: '2024-05-16',
      today: '2024-05-01',
      ...commonExpected,
      formValue: '2024-05-16',
    },
    platforms: ['web', 'react', 'angular'],
  },
  {
    name: 'controlled form reset without defaultValue proposes undefined to clear',
    props: { label: 'Date', value: '2024-05-16', name: 'appointment' },
    today: '2024-05-01',
    actions: [{ type: 'reset' }],
    expected: {
      value: '2024-05-16',
      changes: [undefined],
      month: '2024-05-01',
      activeDate: '2024-05-16',
      today: '2024-05-01',
      ...commonExpected,
      formValue: '2024-05-16',
    },
    platforms: ['web', 'react', 'angular'],
  },
  {
    name: 'locale controls the week start and writing direction',
    props: { label: 'Date', value: '2024-05-15', locale: 'ar-EG' },
    today: '2024-05-01',
    actions: [],
    expected: {
      value: '2024-05-15',
      changes: [],
      month: '2024-05-01',
      activeDate: '2024-05-15',
      today: '2024-05-01',
      ...commonExpected,
      locale: 'ar-EG',
      firstDay: 6,
      direction: 'rtl',
    },
  },
  {
    name: 'invalid BCP 47 locale is rejected explicitly',
    props: { label: 'Date', value: '2024-05-15', locale: 'not_a_locale' },
    today: '2024-05-01',
    actions: [],
    expected: {
      value: undefined,
      changes: [],
      disabled: false,
      readOnly: false,
      invalid: false,
      error: 'RangeError',
    },
  },
  {
    name: 'outlined and large use the approved semantic field options',
    props: { label: 'Date', ...may, variant: 'outlined', size: 'lg' },
    today: '2024-05-01',
    actions: [],
    expected: {
      value: '2024-05-15',
      changes: [],
      month: '2024-05-01',
      activeDate: '2024-05-15',
      today: '2024-05-01',
      ...commonExpected,
      variant: 'outlined',
      size: 'lg',
    },
  },
  {
    name: 'filled and small use the approved semantic field options',
    props: { label: 'Date', ...may, variant: 'filled', size: 'sm' },
    today: '2024-05-01',
    actions: [],
    expected: {
      value: '2024-05-15',
      changes: [],
      month: '2024-05-01',
      activeDate: '2024-05-15',
      today: '2024-05-01',
      ...commonExpected,
      variant: 'filled',
      size: 'sm',
    },
  },
  {
    name: 'invalid Gregorian date is rejected explicitly',
    props: { label: 'Date', value: '2024-02-30', locale: 'en-US' },
    today: '2024-05-01',
    actions: [],
    expected: {
      value: undefined,
      changes: [],
      disabled: false,
      readOnly: false,
      invalid: false,
      error: 'TypeError',
    },
  },
  {
    name: 'reversed bounds are rejected explicitly',
    props: { label: 'Date', min: '2024-05-21', max: '2024-05-20', locale: 'en-US' },
    today: '2024-05-01',
    actions: [],
    expected: {
      value: undefined,
      changes: [],
      disabled: false,
      readOnly: false,
      invalid: false,
      error: 'RangeError',
    },
  },
];

export const datePickerScenariosFor = (platform: Platform) =>
  datePickerScenarios.filter(
    scenario => !scenario.platforms || scenario.platforms.includes(platform)
  );
