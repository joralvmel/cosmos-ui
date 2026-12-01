import { iconContract, iconScenariosFor, propNames } from '@joralvmel/cosmos-core';
import { brainCircuit } from '@joralvmel/cosmos-icons/brain-circuit';
import { house } from '@joralvmel/cosmos-icons/house';
import { defaultThemeName, getNativeTheme } from '@joralvmel/cosmos-tokens/native';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Platform } from 'react-native';
import { afterEach, describe, expect, it } from 'vitest';
import { Icon, iconPropNames } from '../src/index.js';
import { IconColorContext } from '../src/internal/icon-color.js';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root | undefined;
let container: HTMLElement | undefined;

async function render(node: ReactNode) {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root?.render(node));
  return container.querySelector('svg');
}

afterEach(async () => {
  await act(async () => root?.unmount());
  container?.remove();
  Platform.OS = 'web';
});

describe('Icon (native): shared scenarios', () => {
  for (const scenario of iconScenariosFor('native')) {
    it(scenario.name, async () => {
      const svg = await render(<Icon icon={house} {...scenario.props} />);
      expect(svg?.getAttribute('width')).toBe(
        String(
          typeof scenario.expected.size === 'number'
            ? scenario.expected.size
            : { sm: 16, md: 20, lg: 24 }[scenario.expected.size]
        )
      );
      expect(svg?.getAttribute('aria-label')).toBe(scenario.expected.label ?? null);
      expect(svg?.getAttribute('aria-hidden')).toBe(scenario.expected.decorative ? 'true' : null);
      const paint =
        scenario.expected.color === 'currentColor'
          ? getNativeTheme(defaultThemeName, 'light').colors.fg
          : scenario.expected.color;
      expect(svg?.getAttribute('stroke')).toBe(paint);
      expect(svg?.getAttribute('fill')).toBe(scenario.expected.filled ? paint : 'none');
    });
  }
});

describe('Icon (native): contract drift', () => {
  it('handles exactly the native props of the contract', () => {
    expect([...iconPropNames].sort()).toEqual(propNames(iconContract, 'native').sort());
  });
});

describe('Icon (native)', () => {
  it('marks informative artwork with a single image name', async () => {
    const svg = await render(<Icon icon={house} label=" Home " />);
    expect(svg?.getAttribute('role')).toBe('img');
    expect(svg?.getAttribute('aria-label')).toBe('Home');
    expect(svg?.getAttribute('stroke')).toBeTruthy();
  });

  it('keeps blank labels decorative', async () => {
    const svg = await render(<Icon icon={house} label="  " />);
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.hasAttribute('role')).toBe(false);
  });

  it('sends native accessibility props for decorative and informative icons', async () => {
    Platform.OS = 'ios';
    const decorative = await render(<Icon icon={house} />);
    expect(decorative?.getAttribute('data-accessible')).toBe('false');
    expect(decorative?.getAttribute('data-hidden-ios')).toBe('true');
    expect(decorative?.getAttribute('data-hidden-android')).toBe('no-hide-descendants');
    await act(async () => root?.unmount());
    Platform.OS = 'android';
    const meaningful = await render(<Icon icon={house} label="Home" />);
    expect(meaningful?.getAttribute('data-accessible')).toBe('true');
    expect(meaningful?.getAttribute('data-hidden-ios')).toBe('false');
    expect(meaningful?.getAttribute('data-hidden-android')).toBe('yes');
    expect(meaningful?.getAttribute('role')).toBe('img');
  });

  it('applies color to the stroke and currentColor fills with the standard width', async () => {
    const svg = await render(<Icon icon={brainCircuit} size={32} color="red" />);
    expect(svg?.getAttribute('width')).toBe('32');
    expect(svg?.getAttribute('stroke')).toBe('red');
    expect(svg?.getAttribute('color')).toBe('red');
    expect(svg?.getAttribute('fill')).toBe('none');
    expect(svg?.getAttribute('stroke-width')).toBe('2');
    expect(svg?.querySelector('[fill="currentColor"]')).not.toBeNull();
  });

  it('fills shapes with the resolved paint while explicit node fills still win', async () => {
    const icon = {
      name: 'cutout',
      viewBox: '0 0 24 24',
      nodes: [
        ['circle', { r: 5 }],
        ['circle', { r: 3, fill: 'none' }],
      ],
    } as const;
    const svg = await render(<Icon icon={icon} variant="filled" color="red" />);
    expect(svg?.getAttribute('fill')).toBe('red');
    expect(svg?.getAttribute('stroke')).toBe('red');
    const [shape, hole] = [...(svg?.querySelectorAll('circle') ?? [])];
    expect(shape?.hasAttribute('fill')).toBe(false);
    expect(hole?.getAttribute('fill')).toBe('none');
    await act(async () => root?.unmount());
    const inherited = await render(
      <IconColorContext value="blue">
        <Icon icon={house} variant="filled" />
      </IconColorContext>
    );
    expect(inherited?.getAttribute('fill')).toBe('blue');
  });

  it('rejects an unknown variant', async () => {
    await expect(render(<Icon icon={house} variant={'solid' as 'filled'} />)).rejects.toThrow(
      /variant/
    );
  });

  it('resolves currentColor to the theme foreground or the parent control color', async () => {
    const svg = await render(<Icon icon={brainCircuit} />);
    const fg = getNativeTheme(defaultThemeName, 'light').colors.fg;
    expect(svg?.getAttribute('color')).toBe(fg);
    expect(svg?.getAttribute('stroke')).toBe(fg);
    await act(async () => root?.unmount());
    const inherited = await render(
      <IconColorContext value="blue">
        <Icon icon={house} />
      </IconColorContext>
    );
    expect(inherited?.getAttribute('stroke')).toBe('blue');
  });

  it.each([
    'url(https://example.com/x)',
    'u\\72l(https://example.com/x)',
    'javascript:alert(1)',
    'red; opacity: 0',
    'red\n',
    '',
  ])('rejects unsafe color %j', async color => {
    await expect(render(<Icon icon={house} color={color} />)).rejects.toThrow(/color/);
  });

  it('rejects invalid dimensions', async () => {
    await expect(render(<Icon icon={house} size={0} />)).rejects.toThrow(/size/);
  });
});
