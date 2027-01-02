// @ts-expect-error bun test runtime module
import { describe, expect, it } from 'bun:test';
import { payslip } from './zm-rates';

describe('payslip', () => {
  it('matches a worked K10,000 salary', () => {
    const p = payslip(10000, 0);
    expect(p.paye).toBeCloseTo(1326);
    expect(p.net).toBeCloseTo(8074);
  });
  it('caps NAPSA and applies the top band', () => {
    expect(payslip(40000, 0).napsa).toBe(1861.8);
    expect(payslip(38000, 0).paye - payslip(37000, 0).paye).toBeCloseTo(395);
  });
});
