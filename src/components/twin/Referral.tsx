import { Offer } from './Offer';
import { OFFER_END, keepCode, myCode } from '@/lib/referral';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

export function Referral() {
  const [r, setR] = useState<{ code: string; count: number; rewarded: boolean } | null>(null);
  useEffect(() => { (supabase as any).rpc('my_referral', { p_code: myCode() }).then(({ data }: any) => { if (data) keepCode(data.code); setR(data); }); }, []);
  if (!r || (!r.rewarded && Date.now() >= OFFER_END)) return null;
  const share = () => window.open(`https://wa.me/?text=${encodeURIComponent(
    `Join me on FinLit and get your ’26 sign out ✍🏽 https://finlit-zm.org/twin?r=${r.code}`)}`, '_blank');
  return (
    <section className="space-y-3 rounded-3xl border border-border bg-card p-5 text-center">
      {r.rewarded ? <p className="text-lg font-semibold">🎉 Free month unlocked</p> : <Offer />}
      <div className="flex justify-center gap-2" aria-label={`${Math.min(r.count, 5)} of 5 friends`}>
        {[0, 1, 2, 3, 4].map((i) => <span key={i} className={`h-3 w-8 rounded-full ${i < r.count ? 'bg-primary' : 'bg-muted'}`} />)}
      </div>
      <p className="text-sm text-muted-foreground">Your code: <b className="text-foreground">{r.code}</b>. A friend counts when they connect WhatsApp and start a lesson.</p>
      {!r.rewarded && <Button className="h-12 w-full rounded-full" onClick={share}>📲 Invite friends</Button>}
    </section>
  );
}
