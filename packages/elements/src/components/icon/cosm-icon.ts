import { type ContractProps, iconContract } from '@joralvmel/cosmos-core';
import { type IconDefinition, isIconDefinition } from '@joralvmel/cosmos-icons';
import { css, html, nothing } from 'lit';
import { CosmElement } from '../../internal/cosm-element.js';
import { define } from '../../internal/define.js';
import { boxSizing } from '../../internal/styles.js';

type Props = ContractProps<typeof iconContract, 'web', { IconDefinition: IconDefinition }>;
export type CosmIconSize = Exclude<Props['size'], undefined>;
export type CosmIconVariant = Exclude<Props['variant'], undefined>;

const svgNamespace = 'http://www.w3.org/2000/svg';
/** Standard Lucide stroke width in viewBox units; scales with the icon. */
const strokeWidth = 2;

const styles = css`
  :host {
    display: inline-block;
    width: var(--cosm-icon-size, var(--_cosm-icon-size, var(--cosm-icon-size-md, 20px)));
    height: var(--cosm-icon-size, var(--_cosm-icon-size, var(--cosm-icon-size-md, 20px)));
    vertical-align: middle;
  }
  :host([size='sm']) {
    width: var(--cosm-icon-size, var(--_cosm-icon-size, var(--cosm-icon-size-sm, 16px)));
    height: var(--cosm-icon-size, var(--_cosm-icon-size, var(--cosm-icon-size-sm, 16px)));
  }
  :host([size='lg']) {
    width: var(--cosm-icon-size, var(--_cosm-icon-size, var(--cosm-icon-size-lg, 24px)));
    height: var(--cosm-icon-size, var(--_cosm-icon-size, var(--cosm-icon-size-lg, 24px)));
  }
  svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
`;

/**
 * Renders a structured SVG icon as a decorative graphic or, with a nonempty `label`, a named image.
 *
 * @tag cosm-icon
 * @csspart icon - The rendered SVG image.
 * @cssprop --cosm-icon-size - Override the rendered icon width and height.
 */
export class CosmIcon extends CosmElement {
  static override properties = {
    icon: { attribute: false },
    size: {
      reflect: true,
      converter: {
        fromAttribute: (value: string | null) =>
          value !== null && value.trim() !== '' && Number.isFinite(Number(value))
            ? Number(value)
            : value,
        toAttribute: (value: CosmIconSize) => String(value),
      },
    },
    variant: { type: String, reflect: true },
    color: { type: String },
    label: { type: String },
  };

  static override styles = [boxSizing, styles];

  declare icon: Props['icon'];
  declare size: CosmIconSize;
  declare variant: CosmIconVariant;
  declare color: string;
  declare label: string | undefined;

  constructor() {
    super();
    this.size = iconContract.props.size.default;
    this.variant = iconContract.props.variant.default;
    this.color = iconContract.props.color.default;
    this.label = undefined;
  }

  protected override updated() {
    const icon = this.#requireIcon();
    if (!icon) return;
    const svg = this.renderRoot.querySelector('svg');
    if (!svg) return;
    svg.replaceChildren();
    for (const [tag, attributes] of icon.nodes) {
      const node = document.createElementNS(svgNamespace, tag);
      for (const [name, value] of Object.entries(attributes))
        node.setAttribute(name, String(value));
      svg.append(node);
    }
  }

  protected override willUpdate() {
    if (
      !(typeof this.size === 'number' && Number.isFinite(this.size) && this.size > 0) &&
      this.size !== 'sm' &&
      this.size !== 'md' &&
      this.size !== 'lg'
    )
      throw new TypeError('Icon size must be sm, md, lg or a positive finite number.');
    if (!(iconContract.props.variant.values as readonly unknown[]).includes(this.variant))
      throw new TypeError('Icon variant must be outline or filled.');
    const color = this.color;
    if (
      typeof color !== 'string' ||
      !color.trim() ||
      /url\s*\(|javascript:|[;{}\\]/i.test(color) ||
      [...color].some(
        character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127
      ) ||
      (typeof CSS !== 'undefined' &&
        typeof CSS.supports === 'function' &&
        !CSS.supports('color', color))
    )
      throw new TypeError('Icon color must be a supported CSS color without a URL.');
    if (typeof this.size === 'number')
      this.style.setProperty('--_cosm-icon-size', `${this.size}px`);
    else this.style.removeProperty('--_cosm-icon-size');
  }

  #requireIcon(): IconDefinition | undefined {
    if (this.icon === undefined) return undefined;
    if (!isIconDefinition(this.icon)) {
      throw new TypeError('cosm-icon requires a valid IconDefinition in its "icon" property.');
    }
    return this.icon;
  }

  protected override render() {
    const icon = this.#requireIcon();
    if (!icon) {
      return html`<span part="error" role="alert">
        cosm-icon requires a valid IconDefinition in its "icon" property.
      </span>`;
    }
    const label = this.label?.trim();
    // The root paints currentColor; the color attribute sets it, so explicit node fills
    // (including currentColor dots) keep their own paint and follow the same color. The filled
    // variant only changes the inherited root fill, so explicit node fills (even none) still win.
    return html`<svg
      part="icon"
      aria-hidden=${label ? nothing : 'true'}
      role=${label ? 'img' : nothing}
      aria-label=${label || nothing}
      focusable="false"
      viewBox=${icon.viewBox}
      color=${this.color}
      stroke="currentColor"
      fill=${this.variant === 'filled' ? 'currentColor' : 'none'}
      stroke-width=${strokeWidth}
    ></svg>`;
  }
}

define('cosm-icon', CosmIcon);

declare global {
  interface HTMLElementTagNameMap {
    'cosm-icon': CosmIcon;
  }
}
