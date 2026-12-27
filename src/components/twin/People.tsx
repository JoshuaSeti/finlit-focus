import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

const db = supabase as any;
const pill = 'rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-foreground';
const TABS = [['incoming', 'Requests'], ['friends', 'Friends'], ['new', 'Discover']];

/** Connection lists. With requestsOnly it is the compact block on the lessons page. */
export function People({ requestsOnly = false }: { requestsOnly?: boolean }) {
  const [list, setList] = useState<any[] | null>(null);
  const [tab, setTab] = useState('incoming');
  const [busy, setBusy] = useState('');
  const [note, setNote] = useState('');

  const load = () => db.rpc('twin_people').then(({ data, error }: any) => {
    if (error) setNote('We couldn’t load people. Refresh to try again.');
    db.rpc('my_friends').then(({ data: friends }: any) => {
      const all = data || [];
      const ids = new Set((friends || []).map((f: any) => f.id));
      const known = new Set(all.map((p: any) => p.profile_id));
      setList([
        ...all.map((p: any) => (ids.has(p.profile_id) ? { ...p, status: 'friends' } : p)),
        ...(friends || []).filter((f: any) => !known.has(f.id))
          .map((f: any) => ({ link_id: null, profile_id: f.id, name: f.name, town: f.town, status: 'friends' })),
      ]);
    });
  });
  useEffect(() => { load(); }, []);

  const unfriend = async (p: any) => {
    const { error } = await db.rpc('remove_friend', { p_profile: p.profile_id });
    if (error) return setNote('That didn’t work. Please try again.');
    if (p.link_id) await db.rpc('twin_act', { p_link: p.link_id, p_action: 'remove' });
    load();
  };

  const act = async (id: string, action: string) => {
    if (action === 'block' || action === 'report') {
      // second tap confirms
      if (busy !== id + action) { setBusy(id + action); setNote(`Tap ${action} again to confirm.`); return; }
    }
    const { data, error } = await db.rpc('twin_act', { p_link: id, p_action: action });
    setBusy('');
    setNote(error || data === 'unavailable' ? 'That didn’t work. Please try again.' : data === 'limit' ? 'You’ve sent 20 requests today. Try again tomorrow.' : '');
    if (data === 'ok' && action === 'connect') supabase.functions.invoke('twin-notify', { body: { to: id } });
    load();
  };

  if (!list) return requestsOnly ? null : <p className="text-sm text-muted-foreground">Loading…</p>;
  const of = (t: string) => list.filter((p) => (t === 'new' ? p.status === 'new' || p.status === 'sent' : p.status === t));
  const shown = of(requestsOnly ? 'incoming' : tab);
  if (requestsOnly && !shown.length) return null;

  return (
    <div className="space-y-3">
      {requestsOnly ? <h2 className="text-lg font-semibold">Friend requests</h2> : (
        <div role="tablist" className="flex gap-1 rounded-full bg-muted p-1">
          {TABS.map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
              className={`flex-1 rounded-full py-2 text-xs font-semibold ${tab === id ? 'bg-card shadow-sm' : 'text-muted-foreground'}`}>
              {label}{of(id).length ? ` (${of(id).length})` : ''}
            </button>
          ))}
        </div>
      )}
      {note && <p role="status" className="text-sm text-muted-foreground">{note}</p>}
      {shown.map((p) => (
        <div key={p.link_id || p.profile_id} className="space-y-3 rounded-3xl border border-border/80 bg-card p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold">{p.name}</p>
              <p className="text-xs text-muted-foreground">{p.town}{p.invite ? ' · from an invite' : ''}</p>
            </div>
            <span className={pill}>{p.score ? `${p.score}% · ` : ''}{p.word}</span>
          </div>
          {p.contact && <p className="text-sm">{p.contact}</p>}
          <div className="flex flex-wrap items-center gap-2">
            {p.status === 'incoming' && <><Button size="sm" onClick={() => act(p.link_id, 'connect')}>Accept</Button><Button size="sm" variant="outline" onClick={() => act(p.link_id, 'remove')}>Decline</Button></>}
            {p.status === 'new' && <Button size="sm" onClick={() => act(p.link_id, 'connect')}>Connect</Button>}
            {p.status === 'sent' && <Button size="sm" variant="outline" onClick={() => act(p.link_id, 'remove')}>Cancel request</Button>}
            {p.status === 'friends' && <Button size="sm" variant="outline" onClick={() => unfriend(p)}>Remove</Button>}
            {p.profile_id && <Button asChild size="sm" variant="ghost"><Link to={`/u/${p.profile_id}`}>Profile</Link></Button>}
            {!requestsOnly && p.link_id && <span className="ml-auto flex gap-3 text-xs text-muted-foreground">
              <button onClick={() => act(p.link_id, 'block')}>Block</button>
              <button onClick={() => act(p.link_id, 'report')}>Report</button>
            </span>}
          </div>
        </div>
      ))}
      {!shown.length && <p className="py-6 text-center text-sm text-muted-foreground">
        {tab === 'incoming' ? 'No requests yet.' : tab === 'friends' ? 'No friends yet. Invite someone.' : 'No one to show yet. Check that your profile is visible.'}
      </p>}
    </div>
  );
}
