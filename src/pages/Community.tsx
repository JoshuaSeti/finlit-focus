import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { TheRoom } from '@/components/twin/TheRoom';
import { PeopleTab } from '@/components/community/PeopleTab';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

const db = supabase as any;
const TABS = [['wins', 'Wins 🏆'], ['ask', 'Ask 💬'], ['people', 'People 👥'], ['week', 'This week']];
const ago = (t: string) => {
  const m = Math.floor((Date.now() - Date.parse(t)) / 60000);
  return m < 1 ? 'now' : m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h` : `${Math.floor(m / 1440)}d`;
};
const Who = ({ p }: { p: any }) => (p.profile_id ? <Link to={`/u/${p.profile_id}`} className="font-semibold">{p.name}</Link> : <b>{p.name}</b>);
const TINTS = ['bg-primary/10', 'bg-amber-100/70 dark:bg-amber-950/40', 'bg-sky-100/70 dark:bg-sky-950/40', 'bg-rose-100/70 dark:bg-rose-950/40', 'bg-card'];

export default function Community() {
  const { user, isLoading } = useAuth();
  const [tab, setTab] = useState('wins');
  const [posts, setPosts] = useState<any[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [note, setNote] = useState('');
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const isWall = tab === 'wins' || tab === 'ask';

  const load = () => db.rpc('community_feed', { p_wall: tab }).then(({ data, error }: any) => {
    if (error) setNote('We couldn’t load the wall. Refresh to try again.');
    setPosts(data || []);
  });
  useEffect(() => {
    setPosts([]); setNote('');
    if (!user || !isWall) return;
    load();
    const timer = window.setInterval(load, 15000); // new notes appear without refreshing
    return () => window.clearInterval(timer);
  }, [tab, user?.id]);

  if (isLoading) return null;
  if (!user) return <Navigate to="/login?next=/community" replace />;

  const send = async (parent: string | null) => {
    const key = parent || tab;
    const body = drafts[key]?.trim();
    if (!body || body.length < 2) return;
    const { data, error } = await db.rpc('community_post', { p_wall: tab, p_body: body, p_parent: parent });
    if (error || data !== 'live') return setNote(data === 'limit' ? 'That’s a lot for one day. Try again tomorrow.' : 'That didn’t post. Please try again.');
    setDrafts((d) => ({ ...d, [key]: '' })); setNote(''); load();
  };
  const act = async (id: string, action: string) => { await db.rpc('community_act', { p_post: id, p_action: action }); load(); };
  const box = (key: string, parent: string | null, hint: string) => (
    <div className="flex items-end gap-2">
      <Textarea rows={parent ? 1 : 3} maxLength={600} value={drafts[key] || ''} placeholder={hint} className="min-h-0 rounded-2xl bg-card"
        onChange={(e) => setDrafts((d) => ({ ...d, [key]: e.target.value }))} />
      <Button size="sm" onClick={() => send(parent)}>{parent ? 'Reply' : 'Post'}</Button>
    </div>
  );

  return (
    <Layout>
      <div className="font-apple mx-auto max-w-5xl space-y-5 px-4 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">Community</h1>
          <Button asChild variant="outline" size="sm"><Link to="/write">✍🏽 Write for the blog</Link></Button>
        </div>
        <p role="note" className="rounded-2xl border border-border bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
          ℹ️ Members share their own experience. They are <b>not licensed financial advisers</b>. Check before you act with your money.
        </p>
        <div role="tablist" className="flex gap-1 rounded-full bg-muted p-1">
          {TABS.map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`flex-1 rounded-full py-2 text-sm font-semibold ${tab === id ? 'bg-card shadow-sm' : 'text-muted-foreground'}`}>{label}</button>)}
        </div>
        {tab === 'week' && <TheRoom />}
        {tab === 'people' && <PeopleTab userId={user.id} />}
        {isWall && (
          <>
            {box(tab, null, tab === 'wins' ? 'Share a win, big or small' : 'Ask anything about money')}
            {note && <p role="status" className="text-sm text-muted-foreground">{note}</p>}
            <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
              {posts.filter((p) => !p.parent_id).map((p) => (
                <article key={p.id} className={`mb-4 break-inside-avoid space-y-3 rounded-3xl border border-border/60 p-4 ${TINTS[parseInt(p.id.slice(0, 2), 16) % TINTS.length]}`}>
                  <header className="flex items-center gap-2">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-background text-sm font-semibold">{p.name[0]?.toUpperCase()}</span>
                    <span className="text-sm leading-tight"><Who p={p} /><span className="block text-xs text-muted-foreground">{[p.town, ago(p.created_at)].filter(Boolean).join(' · ')}</span></span>
                  </header>
                  <p className="whitespace-pre-wrap break-words">{p.body}</p>
                  {!p.live && <p className="text-xs text-muted-foreground">Hidden after reports</p>}
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    <button onClick={() => act(p.id, 'helped')}>❤️ {p.helped || ''} Helpful</button>
                    <button aria-expanded={Boolean(open[p.id])} onClick={() => setOpen((o) => ({ ...o, [p.id]: !o[p.id] }))}>💬 {posts.filter((r) => r.parent_id === p.id).length} Reply</button>
                    {p.mine || p.moderator ? <button className="ml-auto" onClick={() => act(p.id, 'remove')}>Delete</button> : <button className="ml-auto" onClick={() => act(p.id, 'report')}>Report</button>}
                  </div>
                  {open[p.id] && (
                    <>
                      {posts.filter((r) => r.parent_id === p.id).reverse().map((r) => <p key={r.id} className="rounded-2xl bg-background/70 px-3 py-2 text-sm"><Who p={r} /> <span className="text-xs text-muted-foreground">{ago(r.created_at)}</span><br />{r.body}</p>)}
                      {box(p.id, p.id, 'Reply')}
                    </>
                  )}
                </article>
              ))}
            </div>
            {!posts.length && <p className="py-8 text-center text-sm text-muted-foreground">Nothing here yet. Be the first.</p>}
          </>
        )}
      </div>
    </Layout>
  );
}
