import {
  type DialogAction,
  type DialogHandle,
  type DialogOpenChangeDetail,
  dialogContract,
  dialogLayoutScenarios,
  dialogScenariosFor,
  propNames,
} from '@joralvmel/cosmos-core';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { Dialog, type DialogProps, dialogPropNames } from '../src/index.js';
import {
  __accessibilityFocusCalls,
  __accessibilityFocusedNodes,
  __dispatchModalRequestClose,
  __resetLayouts,
  __setPlatformOS,
  __setReducedMotion,
  __setWindowDimensions,
} from './react-native.mock.js';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root | undefined;
let container: HTMLElement | undefined;

async function render(node: ReactNode) {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root?.render(node));
  return container;
}

function target<T extends HTMLElement = HTMLElement>(testID: string): T {
  const element = document.body.querySelector<T>(`[data-testid="${testID}"]`);
  if (!element) throw new Error(`Missing Dialog target: ${testID}`);
  return element;
}

async function renderScenario(
  scenarioProps: DialogProps,
  handle: { current: DialogHandle | null },
  onProposal: (detail: DialogOpenChangeDetail) => void,
  controlledOpen: boolean | undefined,
  defaultOpen: boolean | undefined
) {
  await act(async () => {
    root?.render(
      <Dialog
        {...scenarioProps}
        open={controlledOpen}
        defaultOpen={defaultOpen}
        title="Dialog title"
        testID="subject"
        ref={handle}
        onOpenChange={onProposal}
      >
        Dialog body
      </Dialog>
    );
  });
}

async function performScenarioAction(
  action: DialogAction,
  handle: { current: DialogHandle | null },
  syncOpen: (open: boolean) => Promise<void>,
  setDefault: (open: boolean) => Promise<void>
) {
  await act(async () => {
    switch (action.type) {
      case 'open':
        handle.current?.requestOpen();
        break;
      case 'action':
        handle.current?.requestClose();
        break;
      case 'close-button':
        target<HTMLButtonElement>('subject-close').click();
        break;
      case 'escape':
        document.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
        );
        document.dispatchEvent(
          new KeyboardEvent('keyup', { key: 'Escape', bubbles: true, cancelable: true })
        );
        break;
      case 'back':
        __dispatchModalRequestClose();
        break;
      case 'backdrop':
        target<HTMLButtonElement>('subject-backdrop').click();
        break;
      case 'sync':
        await syncOpen(action.open);
        break;
      case 'set-default':
        await setDefault(action.defaultOpen);
        break;
    }
  });
}

afterEach(async () => {
  await act(async () => root?.unmount());
  container?.remove();
  container = undefined;
  root = undefined;
  __setPlatformOS('web');
  __setReducedMotion(false);
  __setWindowDimensions();
  __resetLayouts();
  __accessibilityFocusCalls.length = 0;
  __accessibilityFocusedNodes.length = 0;
});

describe('Dialog (native): shared scenarios', () => {
  for (const scenario of dialogScenariosFor('native')) {
    it(scenario.name, async () => {
      if (scenario.actions.some(action => action.type === 'back')) __setPlatformOS('android');
      const handle: { current: DialogHandle | null } = { current: null };
      const changes: { open: boolean; reason: string; canceled: boolean }[] = [];
      let controlledOpen = scenario.props.open;
      let defaultOpen = scenario.props.defaultOpen;
      let cancel = false;
      const onProposal = (detail: DialogOpenChangeDetail) => {
        if (detail.open === false && cancel) detail.preventDefault();
        changes.push({
          open: detail.open,
          reason: detail.reason,
          canceled: detail.open === false && detail.defaultPrevented,
        });
        cancel = false;
      };
      const props = scenario.props as DialogProps;
      await render(
        <Dialog
          {...props}
          open={controlledOpen}
          defaultOpen={defaultOpen}
          title="Dialog title"
          onOpenChange={onProposal}
          ref={handle}
          testID="subject"
        >
          Dialog body
        </Dialog>
      );
      for (let index = 0; index < scenario.actions.length; index += 1) {
        const action = scenario.actions[index];
        if (!action) continue;
        cancel = 'cancel' in action && Boolean(action.cancel);
        await performScenarioAction(
          action,
          handle,
          async next => {
            controlledOpen = next;
            await renderScenario(props, handle, onProposal, controlledOpen, defaultOpen);
          },
          async next => {
            defaultOpen = next;
            await renderScenario(props, handle, onProposal, controlledOpen, defaultOpen);
          }
        );
        expect(Boolean(document.body.querySelector('[data-testid="subject"]'))).toBe(
          scenario.expected.openAfterEachAction[index]
        );
      }
      expect(changes).toEqual(scenario.expected.changes);
    });
  }
});

describe('Dialog (native): contract drift', () => {
  it('handles exactly the native props of the contract', () => {
    expect([...dialogPropNames].sort()).toEqual(propNames(dialogContract, 'native').sort());
  });
});

describe('Dialog (native)', () => {
  it('renders a named modal with localized 44-point close action and separate body/actions', async () => {
    await render(
      <Dialog
        defaultOpen
        title="Confirm booking"
        description="Review the details before continuing."
        closeLabel="Cerrar diálogo"
        testID="subject"
        actions={<button type="button">Confirm booking</button>}
      >
        <p>Booking details</p>
      </Dialog>
    );
    const surface = target('subject');
    const modal = target('subject-modal');
    const labelId = modal.getAttribute('aria-labelledby');
    expect(modal.getAttribute('role')).toBe('dialog');
    expect(modal.getAttribute('aria-modal')).toBe('true');
    expect(surface.getAttribute('role')).toBeNull();
    expect(labelId).toBeTruthy();
    expect(document.getElementById(labelId ?? '')?.textContent).toBe('Confirm booking');
    const descriptionId = modal.getAttribute('aria-describedby');
    expect(descriptionId).toBeTruthy();
    expect(document.getElementById(descriptionId ?? '')?.textContent).toContain(
      'Review the details'
    );
    expect(target('subject-body').textContent).toContain('Booking details');
    expect(target('subject-actions').textContent).toContain('Confirm booking');
    const close = target<HTMLButtonElement>('subject-close');
    expect(close.getAttribute('aria-label')).toBe('Cerrar diálogo');
    expect(close.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    const closeStyle = JSON.parse(close.getAttribute('data-style') ?? '{}') as {
      minHeight?: number;
      minWidth?: number;
    };
    expect(closeStyle.minHeight).toBeGreaterThanOrEqual(44);
    expect(closeStyle.minWidth).toBeGreaterThanOrEqual(44);
  });

  it('sizes standard content to the available maximum and supports fullscreen', async () => {
    await render(
      <Dialog
        defaultOpen
        size="sm"
        title="Standard"
        testID="standard"
        actions={<button type="button">Done</button>}
      >
        A short body
      </Dialog>
    );
    const standardStyle = JSON.parse(target('standard').getAttribute('data-style') ?? '{}') as {
      maxWidth?: number;
    };
    expect(standardStyle.maxWidth).toBeLessThanOrEqual(400);
    await act(async () => root?.unmount());
    container?.remove();
    root = undefined;
    container = undefined;
    await render(
      <Dialog
        defaultOpen
        presentation="fullscreen"
        style={{ maxWidth: 200 }}
        title="Full screen"
        testID="fullscreen"
      >
        Long content
      </Dialog>
    );
    const fullscreenStyle = JSON.parse(target('fullscreen').getAttribute('data-style') ?? '{}') as {
      width?: string;
      height?: string;
      borderRadius?: number;
      flex?: number;
    };
    expect(fullscreenStyle).toMatchObject({
      width: '100%',
      height: '100%',
      borderRadius: 0,
      flex: 1,
    });
  });

  it('lets a consumer surface style override the width within the viewport', async () => {
    const styleOf = () =>
      JSON.parse(target('subject').getAttribute('data-style') ?? '{}') as {
        width?: string;
        maxWidth?: number;
      };
    const remount = async (node: ReactNode) => {
      await act(async () => root?.unmount());
      container?.remove();
      root = undefined;
      container = undefined;
      await render(node);
    };
    __setWindowDimensions({ width: 1200, height: 800 });
    await render(
      <Dialog defaultOpen size="sm" style={{ maxWidth: 720 }} title="Wide" testID="subject">
        Body
      </Dialog>
    );
    expect(styleOf().maxWidth).toBe(720);
    await remount(
      <Dialog defaultOpen style={{ width: '100%' }} title="Fill" testID="subject">
        Body
      </Dialog>
    );
    expect(styleOf()).toMatchObject({ width: '100%', maxWidth: 640 });
    __setWindowDimensions({ width: 500, height: 800 });
    await remount(
      <Dialog defaultOpen style={{ maxWidth: 720 }} title="Clamped" testID="subject">
        Body
      </Dialog>
    );
    expect(styleOf().maxWidth).toBe(500 - 2 * 16);
  });

  it('applies semantic sizes and responsive fullscreen', async () => {
    for (const scenario of dialogLayoutScenarios) {
      __setWindowDimensions({ width: scenario.viewportWidth, height: 800 });
      await render(
        <Dialog {...scenario.props} defaultOpen title={scenario.name} testID="subject">
          Body
        </Dialog>
      );
      const style = JSON.parse(target('subject').getAttribute('data-style') ?? '{}') as {
        width?: string;
        height?: string;
        maxWidth?: number;
      };
      expect(style.maxWidth ?? null).toBe(
        scenario.expected.fullscreen
          ? null
          : Math.min(
              scenario.expected.maxWidth ?? Number.POSITIVE_INFINITY,
              scenario.viewportWidth - 2 * 16
            )
      );
      expect(style.width === '100%').toBe(scenario.expected.fullscreen);
      if (scenario.expected.fullscreen) expect(style.height).toBe('100%');
      expect(document.body.querySelector('[data-testid^="subject-move"]')).toBeNull();
      await act(async () => root?.unmount());
      container?.remove();
      root = undefined;
      container = undefined;
    }
  });

  it('keeps focus within the web modal, makes the background inert, and restores focus on close', async () => {
    __setPlatformOS('web');
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    await act(async () =>
      root?.render(
        <div>
          <button type="button" data-testid="invoker">
            Open
          </button>
        </div>
      )
    );
    const invoker = target<HTMLButtonElement>('invoker');
    await act(async () => invoker.focus());
    await act(async () =>
      root?.render(
        <div>
          <button type="button" data-testid="invoker">
            Open
          </button>
          <Dialog
            defaultOpen
            title="Web modal"
            testID="subject"
            actions={
              <button type="button" data-testid="last-action">
                Continue
              </button>
            }
          >
            <button type="button" data-testid="first-action">
              First
            </button>
          </Dialog>
        </div>
      )
    );
    const first = target<HTMLButtonElement>('first-action');
    const last = target<HTMLButtonElement>('last-action');
    expect(document.activeElement).toBe(first);
    expect(container?.inert).toBe(true);
    expect(container?.getAttribute('aria-hidden')).toBe('true');
    await act(async () => {
      last.focus();
      last.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      );
    });
    expect(document.activeElement).toBe(target<HTMLButtonElement>('subject-close'));
    await act(async () => {
      target<HTMLButtonElement>('subject-close').focus();
      target<HTMLButtonElement>('subject-close').dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Tab',
          shiftKey: true,
          bubbles: true,
          cancelable: true,
        })
      );
    });
    expect(document.activeElement).toBe(last);
    await act(async () => target<HTMLButtonElement>('subject-close').click());
    expect(document.activeElement).toBe(invoker);
    expect(container?.inert).toBe(false);
    expect(container?.hasAttribute('aria-hidden')).toBe(false);
  });

  it('keeps visibility and focus when a close request is synchronously canceled', async () => {
    const handle: { current: DialogHandle | null } = { current: null };
    let activeBeforeClose: Element | null = null;
    await render(
      <>
        <button type="button" data-testid="invoker">
          Open
        </button>
        <Dialog
          defaultOpen
          title="Cancelable"
          testID="subject"
          ref={handle}
          onOpenChange={detail => {
            if (detail.open === false) detail.preventDefault();
          }}
        >
          <button type="button" data-testid="inside">
            Stay here
          </button>
        </Dialog>
      </>
    );
    await act(async () => target<HTMLButtonElement>('inside').focus());
    activeBeforeClose = document.activeElement;
    await act(async () => handle.current?.requestClose());
    expect(target('subject')).toBeTruthy();
    expect(document.activeElement).toBe(activeBeforeClose);
  });

  it('uses the consumer initial-focus target when it is mounted inside the dialog', async () => {
    const focusTarget: { current: HTMLElement | null } = { current: null };
    await render(
      <Dialog defaultOpen title="Initial focus" testID="subject" initialFocusTarget={focusTarget}>
        <button
          ref={node => {
            focusTarget.current = node;
          }}
          type="button"
          data-testid="focus-target"
        >
          Focus me
        </button>
      </Dialog>
    );
    expect(document.activeElement).toBe(target<HTMLButtonElement>('focus-target'));
  });

  it('uses the React Native Web modal Escape request and preserves child handling', async () => {
    __setPlatformOS('web');
    let closeReason: string | undefined;
    await render(
      <Dialog
        defaultOpen
        title="Escape behavior"
        testID="subject"
        onOpenChange={detail => {
          if (detail.open === false) closeReason = detail.reason;
        }}
      >
        <button type="button" data-testid="escape-button">
          Close on Escape
        </button>
      </Dialog>
    );
    const escapeButton = target<HTMLButtonElement>('escape-button');
    await act(async () => {
      escapeButton.focus();
      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      );
      document.dispatchEvent(
        new KeyboardEvent('keyup', { key: 'Escape', bubbles: true, cancelable: true })
      );
    });
    expect(closeReason).toBe('escape');
    expect(document.body.querySelector('[data-testid="subject"]')).toBeNull();

    await act(async () => root?.unmount());
    container?.remove();
    root = undefined;
    container = undefined;
    await render(
      <Dialog
        defaultOpen
        title="Escape handled by child"
        testID="subject"
        onOpenChange={detail => {
          if (detail.open === false) closeReason = detail.reason;
        }}
      >
        <button
          type="button"
          data-testid="child-handled"
          onKeyDown={event => {
            if (event.key === 'Escape') event.preventDefault();
          }}
        >
          Keep open
        </button>
      </Dialog>
    );
    const previousReason = closeReason;
    const childHandled = target<HTMLButtonElement>('child-handled');
    await act(async () => {
      childHandled.focus();
      childHandled.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      );
      document.dispatchEvent(
        new KeyboardEvent('keyup', { key: 'Escape', bubbles: true, cancelable: true })
      );
    });
    expect(target('subject')).toBeTruthy();
    expect(closeReason).toBe(previousReason);
  });

  it('uses the platform modal-isolation semantic on iOS', async () => {
    __setPlatformOS('ios');
    await render(
      <Dialog defaultOpen title="iOS modal" testID="subject">
        Content
      </Dialog>
    );
    const surface = target('subject');
    expect(surface.getAttribute('role')).toBe('dialog');
    expect(surface.getAttribute('data-role')).toBeNull();
    expect(surface.getAttribute('data-accessibility-modal')).toBe('true');
  });

  it('keeps Android Back consumed and the dialog open when its close request is vetoed', async () => {
    __setPlatformOS('android');
    await render(
      <Dialog
        defaultOpen
        title="Back veto"
        testID="subject"
        onOpenChange={detail => {
          if (detail.open === false) detail.preventDefault();
        }}
      >
        Content
      </Dialog>
    );
    __dispatchModalRequestClose();
    expect(target('subject')).toBeTruthy();
  });

  it('uses the consumer initial-focus target on native platforms', async () => {
    __setPlatformOS('android');
    const initialTarget: { current: HTMLButtonElement | null } = { current: null };
    await render(
      <Dialog
        defaultOpen
        title="Native initial focus"
        testID="subject"
        initialFocusTarget={initialTarget}
      >
        <button
          ref={node => {
            initialTarget.current = node;
          }}
          type="button"
          data-testid="native-initial-target"
        >
          Focus this
        </button>
      </Dialog>
    );
    expect(__accessibilityFocusedNodes.at(-1)).toBe(
      target<HTMLButtonElement>('native-initial-target')
    );
  });

  it('uses the title as native initial focus and does not claim automatic return without a target', async () => {
    __setPlatformOS('android');
    const handle: { current: DialogHandle | null } = { current: null };
    await render(
      <>
        <button type="button" data-testid="native-invoker">
          Open
        </button>
        <Dialog defaultOpen title="Native default focus" testID="subject" ref={handle}>
          <button type="button">Inside</button>
        </Dialog>
      </>
    );
    expect(__accessibilityFocusedNodes.at(-1)).toBe(target('subject-title'));
    const focusCallsAfterOpen = __accessibilityFocusCalls.length;
    await act(async () => handle.current?.requestClose());
    expect(__accessibilityFocusCalls).toHaveLength(focusCallsAfterOpen);
    expect(target('native-invoker')).toBeTruthy();
  });

  it('returns accessibility focus to the caller-supplied native target after close', async () => {
    __setPlatformOS('android');
    const handle: { current: DialogHandle | null } = { current: null };
    const returnTarget = document.createElement('button');
    document.body.append(returnTarget);
    await render(
      <Dialog
        defaultOpen
        title="Native focus"
        testID="subject"
        ref={handle}
        returnFocusTarget={returnTarget as unknown as DialogProps['returnFocusTarget']}
      >
        Content
      </Dialog>
    );
    await act(async () => handle.current?.requestClose());
    expect(__accessibilityFocusCalls.length).toBeGreaterThan(0);
    expect(__accessibilityFocusedNodes.at(-1)).toBe(returnTarget);
    returnTarget.remove();
  });

  it('disables the presentation animation when reduced motion is enabled', async () => {
    __setReducedMotion(true);
    await render(
      <Dialog defaultOpen title="Reduced motion" testID="subject">
        Content
      </Dialog>
    );
    await act(async () => Promise.resolve());
    expect(target('subject-modal').getAttribute('data-animation-type')).toBe('none');
  });

  it('rejects an empty close label', () => {
    expect(() => Dialog({ title: 'Invalid', closeLabel: '  ' } as DialogProps)).toThrow(
      /closeLabel/
    );
  });
});
