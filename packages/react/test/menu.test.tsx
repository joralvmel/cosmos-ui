import {
  eventNames,
  type MenuItemActivateDetail,
  type MenuOpenChangeDetail,
  menuContract,
  menuScenarioItems,
  menuScenariosFor,
  propNames,
} from '@joralvmel/cosmos-core';
import type { CosmMenu } from '@joralvmel/cosmos-elements/menu';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button, Menu, type MenuProps, menuEvents } from '../src/index.js';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root | undefined;
let container: HTMLElement | undefined;

function ControlledMenu({ changes }: { changes: boolean[] }) {
  const [open, setOpen] = useState(false);
  return (
    <Menu
      items={menuScenarioItems}
      open={open}
      onOpenChange={event => {
        changes.push(event.detail.open);
        setOpen(event.detail.open);
      }}
    >
      <button slot="trigger" type="button" aria-label="Actions" />
    </Menu>
  );
}

async function render(props: MenuProps) {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => {
    root?.render(
      <Menu {...props}>
        <button slot="trigger" type="button" aria-label="Actions" />
      </Menu>
    );
  });
  const el = container.querySelector('cosm-menu') as CosmMenu;
  await settle(el);
  const popover = el.shadowRoot?.querySelector('cosm-popover');
  // happy-dom cannot resolve activeElement across these sibling shadow trees.
  if (popover?.shadowRoot) {
    Object.defineProperty(popover.shadowRoot, 'activeElement', { get: () => null });
  }
  return el;
}

async function update(props: MenuProps) {
  await act(async () => {
    root?.render(
      <Menu {...props}>
        <button slot="trigger" type="button" aria-label="Actions" />
      </Menu>
    );
  });
  const el = container?.querySelector('cosm-menu') as CosmMenu;
  await settle(el);
  return el;
}

async function settle(element?: CosmMenu) {
  await element?.updateComplete;
  const popover = element?.shadowRoot?.querySelector('cosm-popover') as
    | (HTMLElement & { updateComplete: Promise<unknown> })
    | undefined;
  await popover?.updateComplete;
  await element?.updateComplete;
}

afterEach(async () => {
  const menu = container?.querySelector('cosm-menu');
  (menu?.shadowRoot?.activeElement as HTMLElement | null)?.blur();
  await act(async () => root?.unmount());
  container?.remove();
  root = undefined;
  container = undefined;
});

describe('Menu: shared scenarios', () => {
  for (const scenario of menuScenariosFor('react')) {
    it(scenario.name, async () => {
      const onOpenChange = vi.fn<(event: CustomEvent<MenuOpenChangeDetail>) => void>();
      const onItemActivate = vi.fn<(event: CustomEvent<MenuItemActivateDetail>) => void>();
      let props: MenuProps = {
        ...scenario.props,
        onOpenChange,
        onItemActivate,
      };
      let el = await render(props);
      const changes: MenuOpenChangeDetail[] = [];
      const activations: MenuItemActivateDetail[] = [];
      onOpenChange.mockImplementation(event => changes.push(event.detail));
      onItemActivate.mockImplementation(event => activations.push(event.detail));
      const openStates: boolean[] = [];

      for (const action of scenario.actions) {
        if (action.type === 'trigger') {
          await act(async () => {
            container?.querySelector<HTMLButtonElement>('[slot="trigger"]')?.click();
          });
        } else if (action.type === 'key') {
          await act(async () => {
            document.dispatchEvent(
              new KeyboardEvent('keydown', { key: action.key, bubbles: true, cancelable: true })
            );
          });
        } else if (action.type === 'activate') {
          await act(async () => {
            el.shadowRoot?.querySelector<HTMLElement>(`[data-menu-id="${action.id}"]`)?.click();
          });
        } else if (action.type === 'outside') {
          await act(async () => {
            document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
          });
        } else if (action.type === 'sync') {
          props = { ...props, open: action.open };
          el = await update(props);
        }
        await settle(el);
        openStates.push(el.open);
      }

      expect(el.open).toBe(scenario.expected.open);
      expect(openStates).toEqual(scenario.expected.openAfterEachAction);
      expect(changes).toEqual(scenario.expected.changes);
      expect(activations).toEqual(scenario.expected.activations);
    });
  }
});

describe('Menu: contract drift', () => {
  it('maps every contract event to its React name', () => {
    expect(Object.keys(menuEvents)).toEqual(eventNames(menuContract, 'react'));
  });

  it('forwards every contract prop to the element', async () => {
    const el = await render({ items: menuScenarioItems });
    for (const name of propNames(menuContract, 'react')) expect(name in el, name).toBe(true);
  });
});

describe('Menu', () => {
  it('opens and activates items with a Cosmos Button trigger', async () => {
    const onItemActivate = vi.fn<(event: CustomEvent<MenuItemActivateDetail>) => void>();
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    await act(async () =>
      root?.render(
        <Menu items={menuScenarioItems} onItemActivate={onItemActivate}>
          <Button slot="trigger">Details</Button>
        </Menu>
      )
    );
    const el = container.querySelector('cosm-menu') as CosmMenu;
    const trigger = container.querySelector('cosm-button');
    await trigger?.updateComplete;
    await settle(el);
    const popover = el.shadowRoot?.querySelector('cosm-popover');
    if (popover?.shadowRoot) {
      Object.defineProperty(popover.shadowRoot, 'activeElement', { get: () => null });
    }
    if (el.shadowRoot) {
      Object.defineProperty(el.shadowRoot, 'activeElement', { get: () => null });
    }
    await act(async () => trigger?.shadowRoot?.querySelector('button')?.click());
    await settle(el);
    expect(el.open).toBe(true);
    await act(async () =>
      el.shadowRoot?.querySelector<HTMLElement>('[data-menu-id="profile"]')?.click()
    );
    await settle(el);
    expect(onItemActivate.mock.calls[0]?.[0].detail).toEqual({ id: 'profile' });
    expect(el.open).toBe(false);
  });

  it('emits one proposal when a controlled owner accepts the trigger click', async () => {
    const changes: boolean[] = [];
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    await act(async () => root?.render(<ControlledMenu changes={changes} />));
    const el = container.querySelector('cosm-menu') as CosmMenu;
    await settle(el);
    const popover = el.shadowRoot?.querySelector('cosm-popover');
    const trigger = container.querySelector<HTMLButtonElement>('[slot="trigger"]');
    const click = new MouseEvent('click', { bubbles: true, composed: true });
    Object.defineProperty(click, 'composedPath', {
      value: () => [trigger, popover, el, container, document.body, document],
    });
    await act(async () => popover?.dispatchEvent(click));
    await settle(el);
    expect(changes).toEqual([true]);
    expect(el.open).toBe(true);
  });

  it('forwards the original typed events and keeps controlled open state', async () => {
    const onOpenChange = vi.fn<(event: CustomEvent<MenuOpenChangeDetail>) => void>();
    let el = await render({ items: menuScenarioItems, open: false, onOpenChange });
    await act(async () => {
      container?.querySelector<HTMLButtonElement>('[slot="trigger"]')?.click();
    });
    await settle(el);
    expect(onOpenChange).toHaveBeenCalledOnce();
    expect(onOpenChange.mock.calls[0]?.[0].detail).toEqual({ open: true });
    expect(el.open).toBe(false);
    el = await update({ items: menuScenarioItems, open: true, onOpenChange });
    expect(el.open).toBe(true);
    expect(container?.querySelector('[slot="trigger"]')?.getAttribute('aria-expanded')).toBe(
      'true'
    );
  });

  it('reports real link destinations and disabled items do not activate', async () => {
    const onItemActivate = vi.fn<(event: CustomEvent<MenuItemActivateDetail>) => void>();
    const el = await render({
      items: menuScenarioItems,
      defaultOpen: true,
      onItemActivate,
    });
    expect(el.shadowRoot?.querySelector('a[href="https://example.com/help"]')).not.toBeNull();
    await act(async () => {
      el.shadowRoot?.querySelector<HTMLElement>('[data-menu-id="sign-out"]')?.click();
    });
    expect(onItemActivate).not.toHaveBeenCalled();
    await act(async () => {
      el.shadowRoot?.querySelector<HTMLElement>('[data-menu-id="help"]')?.click();
    });
    expect(onItemActivate.mock.calls[0]?.[0].detail).toEqual({
      id: 'help',
      destination: 'https://example.com/help',
    });
  });
});
