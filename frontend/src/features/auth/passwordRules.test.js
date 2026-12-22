import { describe, expect, it } from 'vitest';
import { checkPassword, isStrongPassword, PASSWORD_MIN_LENGTH } from './passwordRules.js';

describe('the strong-password checklist', () => {
  it('starts at the server default minimum, 15', () => {
    expect(PASSWORD_MIN_LENGTH).toBe(15);
    expect(checkPassword('Aa1!aaaaaaaaaa').length).toBe(false); // 14
    expect(checkPassword('Aa1!aaaaaaaaaaa').length).toBe(true); // 15
  });

  it('checks each rule on its own', () => {
    expect(checkPassword('')).toEqual({ length: false, case: false, number: false, symbol: false });
    expect(checkPassword('kata sandi panjang')).toEqual({ length: true, case: false, number: false, symbol: false });
    expect(checkPassword('Kata sandi panjang 9!')).toEqual({ length: true, case: true, number: true, symbol: true });
    expect(checkPassword('KATA SANDI PANJANG')).toMatchObject({ case: false });
    expect(checkPassword('a space is not a symbol')).toMatchObject({ symbol: false });
  });

  it('counts letters, digits and characters beyond ASCII', () => {
    expect(checkPassword('Ünïcode-pässwörd١')).toEqual({ length: true, case: true, number: true, symbol: true });
    expect(checkPassword('😀😀😀😀😀😀😀😀😀😀😀😀😀😀').length).toBe(false); // 14 characters, not 28 code units
  });

  it('is strong only when every rule is met, and never for something that is not text', () => {
    expect(isStrongPassword('Synthetic-test-password-1')).toBe(true);
    expect(isStrongPassword('synthetic-test-password-one')).toBe(false);
    expect(isStrongPassword(undefined)).toBe(false);
    expect(isStrongPassword(123456789012345)).toBe(false);
  });
});
