import { myCode } from '@/lib/referral';
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { 
  ArrowRight, 
  ArrowLeft,
  Copy, 
  Check, 
  Download, 
  Share2, 
  Plus,
  X,
  MessageCircle,
  BookOpen,
  Music2,
  CheckCircle2,
  Flame,
  SkipForward,
  Headphones,
  ChevronLeft,
  ChevronRight,
  Info,
  Zap
} from 'lucide-react';
import { haptics } from '@/lib/haptics';
import { sounds } from '@/lib/sound';
import { supabase } from '@/integrations/supabase/client';
import { encodeAnswers, twinMatch, moneyAxes, emojiPortrait, EXTRA_QUESTIONS } from '@/lib/vibe-match';
import { track } from '@/lib/funnel';
import { ResultFlow } from '@/components/twin/ResultFlow';
import { pickedAnswers } from '@/components/twin/picks';
import { FriendSignOut } from '@/components/twin/FriendSignOut';
import { Waves } from '@/components/twin/Waves';
import { determineFrequencyWord, type FrequencyWord } from '@/data/frequencyWords';
import { FrequencyCardCanvas, type FrequencyCardHandle } from '@/components/twin/FrequencyCardCanvas';

const CITIES = ['Lusaka', 'Kitwe', 'Ndola', 'Livingstone', 'Kabwe', 'Solwezi', 'Chipata', 'Other'];
const AGES = ['18–21', '22–26', '27–34', '35+'];

interface SoundcheckTrack {
  id: string;
  artist: string;
  track: string;
  genre: string;
  spotifyId: string;
}

const SOUNDCHECK_DECK: SoundcheckTrack[] = [
  { id: 'henrik', artist: 'Henrik', track: 'Way back', genre: 'Acoustic / Folk', spotifyId: '4vmfvFr3BOExcNIqj5KYl9' },
  { id: 'raye', artist: 'RAYE', track: 'WHERE IS MY HUSBAND!', genre: 'R&B / Soul', spotifyId: '55lijDD6OAjLFFUHU9tcDm' },
  { id: 'bruno', artist: 'Bruno Mars', track: '24K Magic', genre: 'Funk / Pop', spotifyId: '6b8Be6ljOzmkOmFslEb23P' },
  { id: 'badbunny', artist: 'Bad Bunny', track: 'MONACO', genre: 'Latin Trap', spotifyId: '4MjDJD8cW7iVeWInc2Bdyj' },
  { id: 'jcole', artist: 'J. Cole', track: 'Middle Child', genre: 'Rap / Depth', spotifyId: '2JvzF1RMd7lE3KmFlsyZD8' },
  { id: 'limo', artist: 'Limoblaze', track: 'Desire', genre: 'Afro-Gospel', spotifyId: '38hOrmc7D0YqWZ2QYdxgK2' },
  { id: 'yeat', artist: 'Yeat', track: 'Breathe', genre: 'Rage / Trap', spotifyId: '5NAOhPAZ57eFAxR3qatS6i' },
  { id: 'cece', artist: 'CeCe Winans', track: 'Goodness of God', genre: 'Gospel / Soul', spotifyId: '6vXOAkNQQ1KLmnC7vGYA0c' },
  { id: 'cleo', artist: 'Cleo Sol', track: "When I'm in Your Arms", genre: 'Neo-Soul', spotifyId: '47s5hKfwGXliAAB8wKMiNo' },
  { id: 'zach', artist: 'Zach Bryan', track: 'Something in the Orange', genre: 'Acoustic / Country', spotifyId: '3faRWfdVnvPPK3ZQy1vd4L' },
  { id: 'newjeans', artist: 'NewJeans', track: 'Hype Boy', genre: 'K-Pop / Groove', spotifyId: '0a4MMyCrzT0En247IhqZbD' },
  { id: 'dualipa', artist: 'Dua Lipa', track: 'Levitating', genre: 'Nu-Disco / Pop', spotifyId: '2kjFMrJb9tBIxZngbWkzHd' },
  { id: 'drake', artist: 'Drake', track: 'Passionfruit', genre: 'Afro-Dancehall / Rap', spotifyId: '5mCPDVBb16L4XQwDdbRUpz' },
  { id: 'asake', artist: 'Asake', track: 'Lonely at the Top', genre: 'Afrobeats', spotifyId: '57iKWZfYSaTDqH4oCIL2v7' },
  { id: 'tyler', artist: 'Tyler ICU', track: 'Mnike', genre: 'Amapiano', spotifyId: '4bojrlaIBAWtOntcIH29Kt' },
  { id: 'chef', artist: 'Chef 187', track: 'Nobody', genre: 'Kopala Rap / Street', spotifyId: '1GmTX9LRoAy6qUSr0yApJC' },
  { id: 'pompi', artist: 'Pompi', track: 'Silence', genre: 'Zambian Soul', spotifyId: '1XldxlEIADQBCUV8bNqdiO' },
];

const EKSAY_OPTIONS = [
  { id: 'daily', label: '🔥 Yes, every day' },
  { id: 'ironic', label: '😂 Only as a joke' },
  { id: 'never', label: '🙅🏽 No, never' },
  { id: 'observe', label: '👂🏽 I hear it, but I don’t say it' }
];

export function TwinProject() {
  const navigate = useNavigate();
  const { toast } = useToast();
    const [searchParams] = useSearchParams();
  const rawRef = searchParams.get('ref') || '';
  const friendCode = searchParams.get('a') || '';

  // "mwape-7k2" -> "Mwape"
  const inviterRaw = rawRef.split('-')[0] || '';
  const inviterName = inviterRaw ? inviterRaw.charAt(0).toUpperCase() + inviterRaw.slice(1) : '';


  // Auto-generate a random 3-char suffix so multiple people with the same name never collide (e.g. mwape-8x4)
  const [uniqueSuffix] = useState(() => Math.random().toString(36).substring(2, 5));

  const cardRef = useRef<FrequencyCardHandle | null>(null);

  // Steps: 1 (Profile), 2 (Eksay), 3 (Friday), 4 (Tuesday), 5 (2 Pin), 6 (Sunday), 7 (Soundcheck), 8 (WhatsApp), 9 (Reveal)
  const [step, setStep] = useState<number>(1);
  const [extra, setExtra] = useState(0);
  const [signature, setSignature] = useState('');
  const [playing, setPlaying] = useState(false);
  const landing = step === 1 && !playing && pickedAnswers(friendCode).length > 0;
  const [nameColor, setNameColor] = useState('#535551');
  const [nameFont, setNameFont] = useState('bold');
  useEffect(() => { track('opened'); }, []);
  useEffect(() => { if (step === 9) track('finished'); }, [step]);

  // User Profile
  const [nickname, setNickname] = useState('');
  const [city, setCity] = useState('Lusaka');
  const [ageBracket, setAgeBracket] = useState('22–26');

  // Dilemma Answers
  const [answers, setAnswers] = useState<Record<string, string>>({});

  // Soundboard State
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>('henrik');
  const [ratings, setRatings] = useState<Record<string, 'pass' | 'vibe' | 'repeat'>>({});
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customLink, setCustomLink] = useState('');
  const [customTrackId, setCustomTrackId] = useState<string | null>(null);

  const activeTrack = SOUNDCHECK_DECK.find((t) => t.id === selectedTrackId) || SOUNDCHECK_DECK[0];

  // Locked Result Word
  const [matchedWord, setMatchedWord] = useState<FrequencyWord>(() => determineFrequencyWord({}));
  const [copied, setCopied] = useState(false);

  const ratedCount = Object.keys(ratings).length;
  const isMinRated = ratedCount >= 3;

  // Sound & Haptic on Final Reveal Step
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (step === 9) {
      haptics.longScoreReveal();
      sounds.victory();
    }
  }, [step]);

  // Handle Scenario Choice (1-tap auto-advance)
  const handleSelectScenario = (key: string, value: string, nextStep: number) => {
    haptics.tap();
    sounds.tap();

    const updated = { ...answers, [key]: value };
    setAnswers(updated);

    setStep(nextStep);
  };

  // Soundboard Reaction handler with automatic next-track cue
  const handleRate = (action: 'pass' | 'vibe' | 'repeat', trackId?: string) => {
    const targetId = trackId || selectedTrackId || SOUNDCHECK_DECK[0].id;
    if (action === 'pass') {
      haptics.tap();
      sounds.tap();
    } else {
      haptics.success();
      sounds.confirm();
    }

    setRatings((prev) => {
      const next = { ...prev, [targetId]: action };
      // Auto-advance to the next unrated track after 300ms
      const nextUnrated = SOUNDCHECK_DECK.find((t) => !next[t.id]);
      if (nextUnrated) {
        setTimeout(() => setSelectedTrackId(nextUnrated.id), 300);
      }
      return next;
    });
  };

  // Parse custom pasted Spotify track
  const handleParseSpotifyLink = () => {
    const match = customLink.match(/track\/([a-zA-Z0-9]+)/);
    if (match && match[1]) {
      setCustomTrackId(match[1]);
      haptics.success();
      sounds.confirm();
      toast({
        title: 'Track Loaded',
        description: 'Preview ready. Tap below to add it to your vibe profile.'
      });
    } else {
      toast({
        title: 'Invalid Spotify Link',
        description: 'Please paste a valid open.spotify.com/track/... link.',
        variant: 'destructive'
      });
    }
  };

  const handleAddCustomTrackRating = (rating: 'vibe' | 'repeat') => {
    if (!customTrackId) return;
    haptics.success();
    sounds.confirm();
    setRatings((prev) => ({ ...prev, [`custom-${customTrackId}`]: rating }));
    toast({
      title: 'Vibe Added',
      description: 'Your custom song has been locked into your vibe profile.'
    });
    setCustomLink('');
    setCustomTrackId(null);
    setShowCustomInput(false);
  };

  let myLink = '';
  try { myLink = localStorage.getItem('finlit-twin-link') || ''; } catch { /* optional */ }

  const findTwins = () => {
    const name = nickname.trim().slice(0, 40) || 'Friend';
    try {
      localStorage.setItem('finlit-twin', JSON.stringify({
        name, town: city, word: matchedWord.word, category: matchedWord.vibeCategory,
        invited_by: searchParams.get('f'), signature, nameColor, nameFont,
        code: encodeAnswers(answers), save_pct: moneyAxes(answers).save, risk_pct: moneyAxes(answers).risk, share_pct: moneyAxes(answers).share,
      }));
    } catch { /* the connect page sends them back to the test */ }
    navigate(`/login?next=/twin/connect&name=${encodeURIComponent(name)}`);
  };

  const baseNick = nickname.toLowerCase().replace(/[^a-z0-9]/g, '') || 'friend';
  const shareUrl = `https://finlit-zm.org/twin?ref=${baseNick}-${uniqueSuffix}&a=${encodeAnswers(answers)}${myLink ? `&f=${myLink}` : ''}&r=${myCode()}`;
  const shareCaption = `It’s my ’26 sign out ✍🏽 Tap the link and get yours: ${shareUrl}`;
  const matches = twinMatch(friendCode, answers);
  const topId = (
    Object.entries(ratings).find(([, r]) => r === 'repeat') ||
    Object.entries(ratings).find(([, r]) => r === 'vibe')
  )?.[0];
  const soundSnippet = topId?.startsWith('custom-')
    ? 'Your own pick'
    : SOUNDCHECK_DECK.find((t) => t.id === topId)?.track || 'Still exploring';

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      toast({ title: 'Could not copy', description: shareUrl });
    }
  };

  const handleDownloadCard = () => {
    haptics.success();
    sounds.confirm();
    cardRef.current?.downloadImage(`VibeTwin-${matchedWord.word}-${nickname || 'Me'}.png`);
  };

   const handleShareStatus = async () => {
    haptics.tap();
    sounds.confirm();

    // 1. If on mobile and native image sharing is supported, share image + text directly
    if (cardRef.current && navigator.canShare) {
      try {
        const dataUrl = cardRef.current.getDataUrl();
        if (dataUrl) {
          const res = await fetch(dataUrl);
          const blob = await res.blob();
          const file = new File([blob], `Vibe-${matchedWord.word}.png`, { type: 'image/png' });

          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: 'FinLit Vibe Match',
              text: shareCaption,
              files: [file],
            });
            return;
          }
        }
      } catch (e) {
        if ((e as Error).name === 'AbortError') return; // they closed the share sheet
      }
    }

    // 2. Fallback for desktop / browsers that don't support file sharing
    const url = `https://wa.me/?text=${encodeURIComponent(shareCaption)}`;
    window.open(url, '_blank');
  };


  return (
    <Layout>
      <div className="font-apple [&_*]:![font-family:inherit] relative min-h-[92vh] flex items-center justify-center p-4 sm:p-6 overflow-hidden bg-background">

        <Waves />

                  {/* Main Chassis Card */}
        <div className="relative z-10 w-full max-w-xl">

          {landing && <FriendSignOut name={inviterName} code={friendCode} link={searchParams.get('f')} onPlay={() => { setPlaying(true); window.scrollTo({ top: 0 }); }} />}

          <AnimatePresence mode="wait">

            {/* STEP 1: WELCOME & PROFILE */}
            {step === 1 && !landing && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-border bg-card/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl font-sans"
              >
                <div className="space-y-3">
                  {/* Apple-Style Title Pill */}
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                    Your ’26 Sign Out ✍🏽
                  </h1>
                  <ul className="space-y-2">
                    {[['🪞', 'See your money character this year.'], ['✍🏽', 'Sign out of 2026 and look ahead to 2027.'], ['👯', 'Meet people who share your vibe.']].map(([icon, words], i) => (
                      <motion.li key={words} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 * (i + 1) }}
                        className="flex items-center gap-3 rounded-2xl bg-muted px-4 py-3 text-sm font-medium text-foreground">
                        <span className="text-2xl">{icon}</span>{words}
                      </motion.li>
                    ))}
                  </ul>
                  <p className="text-sm text-muted-foreground">Answer a few quick questions, get your word, then share your card.</p>
                  {inviterName && (
                    <p className="text-sm font-semibold text-foreground">
                      {inviterName} shared a sign out with you. Make yours and see if you match.
                    </p>
                  )}
                </div>

                <div className="space-y-5 pt-1">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-muted-foreground tracking-wider uppercase block">
                      👋🏽 Your first name
                    </label>
                    <Input
                      placeholder="e.g. Mwape, Chanda, Joseph"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      className="bg-card/90 border-border text-foreground placeholder:text-muted-foreground h-11 rounded-xl text-sm focus:border-primary/40"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-muted-foreground tracking-wider uppercase block">
                      Town
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {CITIES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            haptics.tap();
                            setCity(c);
                          }}
                          className={`py-2 px-1 text-xs font-medium rounded-full border transition-all text-center ${
                            city === c
                              ? 'bg-muted border-border text-foreground font-medium shadow-sm'
                              : 'bg-muted border-white/[0.08] text-muted-foreground hover:text-foreground hover:bg-muted'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                </div>

                <Button
                  onClick={() => {
                    haptics.tap();
                    sounds.confirm();
                    setStep(2);
                  }}
                  className="w-full h-12 rounded-2xl bg-primary text-primary-foreground font-semibold hover:brightness-105 transition-all  flex items-center justify-center gap-2"
                >
                  <span>Start my sign out</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </motion.div>
            )}

            {/* STEP 2: SCENARIO 01 (EKSAY) */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-border bg-card/90 p-6 sm:p-8 shadow-xl text-foreground"
              >
                <div className="space-y-2">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                    🗣️ Do you say “Eksay”?
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    1 of 10
                  </p>
                </div>

                <div className="space-y-2.5 pt-2">
                  {EKSAY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('eksay', opt.id, 3)}
                      className="w-full p-4 rounded-2xl border border-border bg-muted hover:brightness-105 hover:border-primary/40 text-left transition-all text-sm text-muted-foreground hover:text-foreground"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setStep(1);
                  }}
                  className="w-full py-2 text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-1"
                >
                  <ArrowLeft className="w-3 h-3" /> Back
                </button>
              </motion.div>
            )}

            {/* STEP 3: SCENARIO 02 (PULL UP) */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-border bg-card/90 p-6 sm:p-8 shadow-xl text-foreground"
              >
                <div className="space-y-2">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                    🌃 Friday night. A friend texts: “Come out now.” You’re already home.
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    2 of 10
                  </p>
                </div>

                <div className="space-y-2.5 pt-2">
                  {[
                    { id: 'outside', label: '🏃🏽 I’m on my way' },
                    { id: 'negotiate', label: '👀 I ask who’s there first' },
                    { id: 'excuse', label: '🙏🏽 I say no, politely' },
                    { id: 'ignore', label: '😴 I reply tomorrow' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('friday', opt.id, 4)}
                      className="w-full p-4 rounded-2xl border border-border bg-muted hover:brightness-105 hover:border-primary/40 text-left transition-all text-sm text-muted-foreground hover:text-foreground"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setStep(2);
                  }}
                  className="w-full py-2 text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-1"
                >
                  <ArrowLeft className="w-3 h-3" /> Back
                </button>
              </motion.div>
            )}

            {/* STEP 4: SCENARIO 03 (TOSS ME K500) */}
            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-border bg-card/90 p-6 sm:p-8 shadow-xl text-foreground"
              >
                <div className="space-y-2">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                    💸 Someone you know asks: “Lend me K500, I’ll pay Friday.”
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    3 of 10
                  </p>
                </div>

                <div className="space-y-2.5 pt-2">
                  {[
                    { id: 'send_gift', label: '🎁 I send it and treat it as a gift' },
                    { id: 'terms', label: '⏰ I send it and remind them Friday' },
                    { id: 'excuse', label: '🙈 I say I’m broke, but I’m not' },
                    { id: 'never_lend', label: '🔒 I never lend money' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('loan', opt.id, 5)}
                      className="w-full p-4 rounded-2xl border border-border bg-muted hover:brightness-105 hover:border-primary/40 text-left transition-all text-sm text-muted-foreground hover:text-foreground"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setStep(3);
                  }}
                  className="w-full py-2 text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-1"
                >
                  <ArrowLeft className="w-3 h-3" /> Back
                </button>
              </motion.div>
            )}

            {/* STEP 5: SCENARIO 04 (WINDFALL) */}
            {step === 5 && (
              <motion.div
                key="step5"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-border bg-card/90 p-6 sm:p-8 shadow-xl text-foreground"
              >
                <div className="space-y-2">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                    🤑 Surprise: a 2 Pin lands in your mobile money!
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    4 of 10
                  </p>
                </div>

                <div className="space-y-2.5 pt-2">
                  {[
                    { id: 'hide', label: '🐷 Save it' },
                    { id: 'treat', label: '🍗 Treat myself' },
                    { id: 'invest', label: '🛠️ Put it into a skill or project' },
                    { id: 'share', label: '🥤 Treat my friends' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('windfall', opt.id, 6)}
                      className="w-full p-4 rounded-2xl border border-border bg-muted hover:brightness-105 hover:border-primary/40 text-left transition-all text-sm text-muted-foreground hover:text-foreground"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setStep(4);
                  }}
                  className="w-full py-2 text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-1"
                >
                  <ArrowLeft className="w-3 h-3" /> Back
                </button>
              </motion.div>
            )}

            {/* STEP 6: SCENARIO 05 (SUNDAY ENERGY) */}
            {step === 6 && (
              <motion.div
                key="step6"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-border bg-card/90 p-6 sm:p-8 shadow-xl text-foreground"
              >
                <div className="space-y-2">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                    🌅 Sunday evening. What are you doing?
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    5 of 10
                  </p>
                </div>

                <div className="space-y-2.5 pt-2">
                  {[
                    { id: 'solitude', label: '🌙 Quiet time alone' },
                    { id: 'deep_talk', label: '📞 A long call with someone close' },
                    { id: 'planning', label: '🗓️ Planning my week' },
                    { id: 'vibes', label: '🎧 Music on, tidying up' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('sunday', opt.id, 8)}
                      className="w-full p-4 rounded-2xl border border-border bg-muted hover:brightness-105 hover:border-primary/40 text-left transition-all text-sm text-muted-foreground hover:text-foreground"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setStep(5);
                  }}
                  className="w-full py-2 text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-1"
                >
                  <ArrowLeft className="w-3 h-3" /> Back
                </button>
              </motion.div>
            )}

            {/* STEP 7: MUSIC SOUNDBOARD (RATE AT LEAST 3) */}
            {step === 8 && (
              <motion.div key={`extra-${extra}`} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }}
                className="space-y-4 rounded-3xl border border-border bg-card/90 backdrop-blur-xl p-6 sm:p-8 shadow-xl">
                <p className="text-xs font-semibold text-muted-foreground">{extra + 6} of 10</p>
                <h2 className="text-2xl font-semibold text-foreground">{EXTRA_QUESTIONS[extra].icon} {EXTRA_QUESTIONS[extra].ask}</h2>
                {EXTRA_QUESTIONS[extra].options.map(([id, label]) => (
                  <button key={id} type="button" className="w-full rounded-full border border-border bg-card px-5 py-3.5 text-left text-sm font-medium text-foreground hover:border-primary/40"
                    onClick={() => {
                      const updated = { ...answers, [EXTRA_QUESTIONS[extra].key]: id };
                      setAnswers(updated);
                      if (extra < EXTRA_QUESTIONS.length - 1) setExtra(extra + 1);
                      else { setMatchedWord(determineFrequencyWord(updated)); setExtra(0); setStep(7); }
                    }}>
                    {label}
                  </button>
                ))}
                <button type="button" className="w-full py-2 text-sm font-semibold text-foreground underline underline-offset-4"
                  onClick={() => { setMatchedWord(determineFrequencyWord(answers)); setExtra(0); setStep(9); }}>
                  Skip the rest and see my word ⏭️
                </button>
              </motion.div>
            )}

            {step === 7 && (
              <motion.div
                key="step7"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
className="space-y-6 rounded-3xl border border-border bg-card/90 backdrop-blur-2xl p-5 sm:p-8 shadow-xl"
>
                {/* Header & Guidance */}
                                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                      🎶 Music (optional)
                    </h2>
                    <div className={`px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1.5 ${
                      isMinRated 
                        ? 'bg-primary/10 border-primary/40 text-foreground' 
                        : 'bg-muted border-border text-muted-foreground'
                    }`}>
                      {isMinRated && <CheckCircle2 className="w-3.5 h-3.5 text-foreground" />}
                      <span>{ratedCount} rated</span>
                    </div>
                  </div>
                </div>

                {/* Prominent Lock-In Button on Top of the Player */}
                <Button
                  onClick={() => {
                    haptics.success();
                    sounds.confirm();
                    setStep(9);
                  }}
                                    className={`w-full h-12 rounded-2xl font-semibold transition-all shadow-md ${
                    isMinRated
                      ? 'bg-primary text-primary-foreground hover:brightness-105 shadow-primary/20'
                      : 'bg-primary text-primary-foreground hover:brightness-105'
                  }`}
                >
                  {isMinRated ? (
                    <>✨ See my word <ArrowRight className="w-4 h-4 ml-1.5" /></>
                  ) : (
                    <>⏭️ Skip music and see my word</>
                  )}
                </Button>

                {/* Animated Compact Player Drawer (Smooth Framer-Motion Spring) */}
                <AnimatePresence mode="wait">
                  {selectedTrackId && (
                    <motion.div
                      key={activeTrack.id}
                      initial={{ opacity: 0, height: 0, scale: 0.98 }}
                      animate={{ opacity: 1, height: 'auto', scale: 1 }}
                      exit={{ opacity: 0, height: 0, scale: 0.98 }}
                      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                      className="rounded-2xl border border-primary/40 bg-card/90 p-4 sm:p-5 shadow-2xl relative overflow-hidden"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="pr-4">
                          <span className="text-[10px] text-foreground uppercase tracking-wider block mb-0.5">
                            Now Previewing
                          </span>
                          <h3 className="text-base font-bold text-foreground tracking-tight leading-snug">
                            {activeTrack.track}
                          </h3>
                          <p className="text-xs text-muted-foreground">
                            {activeTrack.artist} • <span className="text-muted-foreground">{activeTrack.genre}</span>
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedTrackId(null)}
                          className="p-1.5 rounded-full bg-muted hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Official Spotify 30-second preview embed */}
                      <div className="rounded-xl overflow-hidden border border-border bg-card/90 shadow-md">
                        <iframe
                          src={`https://open.spotify.com/embed/track/${activeTrack.spotifyId}?utm_source=generator`}
                          width="100%"
                          height="152"
                          frameBorder="0"
                          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                          loading="lazy"
                          title={`${activeTrack.artist} - ${activeTrack.track}`}
                        />
                      </div>

                      {/* Clean Explicit Note */}
                      <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-muted-foreground px-1">
                        <Info className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                        <span>Some songs have no preview. You can still rate them.</span>
                      </div>

                      {/* Tactical Reaction Segmented Controller */}
                      <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-border">
                        <button
                          type="button"
                          onClick={() => handleRate('pass', activeTrack.id)}
                          className={`py-2.5 px-2 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all ${
                            ratings[activeTrack.id] === 'pass'
                              ? 'bg-muted border-border text-foreground shadow-inner'
                              : 'bg-muted border-border text-muted-foreground hover:bg-muted hover:text-foreground'
                          }`}
                        >
                          <SkipForward className="w-3.5 h-3.5" />
                          <span>Pass</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRate('vibe', activeTrack.id)}
                          className={`py-2.5 px-2 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all ${
                            ratings[activeTrack.id] === 'vibe'
                              ? 'bg-primary/20 border-primary/40 text-foreground shadow-inner'
                              : 'bg-muted border-border text-muted-foreground hover:bg-muted hover:text-foreground'
                          }`}
                        >
                          <Headphones className="w-3.5 h-3.5" />
                          <span>👍🏽 I like it</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRate('repeat', activeTrack.id)}
                          className={`py-2.5 px-2 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all ${
                            ratings[activeTrack.id] === 'repeat'
                              ? 'bg-primary border-primary/40 text-primary-foreground shadow-lg font-bold'
                              : 'bg-muted border-border text-muted-foreground hover:bg-muted hover:text-foreground'
                          }`}
                        >
                          <Flame className="w-3.5 h-3.5" />
                          <span>Love it</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* 2-Column Soundboard Tile Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {SOUNDCHECK_DECK.map((track) => {
                    const rating = ratings[track.id];
                    const isSelected = selectedTrackId === track.id;

                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => {
                          haptics.tap();
                          setSelectedTrackId(track.id);
                        }}
                        className={`p-3.5 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 ${
                          isSelected
                            ? 'border-primary/40 bg-primary/10 shadow-md ring-1 ring-primary/40'
                            : 'border-border bg-muted hover:bg-muted hover:border-border'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-foreground truncate block">
                              {track.track}
                            </span>
                          </div>
                          <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                            {track.artist}
                          </p>
                          <span className="inline-block mt-1 text-[9px] px-1.5 py-0.2 rounded-md bg-muted text-muted-foreground border border-border">
                            {track.genre}
                          </span>
                        </div>

                        {/* Status / Rating Badge */}
                        <div className="flex-shrink-0">
                          {rating === 'repeat' && (
                            <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-primary text-primary-foreground flex items-center gap-1 shadow-sm">
                              <Flame className="w-3 h-3" /> Repeat
                            </span>
                          )}
                          {rating === 'vibe' && (
                            <span className="text-[10px] font-medium px-2 py-1 rounded-full bg-primary/20 text-foreground border border-primary/40 flex items-center gap-1">
                              <Headphones className="w-3 h-3" /> Vibe
                            </span>
                          )}
                          {rating === 'pass' && (
                            <span className="text-[10px] font-medium px-2 py-1 rounded-full bg-zinc-800 text-muted-foreground border border-border">
                              Passed
                            </span>
                          )}
                          {!rating && (
                            <span className="text-[10px] font-medium px-2 py-1 rounded-full bg-muted text-muted-foreground border border-border">
                              Preview ›
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Collapsible "Paste Your Own Spotify Song" Drawer */}
                <div className="pt-2 border-t border-border">
                  {!showCustomInput ? (
                    <button
                      type="button"
                      onClick={() => setShowCustomInput(true)}
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5 py-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Can't find your sound? Paste a Spotify track link</span>
                    </button>
                  ) : (
                    <div className="p-3.5 rounded-2xl border border-border bg-card/90 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-foreground">
                          Paste Spotify Song Link
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowCustomInput(false)}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex gap-2">
                        <Input
                          placeholder="https://open.spotify.com/track/..."
                          value={customLink}
                          onChange={(e) => setCustomLink(e.target.value)}
                          className="bg-card/90 border-border text-foreground text-xs h-9 rounded-xl"
                        />
                        <Button
                          onClick={handleParseSpotifyLink}
                          size="sm"
                          className="h-9 bg-primary hover:brightness-105 text-primary-foreground text-xs font-semibold rounded-full"
                        >
                          Load
                        </Button>
                      </div>

                      {customTrackId && (
                        <div className="space-y-2 pt-1">
                          <iframe
                            src={`https://open.spotify.com/embed/track/${customTrackId}?utm_source=generator`}
                            width="100%"
                            height="80"
                            frameBorder="0"
                            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                            loading="lazy"
                            className="rounded-xl border border-border"
                            title="Custom Track"
                          />
                          <div className="flex gap-2 pt-1">
                            <Button
                              onClick={() => handleAddCustomTrackRating('vibe')}
                              size="sm"
                              variant="outline"
                              className="flex-1 h-8 text-xs border-primary/40 text-foreground hover:brightness-105"
                            >
                              Add as Vibe
                            </Button>
                            <Button
                              onClick={() => handleAddCustomTrackRating('repeat')}
                              size="sm"
                              className="flex-1 h-8 text-xs bg-primary hover:brightness-105 text-primary-foreground font-semibold"
                            >
                              Add as Love it 🔥
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

          
                {/* Back to Scenarios link */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      haptics.tap();
                      setExtra(0);
                      setStep(8);
                    }}
                    className="w-full py-2 text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-1"
                  >
                    <ArrowLeft className="w-3 h-3" /> Back to Scenarios
                  </button>
                </div>

              </motion.div>
            )}

            {/* STEP 9: REVEAL & SHARE CARD */}
            {step === 9 && (
              <motion.div key="step9" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <ResultFlow name={nickname.trim() || 'Friend'} word={matchedWord} match={matches} inviterName={inviterName}
                  signature={signature} onSignature={setSignature} nameColor={nameColor} onNameColor={setNameColor} nameFont={nameFont} onNameFont={setNameFont}
                  copied={copied} onShare={handleShareStatus} onDownload={handleDownloadCard} onCopy={copyLink} onFind={findTwins}
                  onJoinWall={() => { try { localStorage.setItem('finlit-wall', '1'); } catch { /* optional */ } findTwins(); }} />
              </motion.div>
            )}
          </AnimatePresence>
          {step === 1 && !landing && <Link to="/signouts" className="mt-6 block text-center text-sm font-semibold text-foreground underline underline-offset-4">See the sign out wall</Link>}

        {/* Offscreen High-Res 9:16 Canvas Poster (Pre-mounted for instant export on Step 8 & 9) */}
        <FrequencyCardCanvas
          ref={cardRef}
          nickname={nickname.trim() || 'Friend'}
          word={matchedWord}
          signature={signature}
          nameColor={nameColor}
          nameFont={nameFont}
        />
      </div>
      </div>
    </Layout>
  );
}
    
export default TwinProject;
