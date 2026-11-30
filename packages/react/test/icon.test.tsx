import { iconContract, iconScenariosFor, propNames } from '@joralvmel/cosmos-core';
import type { CosmIcon } from '@joralvmel/cosmos-elements/icon';
import { house } from '@joralvmel/cosmos-icons/house';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { Icon, type IconProps, iconEvents } from '../src/index.js';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root | undefined;
let container: HTMLElement | undefined;

async function render(props: IconProps) {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root?.render(<Icon {...props} />));
  const el = container.querySelector('cosm-icon') as CosmIcon;
  await el.updateComplete;
  return el;
}

afterEach(async () => {
  await act(async () => root?.unmount());
  container?.remove();
});

describe('Icon: shared scenarios', () => {
  for (const scenario of iconScenariosFor('react')) {
    it(scenario.name, async () => {
      const el = await render({ icon: house, ...scenario.props });
      expect(el.size).toBe(scenario.expected.size);
      expect(el.color).toBe(scenario.expected.color);
      expect(el.variant).toBe(scenario.expected.variant);
      expect(el.shadowRoot?.querySelector('svg')?.getAttribute('fill')).toBe(
        scenario.expected.filled ? 'currentColor' : 'none'
      );
      expect(el.shadowRoot?.querySelector('svg')?.getAttribute('aria-hidden')).toBe(
        scenario.expected.decorative ? 'true' : null
      );
    });
  }
});

describe('Icon: contract drift', () => {
  it('has no event props and forwards every contract prop', async () => {
    expect(Object.keys(iconEvents)).toEqual([]);
    const el = await render({ icon: house });
    for (const name of propNames(iconContract, 'react')) expect(name in el, name).toBe(true);
  });
});

describe('Icon', () => {
  it('forwards the structured definition and label unchanged', async () => {
    const el = await render({ icon: house, label: 'Home' });
    expect(el.icon).toBe(house);
    expect(el.shadowRoot?.querySelector('svg')?.getAttribute('role')).toBe('img');
    expect(el.shadowRoot?.querySelector('svg')?.getAttribute('aria-label')).toBe('Home');
  });

  it('forwards numeric size, variant and color', async () => {
    const el = await render({ icon: house, size: 32, variant: 'filled', color: 'red' });
    expect(el.size).toBe(32);
    expect(el.variant).toBe('filled');
    expect(el.getAttribute('variant')).toBe('filled');
    expect(el.color).toBe('red');
    expect(el.shadowRoot?.querySelector('svg')?.getAttribute('color')).toBe('red');
  });
});
