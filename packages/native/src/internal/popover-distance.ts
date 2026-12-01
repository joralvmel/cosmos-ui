import { createContext } from 'react';

/**
 * Private composition channel used by Select to anchor its listbox at the `space-xs` distance,
 * matching the web Select popup. It is not exported from the package: Popover has no public
 * distance API and otherwise uses the theme `space-sm` token.
 */
export const PopoverDistanceContext = createContext<number | undefined>(undefined);
