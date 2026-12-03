import type { DatePickerChangeDetail } from '@joralvmel/cosmos-core';
import { CosmDatePicker } from '@joralvmel/cosmos-elements/date-picker';
import { createComponent, type EventName } from '@lit/react';
import * as React from 'react';
import { flushSync } from 'react-dom';

/** React event props of `DatePicker`, mapped to the original DOM `CustomEvent`. */
export const datePickerEvents = {
  onChange: 'cosm-change' as EventName<CustomEvent<DatePickerChangeDetail>>,
};

const DatePickerElement = createComponent({
  tagName: 'cosm-date-picker',
  elementClass: CosmDatePicker,
  react: React,
  events: datePickerEvents,
  displayName: 'DatePickerElement',
});

type ElementProps = React.ComponentProps<typeof DatePickerElement>;

/** React wrapper; a supplied `value` prop marks selection as controlled. */
export const DatePicker = React.forwardRef<CosmDatePicker, DatePickerProps>(
  (props, forwardedRef) => {
    const { value, onChange, ...elementProps } = props;
    const valueIsBound = Object.hasOwn(props, 'value');
    const elementRef = React.useRef<CosmDatePicker | null>(null);
    const handleChange = React.useCallback(
      (event: CustomEvent<DatePickerChangeDetail>) => {
        if (onChange) flushSync(() => onChange(event));
      },
      [onChange]
    );
    const setRef = React.useCallback(
      (element: CosmDatePicker | null) => {
        elementRef.current = element;
        if (typeof forwardedRef === 'function') forwardedRef(element);
        else if (forwardedRef) forwardedRef.current = element;
      },
      [forwardedRef]
    );
    React.useLayoutEffect(() => {
      if (elementRef.current) elementRef.current.valueControlled = valueIsBound;
    });

    return React.createElement(DatePickerElement, {
      ...elementProps,
      ...(valueIsBound ? { value } : {}),
      onChange: handleChange,
      ref: setRef,
    } as ElementProps);
  }
);

DatePicker.displayName = 'DatePicker';

export type DatePickerProps = Omit<ElementProps, 'onChange'> & {
  value?: string;
  onChange?: (event: CustomEvent<DatePickerChangeDetail>) => void;
};
