import type { ContractProps, Platform } from '../contract.js';
import type { MenuReferences, menuContract } from './menu.js';

export type MenuAction =
  | { type: 'trigger' }
  | {
      type: 'key';
      key:
        | 'ArrowDown'
        | 'ArrowUp'
        | 'ArrowLeft'
        | 'ArrowRight'
        | 'Home'
        | 'End'
        | 'Escape'
        | 'Enter'
        | ' '
        | 'Tab'
        | 'Shift+Tab'
        | string;
    }
  | { type: 'activate'; id: string }
  | { type: 'outside' }
  | { type: 'back' }
  | { type: 'sync'; open: boolean };

export interface MenuChangeExpectation {
  open: boolean;
}

export interface MenuActivationExpectation {
  id: string;
  destination?: string;
}

export interface MenuScenario {
  name: string;
  props: ContractProps<typeof menuContract, 'web', MenuReferences<never>> &
    ContractProps<typeof menuContract, 'native', MenuReferences<never>>;
  actions: readonly MenuAction[];
  expected: {
    open: boolean;
    openAfterEachAction: readonly boolean[];
    changes: readonly MenuChangeExpectation[];
    activations: readonly MenuActivationExpectation[];
  };
  platforms?: readonly Platform[];
}

export const menuScenarioItems = [
  { type: 'action', id: 'profile', label: 'Profile' },
  { type: 'link', id: 'help', label: 'Help', href: 'https://example.com/help' },
  { type: 'separator', id: 'section-break' },
  { type: 'action', id: 'sign-out', label: 'Sign out', disabled: true },
] as const;

const opening = { open: true };
const closing = { open: false };

/** Shared state and activation cases, run by web, React, Angular and native drivers. */
export const menuScenarios: readonly MenuScenario[] = [
  {
    name: 'closed by default without a proposal',
    props: { items: menuScenarioItems },
    actions: [],
    expected: { open: false, openAfterEachAction: [], changes: [], activations: [] },
  },
  {
    name: 'defaultOpen initializes autonomous state',
    props: { items: menuScenarioItems, defaultOpen: true },
    actions: [],
    expected: { open: true, openAfterEachAction: [], changes: [], activations: [] },
  },
  {
    name: 'trigger toggles autonomous state',
    props: { items: menuScenarioItems },
    actions: [{ type: 'trigger' }, { type: 'trigger' }],
    expected: {
      open: false,
      openAfterEachAction: [true, false],
      changes: [opening, closing],
      activations: [],
    },
  },
  {
    name: 'controlled false proposes open and waits for owner synchronization',
    props: { items: menuScenarioItems, open: false },
    actions: [{ type: 'trigger' }, { type: 'sync', open: true }],
    expected: {
      open: true,
      openAfterEachAction: [false, true],
      changes: [opening],
      activations: [],
    },
  },
  {
    name: 'controlled close waits for owner synchronization',
    props: { items: menuScenarioItems, open: true },
    actions: [
      { type: 'key', key: 'Escape' },
      { type: 'sync', open: false },
    ],
    expected: {
      open: false,
      openAfterEachAction: [true, false],
      changes: [closing],
      activations: [],
    },
    platforms: ['web', 'react', 'angular'],
  },
  {
    name: 'action activation includes its stable id and proposes close',
    props: { items: menuScenarioItems, defaultOpen: true },
    actions: [{ type: 'activate', id: 'profile' }],
    expected: {
      open: false,
      openAfterEachAction: [false],
      changes: [closing],
      activations: [{ id: 'profile' }],
    },
  },
  {
    name: 'link activation includes its destination',
    props: { items: menuScenarioItems, defaultOpen: true },
    actions: [{ type: 'activate', id: 'help' }],
    expected: {
      open: false,
      openAfterEachAction: [false],
      changes: [closing],
      activations: [{ id: 'help', destination: 'https://example.com/help' }],
    },
  },
  {
    name: 'disabled entries and separators never activate',
    props: { items: menuScenarioItems, defaultOpen: true },
    actions: [
      { type: 'activate', id: 'sign-out' },
      { type: 'activate', id: 'section-break' },
    ],
    expected: {
      open: true,
      openAfterEachAction: [true, true],
      changes: [],
      activations: [],
    },
  },
  {
    name: 'empty menus are valid and can be dismissed',
    props: { items: [], defaultOpen: true },
    actions: [{ type: 'key', key: 'Escape' }],
    expected: {
      open: false,
      openAfterEachAction: [false],
      changes: [closing],
      activations: [],
    },
    platforms: ['web', 'react', 'angular'],
  },
  {
    name: 'Android Back proposes closure',
    props: { items: menuScenarioItems, defaultOpen: true },
    actions: [{ type: 'back' }],
    expected: {
      open: false,
      openAfterEachAction: [false],
      changes: [closing],
      activations: [],
    },
    platforms: ['native'],
  },
];

export const menuScenariosFor = (platform: Platform) =>
  menuScenarios.filter(scenario => !scenario.platforms || scenario.platforms.includes(platform));
