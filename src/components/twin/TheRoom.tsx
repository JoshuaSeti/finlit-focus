import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

const ROOM: [string, string[]][] = [
  ['You get K200 today. First move?', ['Save it', 'Buy data', 'Start a small hustle', 'Treat someone']],
  ['What drains your money fastest?', ['Food', 'Transport', 'Data and airtime', 'Going out']],
  ['Best way to reach a money goal?', ['Chilimba', 'Mobile money savings', 'A bank account', 'A tin at home']],
  ['A friend hasn’t paid you back. You…', ['Ask directly', 'Drop hints', 'Let it go', 'Never lend again']],
];

export function TheRoom() {
  const [s, setS] = useState<any>(null);
  const [failed, setFailed] = useState(false);
  const load = (choice?: number) => (supabase as any).rpc('room_state', { p_choice: choice ?? null })
    .then(({ data, error }: any) => { setFailed(Boolean(error)); if (data) setS(data); });
  useEffect(() => { load(); }, []);

  if (failed) return <p role="alert" className="text-sm text-destructive">We couldn’t load this week’s question. Refresh to try again.</p>;
  if (!s) return <p className="text-sm text-muted-foreground">Loading…</p>;
  const [ask, options] = ROOM[Math.floor(Date.parse(s.week) / 604800000) % ROOM.length];

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">{ask}</h2>
      {options.map((label, i) => {
        const pct = s.counts ? Math.round((s.counts[i] / s.total) * 100) : null;
        return (
          <Button key={label} variant={s.mine === i ? 'default' : 'outline'} disabled={s.mine !== null} className="h-12 w-full justify-between rounded-full disabled:opacity-100" onClick={() => load(i)}>
            <span>{label}</span>{pct !== null && <span>{pct}%</span>}
          </Button>
        );
      })}
      <p className="text-center text-sm text-muted-foreground">
        {s.mine === null ? 'Vote to see what others picked.' : s.counts ? `${s.total} people voted. New question every Monday.` : 'Vote saved. Results show after 5 votes.'}
      </p>
    </div>
  );
}
