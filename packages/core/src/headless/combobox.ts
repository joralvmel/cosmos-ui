import type { ComboboxOption, ComboboxValue } from '../specs/combobox.js';

export function getComboboxMatches(
  options: readonly ComboboxOption[],
  query: string,
  locale?: string
): readonly ComboboxOption[] {
  if (typeof query !== 'string') throw new TypeError('Combobox inputValue must be a string.');
  if (!query) return options;
  const collator = new Intl.Collator(locale, { usage: 'search', sensitivity: 'base' });
  const queryLength = Array.from(query.normalize('NFC')).length;
  return options.filter(option => {
    const label = Array.from(option.label.normalize('NFC')).slice(0, queryLength).join('');
    return collator.compare(label, query.normalize('NFC')) === 0;
  });
}

export function validateComboboxValue(
  value: ComboboxValue,
  options: readonly ComboboxOption[],
  property: 'value' | 'defaultValue'
): void {
  if (
    value !== null &&
    (typeof value !== 'string' || !value.trim() || !options.some(option => option.value === value))
  ) {
    throw new TypeError(`Combobox ${property} must be null or match an option value.`);
  }
}

export function validateComboboxInputValue(
  value: unknown,
  property: 'inputValue' | 'defaultInputValue'
) {
  if (typeof value !== 'string') {
    throw new TypeError(`Combobox ${property} must be a string.`);
  }
}
