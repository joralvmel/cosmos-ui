import type { Platform } from '../contract.js';

export interface IconScenario {
  name: string;
  props: {
    size?: 'sm' | 'md' | 'lg' | number;
    variant?: 'outline' | 'filled';
    label?: string;
    color?: string;
  };
  /**
   * `decorative` is derived: an icon is informative only with a nonempty trimmed label.
   * `filled` is derived from `variant`: filled icons paint their shapes with the resolved color.
   */
  expected: {
    size: 'sm' | 'md' | 'lg' | number;
    variant: 'outline' | 'filled';
    label?: string;
    decorative: boolean;
    color: string;
    filled: boolean;
  };
  platforms?: readonly Platform[];
}

/** Shared rendering and accessibility scenarios, run by every platform. */
export const iconScenarios: readonly IconScenario[] = [
  {
    name: 'uses the medium decorative default',
    props: {},
    expected: {
      size: 'md',
      variant: 'outline',
      decorative: true,
      color: 'currentColor',
      filled: false,
    },
  },
  {
    name: 'becomes informative with a nonempty label',
    props: { size: 'sm', label: 'Home' },
    expected: {
      size: 'sm',
      variant: 'outline',
      decorative: false,
      label: 'Home',
      color: 'currentColor',
      filled: false,
    },
  },
  {
    name: 'stays decorative with a blank label',
    props: { label: '   ' },
    expected: {
      size: 'md',
      variant: 'outline',
      decorative: true,
      color: 'currentColor',
      filled: false,
    },
  },
  {
    name: 'supports a large decorative icon',
    props: { size: 'lg' },
    expected: {
      size: 'lg',
      variant: 'outline',
      decorative: true,
      color: 'currentColor',
      filled: false,
    },
  },
  {
    name: 'supports a numeric decorative size',
    props: { size: 32 },
    expected: {
      size: 32,
      variant: 'outline',
      decorative: true,
      color: 'currentColor',
      filled: false,
    },
  },
  {
    name: 'applies an explicit color',
    props: { color: '#ff0000' },
    expected: { size: 'md', variant: 'outline', decorative: true, color: '#ff0000', filled: false },
  },
  {
    name: 'fills shapes with the inherited color in the filled variant',
    props: { variant: 'filled' },
    expected: {
      size: 'md',
      variant: 'filled',
      decorative: true,
      color: 'currentColor',
      filled: true,
    },
  },
  {
    name: 'fills an informative icon with an explicit color',
    props: { variant: 'filled', color: '#ff0000', label: 'Favorite' },
    expected: {
      size: 'md',
      variant: 'filled',
      decorative: false,
      label: 'Favorite',
      color: '#ff0000',
      filled: true,
    },
  },
];

export const iconScenariosFor = (platform: Platform) =>
  iconScenarios.filter(scenario => !scenario.platforms || scenario.platforms.includes(platform));
