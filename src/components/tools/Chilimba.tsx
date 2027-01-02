import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

const KEY = 'finlit-chilimba';
type Group = { amount: string; members: string[]; paid: string[]; turn: number };
const EMPTY: Group = { amount: '100', members: [], paid: [], turn: 0 };
const stored = (): Group | null => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };

export function Chilimba() {
  const [g, setG] = useState<Group>(() => stored() ?? EMPTY);
  const [keep, setKeep] = useState(() => !!stored());
  const [name, setName] = useState('');
  useEffect(() => {
    try { keep ? localStorage.setItem(KEY, JSON.stringify(g)) : localStorage.removeItem(KEY); } catch { /* storage off */ }
  }, [g, keep]);

  const amount = Number(g.amount) || 0;
  const collector = g.members[g.turn % (g.members.length || 1)];
  const add = () => {
    const n = name.trim();
    if (n && !g.members.includes(n)) setG({ ...g, members: [...g.members, n] });
    setName('');
  };
  const toggle = (m: string) => setG({ ...g, paid: g.paid.includes(m) ? g.paid.filter((p) => p !== m) : [...g.paid, m] });

  return (
    <div className="space-y-4">
      {collector && (
        <div className="rounded-3xl bg-primary p-6 text-primary-foreground">
          <p className="text-sm opacity-80">Round {g.turn + 1}: collecting now</p>
          <p className="text-4xl font-bold">{collector}</p>
          <p className="mt-2 text-sm">K{g.paid.length * amount} in, K{(g.members.length - g.paid.length) * amount} still owing</p>
        </div>
      )}
      <div className="liquid-glass space-y-3 rounded-3xl p-5">
        <label className="block text-sm font-medium">Each person pays (K)
          <input type="number" inputMode="decimal" min={0} value={g.amount} onChange={(e) => setG({ ...g, amount: e.target.value })} className="mt-1 h-11 w-full rounded-xl border border-input bg-background px-3" />
        </label>
        <div className="flex gap-2">
          <input aria-label="Member name" placeholder="Add a name, in collecting order" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} className="h-11 flex-1 rounded-xl border border-input bg-background px-3" />
          <Button onClick={add} className="h-11 rounded-full">Add</Button>
        </div>
        {g.members.map((m) => (
          <div key={m} className="flex items-center gap-2">
            <button aria-pressed={g.paid.includes(m)} onClick={() => toggle(m)} className={`flex flex-1 items-center justify-between rounded-2xl p-3 text-left ${g.paid.includes(m) ? 'bg-primary/15' : 'bg-muted'}`}>
              <span>{m}</span><span className="flex items-center gap-1 text-sm">{g.paid.includes(m) ? <><Check size={16} />Paid</> : 'Tap when paid'}</span>
            </button>
            <button aria-label={`Remove ${m}`} onClick={() => setG({ ...g, members: g.members.filter((x) => x !== m), paid: g.paid.filter((x) => x !== m) })}><X size={16} /></button>
          </div>
        ))}
        {g.members.length > 1 && <Button variant="outline" className="w-full rounded-full" disabled={g.paid.length < g.members.length} onClick={() => setG({ ...g, paid: [], turn: g.turn + 1 })}>Start next round</Button>}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />Remember this group on this phone</label>
        <p className="text-xs text-muted-foreground">Leave this off on a borrowed or shared device.</p>
      </div>
    </div>
  );
}
