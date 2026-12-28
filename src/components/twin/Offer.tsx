import { useEffect, useState } from 'react';
import { OFFER_END } from '@/lib/referral';

/** The offer, its countdown, and the rules one tap away. Disappears when the offer ends. */
export function Offer() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(t); }, []);
  const left = Math.max(0, OFFER_END - now);
  if (!left) return null;
  const parts = [[Math.floor(left / 86400000), 'days'], [Math.floor(left / 3600000) % 24, 'hrs'], [Math.floor(left / 60000) % 60, 'min'], [Math.floor(left / 1000) % 60, 'sec']] as const;
  return (
    <div className="space-y-2 rounded-3xl bg-primary/10 p-4 text-center text-foreground">
      <p className="font-semibold">🎁 Invite 5 friends. Get your first month free.</p>
      <div className="flex justify-center gap-4" aria-label="Time left until the offer ends">
        {parts.map(([n, unit]) => (
          <div key={unit}><p className="text-2xl font-semibold tabular-nums">{String(n).padStart(2, '0')}</p><p className="text-[11px] text-muted-foreground">{unit}</p></div>
        ))}
      </div>
      <details className="text-left text-xs text-muted-foreground">
        <summary className="cursor-pointer text-center underline">How it works</summary>
        <ul className="mt-2 space-y-1">
          <li>✅ A friend counts when they join through your link, connect WhatsApp and start a lesson.</li>
          <li>📅 They must do all of this before midnight at the end of 5 January 2027.</li>
          <li>1️⃣ One free month per person.</li>
          <li>🚫 We can cancel the reward if accounts are fake.</li>
        </ul>
      </details>
    </div>
  );
}
