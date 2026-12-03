import { describe, expect, it } from 'vitest';
import {
  addCalendarDays,
  addCalendarMonths,
  canNavigateCalendarMonth,
  compareCalendarDates,
  formatCalendarDate,
  formatCalendarMonth,
  formatDatePickerValue,
  getCalendarLocaleInfo,
  getCalendarMonthDates,
  getCalendarToday,
  getCalendarTodayLabel,
  getCalendarWeekdayNames,
  isCalendarDateSelectable,
  parseCalendarDate,
  parseDatePickerInput,
  tryAddCalendarDays,
  tryAddCalendarMonths,
  validateCalendarBounds,
} from '../src/headless/calendar.js';

describe('calendar date arithmetic', () => {
  it('validates date-only values and compares them chronologically', () => {
    expect(parseCalendarDate('2024-02-29')).toMatchObject({
      year: 2024,
      month: 2,
      day: 29,
      weekday: 4,
    });
    expect(compareCalendarDates('2024-02-29', '2024-03-01')).toBe(-1);
    for (const value of ['2024-2-01', '2023-02-29', '0000-01-01', '2024-13-01']) {
      expect(() => parseCalendarDate(value)).toThrow();
    }
  });

  it('moves days and months across leap days and clamps month-end dates', () => {
    expect(addCalendarDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addCalendarDays('2024-03-01', -1)).toBe('2024-02-29');
    expect(addCalendarMonths('2024-01-31', 1)).toBe('2024-02-29');
    expect(addCalendarMonths('2024-02-29', 12)).toBe('2025-02-28');
    expect(() => addCalendarMonths('0001-01-01', -1)).toThrow(RangeError);
    expect(tryAddCalendarDays('0001-01-01', -1)).toBeUndefined();
    expect(tryAddCalendarDays('2024-01-01', Number.MAX_SAFE_INTEGER)).toBeUndefined();
    expect(() => addCalendarDays('2024-01-01', Number.MAX_SAFE_INTEGER)).toThrow(RangeError);
    expect(tryAddCalendarMonths('9999-12-31', 1)).toBeUndefined();
  });

  it('builds localized full-week rows, including edge years', () => {
    expect(getCalendarMonthDates('2024-05-01', 0)).toHaveLength(35);
    expect(getCalendarMonthDates('2024-05-01', 0)[0]).toBe('2024-04-28');
    expect(getCalendarMonthDates('2024-05-01', 1)[0]).toBe('2024-04-29');
    expect(getCalendarMonthDates('2021-02-01', 1)).toHaveLength(28);
    expect(getCalendarMonthDates('0001-01-01', 0).slice(0, 2)).toEqual([undefined, '0001-01-01']);
    expect(getCalendarMonthDates('9999-12-01', 0).slice(-1)).toEqual([undefined]);
  });
});

describe('calendar locale and bounds', () => {
  it('resolves localized week starts, direction and weekday labels', () => {
    expect(getCalendarLocaleInfo('en-US')).toMatchObject({ firstDay: 0, direction: 'ltr' });
    expect(getCalendarLocaleInfo('de-DE')).toMatchObject({ firstDay: 1, direction: 'ltr' });
    expect(getCalendarLocaleInfo('ar-EG')).toMatchObject({ firstDay: 6, direction: 'rtl' });
    expect(getCalendarWeekdayNames('en-US', 0)[0]?.long).toBe('Sunday');
    expect(getCalendarWeekdayNames('de-DE', 1)[0]?.long).toBe('Montag');
    expect(() => getCalendarLocaleInfo('not_a_locale')).toThrow();
  });

  describe('date picker display formats', () => {
    it('formats and parses the finite explicit date formats as date-only Gregorian values', () => {
      const formats = [
        ['dd-MM-yyyy', '15-05-2024'],
        ['MM-dd-yyyy', '05-15-2024'],
        ['yyyy-MM-dd', '2024-05-15'],
      ] as const;
      for (const [dateFormat, display] of formats) {
        expect(formatDatePickerValue('2024-05-15', dateFormat)).toBe(display);
        expect(parseDatePickerInput(display, dateFormat)).toEqual({
          status: 'valid',
          value: '2024-05-15',
        });
      }
      expect(() => formatDatePickerValue('2024-02-30', 'yyyy-MM-dd')).toThrow(TypeError);
      expect(formatDatePickerValue('2024-05-15', 'locale', 'en-GB')).toBe('15/05/2024');
    });

    it('parses locale ordering and localized decimal digits without shifting the calendar day', () => {
      expect(parseDatePickerInput('15/5/2024', 'locale', 'en-GB')).toEqual({
        status: 'valid',
        value: '2024-05-15',
      });
      const arabicDisplay = formatDatePickerValue('2024-05-15', 'locale', 'ar-EG');
      expect(parseDatePickerInput(arabicDisplay, 'locale', 'ar-EG')).toEqual({
        status: 'valid',
        value: '2024-05-15',
      });
      expect(
        parseDatePickerInput(
          arabicDisplay.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ''),
          'locale',
          'ar-EG'
        )
      ).toEqual({
        status: 'valid',
        value: '2024-05-15',
      });
    });

    it('distinguishes empty from invalid, incomplete and impossible user input', () => {
      expect(parseDatePickerInput('   ', 'dd-MM-yyyy')).toEqual({ status: 'empty' });
      for (const input of ['15-5-2024', '31-02-2024', '29-02-2023', 'not a date']) {
        expect(parseDatePickerInput(input, 'dd-MM-yyyy')).toEqual({ status: 'invalid' });
      }
      expect(parseDatePickerInput('31-12-2024', 'MM-dd-yyyy')).toEqual({ status: 'invalid' });
      expect(() => formatDatePickerValue('2024-05-15', 'other' as never)).toThrow(TypeError);
      expect(() => parseDatePickerInput('2024-05-15', 'other' as never)).toThrow(TypeError);
    });
  });

  it('formats Gregorian dates and the current local date', () => {
    expect(formatCalendarMonth('2024-05-01', 'en-US')).toBe('May 2024');
    expect(formatCalendarDate('2024-05-15', 'en-US')).toBe('Wednesday, May 15, 2024');
    expect(getCalendarToday(new Date(2024, 1, 29, 12))).toBe('2024-02-29');
    expect(getCalendarTodayLabel('en-US')).toBe('today');
  });

  it('enforces inclusive bounds and rejects malformed or reversed bounds', () => {
    expect(isCalendarDateSelectable('2024-05-10', '2024-05-10', '2024-05-20')).toBe(true);
    expect(isCalendarDateSelectable('2024-05-09', '2024-05-10', '2024-05-20')).toBe(false);
    expect(isCalendarDateSelectable('2024-05-21', '2024-05-10', '2024-05-20')).toBe(false);
    expect(isCalendarDateSelectable('2024-05-15', undefined, undefined, true)).toBe(false);
    expect(() => validateCalendarBounds('2024-06-01', '2024-05-01')).toThrow(RangeError);
    expect(() => validateCalendarBounds('invalid', '2024-05-01')).toThrow();
  });

  it('allows browsing toward the range but prevents movement beyond its ends', () => {
    expect(canNavigateCalendarMonth('2024-05-01', 1, 0, '2024-07-01')).toBe(true);
    expect(canNavigateCalendarMonth('2024-05-01', -1, 0, '2024-07-01')).toBe(false);
    expect(canNavigateCalendarMonth('2024-05-01', 1, 0, undefined, '2024-05-31')).toBe(false);
    expect(canNavigateCalendarMonth('2024-05-01', -1, 0, undefined, '2024-05-31')).toBe(true);
    expect(canNavigateCalendarMonth('2024-05-01', 1, 0, undefined, undefined, true)).toBe(false);
  });
});
