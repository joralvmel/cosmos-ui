import {
  type ContractProps,
  findMenuMatch,
  getMenuInitialActive,
  type MenuItem,
  type MenuItemActivateDetail,
  type MenuOpenChangeDetail,
  type MenuReferences,
  menuContract,
  moveMenuActive,
  validateMenuItems,
} from '@joralvmel/cosmos-core';
import type { IconDefinition } from '@joralvmel/cosmos-icons';
import {
  type ComponentRef,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AccessibilityInfo,
  BackHandler,
  findNodeHandle,
  Platform,
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme/theme-provider.js';
import { Icon } from './icon.js';
import { Popover, type PopoverTriggerProps } from './popover.js';

type ContractMenuProps = ContractProps<
  typeof menuContract,
  'native',
  MenuReferences<IconDefinition>
>;

/** Props passed to a native consumer trigger render function. */
export interface MenuTriggerProps extends PopoverTriggerProps {
  style?: StyleProp<ViewStyle>;
  /** Component-owned stable ID used to associate the menu with its accessible trigger. */
  nativeID: string;
  id?: string;
}

export interface MenuProps extends ContractMenuProps {
  /** Render the consumer-owned accessible button with the supplied press and expanded state. */
  trigger: (props: MenuTriggerProps) => ReactNode;
  /** Receives the visibility proposal; native link activation returns a destination for app navigation. */
  onOpenChange?: (detail: MenuOpenChangeDetail) => void;
  /** Receives an enabled action or link activation. */
  onItemActivate?: (detail: MenuItemActivateDetail) => void;
  /** Style the trigger, single menu surface, rows, decorative icons or separators. */
  triggerStyle?: StyleProp<ViewStyle>;
  surfaceStyle?: StyleProp<ViewStyle>;
  itemStyle?: StyleProp<ViewStyle>;
  iconStyle?: StyleProp<ViewStyle>;
  separatorStyle?: StyleProp<ViewStyle>;
}

/** Props handled by the native component; checked against the contract by the drift test. */
export const menuPropNames = [
  'items',
  'open',
  'defaultOpen',
  'size',
] as const satisfies readonly (keyof ContractMenuProps)[];

interface WebFocusable {
  focus(): void;
  contains(target: unknown): boolean;
}

interface WebKeyEvent {
  key: string;
  target: unknown;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  isComposing?: boolean;
  preventDefault(): void;
  stopPropagation?(): void;
}

interface WebDocument {
  getElementById(id: string): WebFocusable | null;
}

interface WebKeyTarget {
  addEventListener(
    type: 'keydown',
    listener: (event: WebKeyEvent) => void,
    capture?: boolean
  ): void;
  removeEventListener(
    type: 'keydown',
    listener: (event: WebKeyEvent) => void,
    capture?: boolean
  ): void;
}

function webFocusable(reference: unknown): WebFocusable | undefined {
  const node = reference as { focus?: () => void; contains?: (target: unknown) => boolean } | null;
  if (typeof node?.focus !== 'function') return;
  return {
    focus: () => node.focus?.(),
    contains: target => node.contains?.(target) ?? false,
  };
}

function isMenuItem<Icon>(
  item: MenuItem<Icon>
): item is Exclude<MenuItem<Icon>, { type: 'separator' }> {
  return item.type !== 'separator';
}

const rowPadding = {
  sm: 8,
  md: 12,
  lg: 16,
} as const;

/** Native menu with the shared anchored Popover surface and a platform-specific navigation event. */
export function Menu({
  items,
  open,
  defaultOpen = menuContract.props.defaultOpen.default,
  size = menuContract.props.size.default,
  trigger,
  onOpenChange,
  onItemActivate,
  triggerStyle,
  surfaceStyle,
  itemStyle,
  iconStyle,
  separatorStyle,
}: MenuProps) {
  validateMenuItems(items);
  if (!(menuContract.props.size.values as readonly string[]).includes(size)) {
    throw new TypeError('Menu size must be sm, md, or lg.');
  }
  const theme = useTheme();
  const controlled = open !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(open ?? defaultOpen);
  if (controlled && uncontrolledOpen !== open) setUncontrolledOpen(open);
  const isOpen = controlled ? open : uncontrolledOpen;
  const triggerId = useId();
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;
  const triggerRef = useRef<ComponentRef<typeof Pressable>>(null);
  const surfaceRef = useRef<ComponentRef<typeof View>>(null);
  const webKeyHandler = useRef<(event: WebKeyEvent) => void>(() => {});
  const webKeyListener = useCallback((event: WebKeyEvent) => webKeyHandler.current(event), []);
  const setKeyTarget = useCallback(
    (previous: unknown, next: unknown) => {
      if (Platform.OS !== 'web') return;
      (previous as WebKeyTarget | null)?.removeEventListener?.('keydown', webKeyListener, true);
      (next as WebKeyTarget | null)?.addEventListener?.('keydown', webKeyListener, true);
    },
    [webKeyListener]
  );
  const setSurfaceRef = useCallback(
    (node: ComponentRef<typeof View> | null) => {
      setKeyTarget(surfaceRef.current, node);
      surfaceRef.current = node;
    },
    [setKeyTarget]
  );
  const rowRefs = useRef(new Map<string, ComponentRef<typeof Pressable> | null>());
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);
  const pendingFocusIndex = useRef<number | undefined>(undefined);
  const previousOpen = useRef(false);
  const restoreAfterActivation = useRef(false);
  const typeahead = useRef('');
  const typeaheadTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const style = useMemo(
    () => ({
      minHeight: 44,
      minWidth: 44,
      paddingHorizontal: theme.space.md,
      paddingVertical: theme.space.xs,
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: theme.space.sm,
      borderRadius: theme.radius.sm,
    }),
    [theme]
  );
  const popoverPanelStyle = useMemo(
    () => ({
      padding: 0,
      borderWidth: 0,
      borderRadius: 0,
      backgroundColor: 'transparent',
      elevation: 0,
      shadowOpacity: 0,
    }),
    []
  );

  const requestOpen = useCallback(
    (next: boolean) => {
      if (next === isOpenRef.current) return;
      onOpenChange?.({ open: next });
      if (!controlled) setUncontrolledOpen(next);
    },
    [controlled, onOpenChange]
  );

  const focusItem = useCallback(
    (index: number | undefined) => {
      if (index === undefined) return false;
      setActiveIndex(index);
      const item = items[index];
      if (!item || !isMenuItem(item)) return false;
      if (Platform.OS === 'web') {
        const node = webFocusable(rowRefs.current.get(item.id));
        if (!node) return false;
        node.focus();
        return true;
      }
      const tag = findNodeHandle(rowRefs.current.get(item.id) ?? null);
      if (tag == null) return false;
      void AccessibilityInfo.setAccessibilityFocus(tag);
      return true;
    },
    [items]
  );

  const onPopoverOpenChange = useCallback(
    (detail: { open: boolean; reason: string }) => {
      if (detail.open) {
        pendingFocusIndex.current = getMenuInitialActive(items);
        restoreAfterActivation.current = false;
      }
      requestOpen(detail.open);
    },
    [items, requestOpen]
  );

  const onActivate = useCallback(
    (item: MenuItem<IconDefinition>, index: number) => {
      if (!isMenuItem(item) || item.disabled) return;
      setActiveIndex(index);
      const detail: MenuItemActivateDetail =
        item.type === 'link' ? { id: item.id, destination: item.href } : { id: item.id };
      onItemActivate?.(detail);
      restoreAfterActivation.current = true;
      requestOpen(false);
    },
    [onItemActivate, requestOpen]
  );

  const focusTrigger = useCallback(() => {
    const node = triggerRef.current;
    if (Platform.OS === 'web') {
      const document = (globalThis as unknown as { document?: WebDocument }).document;
      (webFocusable(node) ?? webFocusable(document?.getElementById(triggerId)))?.focus();
    } else {
      const tag = node ? findNodeHandle(node) : null;
      if (tag != null) void AccessibilityInfo.setAccessibilityFocus(tag);
    }
  }, [triggerId]);

  useEffect(() => {
    if (isOpen) {
      const index =
        pendingFocusIndex.current ??
        (previousOpen.current ? undefined : getMenuInitialActive(items));
      if (index !== undefined && focusItem(index)) pendingFocusIndex.current = undefined;
      else if (index !== undefined) pendingFocusIndex.current = index;
    } else if (restoreAfterActivation.current) {
      restoreAfterActivation.current = false;
      focusTrigger();
    }
    previousOpen.current = isOpen;
  }, [focusItem, focusTrigger, isOpen, items]);

  useEffect(
    () => () => {
      if (typeaheadTimer.current !== undefined) clearTimeout(typeaheadTimer.current);
    },
    []
  );

  useEffect(() => {
    if (Platform.OS !== 'android' || !isOpen) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      requestOpen(false);
      return true;
    });
    return () => subscription.remove();
  }, [isOpen, requestOpen]);

  useEffect(() => {
    const onKeyDown = (event: WebKeyEvent) => {
      const target = webFocusable(event.target);
      const triggerNode = webFocusable(triggerRef.current);
      const inTrigger = Boolean(target && triggerNode?.contains(event.target));
      const current = items.findIndex(item =>
        webFocusable(rowRefs.current.get(item.id))?.contains(event.target)
      );
      if (
        !isOpenRef.current &&
        inTrigger &&
        (event.key === 'ArrowDown' || event.key === 'ArrowUp')
      ) {
        event.preventDefault();
        pendingFocusIndex.current = getMenuInitialActive(
          items,
          event.key === 'ArrowUp' ? 'last' : 'first'
        );
        requestOpen(true);
        return;
      }
      if (!isOpenRef.current) return;
      if (event.key === 'Tab' && (current >= 0 || inTrigger)) {
        // The panel is rendered in the host, not beside the trigger. Start the browser's
        // original Tab default action at the trigger instead of approximating its focus order.
        if (current >= 0) focusTrigger();
        restoreAfterActivation.current = false;
        requestOpen(false);
        return;
      }
      if (current < 0) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        focusItem(moveMenuActive(items, current, event.key === 'ArrowDown' ? 1 : -1));
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        focusItem(getMenuInitialActive(items, event.key === 'Home' ? 'first' : 'last'));
      } else if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation?.();
        restoreAfterActivation.current = true;
        requestOpen(false);
      } else if (event.key === ' ' || event.key === 'Spacebar') {
        event.preventDefault();
        const item = items[current];
        if (item && isMenuItem(item)) onActivate(item, current);
      } else if (
        event.key.length === 1 &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.isComposing
      ) {
        event.preventDefault();
        const character = event.key.toLocaleLowerCase();
        const query =
          typeahead.current && [...typeahead.current].every(value => value === character)
            ? character
            : typeahead.current + character;
        typeahead.current = query;
        if (typeaheadTimer.current !== undefined) clearTimeout(typeaheadTimer.current);
        typeaheadTimer.current = setTimeout(() => {
          typeahead.current = '';
        }, 700);
        focusItem(findMenuMatch(items, query, current));
      }
    };
    webKeyHandler.current = onKeyDown;
    return () => {
      webKeyHandler.current = () => {};
    };
  }, [focusItem, focusTrigger, items, onActivate, requestOpen]);

  const triggerRenderer = useCallback(
    (popoverProps: PopoverTriggerProps) => {
      const ref = (node: ComponentRef<typeof Pressable> | null) => {
        setKeyTarget(triggerRef.current, node);
        triggerRef.current = node;
        if (Platform.OS === 'web' && node) {
          (
            node as unknown as { setAttribute?: (name: string, value: string) => void }
          ).setAttribute?.('aria-expanded', String(isOpen));
        }
        const original = popoverProps.ref;
        if (typeof original === 'function') original(node);
        else if (original)
          (original as { current: ComponentRef<typeof Pressable> | null }).current = node;
      };
      const props: MenuTriggerProps = {
        ...popoverProps,
        ref,
        nativeID: triggerId,
        ...(Platform.OS === 'web' ? { id: triggerId } : {}),
        style: [
          triggerStyle,
          {
            minHeight: 44,
            minWidth: 44,
            alignItems: 'center',
            justifyContent: 'center',
          },
        ],
      };
      return trigger(props);
    },
    [isOpen, setKeyTarget, trigger, triggerId, triggerStyle]
  );

  return (
    <Popover
      open={isOpen}
      trigger={triggerRenderer}
      side="bottom"
      align="start"
      onOpenChange={onPopoverOpenChange}
      triggerStyle={triggerStyle}
      panelStyle={popoverPanelStyle}
    >
      <View
        ref={setSurfaceRef}
        accessibilityRole="menu"
        accessibilityLabelledBy={triggerId}
        accessibilityState={{ expanded: isOpen }}
        style={[
          styles.surface,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors['border-strong'],
            borderRadius: theme.radius.md,
            borderWidth: StyleSheet.hairlineWidth,
            minWidth: theme.control.md * 4,
            padding: theme.space['2xs'],
            ...theme.shadow.md,
          },
          surfaceStyle,
        ]}
      >
        {items.map((item, index) =>
          item.type === 'separator' ? (
            <View
              key={item.id}
              nativeID={`cosm-menu-item-${item.id}`}
              accessibilityRole="separator"
              style={[
                styles.separator,
                {
                  backgroundColor: theme.colors.border,
                  marginHorizontal: theme.space.xs,
                  marginVertical: theme.space['2xs'],
                },
                separatorStyle,
              ]}
            />
          ) : (
            <Pressable
              key={item.id}
              ref={node => {
                rowRefs.current.set(item.id, node);
                if (node && pendingFocusIndex.current === index && isOpenRef.current) {
                  if (Platform.OS === 'web') {
                    const web = webFocusable(node);
                    if (web) {
                      web.focus();
                      pendingFocusIndex.current = undefined;
                    }
                  } else {
                    const tag = findNodeHandle(node);
                    if (tag != null) {
                      void AccessibilityInfo.setAccessibilityFocus(tag);
                      pendingFocusIndex.current = undefined;
                    }
                  }
                }
              }}
              accessibilityRole="menuitem"
              accessibilityLabel={item.label}
              accessibilityState={{ disabled: item.disabled === true }}
              onPress={() => onActivate(item, index)}
              {...(Platform.OS === 'web'
                ? {
                    disabled: item.disabled === true,
                    tabIndex: -1,
                    id: `cosm-menu-item-${item.id}`,
                    'data-menu-index': String(index),
                  }
                : {})}
              style={({ pressed }) => [
                styles.item,
                style,
                {
                  backgroundColor:
                    pressed && !item.disabled
                      ? theme.colors['primary-subtle']
                      : activeIndex === index
                        ? theme.colors['surface-raised']
                        : 'transparent',
                  opacity: item.disabled ? 0.62 : 1,
                  paddingHorizontal: rowPadding[size],
                  gap: theme.space.sm,
                  borderRadius: theme.radius.sm,
                  minHeight: 44,
                },
                itemStyle,
                { minHeight: 44 },
              ]}
            >
              {item.icon ? (
                <View
                  accessible={false}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={[styles.icon, iconStyle]}
                >
                  <Icon icon={item.icon} size={theme.text[size]} color={theme.colors.fg} />
                </View>
              ) : null}
              <Text
                style={[
                  styles.label,
                  {
                    color: item.disabled ? theme.colors['fg-muted'] : theme.colors.fg,
                    fontSize: theme.text[size],
                    fontFamily: theme.fontFamily.sans,
                  },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          )
        )}
      </View>
    </Popover>
  );
}

const styles = StyleSheet.create({
  surface: {
    borderStyle: 'solid',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: { flexShrink: 1 } satisfies TextStyle,
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
  },
});
