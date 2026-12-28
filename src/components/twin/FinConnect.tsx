import { Offer } from './Offer';
import { keepCode, myCode } from '@/lib/referral';
import { useEffect, useState } from 'react';
import { Referral } from './Referral';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

/** One tap opens WhatsApp with the message written; pressing send connects the number and opts in. */
export function FinConnect() {
  const [state, setState] = useState<{ code: string; linked: boolean } | null>(null);
  const [failed, setFailed] = useState(false);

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
      <Button asChild className="h-12 w-full rounded-full"><a href="/modules">📚 Start your first lesson</a></Button>
      <Referral />
    </section>
  );

  const text = `Hi Fin! 👋 Send me my matches and reminders. I agree to the privacy policy. (${state.code})`;
  return (
    <section className="space-y-2 rounded-3xl border border-primary/30 bg-primary/10 p-5 text-center">
      <p className="text-lg font-semibold">Last step: say hi to Fin 💬</p>
      <p className="text-sm text-muted-foreground">Press send. Fin gives you your matches and your invite code.</p>
      <Offer />
      <Button asChild className="h-12 w-full rounded-full">
        <a href={`https://wa.me/260958213083?text=${encodeURIComponent(text)}`}>Open WhatsApp</a>
      </Button>
      <a href="/privacy" target="_blank" rel="noreferrer" className="block text-xs text-muted-foreground underline">Privacy policy</a>
    </section>
  );
}
