import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

const STEPS = ['Opened twin link', 'Finished the test', 'Created account', 'Started a lesson', 'Came back another day'];
const card = 'rounded-3xl border border-border/80 bg-card p-5';

export default function AdminGrowth() {
  const [d, setD] = useState<any>(null);
  const [error, setError] = useState('');
  const [sent, setSent] = useState<Record<string, string>>({});

  useEffect(() => {
    (supabase as any).rpc('admin_growth').then(({ data, error }: any) => (error ? setError('Could not load growth data.') : setD(data)));
  }, []);

  const nudge = async (phone: string, name: string) => {
    setSent((s) => ({ ...s, [phone]: 'Sending…' }));
    const { data, error } = await supabase.functions.invoke('admin-whatsapp', { body: {
      action: 'send_text', nudge: true, phone,
      text: `Hi ${name.split(' ')[0]}, your FinLit lesson is waiting. Five minutes is enough: https://finlit-zm.org/modules`,
    } });
    setSent((s) => ({ ...s, [phone]: error || data?.error ? 'Not sent' : 'Sent' }));
  };

  if (!d) return <p className="text-muted-foreground">{error || 'Loading…'}</p>;
  const top = d.funnel[0] || 0;
  const pct = (v: number | null) => (v === null ? '—' : `${v}%`);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Growth</h1>

      <section className={card}>
        <h2 className="mb-3 font-semibold">Campaign funnel, last 30 days</h2>
        {!top ? <p className="text-sm text-muted-foreground">No visits recorded yet.</p> : STEPS.map((label, i) => (
          <div key={label} className="flex items-center gap-3 py-1.5 text-sm">
            <span className="w-44 text-muted-foreground">{label}</span>
            <span className="h-3 flex-1 rounded-full bg-muted"><span className="block h-3 rounded-full bg-primary" style={{ width: `${(d.funnel[i] / top) * 100}%` }} /></span>
            <span className="w-24 text-right tabular-nums">{d.funnel[i]} · {Math.round((d.funnel[i] / top) * 100)}%</span>
          </div>
        ))}
      </section>

      <section className={card}>
        <h2 className="mb-3 font-semibold">Retention by joining week</h2>
        {!d.retention.length ? <p className="text-sm text-muted-foreground">Appears once new learners join after launch.</p> : (
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground"><tr><th>Week of</th><th>Joined</th><th>Day 1</th><th>Week 2</th><th>Day 30–36</th></tr></thead>
            <tbody>{d.retention.map((r: any) => (
              <tr key={r.week} className="border-t border-border"><td className="py-2">{r.week}</td><td>{r.joined}</td><td>{pct(r.d1)}</td><td>{pct(r.d7)}</td><td>{pct(r.d30)}</td></tr>
            ))}</tbody>
          </table>
        )}
      </section>

      <section className={card}>
        <h2 className="mb-1 font-semibold">Needs attention</h2>
        <p className="mb-3 text-xs text-muted-foreground">{d.failed} failed WhatsApp messages in 7 days. You can message people who wrote to Fin in the last 23 hours.</p>
        {!d.attention.length && <p className="text-sm text-muted-foreground">Nobody needs a nudge right now.</p>}
        {d.attention.map((p: any, i: number) => (
          <div key={i} className="flex items-center justify-between gap-3 border-t border-border py-2 text-sm">
            <span><b>{p.name}</b> <span className="text-muted-foreground">{p.reason}</span></span>
            {p.reachable ? <Button size="sm" disabled={Boolean(sent[p.phone])} onClick={() => nudge(p.phone, p.name)}>{sent[p.phone] || 'Send nudge'}</Button>
              : <span className="text-xs text-muted-foreground">Not reachable</span>}
          </div>
        ))}
      </section>
    </div>
  );
}
