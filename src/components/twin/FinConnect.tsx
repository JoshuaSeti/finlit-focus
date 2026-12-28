import { Offer } from './Offer';
import { keepCode, myCode } from '@/lib/referral';
import { useEffect, useState } from 'react';
import { Referral } from './Referral';
import { ShareMyCard, useMyCard } from './ShareMyCard';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

/** One tap opens WhatsApp with the message written; pressing send connects the number and opts in. */
export function FinConnect() {
  const [state, setState] = useState<{ code: string; linked: boolean } | null>(null);
  const [failed, setFailed] = useState(false);
  const { user } = useAuth();
  const card = useMyCard();
  const [stored, setStored] = useState(false);

  // Fin sends this copy of the card when their message arrives.
  useEffect(() => {
    if (!user || !card) return;
    fetch(card.image).then((r) => r.blob())
      .then((blob) => supabase.storage.from('twin-cards').upload(`${user.id}/card.png`, blob, { upsert: true, contentType: 'image/png' }))
      .catch(console.error).finally(() => setStored(true));
  }, [user, card]);

  // Register the code already on their shared cards, before Fin sends it to them.
  useEffect(() => { (supabase as any).rpc('my_referral', { p_code: myCode() }).then(({ data }: any) => data && keepCode(data.code)); }, []);

  useEffect(() => {
    const check = () => (supabase as any).rpc('twin_wa_start').then(({ data, error }: any) => { setFailed(Boolean(error)); if (data) setState(data); });
    check();
    // Look again when they come back from WhatsApp, and every few seconds in case the reply is still on its way.
    const onReturn = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', onReturn);
    const timer = window.setInterval(onReturn, 5000);
    return () => { document.removeEventListener('visibilitychange', onReturn); window.clearInterval(timer); };
  }, []);

  if (failed && !state) return <p role="alert" className="text-sm text-destructive">We couldn’t open WhatsApp. Refresh to try again.</p>;
  if (!state) return null;
  if (state.linked) return (
    <section className="space-y-3 rounded-3xl bg-primary/10 p-5 text-center">
      <p className="text-sm font-semibold">✅ Fin is connected. We’ll message you about matches.</p>
      <ShareMyCard />
      <Button asChild variant="secondary" className="h-12 w-full rounded-full"><a href="/signouts">See the sign out wall</a></Button>
      <Button asChild variant="ghost" className="h-12 w-full rounded-full"><a href="/modules">📚 Start your first lesson</a></Button>
      <Referral />
    </section>
  );

  const text = `Hi Fin! 👋 Send me my matches and reminders. I agree to the privacy policy. (${state.code})`;
  return (
    <section className="space-y-2 rounded-3xl border border-primary/30 bg-primary/10 p-5 text-center">
      <p className="text-lg font-semibold">Last step: say hi to Fin 💬</p>
      <p className="text-sm text-muted-foreground">Press send. Fin sends your sign out card to your chat, with your invite code.</p>
      <Offer />
      {card && !stored ? <Button disabled className="h-12 w-full rounded-full">Getting your card ready…</Button> : <Button asChild className="h-12 w-full rounded-full">
        <a href={`https://wa.me/260958213083?text=${encodeURIComponent(text)}`}>Open WhatsApp</a>
      </Button>}
      <a href="/privacy" target="_blank" rel="noreferrer" className="block text-xs text-muted-foreground underline">Privacy policy</a>
    </section>
  );
}
