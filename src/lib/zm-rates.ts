// Update these here each January. Checked 1 Jan 2027.
export const VAT = 0.165; // 2027 Budget: 16.5%
export const PAYE_BANDS = [[5100, 0], [7100, 0.2], [9200, 0.3], [37000, 0.37], [Infinity, 0.395]] as const; // 2027 monthly
export const NAPSA_RATE = 0.05;
export const NAPSA_MAX = 1861.8; // 2026 ceiling; 2027 figure not yet published
export const NHIMA_RATE = 0.01; // of basic pay

export function payslip(basic: number, allowances: number) {
  const gross = basic + allowances;
  let paye = 0, from = 0;
  for (const [to, rate] of PAYE_BANDS) { paye += Math.max(0, Math.min(gross, to) - from) * rate; from = to; }
  const napsa = Math.min(gross * NAPSA_RATE, NAPSA_MAX);
  const nhima = basic * NHIMA_RATE;
  return { gross, paye, napsa, nhima, net: gross - paye - napsa - nhima };
}
