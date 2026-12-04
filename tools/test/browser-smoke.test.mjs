import { describe, expect, it } from 'vitest';
import { keyEvent } from '../browser/smoke.mjs';

describe('browser smoke harness', () => {
  it('maps named keys and characters to CDP key events', () => {
    expect(keyEvent('Enter')).toMatchObject({
      key: 'Enter',
      code: 'Enter',
      windowsVirtualKeyCode: 13,
      text: '\r',
    });
    expect(keyEvent('Tab', 8)).toMatchObject({ code: 'Tab', text: undefined, modifiers: 8 });
    expect(keyEvent('a')).toMatchObject({ code: 'KeyA', windowsVirtualKeyCode: 65, text: 'a' });
    expect(keyEvent(' ')).toMatchObject({ code: 'Space', text: ' ' });
  });
});
