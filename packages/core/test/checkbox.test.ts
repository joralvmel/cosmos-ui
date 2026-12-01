import { describe, expect, it } from 'vitest';
import { validateSize } from '../src/headless/size.js';

describe('shared component size validation', () => {
  it('accepts only semantic sizes', () => {
    for (const size of ['sm', 'md', 'lg']) {
      expect(() => validateSize(size, 'Checkbox')).not.toThrow();
    }
  });

  it('rejects numeric sizes and unknown semantic values explicitly', () => {
    for (const size of [16, 20.5, 0, -1, Number.NaN, Number.POSITIVE_INFINITY, 'huge']) {
      expect(() => validateSize(size, 'Checkbox')).toThrow(/Checkbox size/);
    }
  });
});
