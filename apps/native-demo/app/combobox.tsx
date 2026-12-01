import { Combobox, useTheme } from '@joralvmel/cosmos-native';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text } from 'react-native';

const items = [
  { value: 'apple', label: 'Apple' },
  { value: 'cherry', label: 'Cherry' },
  { value: 'lime', label: 'Lime', disabled: true },
];

export default function ComboboxScreen() {
  const theme = useTheme();
  const [value, setValue] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const common = { items, placeholder: 'Search fruit', noResultsText: 'No fruits found.' };
  return (
    <ScrollView contentContainerStyle={{ padding: theme.space.lg, gap: theme.space.lg }}>
      <Stack.Screen options={{ title: 'Combobox' }} />
      <Combobox
        {...common}
        label="Favorite fruit (required)"
        required
        helperText="Type a prefix and tap an available fruit; Lime is unavailable."
        value={value}
        inputValue={query}
        onValueChange={detail => setValue(detail.value)}
        onInputValueChange={detail => setQuery(detail.inputValue)}
      />
      <Text style={{ color: theme.colors.fg, fontSize: theme.text.md }}>
        Selected: {value ?? 'none'}; query: {query || '(empty)'}
      </Text>
      <Combobox
        {...common}
        label="Seasonal fruit"
        defaultValue="cherry"
        defaultInputValue=""
        variant="filled"
        size="sm"
        helperText="Try a query with no matches."
      />
      <Combobox {...common} label="Unavailable fruit" size="lg" disabled />
      <Combobox
        {...common}
        label="Validated fruit"
        invalid
        errorText="Choose a fruit before continuing."
      />
    </ScrollView>
  );
}
