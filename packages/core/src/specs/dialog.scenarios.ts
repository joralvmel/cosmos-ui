import type { ContractProps, Platform } from '../contract.js';
import type { DialogCloseReason, DialogReferences, dialogContract } from './dialog.js';

export type DialogAction =
  | { type: 'open' | 'action' | 'close-button' | 'escape' | 'back' | 'backdrop'; cancel?: boolean }
  | { type: 'sync'; open: boolean }
  | { type: 'set-default'; defaultOpen: boolean };

export interface DialogScenario {
  name: string;
  props: ContractProps<typeof dialogContract, 'native', DialogReferences<unknown>> &
    ContractProps<typeof dialogContract, 'web', DialogReferences<unknown>>;
  actions: readonly DialogAction[];
  expected: {
    openAfterEachAction: readonly boolean[];
    changes: readonly { open: boolean; reason: DialogCloseReason; canceled: boolean }[];
  };
  platforms?: readonly Platform[];
}

const close = (reason: DialogCloseReason, canceled = false) => ({ open: false, reason, canceled });
const opening = { open: true, reason: 'action', canceled: false } as const;

/** Platform-independent proposals and state ownership. Focus and modal semantics require platform tests. */
export const dialogScenarios: readonly DialogScenario[] = [
  {
    name: 'closed by default',
    props: {},
    actions: [],
    expected: { openAfterEachAction: [], changes: [] },
  },
  {
    name: 'autonomous open and action close',
    props: {},
    actions: [{ type: 'open' }, { type: 'action' }],
    expected: { openAfterEachAction: [true, false], changes: [opening, close('action')] },
  },
  {
    name: 'default open only initializes once',
    props: { defaultOpen: true },
    actions: [{ type: 'set-default', defaultOpen: false }],
    expected: { openAfterEachAction: [true], changes: [] },
  },
  {
    name: 'controlled false is not overridden by defaultOpen',
    props: { open: false, defaultOpen: true },
    actions: [{ type: 'open' }],
    expected: { openAfterEachAction: [false], changes: [opening] },
  },
  {
    name: 'controlled acceptance requires owner sync',
    props: { open: false },
    actions: [
      { type: 'open' },
      { type: 'sync', open: true },
      { type: 'action' },
      { type: 'sync', open: false },
    ],
    expected: {
      openAfterEachAction: [false, true, true, false],
      changes: [opening, close('action')],
    },
  },
  ...(['close-button', 'action'] as const).flatMap(reason =>
    [false, true].map(
      cancel =>
        ({
          name: `${reason} ${cancel ? 'canceled' : 'committed'}`,
          props: { defaultOpen: true },
          actions: [{ type: reason, cancel }],
          expected: { openAfterEachAction: [cancel], changes: [close(reason, cancel)] },
        }) satisfies DialogScenario
    )
  ),
  {
    name: 'backdrop does not dismiss by default',
    props: { defaultOpen: true },
    actions: [{ type: 'backdrop' }],
    expected: { openAfterEachAction: [true], changes: [] },
  },
  {
    name: 'enabled backdrop requests close',
    props: { defaultOpen: true, closeOnBackdropPress: true },
    actions: [{ type: 'backdrop' }],
    expected: { openAfterEachAction: [false], changes: [close('backdrop')] },
  },
  {
    name: 'Escape requests close',
    props: { defaultOpen: true },
    actions: [{ type: 'escape' }],
    expected: { openAfterEachAction: [false], changes: [close('escape')] },
    platforms: ['web', 'react', 'angular'],
  },
  {
    name: 'disabled Escape does not close',
    props: { defaultOpen: true, closeOnEscape: false },
    actions: [{ type: 'escape' }],
    expected: { openAfterEachAction: [true], changes: [] },
    platforms: ['web', 'react', 'angular'],
  },
  {
    name: 'Android Back requests close',
    props: { defaultOpen: true },
    actions: [{ type: 'back' }],
    expected: { openAfterEachAction: [false], changes: [close('back')] },
    platforms: ['native'],
  },
  {
    name: 'disabled Android Back does not close',
    props: { defaultOpen: true, closeOnAndroidBack: false },
    actions: [{ type: 'back' }],
    expected: { openAfterEachAction: [true], changes: [] },
    platforms: ['native'],
  },
];

export const dialogScenariosFor = (platform: Platform) =>
  dialogScenarios.filter(scenario => !scenario.platforms || scenario.platforms.includes(platform));

/** Layout expectations are independent of platform rendering and focus mechanics. */
export interface DialogLayoutScenario {
  name: string;
  props: Pick<DialogScenario['props'], 'size' | 'presentation' | 'responsiveFullscreen'>;
  viewportWidth: number;
  /** maxWidth is the effective standard maximum, or null when fullscreen. */
  expected: { fullscreen: boolean; maxWidth: number | null };
}

export const dialogLayoutScenarios: readonly DialogLayoutScenario[] = [
  {
    name: 'default medium',
    props: {},
    viewportWidth: 1200,
    expected: { fullscreen: false, maxWidth: 640 },
  },
  {
    name: 'small maximum',
    props: { size: 'sm' },
    viewportWidth: 1200,
    expected: { fullscreen: false, maxWidth: 400 },
  },
  {
    name: 'large maximum',
    props: { size: 'lg' },
    viewportWidth: 1200,
    expected: { fullscreen: false, maxWidth: 960 },
  },
  {
    name: 'responsive fullscreen below boundary',
    props: { responsiveFullscreen: true },
    viewportWidth: 639,
    expected: { fullscreen: true, maxWidth: null },
  },
  {
    name: 'responsive boundary remains standard',
    props: { responsiveFullscreen: true },
    viewportWidth: 640,
    expected: { fullscreen: false, maxWidth: 640 },
  },
  {
    name: 'explicit fullscreen wins',
    props: { presentation: 'fullscreen', size: 'sm' },
    viewportWidth: 1200,
    expected: { fullscreen: true, maxWidth: null },
  },
];
