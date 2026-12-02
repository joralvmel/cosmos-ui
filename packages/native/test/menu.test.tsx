import {
  eventNames,
  type MenuItemActivateDetail,
  type MenuOpenChangeDetail,
  menuContract,
  menuScenarioItems,
  menuScenariosFor,
  propNames,
} from '@joralvmel/cosmos-core';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { BackHandler, Platform, Pressable, Text } from 'react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CosmosThemeProvider,
  Menu,
  type MenuProps,
  menuPropNames,
  PopoverProvider,
} from '../src/index.js';

const runtime = vi.hoisted(() => ({
  nativeWeb: false,
  backHandler: undefined as (() => boolean) | undefined,
}));

vi.mock('react-native', async importOriginal => {
  const native = await importOriginal<typeof import('./react-native.mock.js')>();
  // @ts-expect-error React Native Web does not publish declarations in this workspace.
  const nativeWeb = await import('react-native-web');
  const React = await import('react');
  const MockPressable = React.forwardRef<unknown, Parameters<typeof native.Pressable>[0]>(
    (props, ref) =>
      React.createElement(runtime.nativeWeb ? nativeWeb.Pressable : native.Pressable, {
        ...props,
        ref,
      } as Parameters<typeof native.Pressable>[0])
  );
  return {
    ...native,
    Pressable: MockPressable,
    BackHandler: {
      ...native.BackHandler,
      addEventListener: vi.fn((_event: string, handler: () => boolean) => {
        runtime.backHandler = handler;
        return { remove: vi.fn() };
      }),
    },
  };
});

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root | undefined;
let container: HTMLDivElement | undefined;

async function render(node: ReactNode) {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root?.render(node));
  return container;
}

function createTrigger(props: Parameters<MenuProps['trigger']>[0]) {
  return (
    <Pressable {...props} accessibilityRole="button" testID="menu-trigger" onPress={props.onPress}>
      <Text>Actions</Text>
    </Pressable>
  );
}

async function renderMenu(props: MenuProps) {
  await render(
    <CosmosThemeProvider>
      <PopoverProvider>
        <Menu {...props} trigger={createTrigger} />
      </PopoverProvider>
    </CosmosThemeProvider>
  );
  return container;
}

async function rerenderMenu(props: MenuProps) {
  await act(async () =>
    root?.render(
      <CosmosThemeProvider>
        <PopoverProvider>
          <Menu {...props} trigger={createTrigger} />
        </PopoverProvider>
      </CosmosThemeProvider>
    )
  );
  return container;
}

afterEach(async () => {
  await act(async () => root?.unmount());
  container?.remove();
  root = undefined;
  container = undefined;
  runtime.nativeWeb = false;
  runtime.backHandler = undefined;
  Object.assign(Platform, { OS: 'web' });
  vi.clearAllMocks();
});

const trigger = () => container?.querySelector<HTMLButtonElement>('[data-testid="menu-trigger"]');
const item = (id: string) => container?.querySelector<HTMLElement>(`#cosm-menu-item-${id}`);

describe('Menu (native): shared scenarios', () => {
  for (const scenario of menuScenariosFor('native')) {
    it(scenario.name, async () => {
      runtime.nativeWeb = true;
      const onOpenChange = vi.fn<(detail: MenuOpenChangeDetail) => void>();
      const onItemActivate = vi.fn<(detail: MenuItemActivateDetail) => void>();
      let props: MenuProps = {
        ...scenario.props,
        onOpenChange,
        onItemActivate,
        trigger: createTrigger,
      };
      if (scenario.actions.some(action => action.type === 'back')) {
        Object.assign(Platform, { OS: 'android' });
      }
      await renderMenu(props);
      const changes: MenuOpenChangeDetail[] = [];
      const activations: MenuItemActivateDetail[] = [];
      onOpenChange.mockImplementation(detail => changes.push(detail));
      onItemActivate.mockImplementation(detail => activations.push(detail));
      const openStates: boolean[] = [];

      for (const action of scenario.actions) {
        if (action.type === 'trigger') {
          await act(async () => trigger()?.click());
        } else if (action.type === 'key') {
          await act(async () => {
            document.dispatchEvent(
              new KeyboardEvent('keydown', { key: action.key, bubbles: true, cancelable: true })
            );
          });
        } else if (action.type === 'activate') {
          await act(async () => item(action.id)?.click());
        } else if (action.type === 'back') {
          await act(async () => {
            runtime.backHandler?.();
          });
        } else if (action.type === 'sync') {
          props = { ...props, open: action.open };
          await rerenderMenu(props);
        }
        openStates.push(container?.querySelector('[role="menu"]') !== null);
      }

      expect(container?.querySelector('[role="menu"]') !== null).toBe(scenario.expected.open);
      expect(openStates).toEqual(scenario.expected.openAfterEachAction);
      expect(changes).toEqual(scenario.expected.changes);
      expect(activations).toEqual(scenario.expected.activations);
    });
  }
});

describe('Menu (native): contract drift', () => {
  it('maps every contract event to its native name', () => {
    expect(eventNames(menuContract, 'native')).toEqual(['onOpenChange', 'onItemActivate']);
  });

  it('handles exactly the native props of the contract', () => {
    expect([...menuPropNames].sort()).toEqual(propNames(menuContract, 'native').sort());
  });
});

describe('Menu (native)', () => {
  it('renders menu semantics, real disabled state and the link destination in activation details', async () => {
    runtime.nativeWeb = true;
    const onItemActivate = vi.fn<(detail: MenuItemActivateDetail) => void>();
    await renderMenu({
      items: menuScenarioItems,
      defaultOpen: true,
      onItemActivate,
      trigger: createTrigger,
    });
    expect(container?.querySelector('[role="menu"]')).not.toBeNull();
    expect(trigger()?.getAttribute('aria-expanded')).toBe('true');
    expect(
      container?.querySelector('[role="menuitem"][aria-label="Sign out"]')?.getAttribute('style')
    ).toContain('opacity: 0.62');
    expect(item('sign-out')?.getAttribute('aria-disabled')).toBe('true');
    await act(async () => item('help')?.click());
    expect(onItemActivate).toHaveBeenCalledWith({
      id: 'help',
      destination: 'https://example.com/help',
    });
    expect(trigger()?.getAttribute('aria-expanded')).toBe('false');
  });

  it('proposes Android Back closure while open', async () => {
    runtime.nativeWeb = true;
    Object.assign(Platform, { OS: 'android' });
    const onOpenChange = vi.fn<(detail: MenuOpenChangeDetail) => void>();
    await renderMenu({
      items: menuScenarioItems,
      defaultOpen: true,
      onOpenChange,
      trigger: createTrigger,
    });
    expect(BackHandler.addEventListener).toHaveBeenCalledWith(
      'hardwareBackPress',
      expect.any(Function)
    );
    await act(async () => {
      expect(runtime.backHandler?.()).toBe(true);
    });
    expect(container?.querySelector('[role="menu"]')).toBeNull();
    expect(onOpenChange).toHaveBeenCalledWith({ open: false });
  });

  it('supports React Native Web arrow navigation, disabled-item focus and Escape restoration', async () => {
    runtime.nativeWeb = true;
    await renderMenu({ items: menuScenarioItems, defaultOpen: true, trigger: createTrigger });
    const profile = item('profile');
    const help = item('help');
    const disabled = item('sign-out');
    expect(document.activeElement).toBe(profile);

    await act(async () => {
      profile?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
      );
    });
    expect(document.activeElement).toBe(help);
    await act(async () => {
      help?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
      );
    });
    expect(document.activeElement).toBe(disabled);
    await act(async () => {
      disabled?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      );
    });
    expect(container?.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('handles keys only for its own rows, even when two open menus share item IDs', async () => {
    runtime.nativeWeb = true;
    const firstActivate = vi.fn();
    const secondActivate = vi.fn();
    const firstChange = vi.fn();
    const secondChange = vi.fn();
    await render(
      <CosmosThemeProvider>
        <PopoverProvider>
          <Menu
            items={menuScenarioItems}
            defaultOpen
            trigger={createTrigger}
            onItemActivate={firstActivate}
            onOpenChange={firstChange}
          />
          <Menu
            items={menuScenarioItems}
            defaultOpen
            trigger={createTrigger}
            onItemActivate={secondActivate}
            onOpenChange={secondChange}
          />
          <button type="button" data-menu-index="0">
            Unrelated
          </button>
        </PopoverProvider>
      </CosmosThemeProvider>
    );
    const menus = container?.querySelectorAll('[role="menu"]');
    const firstProfile = menus?.[0]?.querySelector<HTMLElement>('[aria-label="Profile"]');
    const secondProfile = menus?.[1]?.querySelector<HTMLElement>('[aria-label="Profile"]');
    const secondHelp = menus?.[1]?.querySelector<HTMLElement>('[aria-label="Help"]');
    expect(firstProfile).toBeTruthy();
    expect(secondProfile).toBeTruthy();
    expect(firstProfile?.tabIndex).toBe(-1);
    expect(secondProfile?.tabIndex).toBe(-1);
    await act(async () => {
      secondProfile?.focus();
      secondProfile?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
      );
    });
    expect(document.activeElement).toBe(secondHelp);
    await act(async () => {
      secondHelp?.dispatchEvent(
        new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
      );
    });
    expect(firstActivate).not.toHaveBeenCalled();
    expect(firstChange).not.toHaveBeenCalled();
    expect(secondActivate).toHaveBeenCalledWith({
      id: 'help',
      destination: 'https://example.com/help',
    });
    expect(secondChange).toHaveBeenCalledWith({ open: false });
    expect(container?.querySelectorAll('[role="menu"]')).toHaveLength(1);

    const unrelated = container?.querySelector<HTMLElement>(
      '[data-menu-index="0"]:not([role="menuitem"])'
    );
    const event = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      bubbles: true,
      cancelable: true,
    });
    await act(async () => unrelated?.dispatchEvent(event));
    expect(event.defaultPrevented).toBe(false);
    expect(firstChange).not.toHaveBeenCalled();
  });

  it.each(['Escape', 'Tab'])('only closes the menu owning the %s event', async key => {
    runtime.nativeWeb = true;
    const firstChange = vi.fn();
    const secondChange = vi.fn();
    await render(
      <CosmosThemeProvider>
        <PopoverProvider>
          <Menu
            items={menuScenarioItems}
            defaultOpen
            trigger={createTrigger}
            onOpenChange={firstChange}
          />
          <Menu
            items={menuScenarioItems}
            defaultOpen
            trigger={createTrigger}
            onOpenChange={secondChange}
          />
        </PopoverProvider>
      </CosmosThemeProvider>
    );
    const firstProfile = container
      ?.querySelectorAll('[role="menu"]')[0]
      ?.querySelector<HTMLElement>('[aria-label="Profile"]');
    await act(async () => {
      firstProfile?.focus();
      firstProfile?.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
      );
    });
    expect(firstChange).toHaveBeenCalledWith({ open: false });
    expect(firstChange).toHaveBeenCalledTimes(1);
    expect(secondChange).not.toHaveBeenCalled();
    expect(container?.querySelectorAll('[role="menu"]')).toHaveLength(1);
    const triggers = container?.querySelectorAll('[data-testid="menu-trigger"]');
    // Synthetic events do not perform the browser's Tab default action.
    expect(document.activeElement).toBe(triggers?.[0]);
  });

  it('activates the focused menu item with Space', async () => {
    runtime.nativeWeb = true;
    const onItemActivate = vi.fn<(detail: MenuItemActivateDetail) => void>();
    await renderMenu({
      items: menuScenarioItems,
      defaultOpen: true,
      onItemActivate,
      trigger: createTrigger,
    });
    const profile = item('profile');
    profile?.focus();
    const event = new KeyboardEvent('keydown', {
      key: ' ',
      bubbles: true,
      cancelable: true,
    });
    await act(async () => profile?.dispatchEvent(event));
    expect(event.defaultPrevented).toBe(true);
    expect(onItemActivate).toHaveBeenCalledWith({ id: 'profile' });
    expect(onItemActivate).toHaveBeenCalledTimes(1);
    expect(container?.querySelector('[role="menu"]')).toBeNull();
  });

  it('hands Tab to the browser from the trigger and closes without scanning for a successor', async () => {
    runtime.nativeWeb = true;
    await render(
      <CosmosThemeProvider>
        <PopoverProvider>
          <Menu items={menuScenarioItems} defaultOpen trigger={createTrigger} />
          <button data-testid="next-control" type="button">
            Next control
          </button>
        </PopoverProvider>
      </CosmosThemeProvider>
    );
    item('profile')?.focus();
    const event = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      cancelable: true,
    });
    await act(async () => {
      item('profile')?.dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(false);
    expect(container?.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('does not steal focus on delayed acceptance after a controlled Tab close proposal', async () => {
    runtime.nativeWeb = true;
    const onOpenChange = vi.fn();
    const tree = (open: boolean) => (
      <CosmosThemeProvider>
        <PopoverProvider>
          <Menu
            items={menuScenarioItems}
            open={open}
            onOpenChange={onOpenChange}
            trigger={createTrigger}
          />
          <button data-testid="next-control" type="button">
            Next
          </button>
        </PopoverProvider>
      </CosmosThemeProvider>
    );
    await render(tree(true));
    const profile = item('profile');
    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    await act(async () => {
      profile?.focus();
      profile?.dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(false);
    expect(onOpenChange).toHaveBeenCalledWith({ open: false });
    expect(document.activeElement).toBe(trigger());
    expect(container?.querySelector('[role="menu"]')).not.toBeNull();
    const next = container?.querySelector<HTMLElement>('[data-testid="next-control"]');
    await act(async () => next?.focus());
    await act(async () => root?.render(tree(false)));
    expect(document.activeElement).toBe(next);
  });

  it('proposes Tab closure from the trigger of an empty menu without cancelling navigation', async () => {
    runtime.nativeWeb = true;
    const onOpenChange = vi.fn();
    await renderMenu({ items: [], defaultOpen: true, onOpenChange, trigger: createTrigger });
    const event = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      cancelable: true,
    });
    await act(async () => {
      trigger()?.focus();
      trigger()?.dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(false);
    expect(onOpenChange).toHaveBeenCalledWith({ open: false });
    expect(container?.querySelector('[role="menu"]')).toBeNull();
  });

  it('handles a menu event inside a closed shadow root', async () => {
    runtime.nativeWeb = true;
    await renderMenu({ items: menuScenarioItems, defaultOpen: true, trigger: createTrigger });
    const host = document.createElement('div');
    document.body.append(host);
    const shadow = host.attachShadow({ mode: 'closed' });
    if (!container) throw new Error('Missing menu container');
    shadow.append(container);
    const profile = item('profile');
    const event = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    await act(async () => {
      profile?.focus();
      profile?.dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(false);
    expect(shadow.activeElement).toBe(trigger());
    expect(container.querySelector('[role="menu"]')).toBeNull();
    host.remove();
  });

  it.each([false, true])('leaves boundary navigation to the browser (shift=%s)', async shiftKey => {
    runtime.nativeWeb = true;
    await renderMenu({ items: menuScenarioItems, defaultOpen: true, trigger: createTrigger });
    const profile = item('profile');
    const event = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey,
      bubbles: true,
      cancelable: true,
    });
    await act(async () => {
      profile?.focus();
      profile?.dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(false);
    expect(container?.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });
});
