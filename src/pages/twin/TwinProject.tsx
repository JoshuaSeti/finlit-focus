import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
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
  AudioWaveform,
  Flame,
  SkipForward,
  Headphones,
  ChevronLeft,
  ChevronRight,
  Info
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
  { id: 'daily', label: 'Daily with your mates in almost every sentence' },
  { id: 'ironic', label: 'Only when joking or being sarcastic with close friends' },
  { id: 'never', label: 'Never — it is not part of my vocabulary' },
  { id: 'observe', label: 'I hear it around me all the time, but I don’t say it' }
];

export function TwinProject() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const cardRef = useRef<FrequencyCardHandle | null>(null);

  // Steps: 1 (Profile), 2 (Eksay), 3 (Friday), 4 (Tuesday), 5 (2 Pin), 6 (Sunday), 7 (Soundcheck), 8 (WhatsApp), 9 (Reveal)
  const [step, setStep] = useState<number>(1);

  // User Profile
  const [nickname, setNickname] = useState('');
  const [city, setCity] = useState('Lusaka');
  const [ageBracket, setAgeBracket] = useState('22–26');

  // Dilemma Answers
  const [answers, setAnswers] = useState<Record<string, string>>({});

  // Soundcheck Deck State
  const [trackIndex, setTrackIndex] = useState(0);
  const [ratings, setRatings] = useState<Record<string, 'pass' | 'vibe' | 'repeat'>>({});
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customLink, setCustomLink] = useState('');
  const [customTrackId, setCustomTrackId] = useState<string | null>(null);

  // WhatsApp Handshake
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [allowContact, setAllowContact] = useState(true);

  // Final Word Result
  const [matchedWord, setMatchedWord] = useState<FrequencyWord>(() => determineFrequencyWord({}));
  const [copied, setCopied] = useState(false);

  // Count rated tracks
  const ratedCount = Object.keys(ratings).length;
  const isMinRated = ratedCount >= 3;

  // On reaching Step 9, fire celebratory vibration & victory sound
  useEffect(() => {
    if (step === 9) {
      haptics.longScoreReveal();
      sounds.victory();
    }
  }, [step]);

  // Handle single-tap selection and auto-advance
  const handleSelectEksay = (optId: string) => {
    haptics.tap();
    sounds.tap();
    setAnswers((prev) => ({ ...prev, eksay: optId }));
    setStep(3);
  };

  const handleSelectScenario = (key: string, val: string, nextStep: number) => {
    haptics.tap();
    sounds.tap();
    const updated = { ...answers, [key]: val };
    setAnswers(updated);

    if (nextStep === 7) {
      const finalWord = determineFrequencyWord(updated);
      setMatchedWord(finalWord);
    }
    setStep(nextStep);
  };

  // Soundcheck Reaction handler with auto-advance to next track
  const handleRate = (action: 'pass' | 'vibe' | 'repeat') => {
    if (action === 'pass') {
      haptics.tap();
      sounds.tap();
    } else {
      haptics.success();
      sounds.confirm();
    }

    const currentTrack = SOUNDCHECK_DECK[trackIndex];
    setRatings((prev) => ({ ...prev, [currentTrack.id]: action }));

    // Move to next track in deck if available
    if (trackIndex < SOUNDCHECK_DECK.length - 1) {
      setTrackIndex((prev) => prev + 1);
    }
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
    setRatings((prev) => ({ ...prev, [`custom_${customTrackId}`]: rating }));
    setShowCustomInput(false);
    toast({
      title: 'Added to Your Frequency',
      description: 'Your custom sound has been locked into your rating count.'
    });
  };

  // Locked Rhyme Caption
  const viralCaption = `${matchedWord.word}.\nQuiet pace, different space.\nTake this real quick: https://finlit-zm.org/twin?ref=${encodeURIComponent((nickname || 'twin').toLowerCase())}`;

  const handleCopyCaption = () => {
    haptics.tap();
    navigator.clipboard.writeText(viralCaption);
    setCopied(true);
    toast({
      title: 'Caption Copied',
      description: 'Paste it directly into your WhatsApp Status or IG Story.'
    });
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadCard = () => {
    haptics.success();
    if (cardRef.current) {
      cardRef.current.downloadImage(`finlit-frequency-${matchedWord.word.toLowerCase()}.png`);
    }
  };

  const handleNotifyFin = () => {
    haptics.tap();
    const cleanPhone = whatsappPhone.replace(/\D/g, '');
    const prefilledText = encodeURIComponent(
      `Hi Fin! 👋 I just finished my Frequency Test for the Zambia Twin Project.\n\nMy name is ${nickname || 'a Zambian learner'} (${city}, ${ageBracket}).\nMy Frequency Word is: ${matchedWord.word.toUpperCase()} (${matchedWord.phonetic}).\nPlease send my 9:16 Frequency Card so I can post it!`
    );

    // Fin's verified WhatsApp business number (+260 958 213 083)
    window.open(`https://wa.me/260958213083?text=${prefilledText}`, '_blank');
    setStep(9);
  };

  const currentTrack = SOUNDCHECK_DECK[trackIndex];

  return (
    <Layout>
      {/* Deep Obsidian Background with Active Playstation Wave Ribbons */}
      <div className="relative min-h-[92vh] overflow-hidden bg-[#07090D] px-4 py-8 sm:py-12">
        {/* Active Ambient Glow Halos */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <motion.div
            animate={{
              x: [-40, 30, -40],
              y: [-20, 40, -20],
              scale: [1, 1.15, 1],
            }}
            transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -left-36 -top-36 h-[460px] w-[460px] rounded-full bg-emerald-500/15 blur-[120px]"
          />
          <motion.div
            animate={{
              x: [30, -40, 30],
              y: [20, -30, 20],
              scale: [1.1, 0.95, 1.1],
            }}
            transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -right-36 top-1/4 h-[460px] w-[460px] rounded-full bg-indigo-500/15 blur-[130px]"
          />
          <motion.div
            animate={{
              x: [-30, 40, -30],
              y: [30, -20, 30],
              scale: [0.95, 1.1, 0.95],
            }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute left-1/4 -bottom-36 h-[440px] w-[440px] rounded-full bg-teal-500/15 blur-[120px]"
          />

          {/* Flowing PlayStation Wave Ribbons */}
          <svg
            className="absolute inset-0 h-full w-full opacity-40"
            viewBox="0 0 1440 900"
            preserveAspectRatio="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="ps-emerald" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0" />
                <stop offset="50%" stopColor="#10B981" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#14B8A6" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="ps-indigo" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#6366F1" stopOpacity="0" />
                <stop offset="50%" stopColor="#818CF8" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="ps-teal" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#06B6D4" stopOpacity="0" />
                <stop offset="50%" stopColor="#14B8A6" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
              </linearGradient>
            </defs>

            <motion.path
              fill="none"
              stroke="url(#ps-emerald)"
              strokeWidth="3.5"
              animate={{
                d: [
                  "M-200 350 C 200 180, 600 520, 1000 280 C 1200 180, 1500 420, 1800 300",
                  "M-200 290 C 300 460, 700 240, 1100 440 C 1300 340, 1500 260, 1800 370",
                  "M-200 350 C 200 180, 600 520, 1000 280 C 1200 180, 1500 420, 1800 300"
                ]
              }}
              transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            />

            <motion.path
              fill="none"
              stroke="url(#ps-indigo)"
              strokeWidth="2.5"
              animate={{
                d: [
                  "M-200 460 C 250 600, 650 300, 1050 500 C 1350 580, 1550 360, 1800 430",
                  "M-200 390 C 200 300, 600 540, 950 320 C 1250 440, 1600 520, 1800 360",
                  "M-200 460 C 250 600, 650 300, 1050 500 C 1350 580, 1550 360, 1800 430"
                ]
              }}
              transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
            />

            <motion.path
              fill="none"
              stroke="url(#ps-teal)"
              strokeWidth="3"
              animate={{
                d: [
                  "M-200 390 C 350 260, 750 500, 1150 340 C 1400 280, 1650 460, 1800 360",
                  "M-200 470 C 280 540, 700 280, 1080 480 C 1380 540, 1580 320, 1800 450",
                  "M-200 390 C 350 260, 750 500, 1150 340 C 1400 280, 1650 460, 1800 360"
                ]
              }}
              transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
            />
          </svg>
        </div>

        <div className="relative mx-auto max-w-lg">
          <AnimatePresence mode="wait">

            {/* STEP 1: NICKNAME & REGION */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono font-medium mb-3">
                    <AudioWaveform className="w-3.5 h-3.5" /> THE ZAMBIA FREQUENCY PROJECT
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                    Find Who Thinks Like You.
                  </h1>
                  <p className="text-sm text-zinc-300 mt-1.5">
                    Answer 5 real Zambian situations and 3 song vibes to decode your frequency word.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 font-semibold">
                      Your First Name or Handle
                    </label>
                    <Input
                      placeholder="e.g. Mwape, Kuda, Chileshe"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      className="bg-black/50 border-white/20 text-white placeholder:text-zinc-500 h-12 rounded-xl focus:border-emerald-400 text-base"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 font-semibold">
                      Town / City
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {CITIES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            haptics.tap();
                            setCity(c);
                          }}
                          className={`py-2 px-2 text-xs font-medium rounded-xl border transition-all ${
                            city === c
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 font-semibold shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                              : 'bg-white/[0.05] border-white/10 text-zinc-200 hover:text-white hover:bg-white/[0.09]'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 font-semibold">
                      Age Bracket
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {AGES.map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => {
                            haptics.tap();
                            setAgeBracket(a);
                          }}
                          className={`py-2 px-2 text-xs font-medium rounded-xl border transition-all ${
                            ageBracket === a
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 font-semibold shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                              : 'bg-white/[0.05] border-white/10 text-zinc-200 hover:text-white hover:bg-white/[0.09]'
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
                  disabled={!nickname.trim()}
                  className="w-full h-12 rounded-2xl bg-emerald-500 text-black font-semibold hover:bg-emerald-400 transition-all shadow-lg flex items-center justify-center gap-1.5 disabled:opacity-40"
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
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold tracking-wider text-emerald-400 uppercase">
                    [ 01 // SLANG & SPEECH ]
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs font-mono text-zinc-400 hover:text-white flex items-center gap-1 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back
                  </button>
                </div>

                <div>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    Do you use the word "Eksay"?
                  </h2>
                  <p className="text-sm text-zinc-300 mt-1.5">
                    How naturally does this word come up in your daily conversation?
                  </p>
                </div>

                <div className="space-y-2.5">
                  {EKSAY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectEksay(opt.id)}
                      className="w-full text-left p-4 rounded-2xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] hover:border-emerald-400/50 active:scale-[0.99] transition-all flex items-center justify-between group"
                    >
                      <span className="text-sm sm:text-base font-medium text-white/95 group-hover:text-white">
                        {opt.label}
                      </span>
                      <ArrowRight className="w-4 h-4 text-white/20 group-hover:text-emerald-400 transition-colors shrink-0 ml-2" />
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
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold tracking-wider text-emerald-400 uppercase">
                    [ 02 // DILEMMA ]
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="text-xs font-mono text-zinc-400 hover:text-white flex items-center gap-1 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back
                  </button>
                </div>

                <div>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    Friday 21:15 "Pull Up" Text
                  </h2>
                  <p className="text-sm text-zinc-300 mt-1.5 leading-relaxed">
                    You just got into comfortable clothes at home. Your friends text: <span className="text-white font-semibold">"Pull up right now, we're at the spot."</span> What is your move?
                  </p>
                </div>

                <div className="space-y-2.5">
                  {[
                    { id: 'bed', label: 'Already in bed with my phone on Do Not Disturb' },
                    { id: 'yango', label: 'Calling a Yango immediately — I don’t miss outside' },
                    { id: 'ghost', label: 'Replying "On my way" while putting on pyjamas (staying home)' },
                    { id: 'budget', label: 'Replying: "Who is sponsoring this table before I move?"' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('friday', opt.id, 4)}
                      className="w-full text-left p-4 rounded-2xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] hover:border-emerald-400/50 active:scale-[0.99] transition-all flex items-center justify-between group"
                    >
                      <span className="text-sm sm:text-base font-medium text-white/95 group-hover:text-white">
                        {opt.label}
                      </span>
                      <ArrowRight className="w-4 h-4 text-white/20 group-hover:text-emerald-400 transition-colors shrink-0 ml-2" />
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
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold tracking-wider text-emerald-400 uppercase">
                    [ 03 // DILEMMA ]
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="text-xs font-mono text-zinc-400 hover:text-white flex items-center gap-1 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back
                  </button>
                </div>

                <div>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    Tuesday 14:00 Loan Request
                  </h2>
                  <p className="text-sm text-zinc-300 mt-1.5 leading-relaxed">
                    A close friend texts you: <span className="text-white font-semibold">"My guy, please toss me K500 till Friday morning sharp."</span> How do you handle it?
                  </p>
                </div>

                <div className="space-y-2.5">
                  {[
                    { id: 'send', label: 'Send the K500 right away, no questions asked' },
                    { id: 'tight', label: 'Say "Things are tight on my side too" (even with money)' },
                    { id: 'gift', label: 'Send K150 as a gift and tell them not to worry about repaying' },
                    { id: 'ask', label: 'Ask what it is for before making any decision' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('loan', opt.id, 5)}
                      className="w-full text-left p-4 rounded-2xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] hover:border-emerald-400/50 active:scale-[0.99] transition-all flex items-center justify-between group"
                    >
                      <span className="text-sm sm:text-base font-medium text-white/95 group-hover:text-white">
                        {opt.label}
                      </span>
                      <ArrowRight className="w-4 h-4 text-white/20 group-hover:text-emerald-400 transition-colors shrink-0 ml-2" />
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
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold tracking-wider text-emerald-400 uppercase">
                    [ 04 // DILEMMA ]
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="text-xs font-mono text-zinc-400 hover:text-white flex items-center gap-1 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back
                  </button>
                </div>

                <div>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    Sudden 2 Pin (K2,000) Reflex
                  </h2>
                  <p className="text-sm text-zinc-300 mt-1.5 leading-relaxed">
                    An unexpected K2,000 allowance or side-deal payment lands in your mobile money right now. What is your immediate reflex?
                  </p>
                </div>

                <div className="space-y-2.5">
                  {[
                    { id: 'vault', label: 'Move it straight into locked savings before anyone asks' },
                    { id: 'bills', label: 'Clear pending bills and buy home essentials' },
                    { id: 'treat', label: 'Treat yourself to a proper sit-down dinner reset' },
                    { id: 'invest', label: 'Reinvest it straight into stock or side-hustle inventory' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('windfall', opt.id, 6)}
                      className="w-full text-left p-4 rounded-2xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] hover:border-emerald-400/50 active:scale-[0.99] transition-all flex items-center justify-between group"
                    >
                      <span className="text-sm sm:text-base font-medium text-white/95 group-hover:text-white">
                        {opt.label}
                      </span>
                      <ArrowRight className="w-4 h-4 text-white/20 group-hover:text-emerald-400 transition-colors shrink-0 ml-2" />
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
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold tracking-wider text-emerald-400 uppercase">
                    [ 05 // DILEMMA ]
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep(5)}
                    className="text-xs font-mono text-zinc-400 hover:text-white flex items-center gap-1 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back
                  </button>
                </div>

                <div>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    Sunday 18:00 Energy
                  </h2>
                  <p className="text-sm text-zinc-300 mt-1.5 leading-relaxed">
                    The weekend is winding down and Monday morning is around the corner. What are you doing?
                  </p>
                </div>

                <div className="space-y-2.5">
                  {[
                    { id: 'ready', label: 'Clothes ironed, week mapped out and ready to go' },
                    { id: 'scroll', label: 'Scrolling TikTok on 12% battery ignoring reality' },
                    { id: 'quiet', label: 'Quiet evening with family, church, or acoustic music' },
                    { id: 'brainstorm', label: 'Late-night brainstorming new business moves and ideas' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('sunday', opt.id, 7)}
                      className="w-full text-left p-4 rounded-2xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] hover:border-emerald-400/50 active:scale-[0.99] transition-all flex items-center justify-between group"
                    >
                      <span className="text-sm sm:text-base font-medium text-white/95 group-hover:text-white">
                        {opt.label}
                      </span>
                      <ArrowRight className="w-4 h-4 text-white/20 group-hover:text-emerald-400 transition-colors shrink-0 ml-2" />
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* STEP 7: SOUNDCHECK DECK (RATE AT LEAST 3) */}
            {step === 7 && (
              <motion.div
                key="step7"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-emerald-500/25 bg-black/60 backdrop-blur-2xl p-6 sm:p-8 shadow-[0_0_24px_rgba(16,185,129,0.08)]"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-mono font-bold tracking-wider text-emerald-400 uppercase">
                      [ 06 // SOUNDCHECK DECK ]
                    </span>
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                      Sonic Frequency
                    </h2>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono text-zinc-300">
                      {ratedCount}/3 required
                    </span>
                    <div className="text-[10px] font-mono text-emerald-400 mt-0.5">
                      Track {trackIndex + 1} of {SOUNDCHECK_DECK.length}
                    </div>
                  </div>
                </div>

                {/* Spotify Embed Focus Card */}
                <div className="rounded-2xl border border-white/[0.12] bg-white/[0.03] p-4 shadow-lg">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-base font-bold text-white tracking-tight">
                        {currentTrack.track}
                      </h3>
                      <p className="text-xs text-zinc-300 font-medium">
                        {currentTrack.artist}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono text-zinc-300 tracking-wide bg-white/[0.06] px-2 py-0.5 rounded-md border border-white/[0.1]">
                      {currentTrack.genre}
                    </span>
                  </div>

                  {/* Compact Official Spotify Embed */}
                  <div className="rounded-xl overflow-hidden bg-black/40 border border-white/[0.08] shadow-inner">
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

                  {/* Explicit Playback Notice */}
                  <div className="mt-2.5 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center gap-2">
                    <Info className="w-4 h-4 text-zinc-400 shrink-0" />
                    <p className="text-[11px] text-zinc-300 leading-snug">
                      Explicit songs (songs with insults) won’t be able to play, but you can still rate them.
                    </p>
                  </div>

                  {/* Reaction Button Controls */}
                  <div className="grid grid-cols-3 gap-2 mt-4">
                    <button
                      type="button"
                      onClick={() => handleRate('pass')}
                      className={`py-3 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-all ${
                        ratings[currentTrack.id] === 'pass'
                          ? 'bg-white/[0.15] border-white/40 text-white'
                          : 'bg-white/[0.02] border-white/[0.08] text-zinc-400 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <SkipForward className="w-3.5 h-3.5" /> Skip
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRate('vibe')}
                      className={`py-3 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-all ${
                        ratings[currentTrack.id] === 'vibe'
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                          : 'bg-white/[0.02] border-white/[0.08] text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <Headphones className="w-3.5 h-3.5" /> I can vibe to this
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRate('repeat')}
                      className={`py-3 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-all ${
                        ratings[currentTrack.id] === 'repeat'
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                          : 'bg-white/[0.02] border-white/[0.08] text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5 text-orange-400" /> On Repeat
                    </button>
                  </div>

                  {/* Previous / Next Deck Navigation */}
                  <div className="flex items-center justify-between pt-3 mt-3 border-t border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => {
                        haptics.tap();
                        setTrackIndex((prev) => Math.max(0, prev - 1));
                      }}
                      disabled={trackIndex === 0}
                      className="text-xs font-mono text-zinc-400 hover:text-white disabled:opacity-30 disabled:pointer-events-none flex items-center gap-1"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" /> Prev Track
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        haptics.tap();
                        setTrackIndex((prev) => Math.min(SOUNDCHECK_DECK.length - 1, prev + 1));
                      }}
                      disabled={trackIndex === SOUNDCHECK_DECK.length - 1}
                      className="text-xs font-mono text-zinc-400 hover:text-white disabled:opacity-30 disabled:pointer-events-none flex items-center gap-1"
                    >
                      Next Track <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Optional Custom Track Link Bar */}
                <div className="pt-2">
                  {!showCustomInput ? (
                    <button
                      type="button"
                      onClick={() => setShowCustomInput(true)}
                      className="text-xs text-zinc-400 hover:text-white flex items-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" /> Can’t find your sound? Paste a Spotify track link
                    </button>
                  ) : (
                    <div className="p-3.5 rounded-xl border border-white/[0.1] bg-white/[0.03] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-white/90 font-medium">Paste Spotify Track URL</span>
                        <button
                          type="button"
                          onClick={() => setShowCustomInput(false)}
                          className="text-zinc-400 hover:text-white"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <Input
                          placeholder="https://open.spotify.com/track/..."
                          value={customLink}
                          onChange={(e) => setCustomLink(e.target.value)}
                          className="bg-black/40 border-white/[0.12] text-xs h-9 text-white"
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
                        <div className="mt-2 space-y-2">
                          <div className="rounded-lg overflow-hidden border border-white/[0.1]">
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
                          <div className="grid grid-cols-2 gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleAddCustomTrackRating('vibe')}
                              className="h-8 text-xs border-white/20 text-white"
                            >
                              <Headphones className="w-3 h-3 mr-1" /> Add as "Vibe"
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleAddCustomTrackRating('repeat')}
                              className="h-8 text-xs bg-emerald-500 text-black hover:bg-emerald-400"
                            >
                              <Flame className="w-3 h-3 mr-1" /> Add as "Repeat"
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <Button
                  onClick={() => {
                    haptics.success();
                    sounds.confirm();
                    setStep(8);
                  }}
                  disabled={!isMinRated}
                  className={`w-full h-12 rounded-2xl font-medium transition-all shadow-lg ${
                    isMinRated
                      ? 'bg-emerald-500 text-black font-semibold hover:bg-emerald-400'
                      : 'bg-white/[0.05] text-zinc-400 cursor-not-allowed border border-white/[0.08]'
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
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div>
                  <span className="text-[11px] font-mono font-bold tracking-wider text-emerald-400 uppercase">
                    [ 07 // DELIVERY & VERIFICATION ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                    Receive Your Frequency Card
                  </h2>
                  <p className="text-sm text-zinc-300 mt-1.5 leading-relaxed">
                    Fin generates your 9:16 high-resolution status card and delivers it directly to your WhatsApp.
                  </p>
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 font-semibold">
                    WhatsApp Phone Number
                  </label>
                  <Input
                    placeholder="e.g. 097... or 096... or 095..."
                    value={whatsappPhone}
                    onChange={(e) => setWhatsappPhone(e.target.value)}
                    className="bg-black/50 border-white/20 text-white placeholder:text-zinc-500 h-12 rounded-xl text-base focus:border-emerald-400"
                  />
                  <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={allowContact}
                      onChange={(e) => setAllowContact(e.target.checked)}
                      className="mt-0.5 rounded border-white/20 bg-white/5 text-emerald-500 focus:ring-emerald-500"
                    />
                    <span className="text-xs text-zinc-300 leading-relaxed">
                      Allow Fin to notify me via WhatsApp if someone with an <span className="text-white font-medium">85%+ mindset & music match</span> is discovered.
                    </span>
                  </label>
                </div>

                <div className="space-y-2 pt-2">
                  <Button
                    onClick={handleNotifyFin}
                    disabled={!whatsappPhone.trim()}
                    className="w-full h-12 rounded-2xl bg-[#25D366] text-black font-semibold hover:bg-[#22bf5b] transition-all shadow-lg flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4 fill-black" /> Open WhatsApp & Get Card from Fin ›
                  </Button>

                  <p className="text-[11px] text-center text-zinc-400">
                    Opens a chat with Fin (+260 958 213 083) to lock in your card.
                  </p>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        haptics.tap();
                        setStep(9);
                      }}
                      className="text-xs text-zinc-400 hover:text-white underline underline-offset-4"
                    >
                      Skip WhatsApp & view my frequency now →
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* STEP 9: FINAL FREQUENCY REVEAL & STATUS CARD */}
            {step === 9 && (
              <motion.div
                key="step9"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/95 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                {/* Header Badge */}
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono font-medium">
                    <AudioWaveform className="w-3.5 h-3.5" /> FREQUENCY DECODED
                  </div>
                  <span className="text-xs font-mono text-zinc-400">
                    {city} • {ageBracket}
                  </span>
                </div>

                {/* Hero Frequency Word */}
                <div className="text-center py-4 space-y-2 border-y border-white/[0.08]">
                  <p className="text-xs font-mono tracking-widest text-emerald-400 uppercase">
                    Your Frequency Word
                  </p>
                  <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white uppercase">
                    {matchedWord.word}
                  </h1>
                  <p className="text-xs font-mono text-zinc-400">
                    {matchedWord.phonetic} • {matchedWord.partOfSpeech}
                  </p>
                  <p className="text-sm text-zinc-200 max-w-sm mx-auto leading-relaxed pt-1">
                    "{matchedWord.definition}"
                  </p>
                </div>

                {/* Mindset Traits */}
                <div className="space-y-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-semibold">
                    Core Resonance Traits
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {matchedWord.traits.map((trait) => (
                      <span
                        key={trait}
                        className="px-3 py-1 rounded-full bg-white/[0.05] border border-white/[0.1] text-xs text-white/90"
                      >
                        {trait}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Rhyme Viral Caption Box */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-semibold">
                      Your Status Caption
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCaption}
                      className="text-xs text-emerald-400 hover:text-emerald-300 font-mono flex items-center gap-1"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>

                  <div className="p-3 rounded-xl bg-black/50 border border-white/[0.08] font-mono text-xs text-white/90 whitespace-pre-line leading-relaxed">
                    {viralCaption}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    onClick={handleDownloadCard}
                    className="h-12 rounded-xl bg-emerald-500 text-black font-semibold hover:bg-emerald-400 flex items-center justify-center gap-2 shadow-lg"
                  >
                    <Download className="w-4 h-4" /> Save 9:16 Photo
                  </Button>

                  <Button
                    onClick={() => {
                      haptics.tap();
                      window.open(`https://wa.me/?text=${encodeURIComponent(viralCaption)}`, '_blank');
                    }}
                    variant="outline"
                    className="h-12 rounded-xl border-white/20 bg-white/[0.04] text-white hover:bg-white/[0.08] flex items-center justify-center gap-2 font-medium"
                  >
                    <Share2 className="w-4 h-4 text-emerald-400" /> Post to Status
                  </Button>
                </div>

                {/* Bridge to FinLit */}
                <div className="pt-4 border-t border-white/[0.08] space-y-3">
                  <div className="text-center">
                    <span className="text-[10px] font-mono tracking-widest text-emerald-400 uppercase">
                      Next Step
                    </span>
                    <p className="text-xs text-zinc-300 mt-0.5">
                      Put Your Money Instincts to the Test
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      onClick={() => navigate('/modules')}
                      variant="outline"
                      className="h-11 rounded-xl border-white/15 bg-white/[0.03] text-xs text-white hover:bg-white/[0.07] flex items-center justify-center gap-1.5 font-medium"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-emerald-400" /> Start Free Lessons
                    </Button>

                    <Button
                      onClick={() => navigate('/skills')}
                      className="h-11 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs text-white font-medium flex items-center justify-center gap-1.5 border border-white/15"
                    >
                      Practical Skills Lab ›
                    </Button>
                  </div>
                </div>

                {/* Offscreen 1080x1920 Canvas Renderer with Curved QR Code */}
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

export default TwinProject;
