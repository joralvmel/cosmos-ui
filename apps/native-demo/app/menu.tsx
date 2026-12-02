import { Menu, useTheme } from '@joralvmel/cosmos-native';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

const items = [
  { type: 'action', id: 'profile', label: 'Profile' },
  {
    type: 'link',
    id: 'guide',
    label: 'Open guide',
    href: 'https://example.com/guide',
  },
  { type: 'separator', id: 'account-separator' },
  { type: 'action', id: 'sign-out', label: 'Sign out', disabled: true },
] as const;

export default function MenuScreen() {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [size, setSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [lastAction, setLastAction] = useState('Choose an item.');
  const label = { color: theme.colors.fg, fontSize: theme.text.md };
  const controlStyle = {
    minHeight: 44,
    paddingHorizontal: theme.space.md,
    justifyContent: 'center' as const,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors['surface-raised'],
  };
  return (
    <ScrollView contentContainerStyle={{ padding: theme.space.lg, gap: theme.space.lg }}>
      <Stack.Screen options={{ title: 'Menu' }} />
      <Text style={label}>Actions and links use the same anchored menu surface.</Text>
      <Menu
        items={empty ? [] : items}
        open={open}
        size={size}
        onOpenChange={({ open: nextOpen }) => setOpen(nextOpen)}
        onItemActivate={({ id, destination }) =>
          setLastAction(destination ? `${id}: ${destination}` : `Selected ${id}.`)
        }
        trigger={({ onPress, ref, style, accessibilityState, nativeID, id }) => (
          <Pressable
            ref={ref}
            nativeID={nativeID}
            id={id}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel="Account actions"
            accessibilityState={accessibilityState}
            style={[style, controlStyle]}
          >
            <Text style={label}>Account actions</Text>
          </Pressable>
        )}
      />
      <Text accessibilityLiveRegion="polite" style={label}>
        {lastAction}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space.sm }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setEmpty(value => !value)}
          style={controlStyle}
        >
          <Text style={label}>{empty ? 'Show items' : 'Show empty menu'}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => setSize(value => (value === 'sm' ? 'md' : value === 'md' ? 'lg' : 'sm'))}
          style={controlStyle}
        >
          <Text style={label}>Size: {size}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
