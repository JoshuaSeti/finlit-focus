import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Banknote, HandCoins, PiggyBank, Receipt, Store, Users, Wallet } from 'lucide-react';
import { Chilimba } from '@/components/tools/Chilimba';
import { Layout } from '@/components/layout/Layout';
import { NAPSA_MAX, VAT, payslip } from '@/lib/zm-rates';

const K = (n: number) => `K${(Number.isFinite(n) ? n : 0).toLocaleString('en-ZM', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// `eg` is the example each tool opens with.
const TOOLS = {
  budget: { name: 'Budget planner', about: 'See what’s left after spending', icon: Wallet, fields: ['Money in this month', 'Rent', 'Food', 'Transport', 'School', 'Airtime and data', 'Other', 'Savings'], eg: [3000, 900, 800, 300, 200, 150, 100, 250] },
  pricing: { name: 'Price and profit', about: 'Check your stall or side business', icon: Store, fields: ['Cost to buy or make one', 'Selling price of one', 'Number sold a month', 'Other monthly costs'], eg: [3, 5, 200, 100] },
  chilimba: { name: 'Chilimba tracker', about: 'Who has paid and who collects', icon: Users, fields: [], eg: [] },
  save: { name: 'Savings goal', about: 'How long until you get there', icon: PiggyBank, fields: ['Goal', 'Saved already', 'You can save each month'], eg: [2000, 400, 200] },
  pay: { name: 'Take-home pay', about: 'What reaches your pocket', icon: Banknote, fields: ['Basic monthly pay', 'Allowances'], eg: [8000, 2000] },
  vat: { name: 'VAT', about: 'Add it or find it in a price', icon: Receipt, fields: ['Amount'], eg: [100] },
  loan: { name: 'Loan cost', about: 'The true price of borrowing', icon: HandCoins, fields: ['Amount borrowed', 'Payment each month', 'Number of months', 'Fees'], eg: [1000, 220, 6, 50] },
};
type Id = keyof typeof TOOLS;

function results(id: Id, v: number[]): [string, string][] {
  const [a = 0, b = 0, c = 0, d = 0] = v;
  if (id === 'budget') {
    const out = v.slice(1).reduce((s, n) => s + (n || 0), 0);
    return [[a - out < 0 ? 'Short by' : 'Left over', K(Math.abs(a - out))], ['Planned', K(out)]];
  }
  if (id === 'pricing') {
    const profit = (b - a) * c - d;
    return [[profit < 0 ? 'Monthly loss' : 'Monthly profit', K(Math.abs(profit))], ['Sell this many to break even', b > a ? String(Math.ceil(d / (b - a))) : 'Price is too low'], ['Lowest price that covers costs', c > 0 ? K(a + d / c) : 'Add number sold']];
  }
  if (id === 'pay') {
    const p = payslip(a, b);
    return [['Take home', K(p.net)], ['PAYE', K(p.paye)], ['NAPSA', K(p.napsa)], ['NHIMA', K(p.nhima)]];
  }
  if (id === 'vat') return [['VAT to add', K(a * VAT)], ['Price with VAT', K(a * (1 + VAT))], ['If it already includes VAT, the VAT is', K(a - a / (1 + VAT))]];
  if (id === 'save') {
    const left = Math.max(0, a - b);
    return [['Months to go', left === 0 ? '0' : c > 0 ? String(Math.ceil(left / c)) : 'Add a monthly amount'], ['Still needed', K(left)]];
  }
  const total = b * c + d;
  return [['The loan costs you', K(total - a)], ['You repay in total', K(total)]];
}

const NOTES: Partial<Record<Id, string>> = {
  pay: `2027 PAYE bands. NAPSA is capped at K${NAPSA_MAX.toLocaleString()}, the 2026 limit, until the 2027 figure is published. An estimate: check your payslip.`,
  vat: `Standard rate of ${VAT * 100}% from 1 January 2027. Some goods are exempt or zero-rated.`,
};

// Share of money going to each part, as a single bar.
function parts(id: Id, v: number[]): [string, number][] {
  if (id === 'budget') {
    const [income, ...out] = v;
    return [...out.map((n, i): [string, number] => [TOOLS.budget.fields[i + 1], n]), ['Left over', Math.max(0, income - out.reduce((s, n) => s + n, 0))]];
  }
  if (id === 'pay') { const p = payslip(v[0], v[1]); return [['Take home', p.net], ['PAYE', p.paye], ['NAPSA', p.napsa], ['NHIMA', p.nhima]]; }
  return [];
}
const SHADES = [1, 0.8, 0.65, 0.5, 0.4, 0.3, 0.22, 0.12];

export default function Tools() {
  const { tool } = useParams();
  const id = tool && Object.prototype.hasOwnProperty.call(TOOLS, tool) ? (tool as Id) : null;
  const still = useReducedMotion();
  const [values, setValues] = useState<Record<string, string>>({});
  const rise = (i = 0) => ({ initial: still ? false : ({ opacity: 0, y: 16 } as const), animate: { opacity: 1, y: 0 }, transition: { type: 'spring', stiffness: 260, damping: 26, delay: still ? 0 : i * 0.05 } as const });

  if (!id) return (
    <Layout>
      <div className="container mx-auto max-w-4xl space-y-6 px-4 py-10">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">Money tools</h1>
          <p className="text-muted-foreground">Free to use. Pick what you need today.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {(Object.keys(TOOLS) as Id[]).map((t, i) => {
            const { name, about, icon: Icon } = TOOLS[t];
            return (
              <motion.div key={t} {...rise(i)} whileTap={still ? undefined : { scale: 0.97 }}>
                <Link to={`/tools/${t}`} className="liquid-glass block h-full rounded-3xl p-5">
                  <Icon className="mb-8 h-7 w-7 text-primary" strokeWidth={1.75} />
                  <span className="block font-semibold">{name}</span>
                  <span className="text-sm text-muted-foreground">{about}</span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </Layout>
  );

  const { fields, eg, name } = TOOLS[id];
  const text = fields.map((_, i) => values[`${id}:${i}`] ?? String(eg[i]));
  const nums = text.map((t) => Math.max(0, Number(t) || 0));
  const [main, ...rest] = id === 'chilimba' ? [] : results(id, nums);
  const bar = parts(id, nums).filter(([, n]) => n > 0);
  const total = bar.reduce((s, [, n]) => s + n, 0);

  return (
    <Layout>
      <motion.div key={id} {...rise()} className="container mx-auto max-w-xl space-y-4 px-4 py-8">
        <Link to="/tools" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground"><ArrowLeft size={16} />All tools</Link>
        <h1 className="text-3xl font-bold tracking-tight">{name}</h1>
        {id === 'chilimba' ? <Chilimba /> : (
          <>
            <div aria-live="polite" className="rounded-3xl bg-primary p-6 text-primary-foreground">
              <p className="text-sm opacity-80">{main[0]}</p>
              <p className="text-4xl font-bold tabular-nums">{main[1]}</p>
              {rest.map(([label, value]) => <p key={label} className="mt-2 flex justify-between gap-4 text-sm"><span className="opacity-80">{label}</span><span className="font-semibold tabular-nums">{value}</span></p>)}
            </div>
            {total > 0 && (
              <div>
                <div className="flex h-4 overflow-hidden rounded-full bg-muted">
                  {bar.map(([label, n], i) => <motion.div key={label} className="bg-primary" style={{ opacity: SHADES[i] }} animate={{ width: `${(n / total) * 100}%` }} transition={{ duration: still ? 0 : 0.4 }} />)}
                </div>
                <p className="mt-2 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                  {bar.map(([label, n], i) => <span key={label} className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-primary" style={{ opacity: SHADES[i] }} />{label} {Math.round((n / total) * 100)}%</span>)}
                </p>
              </div>
            )}
            <p className="text-sm text-muted-foreground">These are example numbers. Type your own. Nothing is saved.</p>
            <div className="liquid-glass grid gap-3 rounded-3xl p-5 sm:grid-cols-2">
              {fields.map((f, i) => (
                <label key={f} className="text-sm font-medium">{f}
                  <input type="number" inputMode="decimal" min={0} value={text[i]} onFocus={(e) => e.target.select()} onChange={(e) => setValues({ ...values, [`${id}:${i}`]: e.target.value })} className="mt-1 h-11 w-full rounded-xl border border-input bg-background px-3" />
                </label>
              ))}
            </div>
            {NOTES[id] && <p className="text-xs text-muted-foreground">{NOTES[id]}</p>}
          </>
        )}
      </motion.div>
    </Layout>
  );
}
