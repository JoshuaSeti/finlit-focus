import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { SignatureTile, type Signed } from './SignatureWall';
import { pickedAnswers } from './picks';

export function FriendSignOut({ name, code, link, onPlay }: { name: string; code: string; link: string | null; onPlay: () => void }) {
  const [card, setCard] = useState<Signed | null>(null);
  const [all, setAll] = useState(false);
  useEffect(() => { if (link) (supabase as any).rpc('wall_card', { p_link: link }).then(({ data }: any) => setCard(data?.[0] || null)); }, [link]);
  const picks = pickedAnswers(code);
  const who = name || 'Your friend';

  return (
    <div className="space-y-16 py-6 text-center">
      <section className="space-y-6">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground">{who} signed out.</h1>
        {card && <SignatureTile s={card} large />}
        <Button className="h-14 w-full rounded-full text-base" onClick={onPlay}>Play it yourself</Button>
      </section>
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">What {who} picked</h2>
        <ul className="divide-y divide-border rounded-[1.75rem] bg-card text-left">
          {(all ? picks : picks.slice(0, 3)).map((p) => (
            <li key={p.key} className="px-5 py-4">
              <p className="text-sm text-muted-foreground">{p.ask}</p>
              <p className="text-base font-medium text-foreground">{p.label}</p>
            </li>
          ))}
        </ul>
        {!all && picks.length > 3 && <button type="button" className="text-sm font-semibold text-foreground underline underline-offset-4" onClick={() => setAll(true)}>See all {picks.length}</button>}
      </section>
      <WallPreview />
    </div>
  );
}

export function WallPreview() {
  const [rows, setRows] = useState<Signed[]>([]);
  useEffect(() => { (supabase as any).rpc('signout_wall').then(({ data }: any) => setRows((data || []).slice(0, 6))); }, []);
  if (!rows.length) return null;
  return (
    <section className="space-y-5 text-center">
      <h2 className="text-2xl font-semibold tracking-tight text-foreground">They’ve signed.</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">{rows.map((s, i) => <SignatureTile key={i} s={s} />)}</div>
      <Link to="/signouts" className="inline-block text-sm font-semibold text-foreground underline underline-offset-4">See the whole wall</Link>
    </section>
  );
}
