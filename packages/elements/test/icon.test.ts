import { iconContract, iconScenariosFor, propNames } from '@joralvmel/cosmos-core';
import { house } from '@joralvmel/cosmos-icons/house';
import { afterEach, describe, expect, it } from 'vitest';
import { CosmIcon } from '../src/components/icon/cosm-icon.js';
import { cleanup } from './fixture.js';

afterEach(cleanup);
afterEach(() => {
  document.querySelectorAll('cosm-icon').forEach(element => {
    element.remove();
  });
});

async function render(props: Partial<CosmIcon> = {}) {
  const host = document.createElement('cosm-icon') as CosmIcon;
  host.icon = house;
  Object.assign(host, props);
  document.body.append(host);
  await host.updateComplete;
  return host;
}

describe('cosm-icon: shared scenarios', () => {
  for (const scenario of iconScenariosFor('web')) {
    it(scenario.name, async () => {
      const el = await render(scenario.props);
      expect(el.size).toBe(scenario.expected.size);
      expect(el.color).toBe(scenario.expected.color);
      expect(el.variant).toBe(scenario.expected.variant);
      expect(el.getAttribute('variant')).toBe(scenario.expected.variant);
      const svg = el.shadowRoot?.querySelector('[part="icon"]');
      expect(svg?.getAttribute('aria-hidden')).toBe(scenario.expected.decorative ? 'true' : null);
      expect(svg?.getAttribute('role')).toBe(scenario.expected.decorative ? null : 'img');
      expect(svg?.getAttribute('aria-label')).toBe(scenario.expected.label ?? null);
      expect(svg?.getAttribute('color')).toBe(scenario.expected.color);
      expect(svg?.getAttribute('fill')).toBe(scenario.expected.filled ? 'currentColor' : 'none');
      expect(svg?.getAttribute('stroke')).toBe('currentColor');
    });
  }
});

describe('cosm-icon: contract drift', () => {
  it('exposes exactly the web props of the contract', () => {
    expect(Object.keys(CosmIcon.properties).sort()).toEqual(propNames(iconContract, 'web').sort());
  });

  it('has no events or state', () => {
    expect(iconContract.events).toEqual({});
    expect(iconContract.states).toEqual([]);
  });
});

describe('cosm-icon', () => {
  it('renders a structured decorative SVG without focusability', async () => {
    const el = await render();
    const svg = el.shadowRoot?.querySelector('svg');
    expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.hasAttribute('role')).toBe(false);
    expect(svg?.getAttribute('focusable')).toBe('false');
    expect(svg?.querySelectorAll('path').length).toBe(house.nodes.length);
    expect(el.hasAttribute('size')).toBe(true);
    expect(el.getAttribute('size')).toBe('md');
  });

  it('exposes informative icons as one named image', async () => {
    const el = await render({ label: '  Home ' });
    const svg = el.shadowRoot?.querySelector('svg');
    expect(svg?.getAttribute('role')).toBe('img');
    expect(svg?.getAttribute('aria-label')).toBe('Home');
    expect(svg?.hasAttribute('aria-hidden')).toBe(false);
  });

  it('becomes decorative again when the label is cleared', async () => {
    const el = await render({ label: 'Home' });
    el.label = '';
    await el.updateComplete;
    const svg = el.shadowRoot?.querySelector('svg');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.hasAttribute('role')).toBe(false);
    expect(svg?.hasAttribute('aria-label')).toBe(false);
  });

  it('surfaces a missing icon as an explicit alert instead of a successful empty SVG', async () => {
    const el = document.createElement('cosm-icon') as CosmIcon;
    document.body.append(el);
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('[role="alert"]')?.textContent).toContain(
      'requires a valid IconDefinition'
    );
    expect(el.shadowRoot?.querySelector('svg')).toBeNull();
  });

  it('reflects the visual size but does not add interactivity', async () => {
    const el = await render({ size: 'lg' });
    expect(el.getAttribute('size')).toBe('lg');
    expect(el.tabIndex).toBe(-1);
    expect(el.querySelectorAll('button,a,input')).toHaveLength(0);
  });

  it('supports numeric sizes and applies color as currentColor without replacing node fills', async () => {
    const icon = {
      name: 'cutout',
      viewBox: '0 0 24 24',
      nodes: [
        ['circle', { r: 5, fill: 'none' }],
        ['circle', { r: 1, fill: 'currentColor' }],
      ],
    } as const;
    const el = await render({ icon, size: 32, color: 'var(--cosm-danger)' });
    const svg = el.shadowRoot?.querySelector('svg');
    expect(el.style.getPropertyValue('--_cosm-icon-size')).toBe('32px');
    expect(svg?.getAttribute('color')).toBe('var(--cosm-danger)');
    expect(svg?.getAttribute('stroke')).toBe('currentColor');
    expect(svg?.getAttribute('fill')).toBe('none');
    expect(svg?.getAttribute('stroke-width')).toBe('2');
    const [cutout, dot] = svg?.querySelectorAll('circle') ?? [];
    expect(cutout?.getAttribute('fill')).toBe('none');
    expect(dot?.getAttribute('fill')).toBe('currentColor');
  });

  it('fills shapes with the icon color while explicit node fills still win', async () => {
    const icon = {
      name: 'cutout',
      viewBox: '0 0 24 24',
      nodes: [
        ['circle', { r: 5 }],
        ['circle', { r: 3, fill: 'none' }],
        ['circle', { r: 1, fill: 'currentColor' }],
      ],
    } as const;
    const el = await render({ icon, variant: 'filled', color: 'red' });
    const svg = el.shadowRoot?.querySelector('svg');
    expect(el.getAttribute('variant')).toBe('filled');
    expect(svg?.getAttribute('fill')).toBe('currentColor');
    expect(svg?.getAttribute('color')).toBe('red');
    const [shape, hole, dot] = [...(svg?.querySelectorAll('circle') ?? [])];
    // Shapes without their own fill inherit the root fill (currentColor = the icon color).
    expect(shape?.hasAttribute('fill')).toBe(false);
    expect(hole?.getAttribute('fill')).toBe('none');
    expect(dot?.getAttribute('fill')).toBe('currentColor');
    el.variant = 'outline';
    await el.updateComplete;
    expect(el.getAttribute('variant')).toBe('outline');
    expect(svg?.getAttribute('fill')).toBe('none');
  });

  it('reads the variant from the reflected attribute', async () => {
    const el = document.createElement('cosm-icon') as CosmIcon;
    el.icon = house;
    el.setAttribute('variant', 'filled');
    document.body.append(el);
    await el.updateComplete;
    expect(el.variant).toBe('filled');
    expect(el.shadowRoot?.querySelector('svg')?.getAttribute('fill')).toBe('currentColor');
  });

  it.each([
    { size: 0 },
    { variant: 'solid' },
    { color: '' },
    { color: 'url(https://example.com/a)' },
    { color: 'u\\72l(https://example.com/a)' },
    { color: 'javascript:alert(1)' },
    { color: 'red; background: blue' },
    { color: 'red\n' },
  ])('rejects invalid visual inputs', async props => {
    const el = document.createElement('cosm-icon') as CosmIcon;
    el.icon = house;
    Object.assign(el, props);
    document.body.append(el);
    await expect(el.updateComplete).rejects.toThrow();
  });
});
