import { createContext } from 'react';

/**
 * Private composition channel used by Pagination to mark its current page Button. It is not
 * exported from the package: Button has no public current-page API.
 */
export const CurrentPageContext = createContext(false);
