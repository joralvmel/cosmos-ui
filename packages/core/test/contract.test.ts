import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  buttonContract,
  buttonScenarios,
  buttonScenariosFor,
  type ContractProps,
  contracts,
  defaults,
  dialogContract,
  eventNames,
  generateSnippets,
  getPressableState,
  iconContract,
  iconScenarios,
  propNames,
  supports,
} from '../src/index.js';

describe('contract helpers', () => {
  it('lists props per platform', () => {
    expect(propNames(buttonContract, 'web')).toContain('type');
    expect(propNames(buttonContract, 'native')).not.toContain('type');
  });

  it('maps events to platform names', () => {
    expect(eventNames(buttonContract, 'dom')).toEqual(['cosm-press']);
    expect(eventNames(buttonContract, 'react')).toEqual(['onPress']);
    expect(eventNames(buttonContract, 'angular')).toEqual(['press']);
    expect(eventNames(buttonContract, 'native')).toEqual(['onPress']);
  });

  it('reports supported platforms', () => {
    expect(supports(buttonContract, 'web')).toBe(true);
    const nativeOnly = { ...buttonContract, platforms: ['native'] as const };
    expect(supports(nativeOnly, 'web')).toBe(false);
    expect(supports(nativeOnly, 'native')).toBe(true);
  });

  it('exposes defaults', () => {
    expect(defaults(buttonContract, 'native')).toEqual({
      variant: 'solid',
      tone: 'primary',
      size: 'md',
      disabled: false,
      loading: false,
      fullWidth: false,
    });
    expect(propNames(buttonContract, 'native')).not.toContain('currentPage');
  });

  it('keeps Dialog fixed-centered without numeric or full-width props', () => {
    const removed = [
      'movable',
      'moveControlsLabel',
      'moveUpLabel',
      'moveDownLabel',
      'moveLeftLabel',
      'moveRightLabel',
      'moveCenterLabel',
      'maxWidth',
      'fullWidth',
    ];
    for (const platform of ['web', 'native'] as const) {
      const names = propNames(dialogContract, platform);
      for (const name of removed) expect(names).not.toContain(name);
    }
    expect(Object.keys(dialogContract.parts).filter(part => part.startsWith('move'))).toEqual([]);
    expect(Object.keys(dialogContract.cssProperties)).toContain('--cosm-dialog-max-width');
  });

  it('derives typed props from the contract', () => {
    type NativeProps = ContractProps<typeof buttonContract, 'native'>;
    expectTypeOf<NativeProps['variant']>().toEqualTypeOf<
      'solid' | 'soft' | 'outline' | 'ghost' | undefined
    >();
    expectTypeOf<NativeProps>().not.toHaveProperty('type');
  });

  it('resolves named reference props through an explicit external type map', () => {
    type IconShape = { name: string };
    type IconProps = ContractProps<typeof iconContract, 'web', { IconDefinition: IconShape }>;
    expectTypeOf<IconProps['icon']>().toEqualTypeOf<IconShape>();
    expectTypeOf<IconProps['size']>().toEqualTypeOf<'sm' | 'md' | 'lg' | number | undefined>();
    expectTypeOf<Record<never, never>>().not.toMatchTypeOf<IconProps>();
  });

  it('preserves explicit false values and emits reference-aware examples', () => {
    const snippets = generateSnippets(
      iconContract,
      { icon: 'house', label: 'Home' },
      'unused content'
    );
    expect(snippets.html).toContain("import { house } from '@joralvmel/cosmos-icons/house'");
    expect(snippets.react).toContain('label="Home"');
    expect(snippets.react).not.toContain('decorative');
    expect(snippets.native).toContain('icon={house}');
    expect(snippets.react).not.toContain('unused content');
    const dialog = generateSnippets(dialogContract, { closeOnEscape: false }, '');
    expect(dialog.html).toContain('dialog.closeOnEscape = false');
    expect(dialog.html).not.toContain('close-on-escape="false"');
    expect(dialog.react).toContain('closeOnEscape={false}');
    expect(dialog.angular).toContain('[closeOnEscape]="false"');
  });

  it('turns CSS color tokens into useTheme colors only in the native example', () => {
    const snippets = generateSnippets(
      iconContract,
      { icon: 'heart', color: 'var(--cosm-danger-subtle)' },
      ''
    );
    expect(snippets.react).toContain('color="var(--cosm-danger-subtle)"');
    expect(snippets.native).toContain("import { Icon, useTheme } from '@joralvmel/cosmos-native';");
    expect(snippets.native).toContain('const theme = useTheme();');
    expect(snippets.native).toContain("color={theme.colors['danger-subtle']}");
    expect(snippets.native).not.toContain('var(');
    const plain = generateSnippets(iconContract, { icon: 'heart', color: '#ff0000' }, '');
    expect(plain.native).toContain('color="#ff0000"');
    expect(plain.native).not.toContain('useTheme');
    const label = generateSnippets(
      iconContract,
      { icon: 'heart', label: 'var(--cosm-primary)' },
      ''
    );
    expect(label.native).toContain('label="var(--cosm-primary)"');
    expect(label.native).not.toContain('useTheme');
    const filled = generateSnippets(iconContract, { icon: 'heart', variant: 'filled' }, '');
    expect(filled.html).toContain('variant="filled"');
    expect(filled.react).toContain('variant="filled"');
    expect(filled.angular).toContain('variant="filled"');
    expect(filled.native).toContain('variant="filled"');
    const outline = generateSnippets(iconContract, { icon: 'heart', variant: 'outline' }, '');
    expect(outline.react).not.toContain('variant=');
  });
});

describe('contracts registry', () => {
  it('keeps names, tags and DOM events consistent', () => {
    for (const [key, contract] of Object.entries(contracts)) {
      expect(contract.name).toBe(key);
      expect(contract.tag).toBe(`cosm-${key}`);
      for (const event of Object.values(contract.events)) {
        expect(event.names.dom).toMatch(/^cosm-[a-z-]+$/);
        expect(event.names.react).toMatch(/^on[A-Z]/);
        expect(event.names.native).toMatch(/^on[A-Z]/);
      }
      for (const [name, spec] of Object.entries(contract.props)) {
        if (spec.type === 'enum') expect(spec.values, name).toContain(spec.default);
        if (spec.type === 'reference') expect(spec.reference).toBeTruthy();
      }
    }
  });

  describe('icon scenarios', () => {
    it('cover decorative defaults and informative usage without events or state', () => {
      expect(iconScenarios.map(scenario => scenario.expected.decorative)).toEqual([
        true,
        false,
        true,
        true,
        true,
        true,
        true,
        false,
      ]);
      for (const scenario of iconScenarios) {
        expect(scenario.expected.decorative).toBe(!scenario.props.label?.trim());
        expect(scenario.expected.variant).toBe(scenario.props.variant ?? 'outline');
        expect(scenario.expected.filled).toBe(scenario.expected.variant === 'filled');
      }
      expect(iconContract.props.variant).toMatchObject({
        values: ['outline', 'filled'],
        default: 'outline',
        reflect: true,
      });
      expect(propNames(iconContract, 'web')).toEqual(['icon', 'size', 'variant', 'color', 'label']);
      expect(iconContract.events).toEqual({});
      expect(iconContract.states).toEqual([]);
    });
  });
});

describe('getPressableState', () => {
  it.each([
    [{}, { interactive: true, disabled: false, busy: false }],
    [{ disabled: true }, { interactive: false, disabled: true, busy: false }],
    [{ loading: true }, { interactive: false, disabled: false, busy: true }],
    [
      { disabled: true, loading: true },
      { interactive: false, disabled: true, busy: false },
    ],
  ])('%j', (input, expected) => {
    expect(getPressableState(input)).toEqual(expected);
  });
});

describe('button scenarios', () => {
  it('have unique names and filter by platform', () => {
    const names = buttonScenarios.map(scenario => scenario.name);
    expect(new Set(names).size).toBe(names.length);
    expect(buttonScenariosFor('native').length).toBeLessThan(buttonScenariosFor('web').length);
  });

  it('agree with the headless state', () => {
    for (const scenario of buttonScenarios) {
      const state = getPressableState(scenario.props);
      expect(state.busy, scenario.name).toBe(scenario.expected.busy);
      expect(state.disabled, scenario.name).toBe(scenario.expected.disabled);
      if (!state.interactive) expect(scenario.expected.presses, scenario.name).toBe(0);
    }
  });
});
