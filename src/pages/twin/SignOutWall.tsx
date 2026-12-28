import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AboutYou } from '@/components/AboutYou';
import { SignatureTile } from '@/components/twin/SignatureWall';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { myCode } from '@/lib/referral';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

const db = supabase as any;

export default function SignOutWall() {
  const { user } = useAuth();
  const [rows, setRows] = useState<any[] | null>(null);
  const [note, setNote] = useState('');

  const load = () => db.rpc('signout_wall').then(({ data, error }: any) => {
    if (error) setNote('We couldn’t load the wall. Refresh to try again.');
    setRows(data || []);
  });
  useEffect(() => { load(); }, [user?.id]);

  const onWall = rows?.some((r) => r.mine);
  const words = [...new Set<string>((rows || []).map((r) => r.word))];
  const [word, setWord] = useState('Everyone');
  const [count, setCount] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const left = Date.parse('2027-01-01T00:00:00+02:00') - now;
  useEffect(() => { db.rpc('wall_count').then(({ data }: any) => setCount(data)); }, [rows]);
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(t); }, []);

  const share = async () => {
    const { data } = await db.from('twin_profiles').select('name, link_id, code').eq('user_id', user!.id).maybeSingle();
    if (!data) return setNote('Sign your card first.');
    const url = `${window.location.origin}/twin?ref=${data.name.toLowerCase().replace(/[^a-z0-9]/g, '')}&f=${data.link_id}${data.code ? `&a=${data.code}` : ''}&r=${myCode()}`;
    window.location.href = `https://wa.me/?text=${encodeURIComponent(`I’m on the FinLit sign out wall ✍🏽 Sign yours: ${url}`)}`;
  };

  const join = async (on: boolean) => {
    const { data, error } = await db.rpc('wall_join', { p_on: on });
    if (error) return setNote('That didn’t work. Please try again.');
    setNote(data ? '' : 'Sign your card first, then come back to join.');
    load();
  };

  return (
    <Layout>
      <div className="font-apple [&_*]:![font-family:inherit] mx-auto max-w-3xl space-y-8 px-4 py-12">
        <header className="space-y-5 rounded-[2rem] bg-[#14321f] px-5 py-10 text-center text-white">
          <p className="text-7xl font-semibold tabular-nums tracking-tight">{count ?? '…'}</p>
          <h1 className="text-2xl font-semibold tracking-tight">{onWall ? 'signed, and you’re one of them.' : 'signed. Is your name here?'}</h1>
          {left > 0 && <p className="text-sm tabular-nums text-white/70">{Math.floor(left / 86400000)}d {Math.floor(left / 3600000) % 24}h {Math.floor(left / 60000) % 60}m {Math.floor(left / 1000) % 60}s left in 2026</p>}
          {!user ? <Button asChild className="h-14 w-full rounded-full text-base"><Link to="/twin">Sign and join the wall</Link></Button>
            : !onWall ? <Button className="h-14 w-full rounded-full text-base" onClick={() => join(true)}>Put me on the wall</Button>
            : <>
              <Button className="h-14 w-full rounded-full text-base" onClick={share}>Share my sign out</Button>
              <Button asChild variant="secondary" className="h-12 w-full rounded-full"><Link to="/twin/connect">See my requests</Link></Button>
            </>}
          {onWall && <button type="button" className="text-xs text-white/70 underline" onClick={() => join(false)}>Take me off the wall</button>}
        </header>
        {words.length > 1 && <div className="flex gap-2 overflow-x-auto pb-1">
          {['Everyone', ...words].map((w) => (
            <Button key={w} size="sm" className="shrink-0 rounded-full" aria-pressed={word === w} variant={word === w ? 'default' : 'outline'} onClick={() => setWord(w)}>{w}</Button>
          ))}
        </div>}
        {user && !onWall && <p className="text-center text-xs text-muted-foreground">Everyone can see your first name, word, signature and quiz picks. If you are 18 or over, your town shows too.</p>}
        {user && <AboutYou userId={user.id} />}
        {note && <p role="status" className="text-center text-sm">{note}</p>}
        {!rows ? <p className="text-center text-muted-foreground">Loading…</p> : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3">
            {!onWall && <li>
              <Link to="/twin" className="flex aspect-[4/3] items-center justify-center rounded-[1.75rem] border-2 border-dashed border-primary p-4 text-center text-sm font-semibold text-foreground motion-safe:animate-pulse">Your signature goes here</Link>
            </li>}
            {rows.filter((r) => word === 'Everyone' || r.word === word).map((r, i) => (
              <li key={r.wall_id} className={`transition-transform hover:rotate-0 active:scale-95 motion-reduce:transform-none ${i % 2 ? 'rotate-1' : '-rotate-1'}`}><SignatureTile s={r} /></li>
            ))}
          </ul>
        )}
      </div>
    </Layout>
  );
}
