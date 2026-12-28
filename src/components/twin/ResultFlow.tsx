import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CardEditor } from '@/components/twin/CardEditor';
import { MEANINGS, WORD_EMOJI, type FrequencyWord } from '@/data/frequencyWords';
import { drawTwinCard } from '@/lib/share-cards';
import { haptics } from '@/lib/haptics';
import { sounds, isMuted, setMuted } from '@/lib/sound';

const STEPS = ['Your word', 'Sign it', 'Join FinLit'];
const main = 'h-14 w-full rounded-full text-base';

interface Props {
  name: string; word: FrequencyWord; match: { percent: number; why: string } | null; inviterName: string;
  signature: string; onSignature: (png: string) => void; nameColor: string; onNameColor: (c: string) => void; nameFont: string; onNameFont: (f: string) => void;
  copied: boolean; onShare: () => void; onDownload: () => void; onCopy: () => void; onFind: () => void; onJoinWall: () => void;
}

/** What happens after the questions: see your word, sign your card, share it. One main button per screen. */
export function ResultFlow(p: Props) {
  const [step, setStep] = useState(0);
  const [card, setCard] = useState('');
  const [saved, setSaved] = useState(false);
  const [shared, setShared] = useState(false);
  const [quiet, setQuiet] = useState(isMuted());

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [step]);
  useEffect(() => {
    if (step !== 2) return;
    setCard('');
    drawTwinCard({ name: p.name, word: p.word.word, emoji: WORD_EMOJI[p.word.word], definition: MEANINGS[p.word.word] ?? p.word.definition,
      pronunciation: `${p.word.phonetic} · ${p.word.partOfSpeech}`, signature: p.signature, nameColor: p.nameColor, nameFont: p.nameFont }).then(setCard).catch(console.error);
  }, [step, p.name, p.word, p.signature, p.nameColor, p.nameFont]);

  const go = (n: number) => { haptics.success(); sounds.confirm(); setStep(n); };

  return (
    <div className="space-y-5 rounded-3xl border border-border bg-card/90 p-5 text-center shadow-xl backdrop-blur-xl sm:p-8">
      <div className="flex items-center gap-2">
        <ol className="flex flex-1 gap-2">
          {STEPS.map((label, i) => (
            <li key={label} aria-current={i === step ? 'step' : undefined} className="flex-1">
              <span className={`block h-1.5 rounded-full ${i <= step ? 'bg-primary' : 'bg-muted'}`} />
              <span className={`mt-1 block text-xs ${i === step ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>{label}</span>
            </li>
          ))}
        </ol>
        <button type="button" aria-label={quiet ? 'Turn sound on' : 'Turn sound off'} className="rounded-full p-2 text-muted-foreground"
          onClick={() => { setMuted(!quiet); setQuiet(!quiet); }}>
          {quiet ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      {step === 0 && (
        <>
          <p className="text-6xl">{WORD_EMOJI[p.word.word]}</p>
          <h2 className="text-4xl font-semibold text-foreground">{p.word.word}</h2>
          <p className="text-muted-foreground">{MEANINGS[p.word.word] ?? p.word.definition}</p>
          {p.match && (
            <p className="rounded-2xl bg-primary/10 p-3 text-sm text-foreground">
              <b>You and {p.inviterName || 'your friend'}: {p.match.percent}% match.</b> {p.match.why}
            </p>
          )}
          <Button className={main} onClick={() => go(1)}>✍🏽 Sign my card</Button>
        </>
      )}

      {/* Stays mounted so the signature survives moving back and forth. */}
      <div className={step === 1 ? 'space-y-4' : 'hidden'}>
        <h2 className="text-2xl font-semibold text-foreground">Sign out of 2026 ✍🏽</h2>
        <p className="text-sm text-muted-foreground">Sign your card and make it yours. Hello, 2027.</p>
        <CardEditor name={p.name} word={p.word} nameColor={p.nameColor} onNameColor={p.onNameColor} nameFont={p.nameFont} onNameFont={p.onNameFont} onSignature={p.onSignature} />
        <Button className={main} onClick={() => go(2)}>{p.signature ? '✅ Done, show my card' : 'Skip signing'}</Button>
      </div>

      {step === 2 && (
        <>
          <h2 className="text-2xl font-semibold text-foreground">Your card is ready 🎉</h2>
          {card ? <img src={card} alt="Your finished card" className="mx-auto w-4/5 rounded-3xl border border-border" /> : <p className="py-20 text-sm text-muted-foreground">Making your card…</p>}
          <Button className={main} onClick={p.onJoinWall}>Join FinLit and sign the wall</Button>
          <p className="text-sm text-muted-foreground">Then connect WhatsApp, so we can tell you about matches and requests. Your card will be waiting to share.</p>
          <p className="text-xs text-muted-foreground">On the wall, everyone can see your first name, word, signature and quiz picks.</p>
          <button type="button" className="block w-full text-xs text-muted-foreground underline" onClick={() => { try { localStorage.removeItem('finlit-wall'); } catch { /* optional */ } p.onFind(); }}>Join without showing on the wall</button>
          {!shared ? <button type="button" className="block w-full text-xs text-muted-foreground underline" onClick={() => setShared(true)}>Share without joining</button> : <>
          <Button className={main} disabled={!card} onClick={() => { p.onCopy(); p.onShare(); }}>📲 Share my card</Button>
          <p className="text-xs text-muted-foreground">WhatsApp Status or Instagram Story. We also try to copy your link: paste it in the caption or a link sticker.</p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" disabled={!card} className="h-12 rounded-full" onClick={() => { haptics.tap(); p.onDownload(); setSaved(true); }}>⬇️ Download</Button>
            <Button variant="outline" className="h-12 rounded-full" onClick={() => { haptics.tap(); p.onCopy(); }}>{p.copied ? '✅ Link copied' : '🔗 Copy link'}</Button>
          </div>
          {saved && <p role="status" className="text-xs text-muted-foreground">Check your downloads. If nothing saved, press and hold the card above.</p>}
          <p className="text-xs text-muted-foreground">Friends who open your link can see your picks.</p>
          </>}
        </>
      )}

      {step > 0 && <button type="button" className="text-sm text-muted-foreground underline" onClick={() => { haptics.tap(); setStep(step - 1); }}>Back</button>}
    </div>
  );
}
