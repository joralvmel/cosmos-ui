import {
  type DialogAction,
  type DialogOpenChangeDetail,
  dialogContract,
  dialogLayoutScenarios,
  dialogScenariosFor,
  eventNames,
  propNames,
} from '@joralvmel/cosmos-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CosmDialog } from '../src/components/dialog/cosm-dialog.js';

const viewportWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth');
const viewportHeight = Object.getOwnPropertyDescriptor(window, 'innerHeight');
const visualViewport = Object.getOwnPropertyDescriptor(window, 'visualViewport');
afterEach(() => {
  document.body.replaceChildren();
  if (viewportWidth) Object.defineProperty(window, 'innerWidth', viewportWidth);
  else Reflect.deleteProperty(window, 'innerWidth');
  if (viewportHeight) Object.defineProperty(window, 'innerHeight', viewportHeight);
  else Reflect.deleteProperty(window, 'innerHeight');
  if (visualViewport) Object.defineProperty(window, 'visualViewport', visualViewport);
  else Reflect.deleteProperty(window, 'visualViewport');
  vi.restoreAllMocks();
});

async function setup(props: Record<string, unknown> = {}) {
  const invoker = document.createElement('button');
  invoker.textContent = 'Open';
  const el = document.createElement('cosm-dialog');
  const title = document.createElement('h2');
  title.slot = 'title';
  title.textContent = 'Dialog title';
  const body = document.createElement('button');
  body.textContent = 'Continue';
  el.append(title, body);
  Object.assign(el, props);
  document.body.append(invoker, el);
  invoker.focus();
  await el.updateComplete;
  return { el, invoker, title, body };
}

function act(el: CosmDialog, action: DialogAction): void {
  switch (action.type) {
    case 'open':
      el.requestOpen();
      break;
    case 'action':
      el.requestClose();
      break;
    case 'sync':
      el.open = action.open;
      break;
    case 'set-default':
      el.defaultOpen = action.defaultOpen;
      break;
    case 'backdrop':
      el.shadowRoot?.querySelector<HTMLElement>('[part="backdrop"]')?.click();
      break;
    case 'escape':
      el.shadowRoot
        ?.querySelector('dialog')
        ?.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
        );
      break;
    case 'close-button':
      el.shadowRoot?.querySelector<HTMLElement>('cosm-icon-button[part="close"]')?.click();
      break;
  }
}

describe('cosm-dialog: shared scenarios', () => {
  for (const scenario of dialogScenariosFor('web')) {
    it(scenario.name, async () => {
      const { el } = await setup(scenario.props);
      const changes: Array<{ open: boolean; reason: string; canceled: boolean }> = [];
      let cancel = false;
      el.addEventListener('cosm-open-change', ((event: CustomEvent<DialogOpenChangeDetail>) => {
        if (!event.detail.open && cancel) event.detail.preventDefault();
        changes.push({
          open: event.detail.open,
          reason: event.detail.reason,
          canceled: event.defaultPrevented,
        });
      }) as EventListener);
      for (const [index, action] of scenario.actions.entries()) {
        cancel = 'cancel' in action && Boolean(action.cancel);
        act(el, action);
        await el.updateComplete;
        expect(el.open).toBe(scenario.expected.openAfterEachAction[index]);
      }
      expect(changes).toEqual(scenario.expected.changes);
    });
  }

  for (const scenario of dialogLayoutScenarios) {
    it(`layout: ${scenario.name}`, async () => {
      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        value: scenario.viewportWidth,
      });
      const { el } = await setup({ ...scenario.props, defaultOpen: true });
      const dialog = el.shadowRoot?.querySelector('dialog');
      const fullscreen = dialog?.hasAttribute('data-fullscreen') ?? false;
      const value = el.style.getPropertyValue('--_cosm-dialog-max-width');
      const width = Number(value.match(/(\d+)px/)?.[1]);
      expect(fullscreen).toBe(scenario.expected.fullscreen);
      expect(fullscreen ? null : width).toBe(scenario.expected.maxWidth);
    });
  }
});

describe('cosm-dialog: contract drift', () => {
  it('exposes contract props and a bubbling composed event', async () => {
    expect(Object.keys(CosmDialog.properties).sort()).toEqual(
      propNames(dialogContract, 'web').sort()
    );
    const { el } = await setup({ defaultOpen: true });
    const listener = vi.fn();
    el.addEventListener(eventNames(dialogContract, 'dom')[0] as string, listener);
    el.requestClose();
    const event = listener.mock.calls[0]?.[0] as CustomEvent<DialogOpenChangeDetail>;
    expect(event).toMatchObject({ bubbles: true, composed: true, cancelable: true });
    expect(event.detail).toMatchObject({ open: false, reason: 'action' });
  });

  it('names the native modal using the slotted title and optional description containers', async () => {
    const { el, title } = await setup({ defaultOpen: true });
    const dialog = el.shadowRoot?.querySelector('dialog');
    expect(dialog?.open).toBe(true);
    expect(dialog?.getAttribute('aria-labelledby')).toBe('dialog-title');
    expect(
      el.shadowRoot?.getElementById('dialog-title')?.querySelector('slot')?.assignedElements()
    ).toContain(title);
    expect(dialog?.hasAttribute('aria-describedby')).toBe(false);
    const description = document.createElement('p');
    description.slot = 'description';
    description.textContent = 'Short description';
    el.append(description);
    el.shadowRoot
      ?.querySelector<HTMLSlotElement>('slot[name="description"]')
      ?.dispatchEvent(new Event('slotchange'));
    await el.updateComplete;
    expect(dialog?.getAttribute('aria-describedby')).toBe('dialog-description');
    expect(
      el.shadowRoot?.getElementById('dialog-description')?.querySelector('slot')?.assignedElements()
    ).toContain(description);
  });

  it('uses the localized decorative icon button and documented parts', async () => {
    const { el } = await setup({ closeLabel: 'Cerrar', defaultOpen: true });
    const close = el.shadowRoot?.querySelector<HTMLElement & { label: string }>('[part="close"]');
    expect(close?.label).toBe('Cerrar');
    expect(
      close
        ?.querySelector('cosm-icon')
        ?.shadowRoot?.querySelector('svg')
        ?.getAttribute('aria-hidden')
    ).toBe('true');
    for (const name of Object.keys(dialogContract.parts)) {
      expect(el.shadowRoot?.querySelector(`[part="${name}"]`), name).toBeTruthy();
    }
  });

  it('caps the standard surface through --cosm-dialog-max-width with the size fallback', async () => {
    const { el } = await setup({ defaultOpen: true, size: 'sm' });
    expect(el.style.getPropertyValue('--_cosm-dialog-max-width')).toBe(
      'var(--cosm-dialog-max-width, 400px)'
    );
    const styles = CosmDialog.styles as unknown as readonly { cssText: string }[];
    const cssText = styles.map(style => style.cssText).join('\n');
    expect(cssText).toMatch(/max-width: min\(100%, [^;]*var\(--_cosm-dialog-max-width, 640px\)\)/);
  });

  it('is fixed-centered without movement controls or removed width props', async () => {
    const { el } = await setup({ defaultOpen: true });
    for (const name of ['movable', 'moveControlsLabel', 'maxWidth', 'fullWidth'])
      expect(Object.keys(CosmDialog.properties)).not.toContain(name);
    el.setAttribute('full-width', '');
    el.setAttribute('max-width', '120');
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('[part^="move"]')).toBeNull();
    expect(el.style.getPropertyValue('--_cosm-dialog-max-width')).toBe(
      'var(--cosm-dialog-max-width, 640px)'
    );
    const base = el.shadowRoot?.querySelector<HTMLElement>('[part="base"]');
    expect(base?.style.transform).toBe('');
  });

  it('focuses an explicit target and restores the invoker only after actual closure', async () => {
    const { el, invoker, body } = await setup();
    el.initialFocusTarget = body;
    el.requestOpen();
    await el.updateComplete;
    expect(document.activeElement).toBe(body);
    const cancel = (event: Event) => event.preventDefault();
    el.addEventListener('cosm-open-change', cancel);
    el.requestClose();
    await el.updateComplete;
    expect(document.activeElement).toBe(body);
    expect(el.open).toBe(true);
    el.removeEventListener('cosm-open-change', cancel);
    el.requestClose();
    await el.updateComplete;
    expect(document.activeElement).toBe(invoker);
  });

  it('honors an explicit return target', async () => {
    const { el } = await setup();
    const returnTarget = document.createElement('button');
    document.body.append(returnTarget);
    el.returnFocusTarget = returnTarget;
    el.requestOpen();
    await el.updateComplete;
    el.requestClose();
    await el.updateComplete;
    expect(document.activeElement).toBe(returnTarget);
  });

  it('wraps Tab and Shift+Tab between slotted controls and the shadow close button', async () => {
    const { el, body } = await setup({ defaultOpen: true });
    const close = el.shadowRoot?.querySelector('cosm-icon-button');
    await close?.updateComplete;
    const button = close?.shadowRoot?.querySelector('button');
    expect(button).toBeTruthy();
    body.focus();
    const forward = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    el.shadowRoot?.querySelector('dialog')?.dispatchEvent(forward);
    expect(forward.defaultPrevented).toBe(true);
    expect(close?.shadowRoot?.activeElement).toBe(button);
    const backward = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey: true,
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    button?.dispatchEvent(backward);
    expect(backward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(body);
  });

  it('ignores Escape already handled by a child', async () => {
    const { el, body } = await setup({ defaultOpen: true });
    const listener = vi.fn();
    el.addEventListener('cosm-open-change', listener);
    body.addEventListener('keydown', event => event.preventDefault());
    body.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        composed: true,
        cancelable: true,
      })
    );
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(listener).not.toHaveBeenCalled();
  });

  it.each([
    { controlled: false, cancel: false, expectedOpen: false },
    { controlled: false, cancel: true, expectedOpen: true },
    { controlled: true, cancel: false, expectedOpen: true },
    { controlled: true, cancel: true, expectedOpen: true },
  ])('treats a dialog-method form as a cancelable action: $controlled / $cancel', async options => {
    const { el, body } = await setup(options.controlled ? { open: true } : { defaultOpen: true });
    const form = document.createElement('form');
    form.setAttribute('method', 'dialog');
    const submitter = document.createElement('button');
    submitter.type = 'submit';
    form.append(submitter);
    el.append(form);
    body.focus();
    const listener = vi.fn((event: Event) => {
      if (options.cancel) event.preventDefault();
    });
    el.addEventListener('cosm-open-change', listener);
    const submit = new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter });
    form.dispatchEvent(submit);
    await el.updateComplete;
    expect(submit.defaultPrevented).toBe(true);
    expect(listener).toHaveBeenCalledOnce();
    expect(
      (listener.mock.calls[0]?.[0] as CustomEvent<DialogOpenChangeDetail> | undefined)?.detail
    ).toMatchObject({
      open: false,
      reason: 'action',
    });
    expect(el.open).toBe(options.expectedOpen);
    expect(el.shadowRoot?.querySelector('dialog')?.open).toBe(options.expectedOpen);
    if (options.expectedOpen) expect(document.activeElement).toBe(body);
    if (options.controlled && !options.cancel) {
      el.open = false;
      await el.updateComplete;
      expect(el.shadowRoot?.querySelector('dialog')?.open).toBe(false);
    }
  });

  it('respects formmethod overrides and consumer-canceled submissions', async () => {
    const { el } = await setup({ defaultOpen: true });
    const form = document.createElement('form');
    form.setAttribute('method', 'dialog');
    const submitter = document.createElement('button');
    submitter.setAttribute('formmethod', 'post');
    form.append(submitter);
    el.append(form);
    const listener = vi.fn();
    el.addEventListener('cosm-open-change', listener);
    const ordinary = new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter });
    form.dispatchEvent(ordinary);
    expect(ordinary.defaultPrevented).toBe(false);
    expect(listener).not.toHaveBeenCalled();
    form.setAttribute('method', 'post');
    submitter.setAttribute('formmethod', 'dialog');
    form.addEventListener('submit', event => event.preventDefault(), { once: true });
    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter }));
    expect(listener).not.toHaveBeenCalled();
    const dialogSubmit = new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter });
    form.dispatchEvent(dialogSubmit);
    await el.updateComplete;
    expect(dialogSubmit.defaultPrevented).toBe(true);
    expect(listener).toHaveBeenCalledOnce();
    expect(el.open).toBe(false);
  });

  it('does not intercept a nested consumer-owned native dialog form', async () => {
    const { el } = await setup({ defaultOpen: true });
    const nested = document.createElement('dialog');
    const form = document.createElement('form');
    form.setAttribute('method', 'dialog');
    nested.append(form);
    el.append(nested);
    const listener = vi.fn();
    el.addEventListener('cosm-open-change', listener);
    const submit = new SubmitEvent('submit', { bubbles: true, cancelable: true });
    form.dispatchEvent(submit);
    expect(submit.defaultPrevented).toBe(false);
    expect(listener).not.toHaveBeenCalled();
    expect(el.open).toBe(true);
  });

  it.each([false, true])(
    'recovers an unexpected native close while open, controlled=%s',
    async controlled => {
      const { el, invoker, body } = await setup(
        controlled ? { open: true } : { defaultOpen: true }
      );
      const dialog = el.shadowRoot?.querySelector('dialog');
      expect(dialog).toBeTruthy();
      body.focus();
      const listener = vi.fn();
      el.addEventListener('cosm-open-change', listener);
      dialog?.close();
      dialog?.dispatchEvent(new Event('close'));
      expect(dialog?.open).toBe(true);
      expect(el.open).toBe(true);
      expect(listener).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(body);
      if (controlled) el.open = false;
      else el.requestClose();
      await el.updateComplete;
      dialog?.dispatchEvent(new Event('close'));
      expect(dialog?.open).toBe(false);
      expect(document.activeElement).toBe(invoker);
    }
  );

  it('preserves the last focused control when native reopening moves focus first', async () => {
    const { el, body } = await setup({ defaultOpen: true });
    const dialog = el.shadowRoot?.querySelector('dialog');
    const close = el.shadowRoot?.querySelector('cosm-icon-button');
    await close?.updateComplete;
    const nativeButton = close?.shadowRoot?.querySelector('button');
    if (!dialog || !nativeButton) throw new Error('dialog controls not found');
    const focusEvent = (target: HTMLElement) => {
      const event = new FocusEvent('focusin', { bubbles: true, composed: true });
      Object.defineProperty(event, 'composedPath', { value: () => [target, dialog] });
      dialog.dispatchEvent(event);
    };
    body.focus();
    focusEvent(body);
    const showModal = dialog.showModal.bind(dialog);
    vi.spyOn(dialog, 'showModal').mockImplementation(() => {
      showModal();
      nativeButton.focus();
      focusEvent(nativeButton);
    });
    dialog.close();
    dialog.dispatchEvent(new Event('close'));
    expect(dialog.open).toBe(true);
    expect(document.activeElement).toBe(body);
  });
});
