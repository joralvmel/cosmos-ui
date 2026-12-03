import { Button, DatePicker, useTheme } from '@joralvmel/cosmos-native';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

type PickerLocale = 'en-US' | 'es-ES';
type PickerDateFormat = 'locale' | 'dd-MM-yyyy' | 'MM-dd-yyyy' | 'yyyy-MM-dd';
type PickerSize = 'sm' | 'md' | 'lg';
type PickerVariant = 'outlined' | 'filled';

export default function DatePickerScreen() {
  const theme = useTheme();
  const [selectedDate, setSelectedDate] = useState<string | undefined>('2024-05-15');
  const [locale, setLocale] = useState<PickerLocale>('en-US');
  const [dateFormat, setDateFormat] = useState<PickerDateFormat>('locale');
  const [bounded, setBounded] = useState(false);
  const [variant, setVariant] = useState<PickerVariant>('outlined');
  const [size, setSize] = useState<PickerSize>('md');
  const [disabled, setDisabled] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const min = bounded ? '2024-05-10' : undefined;
  const max = bounded ? '2024-05-20' : undefined;
  const section = {
    color: theme.colors.fg,
    fontSize: theme.text.lg,
    fontWeight: theme.weight.semibold,
  } as const;
  const body = { color: theme.colors.fg, fontSize: theme.text.md } as const;
  const row = { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space.sm } as const;
  const controlLabel = (label: string) => <Text style={body}>{label}</Text>;

  return (
    <ScrollView contentContainerStyle={{ padding: theme.space.lg, gap: theme.space.lg }}>
      <Stack.Screen options={{ title: 'Date Picker' }} />
      <View style={{ gap: theme.space.xs }}>
        <Text style={section}>Controlled selection</Text>
        <Text style={body}>Selected date: {selectedDate}</Text>
        <DatePicker
          label="Appointment date"
          value={selectedDate}
          min={min}
          max={max}
          locale={locale}
          dateFormat={dateFormat}
          variant={variant}
          size={size}
          disabled={disabled}
          readOnly={readOnly}
          helperText="Choose one Gregorian date."
          onValueChange={({ value }) => setSelectedDate(value)}
          testID="date-picker-controlled"
        />
      </View>

      <View style={{ gap: theme.space.xs }}>
        <Text style={section}>Autonomous default value</Text>
        <DatePicker
          label="Follow-up date"
          defaultValue="2024-05-18"
          min={min}
          max={max}
          locale={locale}
          dateFormat={dateFormat}
          variant={variant}
          size={size}
          disabled={disabled}
          readOnly={readOnly}
          helperText="This field owns its selection."
          testID="date-picker-default"
        />
      </View>

      <View style={{ gap: theme.space.sm }}>
        <Text style={section}>Locale</Text>
        <View style={row}>
          <Button
            variant={locale === 'en-US' ? 'solid' : 'outline'}
            onPress={() => setLocale('en-US')}
          >
            {controlLabel('English')}
          </Button>
          <Button
            variant={locale === 'es-ES' ? 'solid' : 'outline'}
            onPress={() => setLocale('es-ES')}
          >
            {controlLabel('Español')}
          </Button>
        </View>
      </View>

      <View style={{ gap: theme.space.sm }}>
        <Text style={section}>Typed date format</Text>
        <View style={row}>
          {(['locale', 'dd-MM-yyyy', 'MM-dd-yyyy', 'yyyy-MM-dd'] as const).map(option => (
            <Button
              key={option}
              variant={dateFormat === option ? 'solid' : 'outline'}
              onPress={() => setDateFormat(option)}
            >
              {controlLabel(option)}
            </Button>
          ))}
        </View>
        <Text style={body}>Type a date and press Done or leave the field to commit it.</Text>
      </View>

      <View style={{ gap: theme.space.sm }}>
        <Text style={section}>Field appearance</Text>
        <View style={row}>
          <Button
            variant={variant === 'outlined' ? 'solid' : 'outline'}
            onPress={() => setVariant('outlined')}
          >
            {controlLabel('Outlined')}
          </Button>
          <Button
            variant={variant === 'filled' ? 'solid' : 'outline'}
            onPress={() => setVariant('filled')}
          >
            {controlLabel('Filled')}
          </Button>
          {(['sm', 'md', 'lg'] as const).map(option => (
            <Button
              key={option}
              variant={size === option ? 'solid' : 'outline'}
              onPress={() => setSize(option)}
            >
              {controlLabel(option.toUpperCase())}
            </Button>
          ))}
        </View>
      </View>

      <View style={row}>
        <Button
          variant={bounded ? 'solid' : 'outline'}
          onPress={() => setBounded(current => !current)}
        >
          {controlLabel(bounded ? 'Remove date bounds' : 'Limit to May 10–20, 2024')}
        </Button>
        <Button
          variant={disabled ? 'solid' : 'outline'}
          onPress={() => setDisabled(current => !current)}
        >
          {controlLabel(disabled ? 'Enable fields' : 'Disable fields')}
        </Button>
        <Button
          variant={readOnly ? 'solid' : 'outline'}
          onPress={() => setReadOnly(current => !current)}
        >
          {controlLabel(readOnly ? 'Allow date selection' : 'Read-only calendar')}
        </Button>
      </View>
    </ScrollView>
  );
}
