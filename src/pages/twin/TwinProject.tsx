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
  track: string;
  genre: string;
  spotifyId: string;
}

const SOUNDCHECK_DECK: SoundcheckTrack[] = [
  { id: 'jcole', artist: 'J. Cole', track: 'Middle Child', genre: 'Rap / Depth', spotifyId: '2JvzF1RMd7lE3KmFlsyZD8' },
  { id: 'limo', artist: 'Limoblaze', track: 'Desire', genre: 'Afro-Gospel', spotifyId: '38hOrmc7D0YqWZ2QYdxgK2' },
  { id: 'yeat', artist: 'Yeat', track: 'Breathe', genre: 'Rage / Trap', spotifyId: '5NAOhPAZ57eFAXr3qatS6i' },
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
  { id: 'daily', label: 'Daily with the crew' },
  { id: 'ironic', label: 'Only when joking with friends' },
  { id: 'never', label: 'Never part of my vocabulary' },
  { id: 'observe', label: 'I hear it, but don’t say it' }
];

export function TwinProject() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const cardRef = useRef<FrequencyCardHandle | null>(null);

  // Step 1: Identity
  // Step 2: Eksay Reflex
  // Step 3: Friday 21:15
  // Step 4: Tuesday 14:00 (Toss me K500)
  // Step 5: Sudden 2 Pin (K2,000)
  // Step 6: Sunday 18:00
  // Step 7: Spotify Soundcheck
  // Step 8: WhatsApp Delivery
  // Step 9: Final Reveal & Share
  const [step, setStep] = useState<number>(1);
  const [nickname, setNickname] = useState('');
  const [city, setCity] = useState(CITIES[0]);
  const [ageBracket, setAgeBracket] = useState(AGES[1]);

  const [eksayReflex, setEksayReflex] = useState('');
  const [scenarioAnswers, setScenarioAnswers] = useState<Record<string, string>>({
    friday: '',
    loan: '',
    windfall: '',
    sunday: ''
  });

  // Soundcheck deck state
  const [trackIndex, setTrackIndex] = useState(0);
  const [ratings, setRatings] = useState<Record<string, 'pass' | 'vibe' | 'repeat'>>({});
  const [customLink, setCustomLink] = useState('');
  const [customTrackId, setCustomTrackId] = useState<string | null>(null);
  const [showCustomInput, setShowCustomInput] = useState(false);

  // WhatsApp Match Notification Step
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [shareConsent, setShareConsent] = useState(true);
  const [copied, setCopied] = useState(false);

  const ratedCount = Object.keys(ratings).length;
  const isMinRated = ratedCount >= 3;

  // Sound & Vigor on Reveal
  useEffect(() => {
    if (step === 9) {
      haptics.longScoreReveal();
      sounds.victory();
    }
  }, [step]);

  const handleSelectEksay = (val: string) => {
    haptics.tap();
    sounds.tap();
    setEksayReflex(val);
    setStep(3); // advance immediately to Friday dilemma
  };

  const handleSelectScenario = (key: string, val: string, nextStep: number) => {
    haptics.tap();
    sounds.tap();
    setScenarioAnswers((prev) => ({ ...prev, [key]: val }));
    setStep(nextStep);
  };

  const handleRate = (rating: 'pass' | 'vibe' | 'repeat') => {
    if (rating === 'repeat') {
      haptics.success();
      sounds.success();
    } else {
      haptics.tap();
      sounds.tap();
    }

    const track = SOUNDCHECK_DECK[trackIndex];
    setRatings((prev) => ({ ...prev, [track.id]: rating }));

    if (trackIndex < SOUNDCHECK_DECK.length - 1) {
      setTrackIndex((prev) => prev + 1);
    }
  };

  const handleParseSpotifyLink = () => {
    if (!customLink.trim()) return;
    const match = customLink.match(/spotify\.com\/track\/([a-zA-Z0-9]+)/);
    if (match && match[1]) {
      setCustomTrackId(match[1]);
      haptics.success();
      sounds.success();
      toast({
        title: 'Track Loaded',
        description: 'Your custom Spotify soundcheck preview is ready.'
      });
    } else {
      toast({
        title: 'Invalid Link',
        description: 'Please paste a valid open.spotify.com/track/... link',
        variant: 'destructive'
      });
    }
  };

  const matchedWord: FrequencyWord = determineFrequencyWord({
    music: Object.keys(ratings)[0] || 'eclectic',
    binge: scenarioAnswers.friday || 'bed',
    moneyInstinct: scenarioAnswers.windfall || 'savings',
    socialVibe: eksayReflex || 'ironic'
  });

  const viralCaption = `${matchedWord.word}.\nQuiet pace, different space.\nTake this real quick: https://finlit-zm.org/twin?ref=${encodeURIComponent(nickname.toLowerCase().trim() || 'me')}`;

  const handleCopyCaption = () => {
    haptics.tap();
    sounds.tap();
    navigator.clipboard.writeText(viralCaption);
    setCopied(true);
    toast({
      title: 'Caption Copied',
      description: 'Paste this directly to your WhatsApp Status or Instagram Story.'
    });
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadCard = () => {
    haptics.success();
    sounds.success();
    if (cardRef.current) {
      cardRef.current.downloadImage();
    } else {
      toast({ title: 'Rendering card...', description: 'Please wait a moment.' });
    }
  };

  const handleNotifyFin = () => {
    haptics.success();
    sounds.success();
    const cleanPhone = whatsappPhone.replace(/\D/g, '');
    const prefilledText = encodeURIComponent(
      `Hi Fin! 👋 I just finished my Frequency Test for the Zambia Twin Project.\n\nMy name is ${nickname || 'a Zambian learner'} (${city}, ${ageBracket}).\nMy Frequency Word is: ${matchedWord.word.toUpperCase()} (${matchedWord.phonetic}).\nPlease send my 9:16 Frequency Card so I can post it!`
    );

    window.open(`https://wa.me/260958213083?text=${prefilledText}`, '_blank');
    setStep(9);
  };

  const currentTrack = SOUNDCHECK_DECK[trackIndex];

  return (
    <Layout>
      <div className="min-h-[92vh] relative overflow-hidden bg-[#07090D] text-white py-8 px-4 sm:px-6 flex items-center justify-center">
        {/* PlayStation Flowing Ambience Orbs */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <motion.div
            animate={{
              x: ['-20%', '20%', '-10%', '-20%'],
              y: ['-10%', '30%', '10%', '-10%'],
              scale: [1, 1.25, 0.95, 1]
            }}
            transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-32 -left-32 w-[34rem] h-[34rem] rounded-full bg-emerald-600/[0.18] blur-[110px]"
          />
          <motion.div
            animate={{
              x: ['20%', '-25%', '15%', '20%'],
              y: ['20%', '-15%', '25%', '20%'],
              scale: [1.1, 0.9, 1.2, 1.1]
            }}
            transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-1/3 -right-40 w-[38rem] h-[38rem] rounded-full bg-indigo-600/[0.16] blur-[125px]"
          />
          <motion.div
            animate={{
              x: ['-15%', '25%', '-20%', '-15%'],
              y: ['30%', '-20%', '10%', '30%'],
              scale: [0.95, 1.2, 1, 0.95]
            }}
            transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -bottom-32 left-1/4 w-[32rem] h-[32rem] rounded-full bg-teal-500/[0.15] blur-[115px]"
          />
        </div>

        <div className="relative z-10 w-full max-w-xl mx-auto">
          {/* Progress Indicator */}
          {step < 9 && (
            <div className="mb-6 flex items-center justify-between text-xs font-mono text-muted-foreground px-1">
              <span className="flex items-center gap-1.5 text-primary">
                <span className="inline-block w-2 h-2 rounded-full bg-primary animate-pulse" />
                FREQUENCY TEST // STEP 0{step} OF 08
              </span>
              <span>{Math.round((step / 8) * 100)}%</span>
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
                    Find Your Frequency Twin
                  </h1>
                  <p className="text-sm text-muted-foreground mt-2">
                    Discover who in Zambia shares your instincts, reflexes, and taste. Takes 60 seconds.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-white/80 block mb-1.5">
                      What should people call you?
                    </label>
                    <Input
                      placeholder="Your first name or handle"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      className="bg-white/[0.03] border-white/[0.1] text-white placeholder:text-muted-foreground/60 rounded-xl h-11"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-white/80 block mb-1.5">
                      Your Town / City
                    </label>
                    <div className="grid grid-cols-4 gap-2">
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
                    <label className="text-xs font-medium text-white/80 block mb-1.5">
                      Age Bracket
                    </label>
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
                  onClick={() => {
                    haptics.tap();
                    sounds.tap();
                    setStep(2);
                  }}
                  className="w-full h-12 rounded-2xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-all shadow-lg"
                >
                  Start Frequency Test <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </motion.div>
            )}

            {/* STEP 2: EKSAY REFLEX (1-Tap Auto Advance) */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 rounded-3xl border border-white/[0.08] bg-card/60 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div>
                  <span className="text-[11px] font-mono font-bold tracking-wider text-primary uppercase">
                    [ 02 // REFLEX ]
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                      Do you use the word?
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-primary/20 border border-primary/30 text-primary text-xs font-mono font-semibold">
                      "Eksay"
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {EKSAY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectEksay(opt.id)}
                      className="w-full text-left p-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.06] hover:border-primary/40 active:scale-[0.99] transition-all flex items-center justify-between group"
                    >
                      <span className="text-sm sm:text-base font-medium text-white/90 group-hover:text-white">
                        {opt.label}
                      </span>
                      <ArrowRight className="w-4 h-4 text-white/20 group-hover:text-primary transition-colors shrink-0 ml-2" />
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* STEP 3: FRIDAY 21:15 (1-Tap Auto Advance) */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 rounded-3xl border border-white/[0.08] bg-card/60 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div>
                  <span className="text-[11px] font-mono font-bold tracking-wider text-primary uppercase">
                    [ 03 // DILEMMA ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                    Friday 21:15
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    "Pull up right now."
                  </p>
                </div>

                <div className="space-y-2.5">
                  {[
                    { id: 'bed', label: 'In bed, phone on DND' },
                    { id: 'yango', label: 'Calling a Yango immediately' },
                    { id: 'ghost', label: 'Replying "On my way" (staying home)' },
                    { id: 'budget', label: '"Who is paying for this table?"' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('friday', opt.id, 4)}
                      className="w-full text-left p-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.06] hover:border-primary/40 active:scale-[0.99] transition-all flex items-center justify-between group"
                    >
                      <span className="text-sm sm:text-base font-medium text-white/90 group-hover:text-white">
                        {opt.label}
                      </span>
                      <ArrowRight className="w-4 h-4 text-white/20 group-hover:text-primary transition-colors shrink-0 ml-2" />
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* STEP 4: TUESDAY 14:00 (1-Tap Auto Advance) */}
            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 rounded-3xl border border-white/[0.08] bg-card/60 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div>
                  <span className="text-[11px] font-mono font-bold tracking-wider text-primary uppercase">
                    [ 04 // DILEMMA ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                    Tuesday 14:00
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    "Ba guy, toss me K500 till Friday morning."
                  </p>
                </div>

                <div className="space-y-2.5">
                  {[
                    { id: 'send', label: 'Send it right away' },
                    { id: 'tight', label: '"Things are tight" (holding K3,000)' },
                    { id: 'gift', label: 'Send K150 as a gift, no repayment' },
                    { id: 'ask', label: 'Ask what it’s for first' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('loan', opt.id, 5)}
                      className="w-full text-left p-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.06] hover:border-primary/40 active:scale-[0.99] transition-all flex items-center justify-between group"
                    >
                      <span className="text-sm sm:text-base font-medium text-white/90 group-hover:text-white">
                        {opt.label}
                      </span>
                      <ArrowRight className="w-4 h-4 text-white/20 group-hover:text-primary transition-colors shrink-0 ml-2" />
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* STEP 5: SUDDEN 2 PIN (1-Tap Auto Advance) */}
            {step === 5 && (
              <motion.div
                key="step5"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 rounded-3xl border border-white/[0.08] bg-card/60 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div>
                  <span className="text-[11px] font-mono font-bold tracking-wider text-primary uppercase">
                    [ 05 // DILEMMA ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                    Sudden 2 Pin
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    K2,000 unexpected windfall lands in your mobile money.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {[
                    { id: 'sweep', label: 'Move it straight to locked savings' },
                    { id: 'bills', label: 'Clear pending bills' },
                    { id: 'reset', label: 'Proper dinner reset' },
                    { id: 'hustle', label: 'Put it into stock or inventory' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('windfall', opt.id, 6)}
                      className="w-full text-left p-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.06] hover:border-primary/40 active:scale-[0.99] transition-all flex items-center justify-between group"
                    >
                      <span className="text-sm sm:text-base font-medium text-white/90 group-hover:text-white">
                        {opt.label}
                      </span>
                      <ArrowRight className="w-4 h-4 text-white/20 group-hover:text-primary transition-colors shrink-0 ml-2" />
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* STEP 6: SUNDAY 18:00 (1-Tap Auto Advance) */}
            {step === 6 && (
              <motion.div
                key="step6"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 rounded-3xl border border-white/[0.08] bg-card/60 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div>
                  <span className="text-[11px] font-mono font-bold tracking-wider text-primary uppercase">
                    [ 06 // DILEMMA ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                    Sunday 18:00
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Sunset energy. Tomorrow morning is real.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {[
                    { id: 'planned', label: 'Clothes ironed, week mapped out' },
                    { id: 'scroll', label: 'Scrolling TikTok on 12% battery' },
                    { id: 'quiet', label: 'Quiet family or acoustic reset' },
                    { id: 'hustle', label: 'Brainstorming late-night moves' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('sunday', opt.id, 7)}
                      className="w-full text-left p-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.06] hover:border-primary/40 active:scale-[0.99] transition-all flex items-center justify-between group"
                    >
                      <span className="text-sm sm:text-base font-medium text-white/90 group-hover:text-white">
                        {opt.label}
                      </span>
                      <ArrowRight className="w-4 h-4 text-white/20 group-hover:text-primary transition-colors shrink-0 ml-2" />
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* STEP 7: SPOTIFY SOUNDCHECK DECK */}
            {step === 7 && (
              <motion.div
                key="step7"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-white/[0.08] bg-card/60 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-mono font-bold tracking-wider text-primary uppercase">
                      [ 07 // SOUNDCHECK DECK ]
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
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 shadow-lg">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-base font-bold text-white tracking-tight">
                        {currentTrack.track}
                      </h3>
                      <p className="text-xs text-muted-foreground font-medium">
                        {currentTrack.artist}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono text-muted-foreground tracking-wide bg-white/[0.04] px-2 py-0.5 rounded-md border border-white/[0.08]">
                      {currentTrack.genre}
                    </span>
                  </div>

                  {/* Compact Official Spotify Embed */}
                  <div className="rounded-xl overflow-hidden bg-black/40 border border-white/[0.06] shadow-inner">
                    <iframe
                      src={`https://open.spotify.com/embed/track/${currentTrack.spotifyId}?utm_source=generator&theme=0`}
                      width="100%"
                      height="152"
                      frameBorder="0"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                      title={`${currentTrack.artist} - ${currentTrack.track}`}
                      className="w-full"
                    />
                  </div>

                  {/* Reaction Button Controls */}
                  <div className="grid grid-cols-3 gap-2 mt-4">
                    <button
                      type="button"
                      onClick={() => handleRate('pass')}
                      className={`py-3 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-all ${
                        ratings[currentTrack.id] === 'pass'
                          ? 'bg-white/[0.12] border-white/30 text-white'
                          : 'bg-white/[0.02] border-white/[0.06] text-muted-foreground hover:bg-white/[0.05]'
                      }`}
                    >
                      <SkipForward className="w-3.5 h-3.5" /> Skip
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRate('vibe')}
                      className={`py-3 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-all ${
                        ratings[currentTrack.id] === 'vibe'
                          ? 'bg-primary/20 border-primary text-primary shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                          : 'bg-white/[0.02] border-white/[0.06] text-muted-foreground hover:bg-white/[0.05]'
                      }`}
                    >
                      <Headphones className="w-3.5 h-3.5" /> I can vibe to this
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRate('repeat')}
                      className={`py-3 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-all ${
                        ratings[currentTrack.id] === 'repeat'
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                          : 'bg-white/[0.02] border-white/[0.06] text-muted-foreground hover:bg-white/[0.05]'
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5 text-orange-400" /> On Repeat
                    </button>
                  </div>
                </div>

                {/* Optional Custom Track Link Bar */}
                <div className="pt-2">
                  {!showCustomInput ? (
                    <button
                      type="button"
                      onClick={() => setShowCustomInput(true)}
                      className="text-xs text-muted-foreground hover:text-white flex items-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" /> Can’t find your sound? Paste a Spotify track link
                    </button>
                  ) : (
                    <div className="p-3 rounded-xl border border-white/[0.08] bg-white/[0.02] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-white/80 font-medium">Paste Spotify Track URL</span>
                        <button
                          type="button"
                          onClick={() => setShowCustomInput(false)}
                          className="text-muted-foreground hover:text-white"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <Input
                          placeholder="https://open.spotify.com/track/..."
                          value={customLink}
                          onChange={(e) => setCustomLink(e.target.value)}
                          className="bg-black/30 border-white/[0.1] text-xs h-9"
                        />
                        <Button
                          onClick={handleParseSpotifyLink}
                          size="sm"
                          className="h-9 px-3 rounded-lg text-xs"
                        >
                          Load
                        </Button>
                      </div>
                      {customTrackId && (
                        <div className="mt-2 rounded-lg overflow-hidden border border-white/[0.1]">
                          <iframe
                            src={`https://open.spotify.com/embed/track/${customTrackId}?utm_source=generator&theme=0`}
                            width="100%"
                            height="80"
                            frameBorder="0"
                            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                            loading="lazy"
                            className="w-full"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <Button
                  onClick={() => {
                    haptics.success();
                    sounds.success();
                    setStep(8);
                  }}
                  disabled={!isMinRated}
                  className={`w-full h-12 rounded-2xl font-medium transition-all shadow-lg ${
                    isMinRated
                      ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                      : 'bg-white/[0.05] text-muted-foreground cursor-not-allowed border border-white/[0.06]'
                  }`}
                >
                  {isMinRated ? (
                    <>Lock In Frequency <ArrowRight className="w-4 h-4 ml-1.5" /></>
                  ) : (
                    `Rate ${3 - ratedCount} more track${3 - ratedCount === 1 ? '' : 's'} to unlock`
                  )}
                </Button>
              </motion.div>
            )}

            {/* STEP 8: WHATSAPP DELIVERY STEP */}
            {step === 8 && (
              <motion.div
                key="step8"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-white/[0.08] bg-card/60 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div>
                  <span className="text-[11px] font-mono font-bold tracking-wider text-primary uppercase">
                    [ 08 // CONNECT ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                    Deliver Your Frequency Card
                  </h2>
                  <p className="text-sm text-muted-foreground mt-2">
                    Fin will deliver your custom 9:16 Frequency Card directly on WhatsApp with your share caption.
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
                      className="bg-white/[0.03] border-white/[0.1] text-white placeholder:text-muted-foreground/60 rounded-xl h-11"
                    />
                  </div>

                  <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={shareConsent}
                      onChange={(e) => setShareConsent(e.target.checked)}
                      className="mt-1 rounded border-white/20 bg-white/5 text-primary focus:ring-primary"
                    />
                    <span className="text-xs text-muted-foreground leading-relaxed">
                      Notify me when an 85%+ frequency match is discovered in Zambia.
                    </span>
                  </label>
                </div>

                <div className="space-y-2">
                  <Button
                    onClick={handleNotifyFin}
                    className="w-full h-12 rounded-2xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-all shadow-lg flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" /> Open WhatsApp & Get Card from Fin ›
                  </Button>
                  <p className="text-[11px] text-center text-muted-foreground">
                    Opens chat with Fin (+260 958 213 083) to deliver your card image.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      haptics.tap();
                      setStep(9);
                    }}
                    className="w-full text-center text-xs text-muted-foreground hover:text-white py-2"
                  >
                    Skip WhatsApp and view card now
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 9: FINAL REVEAL & STATUS CARD */}
            {step === 9 && (
              <motion.div
                key="step9"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6 rounded-3xl border border-white/[0.08] bg-card/70 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div className="text-center space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-mono font-semibold">
                    <AudioWaveform className="w-3.5 h-3.5" /> FREQUENCY DECODED
                  </div>
                  <p className="text-xs font-mono text-muted-foreground tracking-wider uppercase mt-2">
                    {city} • NATIONWIDE MATCH ENGINE ACTIVE
                  </p>
                </div>

                {/* The Word Hero Display */}
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6 text-center space-y-3 shadow-inner">
                  <span className="text-[11px] font-mono text-primary uppercase tracking-widest block">
                    Your Frequency Word
                  </span>
                  <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white uppercase">
                    {matchedWord.word}
                  </h1>
                  <p className="text-xs font-mono text-muted-foreground">
                    {matchedWord.phonetic} • {matchedWord.partOfSpeech}
                  </p>
                  <p className="text-sm text-white/90 leading-relaxed italic max-w-md mx-auto pt-1">
                    "{matchedWord.definition}"
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
                    {matchedWord.traits.map((t) => (
                      <span
                        key={t}
                        className="text-[10px] font-medium text-white/70 px-2 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.08]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Locked Viral Caption Box */}
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-white/80">
                      Copy Caption for WhatsApp / Instagram
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCaption}
                      className="text-xs font-mono text-primary flex items-center gap-1 hover:underline"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="p-3 rounded-xl bg-black/40 border border-white/[0.05] font-mono text-xs text-white/80 whitespace-pre-line leading-relaxed">
                    {viralCaption}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    onClick={handleDownloadCard}
                    className="h-12 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 flex items-center justify-center gap-2 shadow-lg"
                  >
                    <Download className="w-4 h-4" /> Save 9:16 Photo
                  </Button>

                  <Button
                    onClick={() => {
                      haptics.tap();
                      window.open(`https://wa.me/?text=${encodeURIComponent(viralCaption)}`, '_blank');
                    }}
                    variant="outline"
                    className="h-12 rounded-xl border-white/[0.15] bg-white/[0.03] text-white hover:bg-white/[0.08] flex items-center justify-center gap-2"
                  >
                    <Share2 className="w-4 h-4 text-emerald-400" /> Post to Status
                  </Button>
                </div>

                {/* Bridge to FinLit */}
                <div className="pt-4 border-t border-white/[0.08] space-y-3">
                  <div className="text-center">
                    <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
                      FinLit Zambia • Beyond Theory
                    </p>
                    <p className="text-sm font-semibold text-white mt-0.5">
                      Put Your Money Instincts to the Test
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      onClick={() => {
                        haptics.tap();
                        navigate('/modules');
                      }}
                      variant="outline"
                      className="h-11 rounded-xl border-white/[0.15] bg-white/[0.03] text-white hover:bg-white/[0.08] flex items-center justify-center gap-2"
                    >
                      <BookOpen className="w-4 h-4 text-primary" /> Start Lessons
                    </Button>

                    <Button
                      onClick={() => {
                        haptics.tap();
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
