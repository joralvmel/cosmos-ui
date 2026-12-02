import type { MenuItemActivateDetail, MenuOpenChangeDetail } from '@joralvmel/cosmos-core';
import { CosmMenu } from '@joralvmel/cosmos-elements/menu';
import { createComponent, type EventName } from '@lit/react';
import * as React from 'react';
import { flushSync } from 'react-dom';

/** React event props of `Menu`, mapped to the original DOM events. */
export const menuEvents = {
  onOpenChange: 'cosm-open-change' as EventName<CustomEvent<MenuOpenChangeDetail>>,
  onItemActivate: 'cosm-item-activate' as EventName<CustomEvent<MenuItemActivateDetail>>,
};

const MenuElement = createComponent({
  tagName: 'cosm-menu',
  elementClass: CosmMenu,
  react: React,
  events: menuEvents,
  displayName: 'MenuElement',
});

type ElementProps = React.ComponentProps<typeof MenuElement>;

/** React wrapper; a supplied `open` value, including false, is controlled. */
export const Menu = React.forwardRef<CosmMenu, MenuProps>((props, forwardedRef) => {
  const { open, onOpenChange, ...elementProps } = props;
  const handleOpenChange = React.useCallback(
    (event: CustomEvent<MenuOpenChangeDetail>) => {
      if (onOpenChange) flushSync(() => onOpenChange(event));
    },
    [onOpenChange]
  );
  const setRef = React.useCallback(
    (element: CosmMenu | null) => {
      if (element) element.open = open;
      if (typeof forwardedRef === 'function') forwardedRef(element);
      else if (forwardedRef) forwardedRef.current = element;
    },
    [forwardedRef, open]
  );

  return React.createElement(MenuElement, {
    ...elementProps,
    ...(open === undefined ? {} : { open }),
    onOpenChange: handleOpenChange,
    ref: setRef,
  } as ElementProps);
});
Menu.displayName = 'Menu';

export type MenuProps = Omit<ElementProps, 'open' | 'onOpenChange'> & {
  open?: boolean;
  onOpenChange?: (event: CustomEvent<MenuOpenChangeDetail>) => void;
};
