import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { QUESTIONS, emojiPortrait, moneyAxes } from '@/lib/vibe-match';
import { pickedAnswers } from './picks';

const db = supabase as any;
const INTERESTS: Record<string, string> = { business: '💼 Business', farming: '🌽 Farming', tech: '💻 Tech', fashion: '👗 Fashion', food: '🍲 Food', sport: '⚽ Sport', music: '🎵 Music', investing: '📈 Investing', saving: '🐷 Saving', art: '🎨 Art' };
export function MyVibe({ userId, code }: { userId: string; code: string | null }) {
  const [picks, setPicks] = useState<string[]>([]);
  const [people, setPeople] = useState<any[]>([]);
  const [note, setNote] = useState('');

  const loadPeople = () => db.rpc('circle_people').then(({ data }: any) => setPeople(data || []));
  useEffect(() => {
    db.from('twin_interests').select('picks').eq('user_id', userId).maybeSingle().then(({ data }: any) => setPicks(data?.picks || []));
    loadPeople();
  }, [userId]);

  const toggle = async (id: string) => {
    const next = picks.includes(id) ? picks.filter((p) => p !== id) : [...picks, id];
    if (next.length > 5) return setNote('Pick up to 5.');
    const { error } = await db.from('twin_interests').upsert({ user_id: userId, picks: next });
    if (error) return setNote('That didn’t save. Please try again.');
    setNote(''); setPicks(next); loadPeople();
  };

  const connect = async (id: string) => {
    const { data, error } = await db.rpc('twin_act', { p_link: id, p_action: 'connect' });
    if (error || data !== 'ok') return setNote(data === 'limit' ? 'You’ve sent 20 requests today. Try again tomorrow.' : 'That didn’t work. Please try again.');
    supabase.functions.invoke('twin-notify', { body: { to: id } });
    setNote('Request sent.'); loadPeople();
  };

  const answers: Record<string, string> = code ? Object.fromEntries(Object.entries(QUESTIONS).map(([k, ids], i) => [k, ids[+code[i]]])) : {};
  const axes = moneyAxes(answers);
  const picked = pickedAnswers(code);

  return (
    <div className="space-y-5">
      {code && <>
        <p className="flex flex-wrap gap-2">{emojiPortrait(answers).map(([e, w]) => <span key={w} className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold">{e} {w}</span>)}</p>
        {([['Saving', axes.save], ['Risk', axes.risk], ['Sharing', axes.share]] as const).map(([label, v]) => (
          <div key={label}>
            <p className="text-sm font-semibold">{label}</p>
            <div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${v}%` }} /></div>
          </div>
        ))}
        <details className="rounded-2xl border border-border p-4">
          <summary className="font-semibold">What I picked</summary>
          {picked.map((p) => <div key={p.key} className="mt-3 text-sm"><p className="text-muted-foreground">{p.ask}</p><p>{p.label}</p></div>)}
        </details>
      </>}
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">My interests</h2>
        <div className="flex flex-wrap gap-2">
          {Object.entries(INTERESTS).map(([id, label]) => (
            <Button key={id} size="sm" className="rounded-full" aria-pressed={picks.includes(id)} variant={picks.includes(id) ? 'default' : 'outline'} onClick={() => toggle(id)}>{label}</Button>
          ))}
        </div>
      </section>
      {note && <p role="status" className="text-sm text-muted-foreground">{note}</p>}
      {people.length > 0 && <section className="space-y-2">
        <h2 className="text-lg font-semibold">New people who like what you like</h2>
        {people.map((p) => (
          <div key={p.link_id} className="flex items-center justify-between gap-3 rounded-3xl border border-border bg-card p-4">
            <div>
              <p className="font-semibold">{p.name} · {p.word}</p>
              <p className="text-xs text-muted-foreground">{p.town} · {p.shared.map((s: string) => INTERESTS[s]).join(', ')}</p>
            </div>
            <Button size="sm" onClick={() => connect(p.link_id)}>Connect</Button>
          </div>
        ))}
      </section>}
    </div>
  );
}
