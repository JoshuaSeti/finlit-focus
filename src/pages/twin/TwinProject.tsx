import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { 
  ArrowRight, 
  Copy, 
  Check, 
  Download, 
  Share2, 
  Radio, 
  Plus,
  X,
  MessageCircle,
  BookOpen,
  AudioWaveform,
  ShieldCheck,
  Flame,
  SkipForward,
  Headphones
} from 'lucide-react';
import { haptics } from '@/lib/haptics';
import { sounds } from '@/lib/sound';
import { determineFrequencyWord, type FrequencyWord } from '@/data/frequencyWords';
import { FrequencyCardCanvas, type FrequencyCardHandle } from '@/components/twin/FrequencyCardCanvas';

const CITIES = ['Lusaka', 'Kitwe', 'Ndola', 'Livingstone', 'Kabwe', 'Solwezi', 'Chipata', 'Other'];
const AGES = ['18–21', '22–26', '27–34', '35+'];

interface SoundcheckTrack {
  id: string;
  artist: string;
  title: string;
  genre: string;
  spotifyId: string;
}

const SOUNDCHECK_DECK: SoundcheckTrack[] = [
  { id: 'jcole', artist: 'J. Cole', title: 'MIDDLE CHILD', genre: 'Rap', spotifyId: '2JvzF1RMd7lE3KmFlsyZD8' },
  { id: 'limoblaze', artist: 'Limoblaze', title: 'Desire', genre: 'Afro-Gospel', spotifyId: '38hOrmc7D0YqWZ2QYdxgK2' },
  { id: 'yeat', artist: 'Yeat', title: 'Breathe', genre: 'Rage / Trap', spotifyId: '5NAOhPAZ57eFAXr3qatS6i' },
  { id: 'cece', artist: 'CeCe Winans', title: 'Goodness of God', genre: 'Gospel', spotifyId: '6vXOAkNQQ1KLmnC7vGYA0c' },
  { id: 'cleosol', artist: 'Cleo Sol', title: "When I'm in Your Arms", genre: 'Neo-Soul', spotifyId: '47s5hKfwGXliAAB8wKMiNo' },
  { id: 'zach', artist: 'Zach Bryan', title: 'Something in the Orange', genre: 'Country', spotifyId: '3faRWfdVnvPPK3ZQy1vd4L' },
  { id: 'newjeans', artist: 'NewJeans', title: 'Hype Boy', genre: 'K-Pop', spotifyId: '0a4MMyCrzT0En247IhqZbD' },
  { id: 'dualipa', artist: 'Dua Lipa', title: 'Levitating', genre: 'Pop', spotifyId: '2kjFMrJb9tBIxZngbWkzHd' },
  { id: 'drake', artist: 'Drake', title: 'Passionfruit', genre: 'Hip-Hop', spotifyId: '5mCPDVBb16L4XQwDdbRUpz' },
  { id: 'asake', artist: 'Asake', title: 'Lonely at the Top', genre: 'Afrobeats', spotifyId: '57iKWZfYSaTDqH4oCIL2v7' },
  { id: 'tyler', artist: 'Tyler ICU', title: 'Mnike', genre: 'Amapiano', spotifyId: '4bojrlaIBAWtOntcIH29Kt' },
  { id: 'chef187', artist: 'Chef 187', title: 'Nobody', genre: 'Rap', spotifyId: '1GmTX9LRoAy6qUSr0yApJC' },
  { id: 'pompi', artist: 'Pompi', title: 'Silence', genre: 'Zambian Soul', spotifyId: '1XldxlEIADQBCUV8bNqdiO' },
];

const EKSAY_OPTIONS = [
  { id: 'daily', label: 'Daily, in every second sentence with the crew', desc: 'High social drive • Street-fluent • Expressive' },
  { id: 'ironic', label: 'Only ironically or when joking with close friends', desc: 'Observant • Code-switcher • High self-awareness' },
  { id: 'never', label: 'Never, it is not part of my vocabulary at all', desc: 'Deliberate • Composed • Structured' },
  { id: 'passive', label: 'I hear it everywhere around me, but never say it', desc: 'Quiet observer • High filter • Selective company' }
];

const SCENARIOS = [
  {
    key: 'friday',
    title: 'The Friday 21:15 "Pull Up" Text',
    prompt: 'You receive: "Ba guy, we are at the spot. Pull up right now."',
    options: [
      { id: 'dnd', label: 'Already in bed, phone on Do Not Disturb by 21:30', desc: 'Recharge priority' },
      { id: 'yango', label: 'Calling a Yango within 10 minutes flat', desc: 'Living for spontaneity' },
      { id: 'ghost', label: 'Replying "On my way" with zero intention of leaving', desc: 'Social boundary defense' },
      { id: 'budget', label: 'Asking "Who is funding this table?" before moving an inch', desc: 'Pragmatic capital guard' }
    ]
  },
  {
    key: 'loan',
    title: 'The Tuesday 14:00 Soft Loan',
    prompt: 'A friend texts: "Pinch me with K500 till Friday morning sharp."',
    options: [
      { id: 'send', label: 'Send it immediately without asking questions', desc: 'Unconditional loyalty' },
      { id: 'tight', label: '"Things are tight on my side too" (while holding K3,000 in mobile money)', desc: 'Strategic reserve discipline' },
      { id: 'gift', label: 'Send K150 as a gift: "Take this, no need to repay"', desc: 'Relationship boundary protection' },
      { id: 'purpose', label: 'Ask what happened and what it is for first', desc: 'Analytical prudence' }
    ]
  },
  {
    key: 'windfall',
    title: 'The Unexpected K2,000 Windfall',
    prompt: 'K2,000 hits your account unexpectedly from an old side project.',
    options: [
      { id: 'sweep', label: 'Instantly move it to a locked savings vault out of sight', desc: 'Delayed gratification' },
      { id: 'bills', label: 'Clear utility tokens and pending small debts immediately', desc: 'Zero liability focus' },
      { id: 'reset', label: 'Take yourself and someone close out for a proper dinner', desc: 'Present-moment appreciation' },
      { id: 'reinvest', label: 'Immediately allocate it into stock, tools, or inventory', desc: 'Compounding engine mindset' }
    ]
  },
  {
    key: 'sunday',
    title: 'Sunday 18:00 Energy',
    prompt: 'The sun is setting on Sunday and the work week is hours away.',
    options: [
      { id: 'planned', label: 'Clothes ironed, calendar cleared, week mapped out', desc: 'Complete situational control' },
      { id: 'scroll', label: 'Scrolling TikTok on 12% battery ignoring tomorrow', desc: 'Comfort under pressure' },
      { id: 'quiet', label: 'Family dinner, church podcast, or quiet acoustic music', desc: 'Grounded spiritual reset' },
      { id: 'hustle', label: 'Brainstorming new business moves late into the night', desc: 'Relentless drive' }
    ]
  }
];

export function TwinProject() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const cardRef = useRef<FrequencyCardHandle | null>(null);

  const [step, setStep] = useState<number>(1);
  const [nickname, setNickname] = useState('');
  const [city, setCity] = useState(CITIES[0]);
  const [ageBracket, setAgeBracket] = useState(AGES[1]);

  // Linguistic reflex & Scenarios
  const [eksayReflex, setEksayReflex] = useState(EKSAY_OPTIONS[0].id);
  const [scenarioAnswers, setScenarioAnswers] = useState<Record<string, string>>({
    friday: 'budget',
    loan: 'gift',
    windfall: 'sweep',
    sunday: 'planned'
  });

  // Soundcheck deck state
  const [trackIndex, setTrackIndex] = useState(0);
  const [ratings, setRatings] = useState<Record<string, 'pass' | 'rotation' | 'repeat'>>({});
  const [customLink, setCustomLink] = useState('');
  const [customTrackId, setCustomTrackId] = useState<string | null>(null);
  const [showCustomInput, setShowCustomInput] = useState(false);

  // WhatsApp Match Notification Step
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [shareConsent, setShareConsent] = useState(true);

  const [copied, setCopied] = useState(false);

  const ratedCount = Object.keys(ratings).length;
  const isMinRated = ratedCount >= 3;
  const currentTrack = SOUNDCHECK_DECK[trackIndex];

  // Final Climax Vibration & Audio Chord
  useEffect(() => {
    if (step === 6) {
      haptics.longScoreReveal();
      sounds.victory();
    }
  }, [step]);

  const handleRate = (type: 'pass' | 'rotation' | 'repeat') => {
    if (!currentTrack) return;
    if (type === 'pass') {
      haptics.tap();
      sounds.tap();
    } else {
      haptics.success();
      sounds.confirm();
    }
    setRatings((prev) => ({ ...prev, [currentTrack.id]: type }));
    if (trackIndex < SOUNDCHECK_DECK.length - 1) {
      setTrackIndex((prev) => prev + 1);
    }
  };

  const handleParseSpotifyLink = (url: string) => {
    setCustomLink(url);
    const match = url.match(/spotify\.com\/track\/([a-zA-Z0-9]+)/);
    if (match && match[1]) {
      setCustomTrackId(match[1]);
      haptics.success();
      sounds.confirm();
    } else {
      setCustomTrackId(null);
    }
  };

  const handleNextStep = () => {
    haptics.tap();
    sounds.tap();
    setStep((prev) => prev + 1);
  };

  const matchedWord: FrequencyWord = determineFrequencyWord({
    music: Object.keys(ratings)[0] || 'eclectic',
    binge: scenarioAnswers.friday,
    moneyInstinct: scenarioAnswers.windfall,
    socialVibe: eksayReflex
  });

  const handleCopyCaption = () => {
    haptics.tap();
    sounds.confirm();
    const caption = `${matchedWord.word}.\nQuiet pace, different space.\nTake this real quick: finlit-zm.org/twin?ref=${nickname.toLowerCase() || 'twin'}`;
    navigator.clipboard.writeText(caption);
    setCopied(true);
    toast({
      title: 'Caption Copied',
      description: 'Paste directly into your WhatsApp Status or Instagram Story.'
    });
    setTimeout(() => setCopied(false), 2400);
  };

  const handleStatusShare = () => {
    haptics.tap();
    sounds.tap();
    const caption = `${matchedWord.word}.\nQuiet pace, different space.\nTake this real quick: https://finlit-zm.org/twin?ref=${nickname.toLowerCase() || 'twin'}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(caption)}`, '_blank');
  };

  const handleNotifyFin = () => {
    haptics.success();
    sounds.confirm();
    const message = `Hi Fin! 👋 I completed the Frequency Test as "${nickname}". My Frequency Word is ${matchedWord.word}. Notify me when my twin match is verified!`;
    window.open(`https://wa.me/260958213083?text=${encodeURIComponent(message)}`, '_blank');
    setStep(6);
  };

  return (
    <Layout>
      <div className="relative min-h-[calc(100vh-4rem)] bg-[#07090D] text-foreground overflow-hidden py-10 px-4 sm:px-6">
        {/* PlayStation Dynamic Ambient Glow Orbs */}
        <motion.div
          animate={{
            x: [0, 80, -40, 0],
            y: [0, -60, 40, 0],
            scale: [1, 1.22, 0.95, 1],
          }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-40 -left-40 w-[540px] h-[540px] rounded-full bg-emerald-600/[0.14] blur-[120px]"
        />
        <motion.div
          animate={{
            x: [0, -90, 50, 0],
            y: [0, 70, -50, 0],
            scale: [1, 1.18, 0.92, 1],
          }}
          transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
          className="pointer-events-none absolute top-1/3 -right-40 w-[600px] h-[600px] rounded-full bg-indigo-600/[0.12] blur-[140px]"
        />
        <motion.div
          animate={{
            x: [0, 60, -70, 0],
            y: [0, -50, 60, 0],
            scale: [1, 1.25, 0.9, 1],
          }}
          transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut', delay: 4 }}
          className="pointer-events-none absolute -bottom-40 left-1/4 w-[500px] h-[500px] rounded-full bg-teal-600/[0.10] blur-[130px]"
        />

        <div className="relative z-10 max-w-xl mx-auto">
          {/* Progress Indicator */}
          {step < 6 && (
            <div className="mb-6 flex items-center justify-between text-xs font-mono text-muted-foreground">
              <span className="flex items-center gap-1.5 text-primary">
                <span className="inline-block w-2 h-2 rounded-full bg-primary animate-pulse" />
                FREQUENCY TEST // STEP 0{step} OF 05
              </span>
              <span>{Math.round((step / 5) * 100)}%</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* STEP 1: IDENTITY & GEOGRAPHY */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-white/[0.08] bg-card/60 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div>
                  <span className="text-[11px] font-mono font-bold tracking-wider text-primary uppercase">
                    [ 01 // IDENTITY ]
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
                    Who thinks like you in Zambia?
                  </h1>
                  <p className="text-sm text-muted-foreground mt-2">
                    Enter your nickname and general location. Twins match across cities nationwide.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-white/80 block mb-1.5">First name or nickname</label>
                    <Input
                      placeholder="e.g. Mwape or Kuda"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      className="bg-white/[0.03] border-white/[0.08] text-white focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-white/80 block mb-1.5">Your primary town</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {CITIES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            haptics.tap();
                            sounds.tap();
                            setCity(c);
                          }}
                          className={`py-2 px-3 rounded-xl text-xs font-medium border transition-all ${
                            city === c
                              ? 'bg-primary/20 border-primary text-primary shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                              : 'bg-white/[0.02] border-white/[0.06] text-muted-foreground hover:bg-white/[0.05]'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-white/80 block mb-1.5">Age bracket</label>
                    <div className="grid grid-cols-4 gap-2">
                      {AGES.map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => {
                            haptics.tap();
                            sounds.tap();
                            setAgeBracket(a);
                          }}
                          className={`py-2 px-3 rounded-xl text-xs font-medium border transition-all ${
                            ageBracket === a
                              ? 'bg-primary/20 border-primary text-primary shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                              : 'bg-white/[0.02] border-white/[0.06] text-muted-foreground hover:bg-white/[0.05]'
                          }`}
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <Button
                  onClick={handleNextStep}
                  disabled={!nickname.trim()}
                  className="w-full h-12 rounded-2xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-all shadow-lg"
                >
                  Continue to Linguistic Reflex <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </motion.div>
            )}

            {/* STEP 2: LINGUISTIC REFLEX ("EKSAY") */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-white/[0.08] bg-card/60 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div>
                  <span className="text-[11px] font-mono font-bold tracking-wider text-primary uppercase">
                    [ 02 // CULTURAL REFLEX ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                    Do you usually use the word "eksay"?
                  </h2>
                  <p className="text-sm text-muted-foreground mt-2">
                    How you speak when nobody is grading you says everything about your social wavelength.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {EKSAY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        haptics.tap();
                        sounds.tap();
                        setEksayReflex(opt.id);
                      }}
                      className={`w-full text-left p-4 rounded-2xl border transition-all ${
                        eksayReflex === opt.id
                          ? 'bg-primary/10 border-primary shadow-[0_0_16px_rgba(16,185,129,0.15)]'
                          : 'bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="font-medium text-sm text-white">{opt.label}</div>
                      <div className="text-xs text-muted-foreground mt-1">{opt.desc}</div>
                    </button>
                  ))}
                </div>

                <Button
                  onClick={handleNextStep}
                  className="w-full h-12 rounded-2xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-all shadow-lg"
                >
                  Proceed to Real Scenarios <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </motion.div>
            )}

            {/* STEP 3: ZAMBIAN CULTURAL & CAPITAL SCENARIOS */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-white/[0.08] bg-card/60 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div>
                  <span className="text-[11px] font-mono font-bold tracking-wider text-primary uppercase">
                    [ 03 // INSTINCT MATRIX ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                    Real-World Reflexes
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1.5">
                    No right or wrong answers. Choose how you genuinely react.
                  </p>
                </div>

                <div className="space-y-6">
                  {SCENARIOS.map((sc) => (
                    <div key={sc.key} className="space-y-2 pt-2 border-t border-white/[0.06]">
                      <div className="text-xs font-mono font-bold text-primary uppercase">{sc.title}</div>
                      <p className="text-xs text-white/90 italic">{sc.prompt}</p>
                      <div className="grid grid-cols-1 gap-2 mt-2">
                        {sc.options.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              haptics.tap();
                              sounds.tap();
                              setScenarioAnswers((prev) => ({ ...prev, [sc.key]: opt.id }));
                            }}
                            className={`p-3 rounded-xl border text-left text-xs transition-all ${
                              scenarioAnswers[sc.key] === opt.id
                                ? 'bg-primary/15 border-primary text-white shadow-[0_0_12px_rgba(16,185,129,0.12)] font-medium'
                                : 'bg-white/[0.02] border-white/[0.05] text-muted-foreground hover:bg-white/[0.04]'
                            }`}
                          >
                            <span className="block text-white">{opt.label}</span>
                            <span className="text-[11px] text-muted-foreground">{opt.desc}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <Button
                  onClick={handleNextStep}
                  className="w-full h-12 rounded-2xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-all shadow-lg"
                >
                  Enter Spotify Soundcheck <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </motion.div>
            )}

            {/* STEP 4: SPOTIFY SOUNDCHECK DECK */}
            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-white/[0.08] bg-card/60 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-mono font-bold tracking-wider text-primary uppercase">
                      [ 04 // SOUNDCHECK DECK ]
                    </span>
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                      Sonic Frequency
                    </h2>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono text-muted-foreground">
                      {ratedCount}/3 required
                    </span>
                    <div className="text-[10px] font-mono text-primary mt-0.5">
                      Track {trackIndex + 1} of {SOUNDCHECK_DECK.length}
                    </div>
                  </div>
                </div>

                {/* Spotify Embed Focus Card */}
                <div className="rounded-2xl border border-white/[0.08] bg-black/40 p-4 space-y-4 shadow-inner">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white tracking-wide">
                      {currentTrack.artist} — {currentTrack.title}
                    </span>
                    <span className="text-[11px] font-medium text-muted-foreground tracking-wide bg-white/[0.04] px-2 py-0.5 rounded-md border border-white/[0.08]">
                      {currentTrack.genre}
                    </span>
                  </div>

                  <div className="rounded-xl overflow-hidden bg-black/60 shadow-lg border border-white/[0.04]">
                    <iframe
                      src={`https://open.spotify.com/embed/track/${currentTrack.spotifyId}?utm_source=generator&theme=0`}
                      width="100%"
                      height="152"
                      frameBorder="0"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                      className="rounded-xl"
                    />
                  </div>

                  {/* 3-Way Segmented Reactions */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleRate('pass')}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
                        ratings[currentTrack.id] === 'pass'
                          ? 'bg-white/[0.12] border-white/40 text-white'
                          : 'bg-white/[0.02] border-white/[0.06] text-muted-foreground hover:bg-white/[0.05]'
                      }`}
                    >
                      <SkipForward className="w-3.5 h-3.5" /> Skip
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRate('rotation')}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
                        ratings[currentTrack.id] === 'rotation'
                          ? 'bg-primary/20 border-primary text-primary shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                          : 'bg-white/[0.02] border-white/[0.06] text-muted-foreground hover:bg-white/[0.05]'
                      }`}
                    >
                      <Headphones className="w-3.5 h-3.5" /> In Rotation
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRate('repeat')}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
                        ratings[currentTrack.id] === 'repeat'
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-400 shadow-[0_0_14px_rgba(16,185,129,0.3)]'
                          : 'bg-white/[0.02] border-white/[0.06] text-muted-foreground hover:bg-white/[0.05]'
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5 text-emerald-400" /> On Repeat
                    </button>
                  </div>
                </div>

                {/* Custom Spotify Paste Option */}
                <div className="pt-2 border-t border-white/[0.06]">
                  {!showCustomInput ? (
                    <button
                      type="button"
                      onClick={() => {
                        haptics.tap();
                        sounds.tap();
                        setShowCustomInput(true);
                      }}
                      className="text-xs text-primary/90 hover:text-primary flex items-center gap-1.5 font-medium"
                    >
                      <Plus className="w-3.5 h-3.5" /> Paste a specific Spotify track link instead
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Paste track link (e.g. https://open.spotify.com/track/...)</span>
                        <button 
                          onClick={() => {
                            haptics.tap();
                            setShowCustomInput(false);
                          }}
                          className="text-white/60 hover:text-white"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <Input
                        placeholder="Paste track URL here"
                        value={customLink}
                        onChange={(e) => handleParseSpotifyLink(e.target.value)}
                        className="bg-white/[0.03] border-white/[0.08] text-xs text-white"
                      />
                      {customTrackId && (
                        <div className="rounded-xl overflow-hidden mt-2">
                          <iframe
                            src={`https://open.spotify.com/embed/track/${customTrackId}?theme=0`}
                            width="100%"
                            height="80"
                            frameBorder="0"
                            allow="encrypted-media"
                            className="rounded-xl"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <Button
                  onClick={handleNextStep}
                  disabled={!isMinRated}
                  className="w-full h-12 rounded-2xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-all shadow-lg disabled:opacity-40"
                >
                  {isMinRated ? 'Lock In Frequency ›' : `Rate ${3 - ratedCount} more track${3 - ratedCount > 1 ? 's' : ''} to unlock`}
                </Button>
              </motion.div>
            )}

            {/* STEP 5: WHATSAPP TWIN MATCH CONSENT */}
            {step === 5 && (
              <motion.div
                key="step5"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-white/[0.08] bg-card/60 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div>
                  <span className="text-[11px] font-mono font-bold tracking-wider text-primary uppercase">
                    [ 05 // NATIONWIDE MATCH ENGINE ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                    Connect With Your Twin
                  </h2>
                  <p className="text-sm text-muted-foreground mt-2">
                    When someone shares your exact frequency word and instinct matrix, Fin will deliver your match report directly to WhatsApp.
                  </p>
                </div>

                <div className="space-y-4 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
                  <div>
                    <label className="text-xs font-medium text-white/80 block mb-1.5">
                      Your WhatsApp phone number
                    </label>
                    <Input
                      placeholder="0965098112 or 097..."
                      value={whatsappPhone}
                      onChange={(e) => setWhatsappPhone(e.target.value)}
                      className="bg-white/[0.03] border-white/[0.08] text-white focus:border-primary"
                    />
                  </div>

                  <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={shareConsent}
                      onChange={(e) => {
                        haptics.tap();
                        setShareConsent(e.target.checked);
                      }}
                      className="mt-0.5 accent-primary rounded"
                    />
                    <span>
                      Allow Fin to notify me on WhatsApp when an 85%+ frequency match is found in Zambia.
                    </span>
                  </label>
                </div>

                <div className="space-y-2">
                  <Button
                    onClick={handleNotifyFin}
                    className="w-full h-12 rounded-2xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-all shadow-lg flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" /> Reveal My Frequency Word ›
                  </Button>

                  <button
                    type="button"
                    onClick={() => {
                      haptics.tap();
                      setStep(6);
                    }}
                    className="w-full text-center text-xs text-muted-foreground hover:text-white py-2"
                  >
                    Skip WhatsApp and view frequency word now
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 6: THE REVEAL & POSTER SHARE */}
            {step === 6 && (
              <motion.div
                key="step6"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6"
              >
                {/* Result Card Container */}
                <div className="rounded-3xl border border-white/[0.1] bg-card/75 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl space-y-6">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                    <div className="flex items-center gap-2">
                      <AudioWaveform className="w-5 h-5 text-primary" />
                      <span className="text-xs font-mono font-bold tracking-wider text-primary uppercase">
                        FREQUENCY MATCH CONFIRMED
                      </span>
                    </div>
                    <span className="text-xs font-mono text-muted-foreground">TOP 4.2%</span>
                  </div>

                  <div>
                    <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white uppercase">
                      {matchedWord.word}
                    </h1>
                    <div className="text-sm font-medium text-primary mt-1">
                      {matchedWord.phonetic} • {matchedWord.partOfSpeech}
                    </div>
                    <p className="text-base text-white/80 italic mt-3 font-serif leading-relaxed">
                      "{matchedWord.definition}"
                    </p>
                  </div>

                  {/* Frequency DNA Breakdown */}
                  <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 space-y-2 text-xs">
                    <div className="font-mono text-white/50 text-[11px] uppercase tracking-wider">
                      FREQUENCY DNA
                    </div>
                    <div className="text-white/90">• Soundcheck: {currentTrack.artist} ({currentTrack.genre})</div>
                    <div className="text-white/90">• Core Instinct: {matchedWord.traits[0]}</div>
                    <div className="text-white/90">• Capital Reflex: {matchedWord.traits[1]}</div>
                  </div>

                  {/* Status Caption Box */}
                  <div className="rounded-2xl border border-white/[0.08] bg-black/40 p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="font-mono text-[11px] uppercase">One-Tap WhatsApp Status Caption</span>
                      <button
                        onClick={handleCopyCaption}
                        className="text-primary hover:underline flex items-center gap-1 font-medium"
                      >
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <p className="text-xs text-white/90 font-mono whitespace-pre-line bg-white/[0.03] p-3 rounded-xl border border-white/[0.04]">
                      {`${matchedWord.word}.\nQuiet pace, different space.\nTake this real quick: finlit-zm.org/twin?ref=${nickname.toLowerCase() || 'twin'}`}
                    </p>
                  </div>

                  {/* Actions: Save 9:16 Photo + WhatsApp Status */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Button
                      onClick={() => {
                        haptics.success();
                        sounds.confirm();
                        cardRef.current?.downloadImage();
                      }}
                      variant="outline"
                      className="h-12 rounded-2xl border-white/[0.12] bg-white/[0.04] text-white hover:bg-white/[0.08] flex items-center justify-center gap-2"
                    >
                      <Download className="w-4 h-4 text-primary" /> Save 9:16 Story Photo
                    </Button>

                    <Button
                      onClick={handleStatusShare}
                      className="h-12 rounded-2xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 flex items-center justify-center gap-2 shadow-lg"
                    >
                      <Share2 className="w-4 h-4" /> Post to WhatsApp Status
                    </Button>
                  </div>
                </div>

                {/* FinLit Bridge Card */}
                <div className="rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-transparent to-transparent p-6 space-y-4">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold text-primary uppercase">
                    <ShieldCheck className="w-4 h-4" /> FinLit Zambia • Beyond Theory
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Put your financial instincts to the test.</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Now that you know your frequency, build the practical skills to defend capital, negotiate deals, and survive Lusaka payday economics.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <Button
                      onClick={() => {
                        haptics.tap();
                        sounds.tap();
                        navigate('/modules');
                      }}
                      className="h-11 rounded-xl bg-white text-black font-semibold hover:bg-white/90 flex items-center justify-center gap-2"
                    >
                      <BookOpen className="w-4 h-4" /> Start Lessons
                    </Button>
                    <Button
                      onClick={() => {
                        haptics.tap();
                        sounds.tap();
                        navigate('/skills');
                      }}
                      variant="outline"
                      className="h-11 rounded-xl border-white/[0.15] bg-white/[0.03] text-white hover:bg-white/[0.08] flex items-center justify-center gap-2"
                    >
                      <Radio className="w-4 h-4 text-primary" /> Enter Skills Lab
                    </Button>
                  </div>
                </div>

                {/* Hidden 1080x1920 Canvas Renderer with Curved QR Code */}
                <FrequencyCardCanvas
                  ref={cardRef}
                  nickname={nickname || 'Twin'}
                  city={city}
                  ageBracket={ageBracket}
                  word={matchedWord}
                  soundSnippet={`${currentTrack.artist} (${currentTrack.genre})`}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Layout>
  );
}
