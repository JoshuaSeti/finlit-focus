import { PeopleTab } from '@/components/community/PeopleTab';
import { FriendsCircle } from '@/components/community/FriendsCircle';
import { TwinRequests } from '@/components/twin/TwinRequests';
import { myCode } from '@/lib/referral';
import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FinConnect } from '@/components/twin/FinConnect';
import { People } from '@/components/twin/People';
import { MyVibe } from '@/components/twin/MyVibe';
import { TheRoom } from '@/components/twin/TheRoom';
import { track } from '@/lib/funnel';
import { Waves } from '@/components/twin/Waves';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

const db = supabase as any;
const KINDS = [['profile', '🙂 Just my FinLit profile'], ['phone', '📞 My phone number'], ['social', '📸 A social account']];
const read = () => { try { return JSON.parse(localStorage.getItem('finlit-twin') || 'null'); } catch { return null; } };

function SignOuts() {
  const [rows, setRows] = useState<any[]>([]);
  useEffect(() => { db.from('twin_signouts').select('*').order('year', { ascending: false }).then(({ data }: any) => setRows(data || [])); }, []);
  if (!rows.length) return null;
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">✍🏽 My sign outs</h2>
      {rows.map((r) => (
        <div key={r.year} className="flex items-center justify-between rounded-3xl border border-border bg-card p-4">
          <p className="font-semibold">{r.year} · {r.word}</p>
          {r.signature && <img src={r.signature} alt="Your signature" className="h-12" />}
        </div>
      ))}
    </section>
  );
}

export default function TwinConnect() {
  const { user, isLoading } = useAuth();
  const [me, setMe] = useState<any>(undefined);
  const [editing, setEditing] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState('twins');


  useEffect(() => {
    if (!user) return;
    track('account');
    db.from('twin_profiles').select('*').eq('user_id', user.id).maybeSingle().then(({ data, error }: any) => {
      if (error) return setError('We couldn’t load your vibe. Refresh to try again.');
      const fresh = read();
      setMe(data || fresh ? { share_kind: 'profile', contact: '', visible: false, ...data, ...fresh, invited_by: data?.invited_by || fresh?.invited_by || null } : null);
      setEditing(!data || Boolean(fresh));
      if (data) { try { localStorage.setItem('finlit-twin-link', data.link_id); } catch { /* optional */ } }
    });
  }, [user]);

  if (!isLoading && !user) return <Navigate to="/login?next=/twin/connect" replace />;
  if (me === null) return (
    <Layout>
      <div className="container mx-auto max-w-2xl space-y-4 px-4 py-6">
        <h1 className="text-2xl font-semibold">Connect</h1>
        <TwinRequests />
        <div className="rounded-3xl bg-primary/10 p-4 text-sm">
          <p className="mb-3">Want matches? Take the short quiz. You choose what others see.</p>
          <Button asChild size="sm" className="rounded-full"><Link to="/twin">Start</Link></Button>
        </div>
        <FriendsCircle userId={user!.id} />
        <PeopleTab userId={user!.id} />
      </div>
    </Layout>
  );

  const save = async (visible: boolean) => {
    const contact = me.share_kind === 'profile' ? null : (me.contact || '').trim();
    if (me.share_kind !== 'profile' && !contact) return setError('Add what you’d like to share.');
    const { data, error } = await db.from('twin_profiles').upsert({
      user_id: user!.id, name: me.name, town: me.town, word: me.word, category: me.category,
      invited_by: me.invited_by, code: me.code, save_pct: me.save_pct, risk_pct: me.risk_pct, share_pct: me.share_pct, share_kind: me.share_kind, contact, visible,
    }).select().single();
    if (error) return setError('That didn’t save. Please try again.');
    try { if (me.nameFont) localStorage.setItem('finlit-font', me.nameFont); } catch { /* optional */ }
    // One sign out per year, kept so people can look back.
    if (me.signature !== undefined) {
      const signout = await db.from('twin_signouts').upsert({ user_id: user!.id, year: 2026, name: me.name, word: me.word, signature: me.signature || null, name_color: me.nameColor || null });
      if (signout.error) return setError('Your sign out didn’t save. Please try again.');
    }
    try { localStorage.removeItem('finlit-twin'); localStorage.setItem('finlit-twin-link', data.link_id); } catch { /* optional */ }
    setError(''); setMe(data); setEditing(false);
    try {
      if (localStorage.getItem('finlit-wall')) {
        const joined = await db.rpc('wall_join', { p_on: true });
        if (!joined.error && joined.data) { localStorage.removeItem('finlit-wall'); }
      }
    } catch { /* they can join from the wall */ }
  };

  const share = () => {
    const url = `${window.location.origin}/twin?ref=${encodeURIComponent(me.name.toLowerCase().replace(/[^a-z0-9]/g, ''))}&f=${me.link_id}${me.code ? `&a=${me.code}` : ''}&r=${myCode()}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(`Are you my twin? ${url}`)}`, '_blank');
  };

  return (
    <Layout>
      <div className="font-apple [&_*]:![font-family:inherit] relative min-h-[80vh] overflow-hidden bg-background px-4 py-10">
        <Waves />
        <div className="relative mx-auto max-w-md space-y-4 rounded-3xl border border-border bg-card/90 p-6 text-foreground shadow-xl backdrop-blur-xl">
          {!me ? <p>{error || 'Loading…'}</p> : editing ? (
            <>
              <h1 className="text-2xl font-semibold">🔐 What would you like to share?</h1>
              {KINDS.map(([id, label]) => (
                <label key={id} className="flex items-center gap-3 rounded-2xl border border-border bg-card/90 p-4 text-sm">
                  <input type="radio" name="kind" checked={me.share_kind === id} onChange={() => setMe({ ...me, share_kind: id, contact: '' })} />
                  {label}
                </label>
              ))}
              {me.share_kind !== 'profile' && (
                <Input value={me.contact || ''} maxLength={80} onChange={(e) => setMe({ ...me, contact: e.target.value })}
                  placeholder={me.share_kind === 'phone' ? '097…' : 'Instagram @yourname'} />
              )}
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button onClick={() => save(true)} className="h-12 w-full rounded-full">👯 Find my matches</Button>
              <p className="text-center text-xs text-muted-foreground">Shows your name, town and word to matches, and Fin can tell you about them.</p>
              <button type="button" onClick={() => save(false)} className="w-full text-sm text-muted-foreground underline">Just save, keep me hidden</button>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-semibold">👯 Your twins</h1>
              {!me.visible && <p className="text-sm text-muted-foreground">You’re hidden from new people.</p>}
              <div role="tablist" className="flex gap-1 rounded-full bg-muted p-1">
                {[['twins', '👯 Twins'], ['vibe', '✨ My vibe'], ['room', '🗳️ The Room']].map(([id, label]) => (
                  <button key={id} role="tab" aria-selected={view === id} onClick={() => setView(id)}
                    className={`flex-1 rounded-full py-2 text-sm font-semibold ${view === id ? 'bg-card shadow-sm' : 'text-muted-foreground'}`}>{label}</button>
                ))}
              </div>
              {view === 'twins' && <><TwinRequests /><FriendsCircle userId={user!.id} /><PeopleTab userId={user!.id} /><FinConnect /><People /><SignOuts /><Button asChild variant="secondary" className="h-12 w-full rounded-full"><Link to="/signouts">✍🏽 See the sign out wall</Link></Button></>}
              {view === 'vibe' && <MyVibe userId={user!.id} code={me.code} />}
              {view === 'room' && <TheRoom />}
              <Button onClick={share} variant="outline" className="h-12 w-full rounded-full">💌 Invite a friend</Button>
              <button className="w-full text-sm text-muted-foreground" onClick={() => setEditing(true)}>Privacy and sharing</button>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
