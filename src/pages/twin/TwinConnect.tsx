import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { People } from '@/components/twin/People';
import { track } from '@/lib/funnel';
import { Waves } from '@/components/twin/Waves';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

const db = supabase as any;
const KINDS = [['profile', '🙂 Just my FinLit profile'], ['phone', '📞 My phone number'], ['social', '📸 A social account']];
const read = () => { try { return JSON.parse(localStorage.getItem('finlit-twin') || 'null'); } catch { return null; } };

export default function TwinConnect() {
  const { user, isLoading } = useAuth();
  const [me, setMe] = useState<any>(undefined);
  const [editing, setEditing] = useState(true);
  const [error, setError] = useState('');
  const [phone, setPhone] = useState('');

  const openFin = async () => {
    const { data, error } = await supabase.functions.invoke('whatsapp-link', { body: { phone, purpose: 'change_number' } });
    if (error || !data?.waUrl) return setError('Check your number and try again.');
    window.location.href = data.waUrl;
  };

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
  if (me === null) return <Navigate to="/twin" replace />;

  const save = async () => {
    const contact = me.share_kind === 'profile' ? null : (me.contact || '').trim();
    if (me.share_kind !== 'profile' && !contact) return setError('Add what you’d like to share.');
    const { data, error } = await db.from('twin_profiles').upsert({
      user_id: user!.id, name: me.name, town: me.town, word: me.word, category: me.category,
      invited_by: me.invited_by, share_kind: me.share_kind, contact, visible: me.visible,
    }).select().single();
    if (error) return setError('That didn’t save. Please try again.');
    try { localStorage.removeItem('finlit-twin'); localStorage.setItem('finlit-twin-link', data.link_id); } catch { /* optional */ }
    setError(''); setMe(data); setEditing(false);
  };

  const share = () => {
    const url = `${window.location.origin}/twin?ref=${encodeURIComponent(me.name.toLowerCase().replace(/[^a-z0-9]/g, ''))}&f=${me.link_id}`;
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
              <label className="flex items-start gap-3 text-sm text-muted-foreground">
                <input type="checkbox" className="mt-1" checked={me.visible} onChange={(e) => setMe({ ...me, visible: e.target.checked })} />
                Show me to people with a similar vibe
              </label>
              {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
              <Button onClick={save} className="h-12 w-full rounded-full">Save</Button>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-semibold">👯 Your twins</h1>
              {!me.visible && <p className="text-sm text-muted-foreground">You’re hidden from new people.</p>}
              <People />
              <p className="pt-2 text-sm font-semibold">💬 Get updates from Fin on WhatsApp</p>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="097…" />
              <Button onClick={openFin} className="h-12 w-full rounded-full">Message Fin</Button>
              {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
              <Button onClick={share} variant="outline" className="h-12 w-full rounded-full">💌 Invite a friend</Button>
              <button className="w-full text-sm text-muted-foreground" onClick={() => setEditing(true)}>Privacy and sharing</button>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
