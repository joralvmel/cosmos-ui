import { defineContract } from '../contract.js';

export type ComboboxValue = string | null;
export interface ComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
}
export type ComboboxItems = readonly ComboboxOption[];
export type ComboboxReferences = {
  ComboboxItems: ComboboxItems;
  ComboboxValue: ComboboxValue;
};

export interface ComboboxValueChangeDetail {
  value: ComboboxValue;
}

export interface ComboboxInputValueChangeDetail {
  inputValue: string;
}

/**
 * Filters a static flat option collection as the user types and commits only explicitly activated
 * options.
 */
export const comboboxContract = defineContract({
  name: 'combobox',
  tag: 'cosm-combobox',
  description:
    'Filters a static option collection as the user types and commits only explicitly activated options.',
  role: 'combobox',
  pattern: 'https://www.w3.org/WAI/ARIA/apg/patterns/combobox/',
  props: {
    label: {
      type: 'string',
      required: true,
      description: 'Required visible accessible name for the editable control.',
    },
    items: {
      type: 'reference',
      reference: 'ComboboxItems',
      required: true,
      options: ['flat'],
      example: 'flat',
      description:
        'Readonly flat options with unique nonempty values, nonempty text labels, and optional disabled state.',
    },
    value: {
      type: 'reference',
      reference: 'ComboboxValue',
      options: ['none', 'apple', 'cherry'],
      description:
        'Controlled selected option value; null means no selection, and a supplied null remains controlled.',
    },
    defaultValue: {
      type: 'reference',
      reference: 'ComboboxValue',
      options: ['none', 'apple', 'cherry'],
      example: 'none',
      description: 'Initial autonomous selected option value; null by default.',
    },
    inputValue: {
      type: 'string',
      description:
        'Controlled editable query, independent of the selected option; a supplied empty string remains controlled.',
    },
    defaultInputValue: {
      type: 'string',
      description:
        'Initial autonomous query text; defaults to the selected option label, or an empty string.',
    },
    placeholder: {
      type: 'string',
      required: true,
      description: 'Consumer-localized prompt shown when the editable query is empty.',
    },
    noResultsText: {
      type: 'string',
      required: true,
      description: 'Consumer-localized status text shown when no options match the query.',
    },
    variant: {
      type: 'enum',
      values: ['outlined', 'filled'],
      default: 'outlined',
      reflect: true,
      description: 'Outlined or filled field appearance.',
    },
    size: {
      type: 'enum',
      values: ['sm', 'md', 'lg'],
      default: 'md',
      reflect: true,
      description: 'Small, medium, or large field size.',
    },
    disabled: {
      type: 'boolean',
      default: false,
      reflect: true,
      description:
        'Prevents editing and option selection; excludes the value from Web form submission.',
    },
    required: {
      type: 'boolean',
      default: false,
      reflect: true,
      description:
        'Requires a selected option for Web form validation; Native exposes descriptive semantics.',
    },
    invalid: {
      type: 'boolean',
      default: false,
      reflect: true,
      description:
        'Externally supplied invalid presentation state when visible error text is supplied elsewhere.',
    },
    helperText: {
      type: 'string',
      description: 'Optional supporting text associated with the editable control.',
    },
    errorText: {
      type: 'string',
      description:
        'Optional consumer-localized error; a nonempty trimmed value also exposes invalid state.',
    },
    name: {
      type: 'string',
      reflect: true,
      platforms: ['web', 'react', 'angular'],
      description: 'Web form field name; React Native has no HTML form association.',
    },
  },
  events: {
    valueChange: {
      description:
        'Proposes a selected option value after explicit activation; autonomous state commits and controlled state waits for the owner.',
      detail: 'ComboboxValueChangeDetail',
      names: {
        dom: 'cosm-value-change',
        react: 'onValueChange',
        angular: 'valueChange',
        native: 'onValueChange',
      },
    },
    inputValueChange: {
      description:
        'Proposes editable query text after user editing, selection, or restoration; autonomous state commits and controlled state waits for the owner.',
      detail: 'ComboboxInputValueChangeDetail',
      names: {
        dom: 'cosm-input-value-change',
        react: 'onInputValueChange',
        angular: 'inputValueChange',
        native: 'onInputValueChange',
      },
    },
  },
  states: [
    { prop: 'value', event: 'valueChange', defaultProp: 'defaultValue' },
    { prop: 'inputValue', event: 'inputValueChange', defaultProp: 'defaultInputValue' },
  ],
  slots: {},
  parts: {
    base: 'Field wrapper.',
    label: 'Visible accessible label.',
    input: 'Editable combobox input.',
    popup: 'Anchored filtered-options surface.',
    listbox: 'Single-selection filtered option collection.',
    option: 'Option row with active, selected, and disabled states.',
    'helper-text': 'Supporting text associated with the input.',
    'error-text': 'Error description associated with the input.',
  },
  cssProperties: {
    '--cosm-combobox-background': 'Input background.',
    '--cosm-combobox-color': 'Input text color.',
    '--cosm-combobox-border': 'Input boundary color.',
    '--cosm-combobox-focus': 'Visible keyboard focus indicator color.',
    '--cosm-combobox-radius': 'Input and popup corner radius.',
    '--cosm-combobox-option-active-background': 'Active option background.',
  },
  keyboard: [
    { keys: ['Tab', 'Shift+Tab'], action: 'Moves focus to or from the editable input normally.' },
    {
      keys: ['ArrowDown', 'ArrowUp'],
      action: 'Opens the popup and moves the active option without committing a selection.',
    },
    {
      keys: ['Enter'],
      action: 'Commits the active enabled option; it does not submit free-form text.',
    },
    {
      keys: ['Escape'],
      action: 'Closes the popup and restores the committed option label or empty query.',
    },
    {
      keys: ['Printable characters', 'Backspace', 'Delete', 'Home', 'End', 'Left', 'Right'],
      action:
        'Edits the query using native input behavior; matching uses locale-aware prefix filtering.',
    },
  ],
});
