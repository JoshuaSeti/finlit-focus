import { createRoot } from 'react-dom/client';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

const VERSION = '2026-12';
const KEY = 'finlit-privacy';
let pending: Promise<void> | null = null;

/** Resolves once the person has accepted; rejects if they decline. Call before sending anything to Fin. */
export function ensureConsent(): Promise<void> {
  try { if (localStorage.getItem(KEY) === VERSION) return Promise.resolve(); } catch { /* ask each visit */ }
  pending ??= new Promise<void>((resolve, reject) => {
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    const close = (accepted: boolean) => {
      root.unmount(); host.remove(); pending = null;
      if (!accepted) return reject(new Error('Privacy policy not accepted'));
      try {
        localStorage.setItem(KEY, VERSION);
        let id = localStorage.getItem('finlit-visitor');
        if (!id) localStorage.setItem('finlit-visitor', (id = crypto.randomUUID()));
        (supabase as any).rpc('record_consent', { p_visitor: id, p_version: VERSION }).then(() => {});
      } catch { /* consent still applies to this send */ }
      resolve();
    };
    root.render(
      <div role="dialog" aria-label="Privacy" className="font-apple fixed inset-x-3 bottom-3 z-[200] mx-auto max-w-xl rounded-3xl border border-border/80 bg-card/95 p-5 text-foreground shadow-2xl backdrop-blur-xl">
        <p className="font-semibold">Before you chat with Fin</p>
        <p className="mt-1 text-sm text-muted-foreground">
          We save your messages and how you use FinLit to answer you, run your lessons and improve FinLit.{' '}
          <a href="/privacy" target="_blank" rel="noreferrer" className="underline">Privacy policy</a>
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => close(false)}>Not now</Button>
          <Button onClick={() => close(true)}>I agree</Button>
        </div>
      </div>,
    );
  });
  return pending;
}
