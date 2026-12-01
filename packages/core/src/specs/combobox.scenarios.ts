import type { Platform } from '../contract.js';
import type { ComboboxItems, ComboboxValue } from './combobox.js';

export type ComboboxAction =
  | { type: 'edit-input'; inputValue: string }
  | { type: 'select'; value: string }
  | { type: 'set-value'; value: ComboboxValue }
  | { type: 'set-input-value'; inputValue: string };

export interface ComboboxScenario {
  name: string;
  props: {
    label?: string;
    items?: ComboboxItems;
    value?: ComboboxValue;
    defaultValue?: ComboboxValue;
    inputValue?: string;
    defaultInputValue?: string;
    placeholder?: string;
    noResultsText?: string;
    variant?: 'outlined' | 'filled';
    size?: 'sm' | 'md' | 'lg';
    disabled?: boolean;
    required?: boolean;
    invalid?: boolean;
    helperText?: string;
    errorText?: string;
    name?: string;
  };
  actions: readonly ComboboxAction[];
  expected: {
    value: ComboboxValue;
    inputValue: string;
    matches: readonly string[];
    valueChanges: readonly ComboboxValue[];
    inputValueChanges: readonly string[];
  };
  platforms?: readonly Platform[];
}

export const comboboxScenarioItems: ComboboxItems = [
  { value: 'apple', label: 'Apple' },
  { value: 'cherry', label: 'Cherry' },
  { value: 'lime', label: 'Lime', disabled: true },
];

const baseProps = {
  label: 'Fruit',
  items: comboboxScenarioItems,
  placeholder: 'Choose a fruit',
  noResultsText: 'No fruits found.',
};
const all = ['apple', 'cherry', 'lime'];

export const comboboxScenarios: readonly ComboboxScenario[] = [
  {
    name: 'starts unselected with all options available',
    props: baseProps,
    actions: [],
    expected: {
      value: null,
      inputValue: '',
      matches: all,
      valueChanges: [],
      inputValueChanges: [],
    },
  },
  {
    name: 'initializes the query from the selected option label',
    props: { ...baseProps, defaultValue: 'apple' },
    actions: [],
    expected: {
      value: 'apple',
      inputValue: 'Apple',
      matches: ['apple'],
      valueChanges: [],
      inputValueChanges: [],
    },
  },
  {
    name: 'initializes an explicit query independently of the selected value',
    props: { ...baseProps, defaultValue: 'apple', defaultInputValue: 'ch' },
    actions: [],
    expected: {
      value: 'apple',
      inputValue: 'ch',
      matches: ['cherry'],
      valueChanges: [],
      inputValueChanges: [],
    },
  },
  {
    name: 'filters by prefix without selecting an option',
    props: baseProps,
    actions: [{ type: 'edit-input', inputValue: 'ch' }],
    expected: {
      value: null,
      inputValue: 'ch',
      matches: ['cherry'],
      valueChanges: [],
      inputValueChanges: ['ch'],
    },
  },
  {
    name: 'keeps the query and selection separate when there are no matches',
    props: { ...baseProps, defaultValue: 'apple' },
    actions: [{ type: 'edit-input', inputValue: 'xyz' }],
    expected: {
      value: 'apple',
      inputValue: 'xyz',
      matches: [],
      valueChanges: [],
      inputValueChanges: ['xyz'],
    },
  },
  {
    name: 'commits an activated option and proposes its label as the query',
    props: baseProps,
    actions: [{ type: 'select', value: 'cherry' }],
    expected: {
      value: 'cherry',
      inputValue: 'Cherry',
      matches: ['cherry'],
      valueChanges: ['cherry'],
      inputValueChanges: ['Cherry'],
    },
  },
  {
    name: 'controlled selection waits for the owner',
    props: { ...baseProps, value: 'apple', defaultInputValue: '' },
    actions: [{ type: 'select', value: 'cherry' }],
    expected: {
      value: 'apple',
      inputValue: 'Cherry',
      matches: ['cherry'],
      valueChanges: ['cherry'],
      inputValueChanges: ['Cherry'],
    },
  },
  {
    name: 'controlled selection commits after the owner updates',
    props: { ...baseProps, value: 'apple', defaultInputValue: '' },
    actions: [
      { type: 'select', value: 'cherry' },
      { type: 'set-value', value: 'cherry' },
    ],
    expected: {
      value: 'cherry',
      inputValue: 'Cherry',
      matches: ['cherry'],
      valueChanges: ['cherry'],
      inputValueChanges: ['Cherry'],
    },
  },
  {
    name: 'controlled query waits for the owner',
    props: { ...baseProps, inputValue: 'a' },
    actions: [{ type: 'edit-input', inputValue: 'ch' }],
    expected: {
      value: null,
      inputValue: 'a',
      matches: ['apple'],
      valueChanges: [],
      inputValueChanges: ['ch'],
    },
  },
  {
    name: 'controlled query updates after the owner accepts',
    props: { ...baseProps, inputValue: 'a' },
    actions: [
      { type: 'edit-input', inputValue: 'ch' },
      { type: 'set-input-value', inputValue: 'ch' },
    ],
    expected: {
      value: null,
      inputValue: 'ch',
      matches: ['cherry'],
      valueChanges: [],
      inputValueChanges: ['ch'],
    },
  },
  {
    name: 'does not select a disabled option',
    props: baseProps,
    actions: [{ type: 'select', value: 'lime' }],
    expected: {
      value: null,
      inputValue: '',
      matches: all,
      valueChanges: [],
      inputValueChanges: [],
    },
  },
  {
    name: 'does not edit or select when disabled',
    props: { ...baseProps, disabled: true },
    actions: [
      { type: 'edit-input', inputValue: 'ch' },
      { type: 'select', value: 'cherry' },
    ],
    expected: {
      value: null,
      inputValue: '',
      matches: all,
      valueChanges: [],
      inputValueChanges: [],
    },
  },
];

export const comboboxScenariosFor = (platform: Platform) =>
  comboboxScenarios.filter(
    scenario => !scenario.platforms || scenario.platforms.includes(platform)
  );
