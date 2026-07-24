import { stripTags } from '../src/utils/sanitize';

describe('stripTags (XSS defense)', () => {
  it('removes script tags', () => {
    expect(stripTags('<script>alert(1)</script>hello')).toBe('hello');
  });
  it('removes img onerror payloads', () => {
    const out = stripTags('<img src=x onerror=alert(1)>text');
    expect(out).not.toMatch(/onerror/i);
    expect(out).toContain('text');
  });
  it('keeps plain text intact', () => {
    expect(stripTags('  안녕하세요 ')).toBe('안녕하세요');
  });
});
