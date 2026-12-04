import {
  type ComboboxInputValueChangeDetail,
  type ComboboxItems,
  type ComboboxValue,
  type ComboboxValueChangeDetail,
  type ContractProps,
  comboboxContract,
  getComboboxMatches,
  validateComboboxInputValue,
  validateComboboxValue,
} from '@joralvmel/cosmos-core';
import {
  type ComponentRef,
  type Ref,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform, Text, TextInput, View } from 'react-native';
import { PopoverDistanceContext } from '../internal/popover-distance.js';
import { useTheme } from '../theme/theme-provider.js';
import { Listbox } from './listbox.js';
import { Popover, type PopoverHandle } from './popover.js';

type ContractComboboxProps = ContractProps<
  typeof comboboxContract,
  'native',
  { ComboboxItems: ComboboxItems; ComboboxValue: ComboboxValue }
>;

export interface ComboboxProps extends ContractComboboxProps {
  onValueChange?: (detail: ComboboxValueChangeDetail) => void;
  onInputValueChange?: (detail: ComboboxInputValueChangeDetail) => void;
  testID?: string;
}

/** Props handled by the native component; checked against the contract by the drift test. */
export const comboboxPropNames = [
  'label',
  'items',
  'value',
  'defaultValue',
  'inputValue',
  'defaultInputValue',
  'placeholder',
  'noResultsText',
  'variant',
  'size',
  'disabled',
  'required',
  'invalid',
  'helperText',
  'errorText',
] as const satisfies readonly (keyof ContractComboboxProps)[];

const EMPTY_SELECTION: readonly string[] = [];
const MIN_TOUCH_TARGET = 44;

interface WebKeyEvent {
  key: string;
  shiftKey?: boolean;
  preventDefault(): void;
}

interface WebFocusTarget {
  focus(): void;
  getAttribute(name: string): string | null;
}

interface WebPopupTarget extends WebFocusTarget {
  contains(target: unknown): boolean;
  querySelectorAll(selector: string): Iterable<WebFocusTarget>;
}

interface WebDocument {
  activeElement: unknown;
  addEventListener(
    type: 'keydown',
    listener: (event: WebKeyEvent) => void,
    capture?: boolean
  ): void;
  querySelectorAll(selector: string): Iterable<WebPopupTarget>;
  removeEventListener(
    type: 'keydown',
    listener: (event: WebKeyEvent) => void,
    capture?: boolean
  ): void;
}

function webRelatedTarget(event: unknown): unknown {
  if (typeof event !== 'object' || event === null) return undefined;
  if ('relatedTarget' in event) return event.relatedTarget;
  if (
    'nativeEvent' in event &&
    typeof event.nativeEvent === 'object' &&
    event.nativeEvent !== null &&
    'relatedTarget' in event.nativeEvent
  ) {
    return event.nativeEvent.relatedTarget;
  }
  return undefined;
}

/**
 * Editable, single-selection suggestions. Native required and invalid state should also be
 * described in the consumer-localized label, helper text or error text, as native accessibility
 * does not provide equivalent required/invalid states.
 */
export function Combobox({
  label,
  items,
  value,
  defaultValue = null,
  inputValue,
  defaultInputValue,
  placeholder,
  noResultsText,
  variant = comboboxContract.props.variant.default,
  size = comboboxContract.props.size.default,
  disabled = comboboxContract.props.disabled.default,
  required = comboboxContract.props.required.default,
  invalid = comboboxContract.props.invalid.default,
  helperText,
  errorText,
  onValueChange,
  onInputValueChange,
  testID,
}: ComboboxProps) {
  const theme = useTheme();
  const descriptionId = useId();
  const popover = useRef<PopoverHandle>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const suppressFocusOpen = useRef(false);
  const [ownedValue, setOwnedValue] = useState<ComboboxValue>(defaultValue);
  const currentValue = value === undefined ? ownedValue : value;
  const selectedValues = useMemo(
    () => (currentValue === null ? EMPTY_SELECTION : [currentValue]),
    [currentValue]
  );
  const selectedLabel = items.find(option => option.value === currentValue)?.label ?? '';
  const [ownedInput, setOwnedInput] = useState(() => defaultInputValue ?? selectedLabel);
  const currentInput = inputValue === undefined ? ownedInput : inputValue;
  const previousSelection = useRef({ value: currentValue, label: selectedLabel });
  const previousInputValueControlled = useRef(inputValue !== undefined);
  const [expanded, setExpanded] = useState(false);
  const shownError = errorText?.trim() ? errorText : undefined;
  const description = [helperText, shownError].filter(Boolean).join('. ');
  const currentInvalid = invalid || Boolean(shownError);
  const popupTestID = `${testID ?? `combobox-${descriptionId}`}-popup`;

  if (!label?.trim() || !placeholder?.trim() || !noResultsText?.trim()) {
    throw new TypeError('Combobox requires a non-empty label, placeholder and noResultsText.');
  }
  if (!['outlined', 'filled'].includes(variant)) {
    throw new TypeError('Combobox variant must be outlined or filled.');
  }
  if (!['sm', 'md', 'lg'].includes(size))
    throw new TypeError('Combobox size must be sm, md, or lg.');
  validateComboboxValue(currentValue, items, 'value');
  validateComboboxValue(defaultValue, items, 'defaultValue');
  validateComboboxInputValue(currentInput, 'inputValue');
  if (defaultInputValue !== undefined)
    validateComboboxInputValue(defaultInputValue, 'defaultInputValue');
  const matches = getComboboxMatches(items, currentInput);

  useEffect(() => {
    const selectionChanged =
      previousSelection.current.value !== currentValue ||
      previousSelection.current.label !== selectedLabel;
    const inputBecameUncontrolled =
      previousInputValueControlled.current && inputValue === undefined;
    previousSelection.current = { value: currentValue, label: selectedLabel };
    previousInputValueControlled.current = inputValue !== undefined;
    if (inputValue === undefined && (selectionChanged || inputBecameUncontrolled)) {
      setOwnedInput(selectedLabel);
    }
  }, [currentValue, inputValue, selectedLabel]);

  const changeInput = useCallback(
    (next: string) => {
      if (disabled || next === currentInput) return;
      if (inputValue === undefined) setOwnedInput(next);
      onInputValueChange?.({ inputValue: next });
    },
    [currentInput, disabled, inputValue, onInputValueChange]
  );

  const getWebPopup = useCallback(() => {
    if (Platform.OS !== 'web') return undefined;
    const document = (globalThis as { document?: WebDocument }).document;
    const popup = [...(document?.querySelectorAll('[role="listbox"]') ?? [])].find(
      element => element.getAttribute('aria-label') === label
    );
    return document && popup ? { document, popup } : undefined;
  }, [label]);

  const focusInput = () => {
    if (Platform.OS !== 'web') return;
    const focus = () => {
      const document = (globalThis as { document?: WebDocument }).document;
      if (inputRef.current && document?.activeElement !== inputRef.current) {
        suppressFocusOpen.current = true;
        inputRef.current.focus();
      }
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(focus);
    else focus();
  };

  const focusWebOption = (direction: 'first' | 'last', attempts = 2) => {
    const target = getWebPopup();
    if (!target) {
      if (attempts > 0 && typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => focusWebOption(direction, attempts - 1));
      }
      return;
    }
    const options = [...target.popup.querySelectorAll('[role="option"]')].filter(
      option => option.getAttribute('aria-disabled') !== 'true'
    );
    const option = direction === 'first' ? options[0] : options.at(-1);
    if (option) option.focus();
  };

  const selectOption = (next: string) => {
    const option = items.find(item => item.value === next);
    if (disabled || !option || option.disabled) return;
    if (next !== currentValue) {
      if (value === undefined) setOwnedValue(next);
      onValueChange?.({ value: next });
    }
    changeInput(option.label);
    popover.current?.requestClose();
  };

  useEffect(() => {
    if (disabled) setExpanded(false);
  }, [disabled]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !expanded || disabled) return;
    const document = (globalThis as { document?: WebDocument }).document;
    if (!document) return;
    const closeOnTab = (event: WebKeyEvent) => {
      if (event.key !== 'Tab') return;
      const target = getWebPopup();
      if (target?.popup.contains(target.document.activeElement)) {
        const focusable = [
          ...document.querySelectorAll(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          ),
        ].filter(element => !target.popup.contains(element));
        const inputIndex = focusable.findIndex(
          element => element.getAttribute('id') === descriptionId
        );
        const next = focusable[inputIndex + (event.shiftKey ? -1 : 1)];
        if (next) {
          event.preventDefault();
          next.focus();
        }
      }
      changeInput(selectedLabel);
      setExpanded(false);
    };
    document.addEventListener('keydown', closeOnTab, true);
    return () => document.removeEventListener('keydown', closeOnTab, true);
  }, [changeInput, descriptionId, disabled, expanded, getWebPopup, selectedLabel]);

  const webSemantics =
    Platform.OS === 'web'
      ? {
          'aria-required': required || undefined,
          'aria-invalid': currentInvalid,
          'aria-describedby':
            [helperText && `${descriptionId}-help`, shownError && `${descriptionId}-error`]
              .filter(Boolean)
              .join(' ') || undefined,
          disabled,
        }
      : {};

  return (
    <View testID={testID} style={{ gap: theme.space.xs }}>
      <Text accessible={false} style={{ color: theme.colors.fg, fontSize: theme.text.sm }}>
        {label}
      </Text>
      <PopoverDistanceContext.Provider value={theme.space.xs}>
        <Popover
          ref={popover}
          open={expanded && !disabled}
          align="start"
          onOpenChange={detail => {
            if (!detail.open) {
              if (detail.reason !== 'outside') focusInput();
              setExpanded(false);
              if (detail.reason !== 'action') {
                changeInput(items.find(option => option.value === currentValue)?.label ?? '');
              }
            }
          }}
          panelTestID={popupTestID}
          panelStyle={{
            padding: 0,
            minWidth: 240,
            borderColor: theme.colors['border-strong'],
            borderRadius: theme.radius.md,
            backgroundColor: theme.colors.bg,
          }}
          trigger={({ ref }) => (
            <View ref={ref as Ref<ComponentRef<typeof View>>} style={{ width: '100%' }}>
              <TextInput
                ref={inputRef}
                nativeID={descriptionId}
                testID={testID ? `${testID}-input` : undefined}
                accessibilityRole="combobox"
                accessibilityLabel={label}
                accessibilityHint={description || undefined}
                accessibilityState={{ disabled, expanded: expanded && !disabled }}
                {...webSemantics}
                value={currentInput}
                placeholder={placeholder}
                placeholderTextColor={theme.colors['fg-muted']}
                editable={!disabled}
                onFocus={() => {
                  if (suppressFocusOpen.current) {
                    suppressFocusOpen.current = false;
                    return;
                  }
                  if (!disabled) setExpanded(true);
                }}
                onBlur={event => {
                  const target = getWebPopup();
                  if (
                    Platform.OS !== 'web' ||
                    target?.popup.contains(webRelatedTarget(event)) ||
                    target?.popup.contains(target.document.activeElement)
                  )
                    return;
                  changeInput(selectedLabel);
                  setExpanded(false);
                }}
                onPressIn={() => {
                  if (!disabled) setExpanded(true);
                }}
                onKeyPress={event => {
                  if (Platform.OS !== 'web' || disabled) return;
                  const key = event.nativeEvent.key;
                  if (key === 'ArrowDown' || key === 'ArrowUp') {
                    event.preventDefault();
                    setExpanded(true);
                    focusWebOption(key === 'ArrowDown' ? 'first' : 'last');
                  } else if (key === 'Escape' && (expanded || currentInput !== selectedLabel)) {
                    event.preventDefault();
                    changeInput(selectedLabel);
                    setExpanded(false);
                  }
                }}
                onChangeText={next => {
                  if (disabled) return;
                  changeInput(next);
                  setExpanded(true);
                }}
                style={{
                  minHeight: Math.max(MIN_TOUCH_TARGET, theme.control[size]),
                  minWidth: 240,
                  paddingHorizontal: theme.space.md,
                  paddingVertical: theme.space.xs,
                  color: theme.colors.fg,
                  fontSize: theme.text[size],
                  borderWidth: 1,
                  borderColor: expanded
                    ? theme.colors['focus-ring']
                    : currentInvalid
                      ? theme.colors.danger
                      : theme.colors['border-strong'],
                  borderRadius: theme.radius.md,
                  backgroundColor: expanded
                    ? theme.colors['primary-subtle']
                    : variant === 'filled'
                      ? theme.colors['surface-raised']
                      : theme.colors.bg,
                  opacity: disabled ? 0.58 : 1,
                }}
              />
            </View>
          )}
        >
          {matches.length ? (
            // Multiple mode reports activation of an already-selected row. Combobox ignores
            // the proposed array and always commits one value.
            <Listbox
              label={label}
              labelHidden
              items={matches}
              selectedValues={selectedValues}
              selectionMode="multiple"
              size={size}
              variant="plain"
              onSelectionChange={({ value: next }) => selectOption(next)}
              testID={testID ? `${testID}-listbox` : undefined}
              appearance={{ background: theme.colors.bg, maxHeight: 320 }}
            />
          ) : (
            <Text
              accessibilityLiveRegion="polite"
              style={{
                color: theme.colors['fg-muted'],
                padding: theme.space.md,
                fontSize: theme.text[size],
              }}
            >
              {noResultsText}
            </Text>
          )}
        </Popover>
      </PopoverDistanceContext.Provider>
      {helperText ? (
        <Text
          nativeID={`${descriptionId}-help`}
          style={{ color: theme.colors['fg-muted'], fontSize: theme.text.sm }}
        >
          {helperText}
        </Text>
      ) : null}
      {shownError ? (
        <Text
          nativeID={`${descriptionId}-error`}
          accessibilityLiveRegion="polite"
          style={{ color: theme.colors.danger, fontSize: theme.text.sm }}
        >
          {shownError}
        </Text>
      ) : null}
    </View>
  );
}
