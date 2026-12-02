import { describe, expect, it } from 'vitest';
import {
  comboboxScenarioItems,
  comboboxScenarios,
  getComboboxMatches,
  validateComboboxInputValue,
  validateComboboxValue,
} from '../src/index.js';

describe('combobox helpers', () => {
  it('filters by locale-aware prefixes while retaining disabled options', () => {
    const options = [
      { value: 'cafe', label: 'Café' },
      { value: 'car', label: 'Car' },
      { value: 'lime', label: 'Lime', disabled: true },
    ];
    expect(getComboboxMatches(options, 'ca').map(option => option.value)).toEqual(['cafe', 'car']);
    expect(getComboboxMatches(options, 'CAFE').map(option => option.value)).toEqual(['cafe']);
    expect(getComboboxMatches(options, '').map(option => option.value)).toEqual([
      'cafe',
      'car',
      'lime',
    ]);
  });

  it('validates option values and query strings', () => {
    expect(() => validateComboboxValue(null, comboboxScenarioItems, 'value')).not.toThrow();
    expect(() => validateComboboxValue('apple', comboboxScenarioItems, 'value')).not.toThrow();
    expect(() => validateComboboxValue('missing', comboboxScenarioItems, 'value')).toThrow(
      /must be null or match/
    );
    expect(() => validateComboboxValue('', comboboxScenarioItems, 'defaultValue')).toThrow(
      /must be null or match/
    );
    expect(() => validateComboboxInputValue('', 'inputValue')).not.toThrow();
    expect(() => validateComboboxInputValue(null, 'defaultInputValue')).toThrow(/must be a string/);
  });

  it('defines unique shared scenarios for every platform', () => {
    expect(new Set(comboboxScenarios.map(scenario => scenario.name)).size).toBe(
      comboboxScenarios.length
    );
    expect(comboboxScenarios.length).toBeGreaterThan(0);
  });
});
