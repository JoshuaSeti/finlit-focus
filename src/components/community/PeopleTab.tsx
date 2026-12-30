import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';

const db = supabase as any;

export function PeopleTab({ userId }: { userId: string }) {
  const [people, setPeople] = useState<any[] | null>(null);
  const [listed, setListed] = useState(true);
  const [q, setQ] = useState('');
  const [note, setNote] = useState('');
  const load = () => db.rpc('people_list').then(({ data, error }: any) => { setNote(error ? 'We couldn’t load people. Refresh to try again.' : ''); setPeople(data || []); });
  useEffect(() => {
    load();
    db.from('profiles').select('id, show_publicly').eq('user_id', userId).maybeSingle().then(({ data }: any) => setListed(Boolean(data?.show_publicly)));
  }, [userId]);

  const join = async () => {
    const { error } = await db.from('profiles').update({ show_publicly: true }).eq('user_id', userId);
    if (error) setNote('That didn’t work. Please try again.'); else setListed(true);
  };
  const connect = async (id: string) => {
    const { error } = await db.rpc('add_friend', { p_profile: id });
    if (error) setNote('That didn’t work. Please try again.'); else load();
  };
  const shown = (people || []).filter((p) => `${p.name} ${p.town || ''} ${p.bio || ''}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-4">
      {!listed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-primary/10 p-4 text-sm">
          <span>Show your name, town and bio here so people can find you.</span>
          <Button size="sm" onClick={join}>Add me</Button>
        </div>
      )}
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, town or interest" className="rounded-full" />
      {note && <p role="status" className="text-sm text-muted-foreground">{note}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {shown.map((p) => (
          <div key={p.id} className="space-y-2 rounded-3xl border border-border bg-card p-4">
            <Link to={`/u/${p.id}`} className="block">
              <p className="font-semibold">{p.name}</p>
              <p className="text-xs text-muted-foreground">{p.town}</p>
              {p.bio && <p className="mt-1 text-sm">{p.bio}</p>}
            </Link>
            <Button size="sm" variant={p.status === 'new' || p.status === 'incoming' ? 'default' : 'outline'}
              disabled={p.status === 'sent' || p.status === 'friends'} onClick={() => connect(p.id)}>
              {{ new: 'Connect', incoming: 'Accept', sent: 'Requested', friends: 'Friends ✓' }[p.status as 'new']}
            </Button>
          </div>
        ))}
      </div>
      {people && !shown.length && <p className="py-8 text-center text-sm text-muted-foreground">No one found yet.</p>}
    </div>
  );
}
