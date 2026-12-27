import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function Panel({ title, rows }: { title: string; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <div className="rounded-3xl border border-border/80 bg-card p-5">
      <h3 className="mb-3 text-sm font-semibold">{title}</h3>
      {rows.every((r) => !r[1]) ? <p className="text-sm text-muted-foreground">No data yet.</p> : rows.map(([label, n]) => (
        <div key={label} className="flex items-center gap-3 py-1 text-xs">
          <span className="w-20 truncate text-muted-foreground">{label}</span>
          <span className="h-2 flex-1 rounded-full bg-muted"><span className="block h-2 rounded-full bg-primary" style={{ width: `${(n / max) * 100}%` }} /></span>
          <span className="w-8 text-right tabular-nums">{n}</span>
        </div>
      ))}
    </div>
  );
}

export function AudienceStats() {
  const [d, setD] = useState<any>(null);
  useEffect(() => { (supabase as any).rpc('admin_audience').then(({ data }: any) => setD(data)); }, []);
  if (!d) return null;
  const sorted = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]);
  const slots: [string, number, number][] = [['Night 00–06', 0, 6], ['Morning', 6, 12], ['Afternoon', 12, 17], ['Evening', 17, 21], ['Late', 21, 24]];
  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">Who your learners are</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Panel title="Gender" rows={sorted(d.gender)} />
        <Panel title="Age" rows={['Under 18', '18–24', '25–34', '35+', 'Not given'].map((k) => [k, d.age[k] || 0])} />
        <Panel title="Town" rows={sorted(d.town)} />
        <Panel title="Active time of day (30 days)" rows={slots.map(([label, a, b]) => [label, Object.entries(d.hour as Record<string, number>).reduce((s, [h, n]) => (+h >= a && +h < b ? s + n : s), 0)])} />
        <Panel title="Active days (30 days)" rows={DAYS.map((k, i) => [k, d.day[String(i + 1)] || 0])} />
      </div>
    </section>
  );
}
