import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { Printer, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { db, useClub } from './useClub';

type Field = [name: string, label: string, type: 'date' | 'text' | 'number' | 'area'];
const FORMS: Record<string, { title: string; hint: string; button: string; fields: Field[] }> = {
  sessions: { title: 'Session reports', hint: 'Count heads. No names needed.', button: 'Send report', fields: [['date', 'Date', 'date'], ['topic', 'Topic', 'text'], ['girls', 'Girls', 'number'], ['boys', 'Boys', 'number'], ['note', 'How did it go?', 'area']] },
  plan: { title: 'Term planner', hint: 'Plan the term, then print it and pin it up.', button: 'Add to plan', fields: [['date', 'Date', 'date'], ['topic', 'Topic', 'text']] },
  members: { title: 'New members', hint: 'Tell your patron before adding someone.', button: 'Add member', fields: [['first', 'First name', 'text'], ['last', 'Surname', 'text'], ['grade', 'Grade', 'text']] },
  handover: { title: 'Handover notes', hint: 'What should the next leader know? Keep personal details about members out.', button: 'Save note', fields: [['note', 'Note', 'area']] },
};

export default function ClubRecords() {
  const { kind = '' } = useParams();
  const form = FORMS[kind];
  const club = useClub();
  const [rows, setRows] = useState<any[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!club) return;
    const { data, error } = await db.from('club_records').select('*').eq('club', club).eq('kind', kind).order('created_at', { ascending: false });
    if (error) return setMessage('Could not load. Check your connection.');
    if (kind === 'plan') data.sort((a: any, b: any) => a.data.date.localeCompare(b.data.date));
    setRows(data);
  }, [club, kind]);
  useEffect(() => { setRows([]); setMessage(''); load(); }, [load]);

  if (!form) return <Navigate to="/facilitator" replace />;
  if (club === undefined) return <p className="text-muted-foreground">Loading…</p>;
  if (!club) return <p>Your account isn’t linked to a club yet. Ask FinLit to link it.</p>;

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    setBusy(true);
    const { error } = await db.from('club_records').insert({ club, kind, data: Object.fromEntries(new FormData(el)) });
    setBusy(false);
    setMessage(error ? 'Not saved. Your typing is still here, so try again.' : 'Saved.');
    if (!error) { el.reset(); load(); }
  };
  const remove = async (id: string) => {
    const { error } = await db.from('club_records').delete().eq('id', id);
    if (error) setMessage('Could not delete.'); else load();
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">{form.title}</h1>
        <p className="text-muted-foreground">{form.hint}</p>
      </div>
      <form key={kind} onSubmit={save} className="grid grid-cols-2 gap-4 rounded-3xl bg-card p-5 shadow-soft print:hidden">
        {form.fields.map(([name, label, type]) => (
          <label key={name} className={`text-sm font-medium ${type === 'area' || name === 'topic' ? 'col-span-2' : ''}`}>
            {label}
            {type === 'area'
              ? <textarea name={name} rows={4} required={kind === 'handover'} className="mt-1 w-full rounded-xl border border-input bg-background p-3" />
              : <input name={name} type={type} min={0} required className="mt-1 h-11 w-full rounded-xl border border-input bg-background px-3" />}
          </label>
        ))}
        <Button type="submit" disabled={busy} className="col-span-2 h-11 rounded-full">{form.button}</Button>
      </form>
      <p role="status" className="text-sm">{message}</p>
      {kind === 'plan' && <Button variant="outline" className="rounded-full print:hidden" onClick={() => window.print()}><Printer size={16} className="mr-2" />Print plan</Button>}
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.id} className="flex items-start justify-between gap-3 rounded-2xl bg-card p-4">
            <p className="whitespace-pre-wrap text-sm">{form.fields.filter(([n]) => r.data[n]).map(([n, label]) => `${label}: ${r.data[n]}`).join('\n')}</p>
            <button aria-label="Delete" onClick={() => remove(r.id)} className="text-muted-foreground print:hidden"><Trash2 size={16} /></button>
          </li>
        ))}
      </ul>
    </div>
  );
}
