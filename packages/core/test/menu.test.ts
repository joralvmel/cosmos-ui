import { describe, expect, it } from 'vitest';
import {
  findMenuMatch,
  getMenuInitialActive,
  getMenuItemIndices,
  moveMenuActive,
  validateMenuItems,
} from '../src/headless/menu.js';
import type { MenuItems } from '../src/specs/menu.js';

const items = [
  { type: 'action', id: 'one', label: 'Alpha' },
  { type: 'separator', id: 'break' },
  { type: 'action', id: 'disabled', label: 'Beta', disabled: true },
  { type: 'link', id: 'three', label: 'Gamma', href: '/gamma' },
] as const;

describe('menu headless helpers', () => {
  it('excludes separators but keeps disabled items in keyboard order', () => {
    expect(getMenuItemIndices(items)).toEqual([0, 2, 3]);
    expect(getMenuInitialActive(items)).toBe(0);
    expect(getMenuInitialActive(items, 'last')).toBe(3);
  });

  it('wraps arrow movement and handles an empty collection', () => {
    expect(moveMenuActive(items, 3, 1)).toBe(0);
    expect(moveMenuActive(items, 0, -1)).toBe(3);
    expect(moveMenuActive(items, undefined, 1)).toBe(0);
    expect(moveMenuActive([], undefined, 1)).toBeUndefined();
  });

  it('matches labels case-insensitively and wraps from the active item', () => {
    expect(findMenuMatch(items, 'be', 0)).toBe(2);
    expect(findMenuMatch(items, 'al', 2)).toBe(0);
    expect(findMenuMatch(items, 'missing')).toBeUndefined();
    expect(findMenuMatch([], 'a')).toBeUndefined();
  });

  it('validates unique IDs, labels and link destinations', () => {
    expect(() => validateMenuItems(items)).not.toThrow();
    expect(() => validateMenuItems([])).not.toThrow();
    expect(() =>
      validateMenuItems([{ type: 'action', id: ' ', label: 'Action' }] as MenuItems)
    ).toThrow(/unique nonempty/);
    expect(() =>
      validateMenuItems([
        { type: 'action', id: 'same', label: 'One' },
        { type: 'separator', id: 'same' },
      ] as MenuItems)
    ).toThrow(/unique nonempty/);
    expect(() =>
      validateMenuItems([{ type: 'action', id: 'empty', label: '  ' }] as MenuItems)
    ).toThrow(/nonempty label/);
    expect(() =>
      validateMenuItems([{ type: 'link', id: 'no-href', label: 'Link', href: ' ' }] as MenuItems)
    ).toThrow(/nonempty href/);
    expect(() => validateMenuItems(null as unknown as MenuItems)).toThrow(/array/);
  });
});
