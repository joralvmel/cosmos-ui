/** Validates the shared semantic visual-size contract (`sm`, `md` or `lg`). */
export function validateSize(size: unknown, component: string): void {
  if (size !== 'sm' && size !== 'md' && size !== 'lg') {
    throw new TypeError(`${component} size must be sm, md or lg.`);
  }
}
