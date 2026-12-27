import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { drawTwinCard } from '@/lib/share-cards';
import type { FrequencyWord } from '@/data/frequencyWords';

interface Props {
  nickname: string; city: string; ageBracket: string; word: FrequencyWord; soundSnippet: string;
  shareUrl: string; moneyLines: [string, string]; onGenerated: (dataUrl: string) => void;
}

export interface FrequencyCardHandle {
  getDataUrl: () => string | null;
  downloadImage: (filename?: string) => void;
}

export const FrequencyCardCanvas = forwardRef<FrequencyCardHandle, Props>(function FrequencyCardCanvas({ nickname, word, shareUrl, onGenerated }, ref) {
  const png = useRef<string | null>(null);
  useImperativeHandle(ref, () => ({
    getDataUrl: () => png.current,
    downloadImage: (filename = 'finlit-twin.png') => {
      if (png.current) Object.assign(document.createElement('a'), { href: png.current, download: filename }).click();
    },
  }), []);
  useEffect(() => {
    drawTwinCard({
      name: nickname || 'My', word: word.word, definition: word.definition, traits: word.traits.slice(0, 3),
      pronunciation: `${word.phonetic} · ${word.partOfSpeech}`, url: shareUrl,
    }).then((url) => { png.current = url; onGenerated(url); }).catch((e) => console.error('Card not drawn', e));
  }, [nickname, word, shareUrl, onGenerated]);
  return null;
});
