import {
  type ContractProps,
  type DatePickerChangeDetail,
  datePickerContract,
  formatDatePickerValue,
  getCalendarLocaleInfo,
  isCalendarDateSelectable,
  parseCalendarDate,
  parseDatePickerInput,
  validateCalendarBounds,
} from '@joralvmel/cosmos-core';
import { createTranslator, datePickerMessages } from '@joralvmel/cosmos-i18n';
import { calendarDays } from '@joralvmel/cosmos-icons/calendar-days';
import { type ComponentRef, useEffect, useId, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  type StyleProp,
  Text,
  TextInput,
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
  /** Receives a valid date proposal or undefined when clearing; controlled values await acceptance. */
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
  'dateFormat',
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
 * An editable native date field with an anchored Cosmos calendar.
 * Typed values commit on blur or submit; calendar selection commits immediately.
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
    dateFormat = datePickerContract.props.dateFormat.default,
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
  const [draft, setDraft] = useState<string>();
  const [requiredAttempted, setRequiredAttempted] = useState(false);
  const [focused, setFocused] = useState(false);
  const currentValue = valueIsControlled ? value : ownedValue;
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const previousOwnership = useRef({ value, valueIsControlled });

  if (typeof label !== 'string' || !label.trim())
    throw new TypeError('DatePicker requires a non-empty label.');
  if (size !== 'sm' && size !== 'md' && size !== 'lg')
    throw new TypeError('DatePicker size must be sm, md or lg.');
  if (variant !== 'outlined' && variant !== 'filled')
    throw new TypeError('DatePicker variant must be outlined or filled.');
  if (
    dateFormat !== 'locale' &&
    dateFormat !== 'dd-MM-yyyy' &&
    dateFormat !== 'MM-dd-yyyy' &&
    dateFormat !== 'yyyy-MM-dd'
  )
    throw new TypeError(
      'DatePicker dateFormat must be locale, dd-MM-yyyy, MM-dd-yyyy or yyyy-MM-dd.'
    );
  const localeInfo = getCalendarLocaleInfo(locale);
  const language = new Intl.Locale(localeInfo.locale).language;
  const messages =
    language === 'es' ? datePickerMessages.es : language === 'en' ? datePickerMessages.en : {};
  const translator = createTranslator(localeInfo.locale, messages, datePickerMessages.en);
  validateCalendarBounds(min, max);
  if (value !== undefined) parseCalendarDate(value);
  if (defaultValue !== undefined) parseCalendarDate(defaultValue);
  const shownError = errorText?.trim() ? errorText : undefined;
  const parsedDraft =
    draft === undefined ? undefined : parseDatePickerInput(draft, dateFormat, localeInfo.locale);
  const draftInvalid =
    parsedDraft?.status === 'invalid' ||
    (parsedDraft?.status === 'valid' && !isCalendarDateSelectable(parsedDraft.value, min, max));
  const typedError = draftInvalid ? translator.t('datePicker.invalidDate') : undefined;
  const requiredError =
    requiredAttempted && required && !currentValue
      ? translator.t('datePicker.required')
      : undefined;
  const fieldError = shownError ?? typedError ?? requiredError;
  const isInvalid = invalid || fieldError !== undefined;
  const displayedValue =
    draft ??
    (currentValue ? formatDatePickerValue(currentValue, dateFormat, localeInfo.locale) : '');
  const selectedDisplay = currentValue
    ? formatDatePickerValue(currentValue, dateFormat, localeInfo.locale)
    : '';
  const actionLabel = translator.t('datePicker.action');
  const description = [
    helperText,
    currentValue ? translator.t('datePicker.selectedDate', { date: selectedDisplay }) : undefined,
    fieldError || (isInvalid ? translator.t('datePicker.invalid') : undefined),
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
            [helperText && `${descriptionId}-help`, fieldError && `${descriptionId}-error`]
              .filter(Boolean)
              .join(' ') || undefined,
          'aria-disabled': disabled || undefined,
        }
      : {};

  const selectValue = (detail: DatePickerChangeDetail) => {
    if (disabled || readOnly) return;
    setDraft(undefined);
    setRequiredAttempted(false);
    if (detail.value === currentValue) {
      popover.current?.requestClose();
      return;
    }
    if (!valueIsControlled) setOwnedValue(detail.value);
    else if (value === undefined) setCalendarRevision(revision => revision + 1);
    onValueChange?.(detail);
    popover.current?.requestClose();
  };
  const handleTextChange = (next: string) => {
    if (disabled || readOnly) return;
    setDraft(next);
    setRequiredAttempted(false);
  };
  const commitDraft = () => {
    if (draft === undefined || disabled || readOnly) return;
    const parsed = parseDatePickerInput(draft, dateFormat, localeInfo.locale);
    if (
      parsed.status === 'invalid' ||
      (parsed.status === 'valid' && !isCalendarDateSelectable(parsed.value, min, max))
    ) {
      return;
    }
    const nextValue = parsed.status === 'valid' ? parsed.value : undefined;
    setRequiredAttempted(parsed.status === 'empty');
    if (nextValue === currentValue) {
      setDraft(undefined);
      return;
    }
    if (!valueIsControlled) setOwnedValue(nextValue);
    onValueChange?.({ value: nextValue });
    if (!valueIsControlled) setDraft(undefined);
  };

  useEffect(() => {
    if (
      previousOwnership.current.value !== value ||
      previousOwnership.current.valueIsControlled !== valueIsControlled
    ) {
      setDraft(undefined);
      setRequiredAttempted(false);
    }
    previousOwnership.current = { value, valueIsControlled };
  }, [valueIsControlled, value]);
  useEffect(() => {
    if (disabled) popover.current?.requestClose();
  }, [disabled]);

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
          <View
            testID={testID ? `${testID}-field` : undefined}
            style={[
              {
                minHeight: height,
                minWidth: minimumTarget,
                flexDirection: 'row',
                direction: localeInfo.direction,
                alignItems: 'center',
                gap: theme.space.xs,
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
            <TextInput
              ref={inputRef}
              testID={testID ? `${testID}-input` : undefined}
              accessibilityLabel={label}
              accessibilityHint={description || undefined}
              accessibilityState={{ disabled }}
              {...webSemantics}
              value={displayedValue}
              editable={!disabled && !readOnly}
              placeholder={actionLabel}
              placeholderTextColor={theme.colors['fg-muted']}
              keyboardType="default"
              returnKeyType="done"
              onChangeText={handleTextChange}
              onSubmitEditing={commitDraft}
              onFocus={() => setFocused(true)}
              onBlur={() => {
                setFocused(false);
                commitDraft();
              }}
              style={{
                flex: 1,
                minWidth: 0,
                minHeight: height,
                color: displayedValue ? theme.colors.fg : theme.colors['fg-muted'],
                fontSize: theme.text.md,
                paddingVertical: theme.space.sm,
                ...(Platform.OS === 'web'
                  ? { outlineWidth: 0, outlineStyle: 'solid' as const }
                  : {}),
              }}
            />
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
              style={{
                minHeight: minimumTarget,
                minWidth: minimumTarget,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: theme.radius.sm,
              }}
            >
              <View accessible={false} aria-hidden>
                <Icon
                  icon={calendarDays}
                  color={disabled ? theme.colors['fg-muted'] : theme.colors.fg}
                />
              </View>
            </Pressable>
          </View>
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
      {fieldError && (
        <Text
          nativeID={`${descriptionId}-error`}
          accessibilityLiveRegion="polite"
          style={[{ color: theme.colors.danger, fontSize: theme.text.sm }, errorTextStyle]}
        >
          {fieldError}
        </Text>
      )}
    </View>
  );
}
