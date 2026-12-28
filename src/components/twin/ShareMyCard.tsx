import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { FREQUENCY_WORDS, MEANINGS, WORD_EMOJI } from '@/data/frequencyWords';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { myCode } from '@/lib/referral';
import { drawTwinCard } from '@/lib/share-cards';

export function useMyCard() {
  const { user } = useAuth();
  const [card, setCard] = useState<{ image: string; url: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    const db = supabase as any;
    Promise.all([
      db.from('twin_signouts').select('*').eq('user_id', user.id).eq('year', 2026).maybeSingle(),
      db.from('twin_profiles').select('name, link_id, code').eq('user_id', user.id).maybeSingle(),
    ]).then(async ([{ data: s }, { data: me }]: any[]) => {
      const word = FREQUENCY_WORDS.find((w) => w.word === s?.word);
      if (!me || !word) return;
      let nameFont: string | undefined;
      try { nameFont = localStorage.getItem('finlit-font') || undefined; } catch { /* optional */ }
      const image = await drawTwinCard({ name: s.name, word: word.word, emoji: WORD_EMOJI[word.word], definition: MEANINGS[word.word] ?? word.definition,
        pronunciation: `${word.phonetic} · ${word.partOfSpeech}`, signature: s.signature || '', nameColor: s.name_color || undefined, nameFont } as any);
      const url = `${window.location.origin}/twin?ref=${me.name.toLowerCase().replace(/[^a-z0-9]/g, '')}&f=${me.link_id}${me.code ? `&a=${me.code}` : ''}&r=${myCode()}`;
      setCard({ image, url });
    }).catch(console.error);
  }, [user]);

  return card;
}

export function ShareMyCard() {
  const card = useMyCard();
  if (!card) return null;

  const share = async () => {
    const text = `It’s my ’26 sign out ✍🏽 Sign yours: ${card.url}`;
    const file = new File([await (await fetch(card.image)).blob()], 'finlit-sign-out.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text }).catch(() => {});
    else window.location.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="space-y-3 text-center">
      <img src={card.image} alt="Your sign out card" className="mx-auto w-4/5 rounded-3xl border border-border" />
      <Button className="h-14 w-full rounded-full text-base" onClick={share}>Share my card</Button>
    </div>
  );
}
