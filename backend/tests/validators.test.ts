import { createProductSchema, listProductQuery } from '../src/validators/product.validator';
import { createReportSchema } from '../src/validators/report.validator';

describe('Product validators', () => {
  it('rejects negative price', () => {
    const r = createProductSchema.safeParse({ body: { title: 'abc', description: 'x', price: -5, category: 'c' } });
    expect(r.success).toBe(false);
  });
  it('coerces and defaults pagination', () => {
    const r = listProductQuery.parse({ query: {} });
    expect(r.query.page).toBe(1);
    expect(r.query.limit).toBe(12);
  });
  it('caps limit at 50', () => {
    const r = listProductQuery.safeParse({ query: { limit: 999 } });
    expect(r.success).toBe(false);
  });
});

describe('Report validator', () => {
  it('requires a valid uuid target', () => {
    const r = createReportSchema.safeParse({ body: { targetType: 'PRODUCT', targetId: 'not-a-uuid', reason: 'spam ad' } });
    expect(r.success).toBe(false);
  });
  it('requires reason >= 5 chars', () => {
    const r = createReportSchema.safeParse({ body: { targetType: 'USER', targetId: '11111111-1111-1111-1111-111111111111', reason: 'x' } });
    expect(r.success).toBe(false);
  });
});
