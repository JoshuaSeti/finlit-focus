import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { MEANINGS, WORD_EMOJI, type FrequencyWord } from '@/data/frequencyWords';
import { drawTwinCard } from '@/lib/share-cards';

interface Props {
  nickname: string; word: FrequencyWord; signature: string; nameColor: string; nameFont: string; onGenerated?: (dataUrl: string) => void;
}

export interface FrequencyCardHandle {
  getDataUrl: () => string | null;
  downloadImage: (filename?: string) => void;
}

export const FrequencyCardCanvas = forwardRef<FrequencyCardHandle, Props>(function FrequencyCardCanvas({ nickname, word, signature, nameColor, nameFont, onGenerated }, ref) {
  const png = useRef<string | null>(null);
  useImperativeHandle(ref, () => ({
    getDataUrl: () => png.current,
    downloadImage: (filename = 'finlit-sign-out-2026.png') => {
      if (png.current) Object.assign(document.createElement('a'), { href: png.current, download: filename }).click();
    },
  }), []);
  useEffect(() => {
    drawTwinCard({
      name: nickname || 'Friend', word: word.word, emoji: WORD_EMOJI[word.word], definition: MEANINGS[word.word] ?? word.definition,
      pronunciation: `${word.phonetic} · ${word.partOfSpeech}`, signature, nameColor, nameFont,
    }).then((url) => { png.current = url; onGenerated?.(url); }).catch((e) => console.error('Card not drawn', e));
  }, [nickname, word, signature, nameColor, nameFont, onGenerated]);
  return null;
});
