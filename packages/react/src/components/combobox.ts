import type {
  ComboboxInputValueChangeDetail,
  ComboboxValueChangeDetail,
} from '@joralvmel/cosmos-core';
import { CosmCombobox } from '@joralvmel/cosmos-elements/combobox';
import { createComponent, type EventName } from '@lit/react';
import * as React from 'react';
import { flushSync } from 'react-dom';

/** React event props of `Combobox`, mapped to the original DOM `CustomEvent`. */
export const comboboxEvents = {
  onValueChange: 'cosm-value-change' as EventName<CustomEvent<ComboboxValueChangeDetail>>,
  onInputValueChange: 'cosm-input-value-change' as EventName<
    CustomEvent<ComboboxInputValueChangeDetail>
  >,
};

const ComboboxElement = createComponent({
  tagName: 'cosm-combobox',
  elementClass: CosmCombobox,
  react: React,
  events: comboboxEvents,
  displayName: 'ComboboxElement',
});

type ElementProps = React.ComponentProps<typeof ComboboxElement>;

/** React wrapper; supplied value and inputValue props, including null and empty string, stay controlled. */
export const Combobox = React.forwardRef<CosmCombobox, ComboboxProps>((props, forwardedRef) => {
  const { value, inputValue, onValueChange, onInputValueChange, ...elementProps } = props;
  const handleValueChange = React.useCallback(
    (event: CustomEvent<ComboboxValueChangeDetail>) => {
      if (onValueChange) flushSync(() => onValueChange(event));
    },
    [onValueChange]
  );
  const handleInputValueChange = React.useCallback(
    (event: CustomEvent<ComboboxInputValueChangeDetail>) => {
      if (onInputValueChange) flushSync(() => onInputValueChange(event));
    },
    [onInputValueChange]
  );
  const setRef = React.useCallback(
    (element: CosmCombobox | null) => {
      if (element) {
        element.valueControlled = value !== undefined;
        element.inputValueControlled = inputValue !== undefined;
      }
      if (typeof forwardedRef === 'function') forwardedRef(element);
      else if (forwardedRef) forwardedRef.current = element;
    },
    [forwardedRef, inputValue, value]
  );
  return React.createElement(ComboboxElement, {
    ...elementProps,
    ...(value !== undefined ? { value } : {}),
    ...(inputValue !== undefined ? { inputValue } : {}),
    onValueChange: handleValueChange,
    onInputValueChange: handleInputValueChange,
    ref: setRef,
  } as ElementProps);
});

Combobox.displayName = 'Combobox';

export type ComboboxProps = Omit<
  ElementProps,
  'children' | 'style' | 'onValueChange' | 'onInputValueChange'
> & {
  label: string;
  items: CosmCombobox['items'];
  placeholder: string;
  noResultsText: string;
  value?: CosmCombobox['value'];
  defaultValue?: CosmCombobox['defaultValue'];
  inputValue?: string;
  defaultInputValue?: string;
  onValueChange?: (event: CustomEvent<ComboboxValueChangeDetail>) => void;
  onInputValueChange?: (event: CustomEvent<ComboboxInputValueChangeDetail>) => void;
};
