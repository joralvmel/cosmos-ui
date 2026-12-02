import { defineContract } from '../contract.js';

export interface MenuActionItem<Icon = unknown> {
  type: 'action';
  id: string;
  label: string;
  disabled?: boolean;
  icon?: Icon;
}

export interface MenuLinkItem<Icon = unknown> {
  type: 'link';
  id: string;
  label: string;
  href: string;
  disabled?: boolean;
  icon?: Icon;
}

export interface MenuSeparatorItem {
  type: 'separator';
  id: string;
}

export type MenuItem<Icon = unknown> =
  | MenuActionItem<Icon>
  | MenuLinkItem<Icon>
  | MenuSeparatorItem;
export type MenuItems<Icon = unknown> = readonly MenuItem<Icon>[];
export type MenuReferences<Icon> = { MenuItems: MenuItems<Icon> };

export interface MenuOpenChangeDetail {
  open: boolean;
}

export interface MenuItemActivateDetail {
  id: string;
  destination?: string;
}

/**
 * Presents a structured set of actions and links from a consumer-owned button. Follows the
 * WAI-ARIA menu button pattern; the stable Popover component supplies the anchored surface.
 */
export const menuContract = defineContract({
  name: 'menu',
  tag: 'cosm-menu',
  description:
    'Presents a structured set of actions and links from a consumer-owned button trigger.',
  role: 'menu',
  pattern: 'https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/',
  props: {
    items: {
      type: 'reference',
      reference: 'MenuItems',
      required: true,
      options: ['actions'],
      example: 'actions',
      description:
        'Ordered action, link and separator entries. Every id is unique and nonempty. Action and link labels, plus link href destinations, are nonempty. Entries may include disabled and a decorative IconDefinition.',
    },
    open: {
      type: 'boolean',
      default: false,
      reflect: true,
      description:
        'Committed visibility. Supplying this prop, including false, controls state; changes are proposed with openChange.',
    },
    defaultOpen: {
      type: 'boolean',
      default: false,
      description:
        'Initial autonomous visibility only; ignored when open is supplied. Later updates do not reset state.',
    },
    size: {
      type: 'enum',
      values: ['sm', 'md', 'lg'],
      default: 'md',
      reflect: true,
      description: 'Semantic menu row density.',
    },
  },
  events: {
    openChange: {
      description:
        'Proposes opening or closing the menu; autonomous state commits after dispatch, while controlled state waits for the owner.',
      detail: 'MenuOpenChangeDetail',
      names: {
        dom: 'cosm-open-change',
        react: 'onOpenChange',
        angular: 'openChange',
        native: 'onOpenChange',
      },
    },
    itemActivate: {
      description:
        'An enabled action or link was activated. The detail includes its stable id and includes destination for links.',
      detail: 'MenuItemActivateDetail',
      names: {
        dom: 'cosm-item-activate',
        react: 'onItemActivate',
        angular: 'itemActivate',
        native: 'onItemActivate',
      },
    },
  },
  states: [{ prop: 'open', event: 'openChange', defaultProp: 'defaultOpen' }],
  slots: {
    trigger:
      'Consumer-supplied accessible button. The menu preserves its accessible name and manages menu-button state.',
  },
  parts: {
    trigger: 'Wrapper for the consumer-supplied trigger.',
    surface: 'The single anchored menu surface.',
    item: 'An action or link row.',
    icon: 'Decorative item icon.',
    separator: 'Visual and semantic separator between item groups.',
  },
  cssProperties: {
    '--cosm-menu-background': 'Menu surface background.',
    '--cosm-menu-color': 'Menu item foreground.',
    '--cosm-menu-border-color': 'Menu surface border color.',
    '--cosm-menu-radius': 'Menu surface corner radius.',
    '--cosm-menu-shadow': 'Menu surface shadow.',
    '--cosm-menu-item-padding-inline': 'Inline padding for menu item rows.',
    '--cosm-menu-item-gap': 'Space between an item icon and its label.',
  },
  keyboard: [
    {
      keys: ['Enter', 'Space'],
      action: 'Opens the focused trigger; activates the focused enabled item.',
    },
    { keys: ['ArrowDown'], action: 'Opens at the first item or moves to the next item, wrapping.' },
    {
      keys: ['ArrowUp'],
      action: 'Opens at the last item or moves to the previous item, wrapping.',
    },
    { keys: ['Home'], action: 'Moves focus to the first item.' },
    { keys: ['End'], action: 'Moves focus to the last item.' },
    {
      keys: ['Escape'],
      action: 'Proposes closing the menu and restores trigger focus after committed closure.',
    },
    { keys: ['Tab', 'Shift+Tab'], action: 'Closes the menu and allows focus to move normally.' },
    {
      keys: ['Printable characters'],
      action: 'Moves focus to a matching item label using typeahead.',
    },
    { keys: ['Android Back'], action: 'Proposes closing an open menu on Android.' },
  ],
});
