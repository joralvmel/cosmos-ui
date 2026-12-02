import {
  eventNames,
  type MenuItemActivateDetail,
  type MenuOpenChangeDetail,
  menuContract,
  menuScenarioItems,
  menuScenariosFor,
  propNames,
} from '@joralvmel/cosmos-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/components/button/cosm-button.js';
import '../src/components/icon-button/cosm-icon-button.js';
import { CosmMenu } from '../src/components/menu/cosm-menu.js';
import { cleanup } from './fixture.js';

afterEach(cleanup);
const mounted: HTMLElement[] = [];
afterEach(() => {
  for (const host of mounted.splice(0)) {
    const menu = host.querySelector('cosm-menu');
    (menu?.shadowRoot?.activeElement as HTMLElement | null)?.blur();
    host.remove();
  }
});

async function setup(props: Record<string, unknown> = {}) {
  const host = document.createElement('div');
  const element = document.createElement('cosm-menu') as CosmMenu;
  const trigger = document.createElement('button');
  trigger.slot = 'trigger';
  trigger.type = 'button';
  trigger.textContent = 'Actions';
  element.items = menuScenarioItems;
  Object.assign(element, props);
  element.append(trigger);
  host.append(element);
  document.body.append(host);
  mounted.push(host);
  await element.updateComplete;
  const popover = element.shadowRoot?.querySelector('cosm-popover') as
    | (HTMLElement & { updateComplete: Promise<unknown>; side: string; align: string })
    | undefined;
  await popover?.updateComplete;
  // happy-dom cannot resolve activeElement across this pair of sibling shadow trees.
  if (popover?.shadowRoot) {
    Object.defineProperty(popover.shadowRoot, 'activeElement', { get: () => null });
  }
  return { element, trigger, popover };
}

const item = (element: CosmMenu, id: string) =>
  element.shadowRoot?.querySelector<HTMLElement>(`[data-menu-id="${id}"]`);

async function settle(element: CosmMenu, popover?: { updateComplete: Promise<unknown> }) {
  await element.updateComplete;
  await popover?.updateComplete;
  await element.updateComplete;
}

describe('cosm-menu: shared scenarios', () => {
  for (const scenario of menuScenariosFor('web')) {
    it(scenario.name, async () => {
      const { element, trigger, popover } = await setup(scenario.props);
      const changes: MenuOpenChangeDetail[] = [];
      const activations: MenuItemActivateDetail[] = [];
      const openStates: boolean[] = [];
      element.addEventListener('cosm-open-change', event => {
        changes.push((event as CustomEvent<MenuOpenChangeDetail>).detail);
      });
      element.addEventListener('cosm-item-activate', event => {
        activations.push((event as CustomEvent<MenuItemActivateDetail>).detail);
      });
      for (const action of scenario.actions) {
        if (action.type === 'trigger') {
          trigger.click();
        } else if (action.type === 'key') {
          document.dispatchEvent(
            new KeyboardEvent('keydown', { key: action.key, bubbles: true, cancelable: true })
          );
        } else if (action.type === 'activate') {
          item(element, action.id)?.click();
        } else if (action.type === 'outside') {
          document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
        } else if (action.type === 'sync') {
          element.open = action.open;
        }
        await settle(element, popover);
        openStates.push(element.open);
      }
      expect(element.open).toBe(scenario.expected.open);
      expect(openStates).toEqual(scenario.expected.openAfterEachAction);
      expect(changes).toEqual(scenario.expected.changes);
      expect(activations).toEqual(scenario.expected.activations);
    });
  }
});

describe('cosm-menu: contract drift', () => {
  it('exposes exactly the web props of the contract', () => {
    expect(Object.keys(CosmMenu.properties).sort()).toEqual(propNames(menuContract, 'web').sort());
  });

  it('declares only its contract DOM events', () => {
    expect(eventNames(menuContract, 'dom')).toEqual(['cosm-open-change', 'cosm-item-activate']);
  });
});

describe('cosm-menu', () => {
  it('renders the anchored bottom-start surface and accessible trigger state', async () => {
    const { element, trigger, popover } = await setup();
    expect(popover?.side).toBe('bottom');
    expect(popover?.align).toBe('start');
    expect(popover?.getAttribute('exportparts')).toBe('panel:surface');
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-controls')).toMatch(/^cosm-menu-/);

    trigger.click();
    await settle(element, popover);
    expect(element.open).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(element.shadowRoot?.querySelector('[role="menu"]')).not.toBeNull();
    expect(element.shadowRoot?.activeElement).toBe(item(element, 'profile'));
  });

  it('handles a single trigger click only once when the popover is in its path', async () => {
    const { element, trigger, popover } = await setup();
    const onOpen = vi.fn();
    element.addEventListener('cosm-open-change', onOpen);
    const click = new MouseEvent('click', { bubbles: true, composed: true });
    Object.defineProperty(click, 'composedPath', {
      value: () => [trigger, popover, element, document.body, document],
    });
    popover?.dispatchEvent(click);
    await settle(element, popover);
    expect(element.open).toBe(true);
    expect(onOpen).toHaveBeenCalledOnce();
    expect(element.shadowRoot?.activeElement).toBe(item(element, 'profile'));
  });

  it('associates the menu with its trigger or its explicit labels', async () => {
    const { element, trigger } = await setup();
    const menu = element.shadowRoot?.querySelector<HTMLElement>('[role="menu"]');
    expect(menu).not.toBeNull();
    if ('ariaLabelledByElements' in HTMLElement.prototype) {
      expect(menu?.ariaLabelledByElements).toEqual([trigger]);
      const label = document.createElement('span');
      label.id = 'menu-label';
      label.textContent = 'Available actions';
      document.body.append(label);
      mounted.push(label);
      trigger.setAttribute('aria-labelledby', label.id);
      await Promise.resolve();
      expect(menu?.ariaLabelledByElements).toEqual([label]);
    } else {
      expect(menu?.getAttribute('aria-label')).toBe('Actions');
      trigger.setAttribute('aria-label', 'Available actions');
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(menu?.getAttribute('aria-label')).toBe('Available actions');
    }
  });

  it.each(['cosm-icon-button', 'cosm-button'] as const)(
    'tracks the inner accessible label of a %s trigger, including property updates',
    async tag => {
      const { element, trigger } = await setup();
      const custom = document.createElement(tag);
      custom.slot = 'trigger';
      custom.label = 'First label';
      trigger.replaceWith(custom);
      await custom.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 0));
      const menu = element.shadowRoot?.querySelector<HTMLElement>('[role="menu"]');
      expect(menu?.getAttribute('aria-label')).toBe('First label');

      custom.label = 'Updated label';
      await custom.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(menu?.getAttribute('aria-label')).toBe('Updated label');
    }
  );

  it('names the menu from the visible text of a Cosmos button without a label prop', async () => {
    const { element, trigger } = await setup();
    const custom = document.createElement('cosm-button');
    custom.slot = 'trigger';
    custom.textContent = 'Account actions';
    trigger.replaceWith(custom);
    await custom.updateComplete;
    await new Promise(resolve => setTimeout(resolve, 0));
    const menu = element.shadowRoot?.querySelector<HTMLElement>('[role="menu"]');
    expect(menu?.getAttribute('aria-label')).toBe('Account actions');
  });

  it('excludes hidden content when naming a menu from a Cosmos button', async () => {
    const { element, trigger } = await setup();
    const custom = document.createElement('cosm-button');
    const decorative = document.createElement('span');
    decorative.setAttribute('aria-hidden', 'true');
    decorative.textContent = 'Decorative ';
    custom.slot = 'trigger';
    custom.append(decorative, 'Account actions');
    trigger.replaceWith(custom);
    await custom.updateComplete;
    await new Promise(resolve => setTimeout(resolve, 0));
    const menu = element.shadowRoot?.querySelector<HTMLElement>('[role="menu"]');
    expect(menu?.getAttribute('aria-label')).toBe('Account actions');
    decorative.removeAttribute('aria-hidden');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(menu?.getAttribute('aria-label')).toBe('Decorative Account actions');
  });

  it('switches back to a button text label when a Cosmos button label is removed', async () => {
    const { element, trigger } = await setup();
    const custom = document.createElement('cosm-button');
    custom.slot = 'trigger';
    custom.label = 'Explicit';
    custom.textContent = 'Visible actions';
    trigger.replaceWith(custom);
    await custom.updateComplete;
    await new Promise(resolve => setTimeout(resolve, 0));
    const menu = element.shadowRoot?.querySelector<HTMLElement>('[role="menu"]');
    expect(menu?.getAttribute('aria-label')).toBe('Explicit');
    custom.label = undefined;
    await custom.updateComplete;
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(menu?.getAttribute('aria-label')).toBe('Visible actions');
    custom.textContent = 'Updated actions';
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(menu?.getAttribute('aria-label')).toBe('Updated actions');
  });

  it('updates and prioritizes explicit labelled-by references over a Cosmos trigger label', async () => {
    const { element, trigger } = await setup();
    const custom = document.createElement('cosm-icon-button');
    custom.slot = 'trigger';
    custom.label = 'Button label';
    const label = document.createElement('span');
    label.id = 'external-menu-label';
    label.textContent = 'First external label';
    document.body.append(label);
    mounted.push(label);
    trigger.replaceWith(custom);
    await custom.updateComplete;
    await new Promise(resolve => setTimeout(resolve, 0));
    custom.setAttribute('aria-labelledby', label.id);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(custom.getAttribute('aria-labelledby')).toBe(label.id);
    expect(custom.getRootNode()).toBe(document);
    expect(document.getElementById(label.id)).toBe(label);
    const menu = element.shadowRoot?.querySelector<HTMLElement>('[role="menu"]');
    if ('ariaLabelledByElements' in HTMLElement.prototype) {
      expect(menu?.ariaLabelledByElements).toEqual([label]);
      expect(menu?.hasAttribute('aria-label')).toBe(false);
    } else {
      expect(menu?.getAttribute('aria-label')).toBe('First external label');
    }
    label.textContent = 'Updated external label';
    await new Promise(resolve => setTimeout(resolve, 0));
    if ('ariaLabelledByElements' in HTMLElement.prototype) {
      expect(menu?.ariaLabelledByElements?.[0]?.textContent).toBe('Updated external label');
    } else {
      expect(menu?.getAttribute('aria-label')).toBe('Updated external label');
    }
    custom.removeAttribute('aria-labelledby');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(menu?.getAttribute('aria-label')).toBe('Button label');
  });

  it('focuses the last item when opened with ArrowUp and the first on reopening by click', async () => {
    const { element, trigger, popover } = await setup();
    element.shadowRoot?.querySelector('slot[name="trigger"]')?.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowUp',
        bubbles: true,
        composed: true,
        cancelable: true,
      })
    );
    await settle(element, popover);
    expect(element.shadowRoot?.activeElement).toBe(item(element, 'sign-out'));
    trigger.click();
    await settle(element, popover);
    trigger.click();
    await settle(element, popover);
    expect(element.shadowRoot?.activeElement).toBe(item(element, 'profile'));
  });

  it.each(['Enter', ' '])('activates a link once with %s and preserves its click', async key => {
    const { element, trigger, popover } = await setup();
    trigger.click();
    await settle(element, popover);
    const link = item(element, 'help') as HTMLAnchorElement;
    const activation = vi.fn();
    const click = vi.fn((event: Event) => event.preventDefault());
    element.addEventListener('cosm-item-activate', activation);
    link.addEventListener('click', click);
    link.focus();
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    link.dispatchEvent(event);
    if (key === 'Enter') {
      expect(event.defaultPrevented).toBe(false);
      // happy-dom does not perform native keyboard activation.
      link.click();
    } else {
      expect(event.defaultPrevented).toBe(true);
    }
    expect(click).toHaveBeenCalledOnce();
    expect(activation).toHaveBeenCalledOnce();
    expect(activation.mock.calls[0]?.[0]).toMatchObject({
      detail: { id: 'help', destination: 'https://example.com/help' },
    });
    await settle(element, popover);
    expect(element.open).toBe(false);
  });

  it.each(['Enter', ' '])('does not activate a disabled link with %s', async key => {
    const { element, trigger, popover } = await setup({
      items: [
        { type: 'link', id: 'disabled', label: 'Disabled', href: '#disabled', disabled: true },
      ],
    });
    const activation = vi.fn();
    element.addEventListener('cosm-item-activate', activation);
    trigger.click();
    await settle(element, popover);
    const link = item(element, 'disabled') as HTMLAnchorElement;
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(activation).not.toHaveBeenCalled();
    expect(element.open).toBe(true);
  });

  it('renders real links, keeps disabled entries focusable and exposes separators', async () => {
    const { element } = await setup({ defaultOpen: true });
    const link = item(element, 'help');
    const disabled = item(element, 'sign-out') as HTMLButtonElement;
    expect(link?.localName).toBe('a');
    expect((link as HTMLAnchorElement).href).toBe('https://example.com/help');
    expect(disabled.disabled).toBe(false);
    expect(disabled.getAttribute('aria-disabled')).toBe('true');
    expect(item(element, 'section-break')?.getAttribute('role')).toBe('separator');
    disabled.focus();
    expect(element.shadowRoot?.activeElement).toBe(disabled);
  });

  it('activates enabled items and restores focus after committed action closure', async () => {
    const { element, trigger, popover } = await setup({ defaultOpen: true });
    const onActivation = vi.fn();
    const onOpen = vi.fn();
    element.addEventListener('cosm-item-activate', onActivation);
    element.addEventListener('cosm-open-change', onOpen);
    item(element, 'profile')?.click();
    await settle(element, popover);
    expect(onActivation).toHaveBeenCalledOnce();
    expect(onActivation.mock.calls[0]?.[0]).toMatchObject({
      detail: { id: 'profile' },
    });
    expect(onOpen.mock.calls[0]?.[0]).toMatchObject({ detail: { open: false } });
    expect(element.open).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it('does not activate disabled entries or separators', async () => {
    const { element } = await setup({ defaultOpen: true });
    const onActivation = vi.fn();
    element.addEventListener('cosm-item-activate', onActivation);
    item(element, 'sign-out')?.click();
    item(element, 'section-break')?.click();
    expect(onActivation).not.toHaveBeenCalled();
    expect(element.open).toBe(true);
  });

  it('closes on Escape and Tab while leaving outside focus with the outside target', async () => {
    const { element, popover } = await setup({ defaultOpen: true });
    const escapeEvent = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(escapeEvent);
    await settle(element, popover);
    expect(element.open).toBe(false);

    const outside = document.createElement('button');
    document.body.append(outside);
    mounted.push(outside);
    const next = await setup({ defaultOpen: true });
    outside.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    outside.focus();
    await settle(next.element, next.popover);
    expect(next.element.open).toBe(false);
    expect(document.activeElement).toBe(outside);
  });

  it('keeps an empty menu valid and dismissible', async () => {
    const { element, trigger, popover } = await setup({ items: [] });
    trigger.click();
    await settle(element, popover);
    const menu = element.shadowRoot?.querySelector<HTMLElement>('[role="menu"]');
    expect(element.shadowRoot?.activeElement).toBe(menu);
    menu?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    );
    await settle(element, popover);
    expect(element.open).toBe(false);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it.each([false, true])(
    'defers Tab dismissal without preventing focus movement (shift=%s)',
    async shiftKey => {
      const { element, trigger, popover } = await setup({ items: [] });
      trigger.click();
      await settle(element, popover);
      const menu = element.shadowRoot?.querySelector<HTMLElement>('[role="menu"]');
      const outside = document.createElement('button');
      document.body.append(outside);
      mounted.push(outside);
      vi.useFakeTimers();
      try {
        const event = new KeyboardEvent('keydown', {
          key: 'Tab',
          shiftKey,
          bubbles: true,
          cancelable: true,
        });
        menu?.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
        expect(element.open).toBe(true);
        outside.focus(); // happy-dom does not implement native Tab traversal.
        vi.runAllTimers();
        await settle(element, popover);
        expect(element.open).toBe(false);
        expect(document.activeElement).toBe(outside);
      } finally {
        vi.useRealTimers();
      }
    }
  );

  it('does not restore trigger focus when Tab closes after a refused controlled action', async () => {
    const { element, popover } = await setup({ open: true });
    const outside = document.createElement('button');
    document.body.append(outside);
    mounted.push(outside);
    item(element, 'profile')?.click();
    expect(element.open).toBe(true);
    const menu = element.shadowRoot?.querySelector<HTMLElement>('[role="menu"]');
    vi.useFakeTimers();
    try {
      menu?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      );
      outside.focus();
      element.addEventListener('cosm-open-change', () => {
        element.open = false;
      });
      vi.runAllTimers();
      await settle(element, popover);
      expect(element.open).toBe(false);
      expect(document.activeElement).toBe(outside);
    } finally {
      vi.useRealTimers();
    }
  });

  it('rejects duplicate IDs, empty labels and missing link destinations', async () => {
    const { element } = await setup();
    element.items = [
      { type: 'action', id: 'duplicate', label: 'One' },
      { type: 'separator', id: 'duplicate' },
    ];
    await expect(element.updateComplete).rejects.toThrow(/unique nonempty/);
  });

  it('restores attributes that it added to the consumer trigger when disconnected', async () => {
    const { element, trigger } = await setup();
    expect(trigger.id).toMatch(/^cosm-menu-/);
    element.remove();
    expect(trigger.hasAttribute('aria-haspopup')).toBe(false);
    expect(trigger.hasAttribute('aria-controls')).toBe(false);
    expect(trigger.hasAttribute('id')).toBe(false);
  });
});
