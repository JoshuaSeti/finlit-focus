import { useEffect, useRef, useState } from 'react';
import { addPoint, paint, type Point } from '@/lib/ink';
import { drawTwinCard, NAME_FONTS, SIGN_AREA } from '@/lib/share-cards';
import { MEANINGS, WORD_EMOJI, type FrequencyWord } from '@/data/frequencyWords';

const NAME_COLORS = ['#535551', '#173D12', '#2A8A00', '#1D4ED8', '#B91C1C', '#7C3AED'];
const INKS = ['#111111', '#1D4ED8', '#2A8A00', '#B91C1C', '#7C3AED', '#DB2777'];

function Swatches({ label, colors, value, onPick }: { label: string; colors: string[]; value: string; onPick: (c: string) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-semibold text-foreground">{label}</span>
      <div className="flex gap-2">
        {colors.map((c, i) => (
          <button key={c} type="button" aria-label={`${label} ${i + 1}`} aria-pressed={c === value} onClick={() => onPick(c)}
            style={{ backgroundColor: c }} className={`h-7 w-7 rounded-full ${c === value ? 'ring-2 ring-primary ring-offset-2' : ''}`} />
        ))}
      </div>
    </div>
  );
}

interface Props {
  name: string; word: FrequencyWord; nameColor: string; onNameColor: (c: string) => void; nameFont: string; onNameFont: (f: string) => void; onSignature: (png: string) => void;
}

/** The card itself, with a signing layer over the blank middle. */
export function CardEditor({ name, word, nameColor, onNameColor, nameFont, onNameFont, onSignature }: Props) {
  const [base, setBase] = useState('');
  const [ink, setInk] = useState(INKS[0]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Point[][]>([]);
  const drawing = useRef(false);

  useEffect(() => {
    drawTwinCard({ name, word: word.word, emoji: WORD_EMOJI[word.word], definition: MEANINGS[word.word] ?? word.definition,
      pronunciation: `${word.phonetic} · ${word.partOfSpeech}`, nameColor, nameFont }).then(setBase).catch(console.error);
  }, [name, word, nameColor, nameFont]);

  const redraw = (color = ink) => paint(canvas.current!.getContext('2d')!, strokes.current, color);
  const commit = (color = ink) => onSignature(strokes.current.length ? canvas.current!.toDataURL('image/png') : '');
  const add = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const p of events.length ? events : [e.nativeEvent]) {
      addPoint(strokes.current[strokes.current.length - 1],
        ((p.clientX - box.left) * SIGN_AREA.w) / box.width, ((p.clientY - box.top) * SIGN_AREA.h) / box.height);
    }
    redraw();
  };
  const end = () => { if (drawing.current) { drawing.current = false; commit(); } };

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-3xl border border-border">
        {base ? <img src={base} alt="Your 2026 card" className="block w-full select-none" draggable={false} /> : <div className="aspect-[9/16] w-full bg-muted" />}
        <canvas ref={canvas} width={SIGN_AREA.w} height={SIGN_AREA.h} aria-label="Sign here"
          className="absolute touch-none"
          style={{ left: `${SIGN_AREA.x / 10.8}%`, top: `${SIGN_AREA.y / 19.2}%`, width: `${SIGN_AREA.w / 10.8}%`, height: `${SIGN_AREA.h / 19.2}%` }}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drawing.current = true; strokes.current.push([]); add(e); }}
          onPointerMove={(e) => drawing.current && add(e)}
          onPointerUp={end} onPointerCancel={end} />
      </div>
      <p className="text-sm text-muted-foreground">✍🏽 Sign in the middle of your card.</p>
      <div className="flex justify-center gap-6 text-sm text-foreground underline">
        <button type="button" onClick={() => { strokes.current.pop(); redraw(); commit(); }}>Undo</button>
        <button type="button" onClick={() => { strokes.current = []; redraw(); commit(); }}>Clear</button>
      </div>
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Name font">
        {Object.entries(NAME_FONTS).map(([id, f]) => (
          <button key={id} type="button" aria-pressed={id === nameFont} onClick={() => onNameFont(id)}
            style={{ '--f': f.family, fontWeight: f.weight } as React.CSSProperties}
            className={`![font-family:var(--f)] rounded-full border px-4 py-2 text-base ${id === nameFont ? 'border-primary bg-primary/15' : 'border-border bg-card'}`}>
            {f.label}
          </button>
        ))}
      </div>
      <Swatches label="Name" colors={NAME_COLORS} value={nameColor} onPick={onNameColor} />
      <Swatches label="Signature" colors={INKS} value={ink} onPick={(c) => { setInk(c); redraw(c); commit(c); }} />
    </div>
  );
}
