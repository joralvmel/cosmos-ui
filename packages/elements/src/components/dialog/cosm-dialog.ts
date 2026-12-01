import {
  type ContractProps,
  type DialogCloseReason,
  type DialogOpenChangeDetail,
  type DialogReferences,
  dialogContract,
} from '@joralvmel/cosmos-core';
import { x } from '@joralvmel/cosmos-icons/x';
import { css, html, LitElement, nothing } from 'lit';
import '../../components/icon/cosm-icon.js';
import '../../components/icon-button/cosm-icon-button.js';
import { CosmElement } from '../../internal/cosm-element.js';
import { define } from '../../internal/define.js';
import { boxSizing, focusRing } from '../../internal/styles.js';

type Props = ContractProps<typeof dialogContract, 'web', DialogReferences<HTMLElement | null>>;

const styles = css`
  :host {
    color: var(--cosm-fg, oklch(0.24 0.01 268));
    font-family: var(--cosm-font-sans, system-ui, sans-serif);
  }
  dialog {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    overflow: hidden;
    z-index: var(--cosm-dialog-z-index, 1000);
  }
  dialog:not([open]) { display: none; }
  dialog::backdrop { background: transparent; }
  .backdrop {
    position: absolute;
    inset: 0;
    background: var(--cosm-dialog-backdrop, var(--cosm-overlay, oklch(0 0 0 / 55%)));
  }
  .layout {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--cosm-space-lg, 1rem);
    pointer-events: none;
  }
  .base {
    pointer-events: auto;
    display: flex;
    flex-direction: column;
    width: max-content;
    max-width: min(100%, var(--_cosm-dialog-viewport-width, 100vw), var(--_cosm-dialog-max-width, 640px));
    max-height: min(100%, var(--_cosm-dialog-viewport-height, 100vh));
    min-height: 0;
    border: 1px solid var(--cosm-dialog-border, var(--cosm-border, oklch(0.88 0.01 268)));
    border-radius: var(--cosm-dialog-radius, var(--cosm-radius-lg, 0.75rem));
    background: var(--cosm-dialog-surface, var(--cosm-surface, oklch(1 0 0)));
    font-size: var(--cosm-text-md, 1rem);
    line-height: var(--cosm-leading-normal, 1.5);
    box-shadow: var(--cosm-dialog-shadow, var(--cosm-shadow-lg, 0 8px 24px oklch(0 0 0 / 16%)));
  }
  dialog[data-fullscreen] .layout { padding: 0; }
  dialog[data-fullscreen] .base {
    width: 100%;
    height: 100%;
    max-width: none;
    max-height: none;
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }
  .header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--cosm-space-sm, 0.5rem);
    flex: none;
    padding: var(--cosm-dialog-padding, var(--cosm-space-xl, 1.5rem));
    padding-bottom: var(--cosm-space-sm, 0.5rem);
    border-top: var(--cosm-space-xs, 0.25rem) solid var(--cosm-primary, oklch(0.55 0.2 268));
    border-start-start-radius: inherit;
    border-start-end-radius: inherit;
  }
  .title {
    flex: 1;
    min-width: 0;
    font-size: var(--cosm-text-xl, 1.25rem);
    font-weight: var(--cosm-weight-semibold, 600);
    line-height: var(--cosm-leading-tight, 1.25);
    overflow-wrap: anywhere;
  }
  .description {
    padding-inline: var(--cosm-dialog-padding, var(--cosm-space-xl, 1.5rem));
    padding-bottom: var(--cosm-space-sm, 0.5rem);
    color: var(--cosm-fg-muted, oklch(0.47 0.018 268));
    font-size: var(--cosm-text-sm, 0.875rem);
  }
  .body {
    overflow: auto;
    min-height: 0;
    flex: 1 1 auto;
    padding: var(--cosm-dialog-padding, var(--cosm-space-xl, 1.5rem));
    padding-top: var(--cosm-space-lg, 1rem);
  }
  .actions {
    flex: none;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: var(--cosm-space-sm, 0.5rem);
    padding: var(--cosm-space-lg, 1rem) var(--cosm-dialog-padding, var(--cosm-space-xl, 1.5rem));
    border-top: 1px solid var(--cosm-border, oklch(0.88 0.01 268));
  }
  .description[hidden] { display: none; }
  @media (prefers-reduced-motion: reduce) { dialog { scroll-behavior: auto; } }
`;

/**
 * Modal dialog with consumer-composed content and cancelable close requests.
 * Slotted forms using method="dialog" propose an action close instead of bypassing ownership.
 * The internal native dialog is not a public handle; unexpected native closes are recovered
 * when its close event fires. Use requestClose() for a synchronously cancelable request.
 * @tag cosm-dialog
 * @slot title - Accessible title.
 * @slot description - Optional short description.
 * @slot - Scrollable body.
 * @slot actions - Consumer actions.
 * @csspart backdrop - Backdrop.
 * @csspart base - Dialog surface.
 * @csspart header - Title and close area.
 * @csspart title - Title container.
 * @csspart description - Description container.
 * @csspart body - Scrollable body.
 * @csspart actions - Actions container.
 * @csspart close - Close IconButton.
 * @fires {CustomEvent<DialogOpenChangeDetail>} cosm-open-change - Visibility proposal.
 * @cssprop --cosm-dialog-z-index - Modal stacking level.
 * @cssprop --cosm-dialog-max-width - Maximum standard width; defaults to the semantic size.
 * @cssprop --cosm-dialog-backdrop - Backdrop color.
 * @cssprop --cosm-dialog-surface - Surface color.
 * @cssprop --cosm-dialog-border - Surface border color.
 * @cssprop --cosm-dialog-radius - Surface radius.
 * @cssprop --cosm-dialog-shadow - Surface shadow.
 * @cssprop --cosm-dialog-padding - Section spacing.
 */
export class CosmDialog extends CosmElement {
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };
  static override properties = {
    open: { type: Boolean, reflect: true, noAccessor: true },
    defaultOpen: { type: Boolean, attribute: 'default-open' },
    presentation: { reflect: true },
    size: { reflect: true },
    responsiveFullscreen: { type: Boolean, attribute: 'responsive-fullscreen' },
    closeLabel: { attribute: 'close-label' },
    closeOnEscape: { type: Boolean, attribute: 'close-on-escape' },
    closeOnBackdropPress: { type: Boolean, attribute: 'close-on-backdrop-press' },
    initialFocusTarget: { attribute: false },
    returnFocusTarget: { attribute: false },
  };
  static override styles = [boxSizing, focusRing, styles];

  declare defaultOpen: boolean;
  declare presentation: NonNullable<Props['presentation']>;
  declare size: NonNullable<Props['size']>;
  declare responsiveFullscreen: boolean;
  declare closeLabel: string;
  declare closeOnEscape: boolean;
  declare closeOnBackdropPress: boolean;
  declare initialFocusTarget: HTMLElement | null | undefined;
  declare returnFocusTarget: HTMLElement | null | undefined;
  openControlled = false;
  #open = false;
  #initialized = false;
  #edited = false;
  #descriptionPresent = false;
  #returnTarget: HTMLElement | null = null;
  #lastFocused: HTMLElement | null = null;
  #fallbackInert = new Map<HTMLElement, boolean>();

  constructor() {
    super();
    const props = dialogContract.props;
    this.defaultOpen = props.defaultOpen.default;
    this.presentation = props.presentation.default;
    this.size = props.size.default;
    this.responsiveFullscreen = props.responsiveFullscreen.default;
    this.closeLabel = props.closeLabel.default;
    this.closeOnEscape = props.closeOnEscape.default;
    this.closeOnBackdropPress = props.closeOnBackdropPress.default;
    this.initialFocusTarget = undefined;
    this.returnFocusTarget = undefined;
  }

  get open(): boolean {
    return this.#open;
  }
  set open(value: boolean | undefined) {
    this.openControlled = value !== undefined;
    if (value !== undefined) this.#setOpen(Boolean(value));
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('submit', this.#onSubmit);
    this.ownerDocument.defaultView?.addEventListener('resize', this.#onViewportChange);
    this.ownerDocument.defaultView?.visualViewport?.addEventListener(
      'resize',
      this.#onViewportChange
    );
    this.ownerDocument.defaultView?.visualViewport?.addEventListener(
      'scroll',
      this.#onViewportChange
    );
    this.#syncViewportSize();
    if (this.open)
      void this.updateComplete.then(() => {
        if (this.isConnected && this.open) this.#show();
      });
  }

  override disconnectedCallback(): void {
    this.removeEventListener('submit', this.#onSubmit);
    this.ownerDocument.defaultView?.removeEventListener('resize', this.#onViewportChange);
    this.ownerDocument.defaultView?.visualViewport?.removeEventListener(
      'resize',
      this.#onViewportChange
    );
    this.ownerDocument.defaultView?.visualViewport?.removeEventListener(
      'scroll',
      this.#onViewportChange
    );
    this.#hide(false);
    super.disconnectedCallback();
  }

  protected override willUpdate(): void {
    if (this.size == null) this.size = dialogContract.props.size.default;
    if (this.responsiveFullscreen == null)
      this.responsiveFullscreen = dialogContract.props.responsiveFullscreen.default;
    if (!['sm', 'md', 'lg'].includes(this.size))
      throw new TypeError('cosm-dialog size must be sm, md or lg.');
    if (!this.closeLabel?.trim()) throw new Error('cosm-dialog requires a non-empty closeLabel.');
    if (!this.#initialized) {
      this.#initialized = true;
      if (!this.openControlled && !this.#edited) this.#setOpen(this.defaultOpen);
    }
    const sizes = { sm: 400, md: 640, lg: 960 };
    this.style.setProperty(
      '--_cosm-dialog-max-width',
      `var(--cosm-dialog-max-width, ${sizes[this.size]}px)`
    );
  }

  protected override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('open')) {
      if (this.open && this.isConnected) this.#show();
      else if (!this.open) this.#hide(true);
    }
  }

  requestOpen(): void {
    if (!this.open) this.#propose(true, 'action');
  }
  requestClose(): void {
    if (this.open) this.#propose(false, 'action');
  }

  #setOpen(value: boolean): void {
    if (value === this.#open) return;
    const old = this.#open;
    if (value) {
      const active = this.ownerDocument.activeElement;
      this.#returnTarget = active instanceof HTMLElement ? active : null;
    }
    this.#open = value;
    this.requestUpdate('open', old);
  }

  #propose(open: boolean, reason: DialogCloseReason): void {
    if (open === this.open) return;
    this.#edited = true;
    let event: CustomEvent<DialogOpenChangeDetail>;
    if (open) {
      event = new CustomEvent('cosm-open-change', {
        detail: { open: true, reason: 'action' },
        bubbles: true,
        composed: true,
      });
    } else {
      const detail: DialogOpenChangeDetail = {
        open: false,
        reason,
        get defaultPrevented() {
          return event.defaultPrevented;
        },
        preventDefault() {
          event.preventDefault();
        },
      };
      event = new CustomEvent('cosm-open-change', {
        detail,
        bubbles: true,
        composed: true,
        cancelable: true,
      });
    }
    this.dispatchEvent(event);
    if (!event.defaultPrevented && !this.openControlled) this.#setOpen(open);
  }

  #show(recover = false): void {
    const dialog = this.renderRoot.querySelector('dialog');
    if (!dialog || dialog.open) return;
    const recoveryTarget = recover ? this.#lastFocused : null;
    const active = this.ownerDocument.activeElement;
    if (
      !recover &&
      (!this.#returnTarget || this.#returnTarget === this.ownerDocument.body) &&
      active instanceof HTMLElement &&
      active !== this
    ) {
      this.#returnTarget = active;
    }
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else {
      dialog.setAttribute('open', '');
      this.#setFallbackInert();
    }
    const target = recover ? recoveryTarget : this.initialFocusTarget;
    if (target && this.#containsComposed(target) && target.isConnected) target.focus();
    else {
      const close = this.renderRoot.querySelector('cosm-icon-button[part="close"]');
      const first = this.#focusableElements().find(
        element => !close || !this.#inside(element, close)
      );
      (first ?? this.renderRoot.querySelector<HTMLElement>('[part="base"]'))?.focus();
    }
  }

  #hide(restore: boolean): void {
    const dialog = this.renderRoot.querySelector('dialog');
    const wasOpen = Boolean(dialog?.open);
    if (dialog?.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
    for (const [element, inert] of this.#fallbackInert) element.inert = inert;
    this.#fallbackInert.clear();
    if (restore && wasOpen) {
      const target = [this.returnFocusTarget, this.#returnTarget].find(
        candidate => candidate?.isConnected && !candidate.matches(':disabled, [inert]')
      );
      if (target) target.focus();
      else this.ownerDocument.body.focus();
    }
  }

  #setFallbackInert(): void {
    for (let node: HTMLElement | null = this; node?.parentElement; node = node.parentElement) {
      for (const sibling of node.parentElement.children) {
        if (sibling !== node && sibling instanceof HTMLElement) {
          if (!this.#fallbackInert.has(sibling)) this.#fallbackInert.set(sibling, sibling.inert);
          sibling.inert = true;
        }
      }
    }
  }

  #inside(target: Node, ancestor: Node): boolean {
    let node: Node | null = target;
    while (node) {
      if (node === ancestor) return true;
      node = node.parentNode ?? (node instanceof ShadowRoot ? node.host : null);
    }
    return false;
  }

  #containsComposed(target: Node): boolean {
    return this.#inside(target, this);
  }

  #isFullscreen(): boolean {
    return (
      this.presentation === 'fullscreen' ||
      (this.responsiveFullscreen && (this.ownerDocument.defaultView?.innerWidth ?? 1024) < 640)
    );
  }

  #syncViewportSize(): void {
    const view = this.ownerDocument.defaultView;
    const viewport = view?.visualViewport;
    if (view) {
      this.style.setProperty(
        '--_cosm-dialog-viewport-width',
        `${viewport?.width ?? view.innerWidth}px`
      );
      this.style.setProperty(
        '--_cosm-dialog-viewport-height',
        `${viewport?.height ?? view.innerHeight}px`
      );
    }
  }

  #onViewportChange = (): void => {
    this.#syncViewportSize();
    this.requestUpdate();
  };

  #focusableElements(): HTMLElement[] {
    const result: HTMLElement[] = [];
    const selector =
      'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
    const visit = (element: Element): void => {
      if (element.matches('[hidden], [inert], [aria-hidden="true"]')) return;
      if (element instanceof HTMLElement) {
        const style = this.ownerDocument.defaultView?.getComputedStyle(element);
        if (style?.display === 'none' || style?.visibility === 'hidden') return;
        if (element.matches(selector) && element.tabIndex >= 0) result.push(element);
      }
      if (element instanceof HTMLSlotElement) {
        for (const assigned of element.assignedElements({ flatten: true })) visit(assigned);
      } else {
        const root = element.shadowRoot ?? element;
        for (const child of root.children) visit(child);
      }
    };
    const dialog = this.renderRoot.querySelector('dialog');
    if (dialog) visit(dialog);
    return result;
  }

  #onKeydown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (this.closeOnEscape) this.#propose(false, 'escape');
    } else if (event.key === 'Tab') {
      const candidates = this.#focusableElements();
      if (!candidates.length) {
        event.preventDefault();
        this.renderRoot.querySelector<HTMLElement>('[part="base"]')?.focus();
        return;
      }
      let active = this.ownerDocument.activeElement;
      while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
      const index = candidates.findIndex(
        candidate => candidate === active || candidate.contains(active)
      );
      if (
        (!event.shiftKey && (index === candidates.length - 1 || index < 0)) ||
        (event.shiftKey && index <= 0)
      ) {
        event.preventDefault();
        (event.shiftKey ? candidates[candidates.length - 1] : candidates[0])?.focus();
      }
    }
  };

  #onCancel = (event: Event): void => {
    event.preventDefault();
    if (this.closeOnEscape) this.#propose(false, 'escape');
  };

  #onSubmit = (event: Event): void => {
    if (event.defaultPrevented || !this.open || !(event.target instanceof HTMLFormElement)) return;
    const form = event.target;
    // A consumer-owned nested native dialog owns its own dialog-method submission.
    if (form.closest('dialog')) return;
    const submitter = event instanceof SubmitEvent ? event.submitter : null;
    const override = submitter?.getAttribute('formmethod');
    const method = override === null || override === undefined ? form.method : override;
    if (method.trim().toLowerCase() !== 'dialog') return;
    event.preventDefault();
    this.#propose(false, 'action');
  };

  #onFocusIn = (event: FocusEvent): void => {
    const focused = event.composedPath().find(node => node instanceof HTMLElement);
    if (focused instanceof HTMLElement && this.#containsComposed(focused))
      this.#lastFocused = focused;
  };

  #onNativeClose = (): void => {
    const dialog = this.renderRoot.querySelector('dialog');
    if (this.isConnected && this.open && dialog && !dialog.open) this.#show(true);
  };

  #onDescriptionChange = (event: Event): void => {
    const slot = event.currentTarget as HTMLSlotElement;
    const present = slot
      .assignedNodes({ flatten: true })
      .some(node => node.nodeType === Node.ELEMENT_NODE || Boolean(node.textContent?.trim()));
    if (present !== this.#descriptionPresent) {
      this.#descriptionPresent = present;
      this.requestUpdate();
    }
  };

  protected override render() {
    return html`
      <dialog aria-labelledby="dialog-title" aria-describedby=${this.#descriptionPresent ? 'dialog-description' : nothing}
        aria-modal="true" ?data-fullscreen=${this.#isFullscreen()} @cancel=${this.#onCancel} @close=${this.#onNativeClose}
        @focusin=${this.#onFocusIn} @keydown=${this.#onKeydown}>
        <div part="backdrop" class="backdrop" @click=${() => {
          if (this.closeOnBackdropPress) this.#propose(false, 'backdrop');
        }}></div>
        <div class="layout">
          <div part="base" class="base" tabindex="-1">
            <div part="header" class="header">
              <div part="title" class="title" id="dialog-title"><slot name="title"></slot></div>
              <cosm-icon-button part="close" .label=${this.closeLabel} variant="ghost" tone="neutral"
                @cosm-press=${() => this.#propose(false, 'close-button')}>
                <cosm-icon .icon=${x}></cosm-icon>
              </cosm-icon-button>
            </div>
            <div part="description" class="description" id="dialog-description" ?hidden=${!this.#descriptionPresent}><slot name="description" @slotchange=${this.#onDescriptionChange}></slot></div>
            <div part="body" class="body"><slot></slot></div>
            <div part="actions" class="actions"><slot name="actions"></slot></div>
          </div>
        </div>
      </dialog>`;
  }
}

define('cosm-dialog', CosmDialog);

declare global {
  interface HTMLElementTagNameMap {
    'cosm-dialog': CosmDialog;
  }
}
