import { defineContract } from '../contract.js';

/** A non-interactive vector icon with decorative or informative semantics. */
export const iconContract = defineContract({
  name: 'icon',
  tag: 'cosm-icon',
  description:
    'Renders a structured SVG icon. Icons are decorative and hidden from assistive technology unless a nonempty label makes them informative.',
  role: 'img',
  pattern: 'https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA24',
  props: {
    icon: {
      type: 'reference',
      reference: 'IconDefinition',
      required: true,
      options: ['house', 'heart', 'search', 'star'],
      example: 'house',
      description: 'Structured icon definition, commonly imported from @joralvmel/cosmos-icons.',
    },
    size: {
      type: 'union',
      variants: [{ type: 'enum', values: ['sm', 'md', 'lg'] }, { type: 'number' }],
      default: 'md',
      reflect: true,
      description:
        'Semantic size (16, 20 or 24) or a positive finite number in pixels / native units.',
    },
    variant: {
      type: 'enum',
      values: ['outline', 'filled'],
      default: 'outline',
      reflect: true,
      description:
        'Appearance. outline draws only the stroke; filled also fills the shapes with the icon color (for example a favorite star or heart). Explicit node fills in the definition always win.',
    },
    color: {
      type: 'string',
      default: 'currentColor',
      description:
        'Icon color (stroke, currentColor fills and the filled variant). currentColor inherits the surrounding text color on web and the parent control or theme foreground on native; otherwise a supported color without URLs.',
    },
    label: {
      type: 'string',
      description:
        'Accessible name. A nonempty label makes the icon an informative image; without one the icon is decorative and hidden from assistive technology.',
    },
  },
  events: {},
  states: [],
  slots: {},
  parts: { icon: 'Rendered SVG image.' },
  cssProperties: { '--cosm-icon-size': 'Override the rendered icon width and height.' },
  keyboard: [],
});
