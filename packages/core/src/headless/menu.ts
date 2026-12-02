import type { MenuItems } from '../specs/menu.js';

type NavigableMenuItem = {
  type: 'action' | 'link' | 'separator';
  id: string;
  label?: string;
  disabled?: boolean;
};

/** Returns item positions for keyboard focus; separators are excluded and disabled entries remain. */
export function getMenuItemIndices(items: readonly NavigableMenuItem[]): number[] {
  return items.flatMap((item, index) => (item.type === 'separator' ? [] : [index]));
}

/** Gets the first or last item position, including disabled entries, or undefined for an empty menu. */
export function getMenuInitialActive(
  items: readonly NavigableMenuItem[],
  edge: 'first' | 'last' = 'first'
): number | undefined {
  const indices = getMenuItemIndices(items);
  return edge === 'first' ? indices.at(0) : indices.at(-1);
}

/** Moves active focus by one or more positions, wrapping and skipping separators. */
export function moveMenuActive(
  items: readonly NavigableMenuItem[],
  currentIndex: number | undefined,
  delta: number
): number | undefined {
  const indices = getMenuItemIndices(items);
  if (indices.length === 0) return undefined;
  const current = indices.indexOf(currentIndex ?? -1);
  const start = current < 0 ? (delta < 0 ? 0 : -1) : current;
  return indices[(((start + delta) % indices.length) + indices.length) % indices.length];
}

/** Finds the next label starting with the query, wrapping and including disabled items. */
export function findMenuMatch(
  items: readonly NavigableMenuItem[],
  query: string,
  currentIndex?: number
): number | undefined {
  const indices = getMenuItemIndices(items);
  if (indices.length === 0 || !query) return undefined;
  const start = indices.indexOf(currentIndex ?? -1);
  for (let offset = 1; offset <= indices.length; offset += 1) {
    const index =
      indices[
        (((Math.max(start, -1) + offset) % indices.length) + indices.length) % indices.length
      ];
    if (index === undefined) continue;
    if (items[index]?.label?.toLocaleLowerCase().startsWith(query.toLocaleLowerCase()))
      return index;
  }
  return undefined;
}

/** Rejects ambiguous or unusable menu data before rendering. */
export function validateMenuItems<Icon>(items: MenuItems<Icon>): void {
  if (!Array.isArray(items)) throw new TypeError('Menu items must be an array.');
  const ids = new Set<string>();
  for (const item of items) {
    if (!item || !['action', 'link', 'separator'].includes(item.type)) {
      throw new TypeError('Menu items must have type "action", "link", or "separator".');
    }
    if (typeof item.id !== 'string' || !item.id.trim() || ids.has(item.id)) {
      throw new TypeError('Menu item ids must be unique nonempty strings.');
    }
    ids.add(item.id);
    if (item.type === 'separator') continue;
    if (typeof item.label !== 'string' || !item.label.trim()) {
      throw new TypeError(`Menu item "${item.id}" requires a nonempty label.`);
    }
    if (item.type === 'link' && (typeof item.href !== 'string' || !item.href.trim())) {
      throw new TypeError(`Menu link "${item.id}" requires a nonempty href.`);
    }
  }
}
