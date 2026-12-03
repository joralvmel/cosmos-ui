import type { Messages } from './index.js';

/** English defaults for Date Picker labels and accessibility descriptions. */
export const datePickerMessagesEn = {
  'datePicker.action': 'Choose date',
  'datePicker.required': 'Required',
  'datePicker.invalid': 'Invalid',
  'datePicker.invalidDate': 'Enter a valid date.',
  'datePicker.readOnly': 'Date selection is read only',
  'datePicker.selectedDate': 'Selected date: {date}',
} as const satisfies Messages;

/** Spanish translations for Date Picker labels and accessibility descriptions. */
export const datePickerMessagesEs = {
  'datePicker.action': 'Elegir fecha',
  'datePicker.required': 'Obligatorio',
  'datePicker.invalid': 'No válido',
  'datePicker.invalidDate': 'Introduce una fecha válida.',
  'datePicker.readOnly': 'La selección de fecha es de solo lectura',
  'datePicker.selectedDate': 'Fecha seleccionada: {date}',
} as const satisfies Messages;

/** Date Picker messages keyed by supported language; use English as the fallback. */
export const datePickerMessages = {
  en: datePickerMessagesEn,
  es: datePickerMessagesEs,
} as const;
