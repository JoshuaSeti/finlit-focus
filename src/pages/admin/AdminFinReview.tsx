import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

const card = 'rounded-3xl border border-border/80 bg-card p-5';

export default function AdminFinReview() {
  const [d, setD] = useState<any>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    (supabase as any).rpc('admin_fin_review').then(({ data, error }: any) => (error ? setError('Could not load Fin review.') : setD(data)));
  }, []);
  if (!d) return <p className="text-muted-foreground">{error || 'Loading…'}</p>;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Fin review</h1>
      <div className="grid gap-4 sm:grid-cols-4">
        {[['Answers', d.totals.answers], ['Thumbs up', d.totals.up], ['Thumbs down', d.totals.down], ['Team requests', d.handoffs]].map(([label, n]) => (
          <div key={label} className={card}><p className="text-2xl font-bold">{n}</p><p className="text-xs text-muted-foreground">{label}, 30 days</p></div>
        ))}
      </div>
      <section className={card}>
        <h2 className="mb-2 font-semibold">Answers to fix</h2>
        {!d.bad.length && <p className="text-sm text-muted-foreground">No thumbs down yet.</p>}
        {d.bad.map((r: any, i: number) => (
          <details key={i} className="border-t border-border py-2 text-sm">
            <summary className="cursor-pointer">{r.question || 'Question not found'} <span className="text-xs text-muted-foreground">{r.channel}</span></summary>
            <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{r.answer}</p>
          </details>
        ))}
      </section>
      <section className={card}>
        <h2 className="mb-2 font-semibold">Repeated questions, 30 days</h2>
        {!d.common.length && <p className="text-sm text-muted-foreground">None yet.</p>}
        {d.common.map((r: any) => <p key={r.question} className="flex justify-between gap-3 border-t border-border py-2 text-sm"><span>{r.question}</span><b>{r.n}</b></p>)}
      </section>
    </div>
  );
}
