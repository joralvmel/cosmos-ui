import {
  type ContractProps,
  type DatePickerChangeDetail,
  datePickerContract,
  formatCalendarDate,
  getCalendarLocaleInfo,
  parseCalendarDate,
  validateCalendarBounds,
} from '@joralvmel/cosmos-core';
import { createTranslator, datePickerMessages } from '@joralvmel/cosmos-i18n';
import { calendarDays } from '@joralvmel/cosmos-icons/calendar-days';
import { type ComponentRef, useId, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  type StyleProp,
  Text,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme/theme-provider.js';
import { Calendar } from './calendar.js';
import { Icon } from './icon.js';
import { Popover, type PopoverHandle } from './popover.js';

type ContractDatePickerProps = ContractProps<typeof datePickerContract, 'native'>;

export interface DatePickerProps extends ContractDatePickerProps {
  /** Receives the selected Gregorian date proposal. Controlled values wait for owner acceptance. */
  onValueChange?: (detail: DatePickerChangeDetail) => void;
  labelStyle?: StyleProp<TextStyle>;
  helperTextStyle?: StyleProp<TextStyle>;
  errorTextStyle?: StyleProp<TextStyle>;
  fieldStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Props handled by the native component; checked against the contract by the drift test. */
export const datePickerPropNames = [
  'label',
  'labelHidden',
  'value',
  'defaultValue',
  'min',
  'max',
  'locale',
  'variant',
  'size',
  'helperText',
  'errorText',
  'invalid',
  'required',
  'disabled',
  'readOnly',
] as const satisfies readonly (keyof ContractDatePickerProps)[];

const minimumTarget = 44;

/**
 * A read-only native date field with an anchored Cosmos calendar.
 * The native trigger and calendar retain touch accessibility and the Popover's Android Back behavior.
 */
export function DatePicker(props: DatePickerProps) {
  const valueIsControlled = Object.hasOwn(props, 'value');
  const {
    label,
    labelHidden = datePickerContract.props.labelHidden.default,
    value,
    defaultValue,
    min,
    max,
    locale,
    variant = datePickerContract.props.variant.default,
    size = datePickerContract.props.size.default,
    helperText,
    errorText,
    invalid = datePickerContract.props.invalid.default,
    required = datePickerContract.props.required.default,
    disabled = datePickerContract.props.disabled.default,
    readOnly = datePickerContract.props.readOnly.default,
    onValueChange,
    labelStyle,
    helperTextStyle,
    errorTextStyle,
    fieldStyle,
    testID,
  } = props;
  const theme = useTheme();
  const descriptionId = useId();
  const popover = useRef<PopoverHandle>(null);
  const [ownedValue, setOwnedValue] = useState<string | undefined>(defaultValue);
  const [calendarRevision, setCalendarRevision] = useState(0);
  const [focused, setFocused] = useState(false);
  const currentValue = valueIsControlled ? value : ownedValue;

  if (typeof label !== 'string' || !label.trim())
    throw new TypeError('DatePicker requires a non-empty label.');
  if (size !== 'sm' && size !== 'md' && size !== 'lg')
    throw new TypeError('DatePicker size must be sm, md or lg.');
  if (variant !== 'outlined' && variant !== 'filled')
    throw new TypeError('DatePicker variant must be outlined or filled.');
  const localeInfo = getCalendarLocaleInfo(locale);
  const language = new Intl.Locale(localeInfo.locale).language;
  const messages =
    language === 'es' ? datePickerMessages.es : language === 'en' ? datePickerMessages.en : {};
  const translator = createTranslator(localeInfo.locale, messages, datePickerMessages.en);
  validateCalendarBounds(min, max);
  if (value !== undefined) parseCalendarDate(value);
  if (defaultValue !== undefined) parseCalendarDate(defaultValue);
  const shownError = errorText?.trim() ? errorText : undefined;
  const isInvalid = invalid || shownError !== undefined;
  const displayedValue = currentValue ? formatCalendarDate(currentValue, localeInfo.locale) : '';
  const actionLabel = translator.t('datePicker.action');
  const description = [
    helperText,
    currentValue ? translator.t('datePicker.selectedDate', { date: displayedValue }) : undefined,
    shownError || (isInvalid ? translator.t('datePicker.invalid') : undefined),
    required ? translator.t('datePicker.required') : undefined,
    readOnly ? translator.t('datePicker.readOnly') : undefined,
  ]
    .filter(Boolean)
    .join('. ');
  const height = Math.max(minimumTarget, theme.control[size]);
  const borderColor = focused
    ? theme.colors.primary
    : isInvalid
      ? theme.colors.danger
      : theme.colors['border-strong'];
  const fieldBackground = variant === 'filled' ? theme.colors['surface-raised'] : theme.colors.bg;
  const webSemantics =
    Platform.OS === 'web'
      ? {
          'aria-required': required || undefined,
          'aria-invalid': isInvalid,
          'aria-readonly': readOnly || undefined,
          'aria-describedby':
            [helperText && `${descriptionId}-help`, shownError && `${descriptionId}-error`]
              .filter(Boolean)
              .join(' ') || undefined,
          'aria-disabled': disabled || undefined,
        }
      : {};

  const selectValue = (detail: DatePickerChangeDetail) => {
    if (disabled || readOnly) return;
    if (!valueIsControlled) setOwnedValue(detail.value);
    else if (value === undefined) setCalendarRevision(revision => revision + 1);
    onValueChange?.(detail);
    popover.current?.requestClose();
  };

  return (
    <View testID={testID} style={{ gap: theme.space.xs }}>
      {!labelHidden && (
        <Text
          accessible={false}
          style={[{ color: theme.colors.fg, fontSize: theme.text.sm }, labelStyle]}
        >
          {label}
          {required ? ' *' : ''}
        </Text>
      )}
      <Popover
        ref={popover}
        testID={testID ? `${testID}-trigger` : undefined}
        panelTestID={testID ? `${testID}-popup` : undefined}
        side="bottom"
        align="start"
        arrow={false}
        trigger={({ ref, onPress, accessibilityState }) => (
          <Pressable
            ref={ref as React.Ref<ComponentRef<typeof Pressable>>}
            testID={testID ? `${testID}-trigger` : undefined}
            accessibilityRole="button"
            accessibilityLabel={`${label}, ${actionLabel}`}
            accessibilityHint={description || undefined}
            accessibilityState={{ ...accessibilityState, disabled }}
            {...webSemantics}
            disabled={disabled}
            onPress={onPress}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            hitSlop={Math.max(0, (minimumTarget - height) / 2)}
            style={[
              {
                minHeight: height,
                minWidth: minimumTarget,
                flexDirection: 'row',
                direction: localeInfo.direction,
                alignItems: 'center',
                gap: theme.space.sm,
                paddingHorizontal: theme.space.sm,
                borderWidth: 1,
                borderColor,
                borderRadius: theme.radius.md,
                backgroundColor: fieldBackground,
                opacity: disabled ? 0.5 : 1,
                ...(Platform.OS === 'web'
                  ? {
                      outlineWidth: focused ? 2 : 0,
                      outlineOffset: -2,
                      outlineStyle: 'solid',
                      outlineColor: theme.colors.primary,
                    }
                  : {}),
              },
              fieldStyle,
            ]}
          >
            <Text
              accessible={false}
              numberOfLines={1}
              style={{
                color: displayedValue ? theme.colors.fg : theme.colors['fg-muted'],
                flex: 1,
                fontSize: theme.text.md,
              }}
            >
              {displayedValue || actionLabel}
            </Text>
            <View accessible={false} aria-hidden>
              <Icon
                icon={calendarDays}
                color={disabled ? theme.colors['fg-muted'] : theme.colors.fg}
              />
            </View>
          </Pressable>
        )}
      >
        <Calendar
          key={calendarRevision}
          value={currentValue}
          min={min}
          max={max}
          locale={localeInfo.locale}
          disabled={disabled || readOnly}
          onValueChange={selectValue}
          testID={testID ? `${testID}-calendar` : undefined}
        />
      </Popover>
      {helperText && (
        <Text
          nativeID={`${descriptionId}-help`}
          style={[{ color: theme.colors['fg-muted'], fontSize: theme.text.sm }, helperTextStyle]}
        >
          {helperText}
        </Text>
      )}
      {shownError && (
        <Text
          nativeID={`${descriptionId}-error`}
          accessibilityLiveRegion="polite"
          style={[{ color: theme.colors.danger, fontSize: theme.text.sm }, errorTextStyle]}
        >
          {shownError}
        </Text>
      )}
    </View>
  );
}
