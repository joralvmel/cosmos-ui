import {
  type ContractProps,
  findMenuMatch,
  getMenuInitialActive,
  type MenuItem,
  type MenuItemActivateDetail,
  type MenuOpenChangeDetail,
  type MenuReferences,
  menuContract,
  moveMenuActive,
  validateMenuItems,
} from '@joralvmel/cosmos-core';
import type { IconDefinition } from '@joralvmel/cosmos-icons';
import { css, html, LitElement, nothing } from 'lit';
import '../icon/cosm-icon.js';
import '../popover/cosm-popover.js';
import { CosmElement } from '../../internal/cosm-element.js';
import { define } from '../../internal/define.js';
import { boxSizing, focusRing } from '../../internal/styles.js';

type Props = ContractProps<typeof menuContract, 'web', MenuReferences<IconDefinition>>;
export type MenuSize = NonNullable<Props['size']>;

const styles = css`
  :host {
    display: inline-block;
    color: var(--cosm-menu-color, var(--cosm-fg, oklch(0.24 0.01 268)));
    font-family: var(--cosm-font-sans, system-ui, sans-serif);
    --_row-height: var(--cosm-control-md, 2.5rem);
    --_font-size: var(--cosm-text-md, 1rem);
    --_icon-size: 1rem;
    --cosm-menu-background: var(--cosm-bg, oklch(0.985 0.007 268));
    --cosm-menu-color: var(--cosm-fg, oklch(0.24 0.01 268));
    --cosm-menu-border-color: var(--cosm-border-strong, oklch(0.64 0.01 268));
    --cosm-menu-radius: var(--cosm-radius-md, 0.5rem);
    --cosm-menu-shadow: var(--cosm-shadow-lg, 0 8px 24px oklch(0 0 0 / 16%));
    --cosm-menu-item-padding-inline: var(--cosm-space-md, 0.75rem);
    --cosm-menu-item-gap: var(--cosm-space-sm, 0.5rem);
  }
  :host([size='sm']) {
    --_row-height: var(--cosm-control-sm, 2rem);
    --_font-size: var(--cosm-text-sm, 0.875rem);
    --_icon-size: 0.875rem;
  }
  :host([size='lg']) {
    --_row-height: var(--cosm-control-lg, 3rem);
    --_font-size: var(--cosm-text-lg, 1.125rem);
    --_icon-size: 1.125rem;
  }
  .menu {
    display: flex;
    flex-direction: column;
    min-width: 10rem;
    padding: var(--cosm-space-2xs, 0.125rem);
    color: var(--cosm-menu-color, var(--cosm-fg, oklch(0.24 0.01 268)));
    font-size: var(--_font-size);
  }
  cosm-popover::part(panel) {
    background: var(--cosm-menu-background, var(--cosm-bg, oklch(0.985 0.007 268)));
    border-color: var(--cosm-menu-border-color, var(--cosm-border-strong, oklch(0.64 0.01 268)));
    color: var(--cosm-menu-color, var(--cosm-fg, oklch(0.24 0.01 268)));
  }
  .item {
    display: flex;
    align-items: center;
    gap: var(--cosm-menu-item-gap, var(--cosm-space-sm, 0.5rem));
    width: 100%;
    min-height: var(--_row-height);
    padding-inline: var(--cosm-menu-item-padding-inline, var(--cosm-space-md, 0.75rem));
    border: 0;
    border-radius: var(--cosm-radius-sm, 0.25rem);
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    text-decoration: none;
    cursor: pointer;
  }
  @media (hover: hover) {
    .item:hover:not([aria-disabled='true']) {
      background: var(--cosm-neutral-2, oklch(0.96 0.008 268));
    }
  }
  .item:focus-visible {
    position: relative;
    z-index: 1;
    outline: 2px solid var(--cosm-focus-ring, oklch(0.55 0.2 268));
    outline-offset: -2px;
  }
  .item:focus-visible:not([aria-disabled='true']) {
    background: var(--cosm-neutral-2, oklch(0.96 0.008 268));
  }
  .item:active:not([aria-disabled='true']) {
    background: var(--cosm-primary-subtle, oklch(0.94 0.03 268));
  }
  .item[aria-disabled='true'] {
    color: var(--cosm-fg-muted, oklch(0.48 0.01 268));
    cursor: not-allowed;
  }
  .icon {
    display: inline-flex;
    flex: none;
    width: var(--_icon-size);
    height: var(--_icon-size);
  }
  .separator {
    height: 1px;
    margin: var(--cosm-space-2xs, 0.125rem) var(--cosm-space-xs, 0.25rem);
    border: 0;
    background: var(--cosm-border, oklch(0.82 0.008 268));
  }
  @media (prefers-reduced-motion: reduce) {
    .item {
      scroll-behavior: auto;
    }
  }
`;

let menuId = 0;

function buttonText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (!(node instanceof Element)) return '';
  if (node.hasAttribute('hidden') || node.getAttribute('aria-hidden') === 'true') return '';
  const style = node.ownerDocument.defaultView?.getComputedStyle(node);
  if (style?.display === 'none' || style?.visibility === 'hidden') return '';
  return Array.from(node.childNodes, buttonText).join('');
}

/**
 * Presents structured actions and links from a consumer-owned button trigger.
 *
 * @tag cosm-menu
 * @slot trigger - Consumer-supplied accessible button trigger.
 * @csspart trigger - Consumer trigger slot.
 * @csspart surface - The single anchored menu surface (exported from cosm-popover).
 * @csspart item - Action or link row.
 * @csspart icon - Decorative item icon.
 * @csspart separator - Visual and semantic separator.
 * @fires {CustomEvent<MenuOpenChangeDetail>} cosm-open-change - Proposes a visibility change.
 * @fires {CustomEvent<MenuItemActivateDetail>} cosm-item-activate - Reports an enabled item activation.
 * @cssprop --cosm-menu-background - Menu surface background.
 * @cssprop --cosm-menu-color - Menu item foreground.
 * @cssprop --cosm-menu-border-color - Menu surface border color.
 * @cssprop --cosm-menu-radius - Menu surface corner radius.
 * @cssprop --cosm-menu-shadow - Menu surface shadow.
 * @cssprop --cosm-menu-item-padding-inline - Inline row padding.
 * @cssprop --cosm-menu-item-gap - Space between a decorative icon and its label.
 */
export class CosmMenu extends CosmElement {
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override properties = {
    items: { attribute: false },
    open: { type: Boolean, reflect: true },
    defaultOpen: { type: Boolean, attribute: 'default-open' },
    size: { reflect: true },
  };

  static override styles = [boxSizing, focusRing, styles];

  declare items: Props['items'];
  declare defaultOpen: Props['defaultOpen'];
  declare size: MenuSize;

  /** Set by adapters to distinguish a bound `open` value from autonomous state. */
  openControlled = false;

  #open = false;
  #writingOpen = false;
  #initialized = false;
  #edited = false;
  #activeIndex: number | undefined;
  #pendingOpenIndex: number | undefined;
  #restoreAfterItemClose = false;
  #typeahead = '';
  #typeaheadTimer: ReturnType<typeof setTimeout> | undefined;
  #tabCloseTimer: ReturnType<typeof setTimeout> | undefined;
  #menuId = `cosm-menu-${++menuId}`;
  #triggerAttributes = new Map<Element, Map<string, string | null>>();
  #labelObserver = new MutationObserver(() => {
    this.#observeLabels();
    this.#syncMenuLabel();
  });

  get open(): boolean {
    return this.#open;
  }

  set open(value: boolean | undefined) {
    if (value === undefined) {
      this.openControlled = false;
      return;
    }
    if (!this.#writingOpen) this.openControlled = true;
    this.#setOpen(Boolean(value));
  }

  constructor() {
    super();
    this.items = [];
    this.defaultOpen = menuContract.props.defaultOpen.default;
    this.size = menuContract.props.size.default;
    this.#setOpen(Boolean(menuContract.props.open.default));
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('click', this.#onTriggerClick);
  }

  override disconnectedCallback(): void {
    this.removeEventListener('click', this.#onTriggerClick);
    clearTimeout(this.#typeaheadTimer);
    clearTimeout(this.#tabCloseTimer);
    this.#labelObserver.disconnect();
    this.#restoreTriggerAttributes();
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: Map<PropertyKey, unknown>): void {
    validateMenuItems(this.items);
    if (!(menuContract.props.size.values as readonly string[]).includes(this.size)) {
      throw new TypeError('Menu size must be sm, md, or lg.');
    }
    if (!this.#initialized) {
      this.#initialized = true;
      if (!this.openControlled && !this.#edited) this.#setOpen(Boolean(this.defaultOpen));
    }
    if (this.#activeIndex !== undefined && !this.items[this.#activeIndex]) {
      this.#activeIndex = getMenuInitialActive(this.items);
    }
    if (changed.has('open') && this.open) {
      this.#activeIndex = this.#pendingOpenIndex ?? getMenuInitialActive(this.items);
      this.#pendingOpenIndex = undefined;
    }
  }

  protected override updated(changed: Map<PropertyKey, unknown>): void {
    this.#syncTriggerAttributes();
    if (changed.has('open')) {
      if (this.open) {
        void this.#focusAfterOpen();
      } else if (!this.open && this.#restoreAfterItemClose) {
        this.#restoreAfterItemClose = false;
        this.#focusTrigger();
      }
    }
  }

  #setOpen(value: boolean): void {
    if (value === this.#open) return;
    clearTimeout(this.#tabCloseTimer);
    const previous = this.#open;
    this.#open = value;
    this.requestUpdate('open', previous);
  }

  #commitOpen(value: boolean): void {
    this.#writingOpen = true;
    this.open = value;
    this.#writingOpen = false;
  }

  #proposeOpen(value: boolean): void {
    if (value === this.open) return;
    this.#edited = true;
    const detail: MenuOpenChangeDetail = { open: value };
    this.emit('cosm-open-change', detail);
    if (!this.openControlled) this.#commitOpen(value);
  }

  #onPopoverOpenChange = (event: CustomEvent<{ open: boolean; reason: string }>): void => {
    event.stopPropagation();
    if (event.detail.open) {
      this.#restoreAfterItemClose = false;
      this.#pendingOpenIndex = getMenuInitialActive(this.items);
    } else if (event.detail.reason === 'outside') {
      this.#restoreAfterItemClose = false;
    }
    this.#proposeOpen(event.detail.open);
  };

  #onTriggerClick = (event: MouseEvent): void => {
    const path = event.composedPath();
    if (!this.#triggers().some(trigger => path.includes(trigger))) return;
    // The popover handles this same click when its host is in the event path. The
    // fallback is needed when a DOM implementation does not propagate through slots.
    const popover = this.renderRoot.querySelector('cosm-popover');
    if (popover && path.includes(popover)) return;
    if (!this.open) {
      this.#restoreAfterItemClose = false;
      this.#pendingOpenIndex = getMenuInitialActive(this.items);
    }
    this.#proposeOpen(!this.open);
  };

  #triggerSlot(): HTMLSlotElement | null {
    return this.renderRoot.querySelector<HTMLSlotElement>('slot[name="trigger"]');
  }

  #triggers(): HTMLElement[] {
    return (this.#triggerSlot()?.assignedElements({ flatten: true }) ?? []).filter(
      (element): element is HTMLElement => element instanceof HTMLElement
    );
  }

  #setTriggerAttribute(element: Element, name: string, value: string): void {
    let attributes = this.#triggerAttributes.get(element);
    if (!attributes) {
      attributes = new Map();
      this.#triggerAttributes.set(element, attributes);
    }
    if (!attributes.has(name)) attributes.set(name, element.getAttribute(name));
    element.setAttribute(name, value);
  }

  #syncTriggerAttributes(): void {
    const triggers = this.#triggers();
    const active = new Set<Element>();
    for (const trigger of triggers) {
      const candidates = [trigger, trigger.shadowRoot?.querySelector('button')].filter(
        (element): element is HTMLElement => element instanceof HTMLElement
      );
      if (!trigger.id) {
        this.#setTriggerAttribute(trigger, 'id', `${this.#menuId}-trigger`);
      }
      for (const element of candidates) {
        active.add(element);
        this.#setTriggerAttribute(element, 'aria-haspopup', 'menu');
        this.#setTriggerAttribute(element, 'aria-controls', this.#menuId);
      }
    }
    for (const [element, attributes] of this.#triggerAttributes) {
      if (active.has(element)) continue;
      for (const [name, previous] of attributes) {
        if (previous === null) element.removeAttribute(name);
        else element.setAttribute(name, previous);
      }
      this.#triggerAttributes.delete(element);
    }
    this.#observeLabels();
    this.#syncMenuLabel();
  }

  #observeLabels(): void {
    this.#labelObserver.disconnect();
    const triggers = this.#triggers();
    for (const trigger of triggers) {
      this.#labelObserver.observe(trigger, {
        attributes: true,
        attributeFilter: [
          'aria-label',
          'aria-labelledby',
          'aria-hidden',
          'hidden',
          'style',
          'class',
        ],
        childList: true,
        characterData: true,
        subtree: true,
      });
      if (trigger.localName === 'cosm-icon-button' || trigger.localName === 'cosm-button') {
        if (trigger.shadowRoot) {
          this.#labelObserver.observe(trigger.shadowRoot, {
            attributes: true,
            attributeFilter: ['aria-label'],
            childList: true,
            subtree: true,
          });
        }
      }
      const root = trigger.getRootNode();
      const ids = trigger.getAttribute('aria-labelledby')?.trim().split(/\s+/) ?? [];
      for (const id of ids) {
        const label =
          root.nodeType === Node.DOCUMENT_NODE
            ? (root as Document).getElementById(id)
            : root instanceof ShadowRoot
              ? root.getElementById(id)
              : null;
        if (label) {
          this.#labelObserver.observe(label, {
            childList: true,
            characterData: true,
            subtree: true,
          });
        }
      }
    }
  }

  #syncMenuLabel(): void {
    const menu = this.renderRoot.querySelector<HTMLElement>('[role="menu"]');
    const trigger = this.#triggers()[0];
    if (!menu || !trigger) return;
    const root = trigger.getRootNode();
    const ids = trigger.getAttribute('aria-labelledby')?.trim().split(/\s+/) ?? [];
    const labels = ids
      .map(id =>
        root.nodeType === Node.DOCUMENT_NODE
          ? (root as Document).getElementById(id)
          : root instanceof ShadowRoot
            ? root.getElementById(id)
            : null
      )
      .filter((element): element is HTMLElement => element instanceof HTMLElement);
    const cosmosButton =
      trigger.localName === 'cosm-icon-button' || trigger.localName === 'cosm-button';
    const innerLabel = cosmosButton
      ? trigger.shadowRoot?.querySelector('button')?.getAttribute('aria-label')
      : null;
    const buttonLabel =
      innerLabel ||
      (trigger.localName === 'cosm-button' && !trigger.hasAttribute('aria-label')
        ? Array.from(trigger.childNodes, buttonText).join('').trim()
        : undefined);
    if (labels.length && 'ariaLabelledByElements' in HTMLElement.prototype) {
      menu.removeAttribute('aria-label');
      menu.ariaLabelledByElements = labels;
    } else if (!labels.length && buttonLabel) {
      if ('ariaLabelledByElements' in HTMLElement.prototype) menu.ariaLabelledByElements = null;
      menu.setAttribute('aria-label', buttonLabel);
    } else if ('ariaLabelledByElements' in HTMLElement.prototype) {
      menu.removeAttribute('aria-label');
      menu.ariaLabelledByElements = labels.length ? labels : [trigger];
    } else {
      // Older browsers cannot reflect cross-root element references.
      const label =
        labels
          .map(element => element.textContent?.trim())
          .filter(Boolean)
          .join(' ') ||
        trigger.getAttribute('aria-label') ||
        trigger.textContent?.trim();
      if (label) menu.setAttribute('aria-label', label);
      else menu.removeAttribute('aria-label');
    }
  }

  #restoreTriggerAttributes(): void {
    for (const [element, attributes] of this.#triggerAttributes) {
      for (const [name, previous] of attributes) {
        if (previous === null) element.removeAttribute(name);
        else element.setAttribute(name, previous);
      }
    }
    this.#triggerAttributes.clear();
  }

  #focusTrigger(): void {
    const trigger = this.#triggers()[0];
    if (!trigger?.isConnected || trigger.hasAttribute('disabled')) return;
    const button = trigger.shadowRoot?.querySelector<HTMLButtonElement>('button');
    if (button && !button.disabled) button.focus();
    else if (trigger.tabIndex >= 0 || trigger.matches('button, [role="button"]')) trigger.focus();
  }

  #focusIndex(index: number | undefined): void {
    if (index === undefined) return;
    if (this.#activeIndex !== index) {
      this.#activeIndex = index;
      this.requestUpdate();
    }
    const item = this.renderRoot.querySelector<HTMLElement>(`[data-menu-index="${index}"]`);
    item?.focus();
    item?.scrollIntoView?.({ block: 'nearest' });
  }

  async #focusAfterOpen(): Promise<void> {
    await this.updateComplete;
    await this.renderRoot.querySelector('cosm-popover')?.updateComplete;
    if (!this.isConnected || !this.open) return;
    if (this.#activeIndex === undefined) {
      this.renderRoot.querySelector<HTMLElement>('[role="menu"]')?.focus();
    } else {
      this.#focusIndex(this.#activeIndex);
    }
  }

  #onTriggerKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    event.stopPropagation();
    this.#pendingOpenIndex = getMenuInitialActive(
      this.items,
      event.key === 'ArrowUp' ? 'last' : 'first'
    );
    this.#proposeOpen(true);
  };

  #itemFromEvent(event: Event): { item: MenuItem<IconDefinition>; index: number } | undefined {
    const target = event
      .composedPath()
      .find(
        (node): node is HTMLElement =>
          node instanceof HTMLElement && node.hasAttribute('data-menu-index')
      );
    if (!target) return undefined;
    const index = Number(target.dataset.menuIndex);
    const item = this.items[index];
    return item ? { item, index } : undefined;
  }

  #activate(item: MenuItem<IconDefinition>): void {
    if (item.type === 'separator' || item.disabled) return;
    const detail: MenuItemActivateDetail =
      item.type === 'link' ? { id: item.id, destination: item.href } : { id: item.id };
    this.emit('cosm-item-activate', detail);
    this.#restoreAfterItemClose = true;
    this.#proposeOpen(false);
  }

  #onItemClick = (event: MouseEvent): void => {
    const entry = this.#itemFromEvent(event);
    if (!entry || entry.item.type === 'separator') return;
    if (entry.item.disabled) {
      event.preventDefault();
      return;
    }
    this.#activeIndex = entry.index;
    this.#activate(entry.item);
  };

  #onMenuFocusIn = (event: FocusEvent): void => {
    const entry = this.#itemFromEvent(event);
    if (entry && this.#activeIndex !== entry.index) {
      this.#activeIndex = entry.index;
      this.requestUpdate();
    }
  };

  #onMenuKeyDown = (event: KeyboardEvent): void => {
    const entry = this.#itemFromEvent(event);
    const active = entry?.index ?? this.#activeIndex;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.#focusIndex(moveMenuActive(this.items, active, event.key === 'ArrowDown' ? 1 : -1));
      return;
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      this.#focusIndex(getMenuInitialActive(this.items, event.key === 'Home' ? 'first' : 'last'));
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      this.#restoreAfterItemClose = true;
      this.#proposeOpen(false);
      return;
    }
    if (event.key === 'Tab') {
      // Let the browser move focus before hiding the current focus target.
      this.#restoreAfterItemClose = false;
      clearTimeout(this.#tabCloseTimer);
      this.#tabCloseTimer = setTimeout(() => this.#proposeOpen(false), 0);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      if (entry) {
        if (entry.item.type === 'link' && !entry.item.disabled) {
          if (event.key === ' ') {
            event.preventDefault();
            (
              event.composedPath().find(node => node instanceof HTMLAnchorElement) as
                | HTMLAnchorElement
                | undefined
            )?.click();
          }
        } else {
          event.preventDefault();
          this.#activate(entry.item);
        }
      }
      return;
    }
    if (
      event.key.length === 1 &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.isComposing
    ) {
      event.preventDefault();
      const character = event.key.toLocaleLowerCase();
      const query =
        this.#typeahead && [...this.#typeahead].every(value => value === character)
          ? character
          : this.#typeahead + character;
      this.#typeahead = query;
      clearTimeout(this.#typeaheadTimer);
      this.#typeaheadTimer = setTimeout(() => {
        this.#typeahead = '';
      }, 700);
      this.#focusIndex(findMenuMatch(this.items, query, active));
    }
  };

  #renderItem(item: MenuItem<IconDefinition>, index: number) {
    if (item.type === 'separator') {
      return html`<div
        part="separator"
        class="separator"
        role="separator"
        aria-orientation="horizontal"
        data-menu-id=${item.id}
      ></div>`;
    }
    const disabled = item.disabled === true;
    const tabIndex =
      this.#activeIndex === index ||
      (this.#activeIndex === undefined && index === getMenuInitialActive(this.items))
        ? 0
        : -1;
    const icon = item.icon
      ? html`<span part="icon" class="icon" aria-hidden="true">
          <cosm-icon .icon=${item.icon} size=${this.size === 'sm' ? 'sm' : this.size === 'lg' ? 'lg' : 'md'}></cosm-icon>
        </span>`
      : nothing;
    return item.type === 'link'
      ? html`<a
          part="item"
          class="item"
          role="menuitem"
          href=${item.href}
          aria-disabled=${disabled ? 'true' : 'false'}
          tabindex=${tabIndex}
          data-menu-id=${item.id}
          data-menu-index=${index}
        >${icon}<span>${item.label}</span></a>`
      : html`<button
          part="item"
          class="item"
          type="button"
          role="menuitem"
          aria-disabled=${disabled ? 'true' : 'false'}
          tabindex=${tabIndex}
          data-menu-id=${item.id}
          data-menu-index=${index}
        >${icon}<span>${item.label}</span></button>`;
  }

  protected override render() {
    return html`<cosm-popover
      .open=${this.open}
      .openControlled=${true}
      side="bottom"
      align="start"
      exportparts="panel:surface"
      style="
        --cosm-popover-padding: 0;
        --cosm-popover-radius: var(--cosm-menu-radius, var(--cosm-radius-md, 0.5rem));
        --cosm-popover-shadow: var(--cosm-menu-shadow, var(--cosm-shadow-lg, 0 8px 24px oklch(0 0 0 / 16%)));
      "
      @cosm-open-change=${this.#onPopoverOpenChange}
    >
      <slot
        slot="trigger"
        name="trigger"
        part="trigger"
        @slotchange=${this.#syncTriggerAttributes}
        @keydown=${this.#onTriggerKeyDown}
      ></slot>
      <div
        id=${this.#menuId}
        class="menu"
        role="menu"
        aria-orientation="vertical"
        tabindex="-1"
        @click=${this.#onItemClick}
        @focusin=${this.#onMenuFocusIn}
        @keydown=${this.#onMenuKeyDown}
      >
        ${this.items.map((item, index) => this.#renderItem(item, index))}
      </div>
    </cosm-popover>`;
  }
}

define('cosm-menu', CosmMenu);

declare global {
  interface HTMLElementTagNameMap {
    'cosm-menu': CosmMenu;
  }

  interface HTMLElementEventMap {
    'cosm-item-activate': CustomEvent<MenuItemActivateDetail>;
  }
}
