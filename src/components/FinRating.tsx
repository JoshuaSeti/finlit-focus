import { useState } from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export function FinRating({ reply }: { reply: string }) {
  const [rated, setRated] = useState<boolean | null>(null);
  const rate = (good: boolean) => {
    setRated(good);
    (supabase as any).rpc('rate_fin', { p_reply: reply, p_good: good }).then(({ error }: any) => error && setRated(null));
  };
  return (
    <div className="flex gap-1">
      {[true, false].map((good) => {
        const Icon = good ? ThumbsUp : ThumbsDown;
        return (
          <button key={String(good)} type="button" aria-label={good ? 'Good answer' : 'Bad answer'} aria-pressed={rated === good} onClick={() => rate(good)}
            className={`rounded-full p-2 ${rated === good ? 'bg-primary/15 text-foreground' : 'text-muted-foreground hover:bg-muted'}`}>
            <Icon className="h-3.5 w-3.5" />
          </button>
        );
      })}
    </div>
  );
}
