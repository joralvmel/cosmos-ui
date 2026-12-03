import { describe, expect, it } from 'vitest';
import {
  createTranslator,
  datePickerMessages,
  datePickerMessagesEn,
  datePickerMessagesEs,
} from '../src/index.js';

describe('createTranslator', () => {
  const es = createTranslator(
    'es',
    { greeting: 'Hola, {name}', items: '{count} elementos' },
    { bye: 'Goodbye' }
  );

  it('interpolates and formats values for the locale', () => {
    expect(es.t('greeting', { name: 'Ada' })).toBe('Hola, Ada');
    expect(es.t('items', { count: 1234.5 })).toBe('1234,5 elementos');
  });

  it('falls back to default messages and keys', () => {
    expect(es.t('bye')).toBe('Goodbye');
    expect(es.t('missing.key')).toBe('missing.key');
    expect(es.t('greeting')).toBe('Hola, {name}');
  });

  it('exposes Intl helpers', () => {
    expect(es.list(['a', 'b', 'c'])).toBe('a, b y c');
    expect(es.number(0.5, { style: 'percent' })).toMatch(/50\s?%/);
  });

  it('exports shared English and Spanish Date Picker messages', () => {
    expect(datePickerMessages.en).toBe(datePickerMessagesEn);
    expect(datePickerMessages.es).toBe(datePickerMessagesEs);
    expect(datePickerMessagesEn['datePicker.action']).toBe('Choose date');
    expect(datePickerMessagesEs['datePicker.action']).toBe('Elegir fecha');

    const esPicker = createTranslator('es', datePickerMessages.es, datePickerMessages.en);
    expect(esPicker.t('datePicker.action')).toBe('Elegir fecha');
    expect(esPicker.t('datePicker.invalidDate')).toBe('Introduce una fecha válida.');
    expect(esPicker.t('datePicker.readOnly')).toBe('La selección de fecha es de solo lectura');
    expect(esPicker.t('datePicker.selectedDate', { date: '15 de mayo de 2024' })).toBe(
      'Fecha seleccionada: 15 de mayo de 2024'
    );
  });

  it('uses the English Date Picker messages as fallback for unsupported locales', () => {
    const frPicker = createTranslator('fr', {}, datePickerMessages.en);

    expect(frPicker.t('datePicker.action')).toBe('Choose date');
    expect(frPicker.t('datePicker.invalidDate')).toBe('Enter a valid date.');
    expect(frPicker.t('datePicker.required')).toBe('Required');
  });
});
