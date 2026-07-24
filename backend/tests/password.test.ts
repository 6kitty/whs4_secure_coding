import { passwordSchema } from '../src/validators/auth.validator';

describe('Password policy', () => {
  it('rejects short passwords', () => {
    expect(passwordSchema.safeParse('Aa1!aa').success).toBe(false);
  });
  it('rejects password missing uppercase', () => {
    expect(passwordSchema.safeParse('abcdefg1!x').success).toBe(false);
  });
  it('rejects password missing special char', () => {
    expect(passwordSchema.safeParse('Abcdefg123').success).toBe(false);
  });
  it('accepts a strong password', () => {
    expect(passwordSchema.safeParse('StrongPass1!').success).toBe(true);
  });
});
