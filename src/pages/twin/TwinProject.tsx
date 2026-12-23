import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { 
  ShieldCheck,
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
  { id: 'daily', label: 'Daily with your mates in almost every sentence' },
  { id: 'ironic', label: 'Only when joking or being sarcastic with close friends' },
  { id: 'never', label: 'Never — it is not part of my vocabulary' },
  { id: 'observe', label: 'I hear it around me all the time, but I don’t say it' }
];

export function TwinProject() {
  const navigate = useNavigate();
  const { toast } = useToast();
    const [searchParams] = useSearchParams();
  const rawRef = searchParams.get('ref') || '';
  const isReady = searchParams.get('ready') === '1';
  const [bypassInvite, setBypassInvite] = useState(false);

  // Extract clean inviter display name (e.g. "mwape-7k2" -> "Mwape")
  const inviterRaw = rawRef.split('-')[0] || '';
  const inviterName = inviterRaw ? inviterRaw.charAt(0).toUpperCase() + inviterRaw.slice(1) : '';
  const hasInvite = Boolean(rawRef && !isReady && !bypassInvite);

  // Auto-generate a random 3-char suffix so multiple people with the same name never collide (e.g. mwape-8x4)
  const [uniqueSuffix] = useState(() => Math.random().toString(36).substring(2, 5));

  const cardRef = useRef<FrequencyCardHandle | null>(null);

  // Steps: 1 (Profile), 2 (Eksay), 3 (Friday), 4 (Tuesday), 5 (2 Pin), 6 (Sunday), 7 (Soundcheck), 8 (WhatsApp), 9 (Reveal)
  const [step, setStep] = useState<number>(1);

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

  // WhatsApp Handshake
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [allowContact, setAllowContact] = useState(true);

  // Locked Result Word
  const [matchedWord, setMatchedWord] = useState<FrequencyWord>(() => determineFrequencyWord({}));
  const [copied, setCopied] = useState(false);

  const ratedCount = Object.keys(ratings).length;
  const isMinRated = ratedCount >= 3;

  // Sound & Haptic on Final Reveal Step
  useEffect(() => {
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

    if (nextStep === 7) {
      const finalWord = determineFrequencyWord(updated);
      setMatchedWord(finalWord);
    }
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

  // Notify Fin on WhatsApp to claim official vibe card with pre-uploaded image
  const handleNotifyFin = async () => {
    haptics.success();
    sounds.confirm();

    const nick = nickname.trim() || 'Fellow Learner';
    let cardUrl = '';

    if (cardRef.current) {
      try {
        const dataUrl = cardRef.current.getDataUrl();
        if (dataUrl) {
          const res = await fetch(dataUrl);
          const blob = await res.blob();
          const cleanNick = nick.replace(/[^a-zA-Z0-9]/g, '') || 'VibeLearner';
           // Share caption template with unique auto-assigned reference
  const baseNick = nickname.toLowerCase().replace(/[^a-z0-9]/g, '') || 'friend';
  const cleanRef = `${baseNick}-${uniqueSuffix}`;

  const shareCaption = `Did you know that today is national twins day? 🇿🇲
My vibe word is "${matchedWord.word}".
See if our vibes match: https://finlit-zm.org/twin?ref=${cleanRef}`;

          const filePath = `frequency-cards/${Date.now()}-${cleanNick}.png`;
          const { data } = await supabase.storage.from('certificates').upload(filePath, blob, {
            contentType: 'image/png',
            upsert: true,
          });
          if (data?.path) {
            const { data: pub } = supabase.storage.from('certificates').getPublicUrl(data.path);
            cardUrl = pub?.publicUrl || '';
          }
        }
      } catch (err) {
        console.warn('Card upload fallback to direct link:', err);
      }
    }

    const text = encodeURIComponent(
      `Yo Fin! I just completed the Zambia Vibe Match as "${nick}". My Vibe Word is "${matchedWord.word}".${cardUrl ? ` [Card: ${cardUrl}]` : ''} Please send my official 9:16 card and vibe twin status!`
    );

    window.open(`https://wa.me/260958213083?text=${text}`, '_blank');
    setStep(9);
  };

  // Share caption template for WhatsApp Status & Stories
 const baseNick = nickname.toLowerCase().replace(/[^a-z0-9]/g, '') || 'friend';
const cleanRef = `${baseNick}-${uniqueSuffix}`;

  const shareCaption = `Did you know that today is national twins day? 🇿🇲
My vibe word is "${matchedWord.word}".
See if our vibes match: https://finlit-zm.org/twin?ref=${cleanRef}`;

  const handleCopyCaption = () => {
    haptics.tap();
    sounds.confirm();
    navigator.clipboard.writeText(shareCaption);
    setCopied(true);
    toast({
      title: 'Caption Copied',
      description: 'Ready to paste into your WhatsApp status or Instagram story.'
    });
    setTimeout(() => setCopied(false), 2000);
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
              title: 'National Twins Day • Vibe Match',
              text: shareCaption,
              files: [file],
            });
            return;
          }
        }
      } catch (e) {
        // User cancelled share or browser fallback
      }
    }

    // 2. Fallback for desktop / browsers that don't support file sharing
    const url = `https://wa.me/?text=${encodeURIComponent(shareCaption)}`;
    window.open(url, '_blank');
  };


  return (
    <Layout>
      <div className="relative min-h-[92vh] flex items-center justify-center p-4 sm:p-6 overflow-hidden bg-[#07090D]">

        {/* Ambient PlayStation Flowing Waves (3 Layered SVG Sine Ribbons) */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-40">
          <svg className="w-full h-full preserve-3d" viewBox="0 0 1440 900" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="waveEmerald" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.8" />
                <stop offset="50%" stopColor="#059669" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#047857" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="waveTeal" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.6" />
                <stop offset="50%" stopColor="#0D9488" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#115E59" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="waveIndigo" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Wave 1 - Flowing Emerald */}
            <motion.path
              stroke="url(#waveEmerald)"
              strokeWidth="2.5"
              fill="none"
              initial={{ d: "M-100 450 C 300 250, 700 650, 1100 350 C 1300 200, 1500 500, 1600 450" }}
              animate={{
                d: [
                  "M-100 450 C 300 250, 700 650, 1100 350 C 1300 200, 1500 500, 1600 450",
                  "M-100 420 C 350 320, 650 580, 1150 400 C 1350 260, 1480 440, 1600 420",
                  "M-100 480 C 280 200, 720 620, 1080 320 C 1280 180, 1520 520, 1600 480",
                  "M-100 450 C 300 250, 700 650, 1100 350 C 1300 200, 1500 500, 1600 450"
                ]
              }}
              transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
            />

            {/* Wave 2 - Flowing Teal */}
            <motion.path
              stroke="url(#waveTeal)"
              strokeWidth="1.8"
              fill="none"
              initial={{ d: "M-100 520 C 250 620, 750 280, 1150 580 C 1320 700, 1480 320, 1600 520" }}
              animate={{
                d: [
                  "M-100 520 C 250 620, 750 280, 1150 580 C 1320 700, 1480 320, 1600 520",
                  "M-100 490 C 300 550, 700 340, 1200 520 C 1360 620, 1450 380, 1600 490",
                  "M-100 550 C 220 660, 780 240, 1120 620 C 1290 740, 1500 280, 1600 550",
                  "M-100 520 C 250 620, 750 280, 1150 580 C 1320 700, 1480 320, 1600 520"
                ]
              }}
              transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
            />

            {/* Wave 3 - Flowing Deep Blue Accent */}
            <motion.path
              stroke="url(#waveIndigo)"
              strokeWidth="1.2"
              fill="none"
              initial={{ d: "M-100 380 C 400 500, 800 200, 1200 480 C 1380 580, 1500 350, 1600 380" }}
              animate={{
                d: [
                  "M-100 380 C 400 500, 800 200, 1200 480 C 1380 580, 1500 350, 1600 380",
                  "M-100 410 C 360 450, 840 250, 1160 440 C 1340 520, 1520 400, 1600 410",
                  "M-100 350 C 420 540, 760 160, 1240 510 C 1410 620, 1480 310, 1600 350",
                  "M-100 380 C 400 500, 800 200, 1200 480 C 1380 580, 1500 350, 1600 380"
                ]
              }}
              transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
            />
          </svg>
        </div>

                  {/* Main Chassis Card */}
        <div className="relative z-10 w-full max-w-xl">

          {/* SAFE WHITE INVITATION LANDING CARD */}
          {hasInvite ? (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-md mx-auto rounded-3xl border border-zinc-200/80 bg-white p-6 sm:p-8 shadow-2xl text-left space-y-6 text-zinc-900"
            >
              {/* Trust Badge */}
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
                  Verified FinLit Activity
                </span>
              </div>

              {/* Friendly, Clear Headline */}
              <div className="space-y-2">
                <h1 className="text-2xl font-bold tracking-tight text-zinc-900 leading-snug">
                  {inviterName || 'A friend'} invited you to match vibes.
                </h1>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  To get your test link, you'll send a quick message to Fin, our verified AI mentor on WhatsApp.
                </p>
              </div>

              {/* Transparent Safety Notice */}
              <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200/70 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800">
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  <span>How it works:</span>
                </div>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Tap below to open WhatsApp. <strong>Tap "Send" exactly as it is</strong> so Fin can connect your results and message you when your twin matches your vibe.
                </p>
              </div>

              {/* Action Button */}
              <div className="space-y-3 pt-1">
                <Button
                  onClick={() => {
                    haptics.tap();
                    sounds.confirm();
                    const prefilled = encodeURIComponent(
                      `Hi Fin! I saw ${inviterName || 'my friend'}'s vibe card. Send me the link ASAP! 🇿🇲`
                    );
                    window.open(`https://wa.me/260958213083?text=${prefilled}`, '_blank');
                  }}
                  className="w-full h-12 rounded-2xl bg-emerald-600 text-white font-semibold hover:bg-emerald-500 shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 text-sm transition-all"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Message Fin on WhatsApp to Start ›</span>
                </Button>

                <button
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setBypassInvite(true);
                  }}
                  className="w-full text-center text-xs text-zinc-400 hover:text-zinc-600 transition-colors py-1"
                >
                  Or take the test directly on this phone →
                </button>
              </div>
            </motion.div>
          ) : (
           
          <AnimatePresence mode="wait">

            {/* STEP 1: WELCOME & PROFILE */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/95 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl font-sans"
              >
                <div className="space-y-3">
                  {/* Apple-Style Title Pill */}
                  <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/[0.06] border border-white/[0.12] backdrop-blur-xl text-[11px] font-medium text-zinc-300 shadow-sm">
                    <span>Who's Your Twin?</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                    Let's Find Your Twin🤞🏽
                  </h1>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    Six fast Zambian scenarios and a music soundboard. Discover who in Zambia actually matches your vibe.
                  </p>
                </div>

                <div className="space-y-5 pt-1">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-300 tracking-wider uppercase block">
                      What should we call you?
                    </label>
                    <Input
                      placeholder="e.g. Mwape, Chanda, Joseph"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      className="bg-black/50 border-white/15 text-white placeholder:text-zinc-500 h-11 rounded-xl text-sm focus:border-emerald-400"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-300 tracking-wider uppercase block">
                      Town / City   *Don't stress if your town isnt here 😂*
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
                          className={`py-2 px-1 text-xs font-medium rounded-xl border transition-all text-center ${
                            city === c
                              ? 'bg-white/[0.15] border-white/30 text-white font-medium shadow-sm'
                              : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-white hover:bg-white/[0.06]'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-300 tracking-wider uppercase block">
                      Age Bracket
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {AGES.map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => {
                            haptics.tap();
                            setAgeBracket(a);
                          }}
                          className={`py-2 px-1 text-xs font-medium rounded-xl border transition-all text-center ${
                            ageBracket === a
                              ? 'bg-white/[0.15] border-white/30 text-white font-medium shadow-sm'
                              : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-white hover:bg-white/[0.06]'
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
                    sounds.confirm();
                    setStep(2);
                  }}
                  className="w-full h-12 rounded-2xl bg-emerald-500 text-black font-semibold hover:bg-emerald-400 transition-all shadow-[0_0_20px_rgba(16,185,129,0.25)] flex items-center justify-center gap-2"
                >
                  <span>Begin Vibe Check</span>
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
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div className="space-y-2">
                  <span className="text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
                    [ 01 // SLANG & CODES ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    Do you use the word "Eksay" in conversation?
                  </h2>
                  <p className="text-xs text-zinc-300">
                    Be honest — how naturally does it fit into how you speak daily?
                  </p>
                </div>

                <div className="space-y-2.5 pt-2">
                  {EKSAY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('eksay', opt.id, 3)}
                      className="w-full p-4 rounded-2xl border border-white/10 bg-white/[0.02] hover:bg-emerald-500/10 hover:border-emerald-500/40 text-left transition-all text-sm text-zinc-200 hover:text-white"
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
                  className="w-full py-2 text-xs text-zinc-400 hover:text-white transition-colors flex items-center justify-center gap-1"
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
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div className="space-y-2">
                  <span className="text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
                    [ 02 // SOCIAL VIBE ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    Friday 21:15 text: "Pull up right now, we're at the spot."
                  </h2>
                  <p className="text-xs text-zinc-300">
                    You're already home in relaxed clothes. What is your actual reaction?
                  </p>
                </div>

                <div className="space-y-2.5 pt-2">
                  {[
                    { id: 'outside', label: 'Already putting my shoes on — I cannot miss the moment' },
                    { id: 'negotiate', label: 'Ask who is there first and decide if the energy is worth it' },
                    { id: 'excuse', label: 'Draft a polite excuse — peace of mind is already locked in' },
                    { id: 'ignore', label: 'Leave it on delivered until Saturday morning' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('friday', opt.id, 4)}
                      className="w-full p-4 rounded-2xl border border-white/10 bg-white/[0.02] hover:bg-emerald-500/10 hover:border-emerald-500/40 text-left transition-all text-sm text-zinc-200 hover:text-white"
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
                  className="w-full py-2 text-xs text-zinc-400 hover:text-white transition-colors flex items-center justify-center gap-1"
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
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div className="space-y-2">
                  <span className="text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
                    [ 03 // MONEY INSTINCT ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    Tuesday 14:00: "My guy, please toss me a K500, I'll send on Friday."
                  </h2>
                  <p className="text-xs text-zinc-300">
                    An acquaintance you respect asks out of nowhere. How do you move?
                  </p>
                </div>

                <div className="space-y-2.5 pt-2">
                  {[
                    { id: 'send_gift', label: 'Send it immediately, and mentally write it off as a gift' },
                    { id: 'terms', label: 'Send it, but remind them on Friday morning without shame' },
                    { id: 'excuse', label: 'Say money is tight right now *but you have money 🤦🏽‍♂️*' },
                    { id: 'never_lend', label: 'Strict policy: I never lend money to friends or acquaintances' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('loan', opt.id, 5)}
                      className="w-full p-4 rounded-2xl border border-white/10 bg-white/[0.02] hover:bg-emerald-500/10 hover:border-emerald-500/40 text-left transition-all text-sm text-zinc-200 hover:text-white"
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
                  className="w-full py-2 text-xs text-zinc-400 hover:text-white transition-colors flex items-center justify-center gap-1"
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
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div className="space-y-2">
                  <span className="text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
                    [ 04 // REFLEX ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    Suddenly a 2 Pin lands in your Mobile Money!
                  </h2>
                  <p className="text-xs text-zinc-300">
                    Completely unexpected cash with no obligations attached.
                  </p>
                </div>

                <div className="space-y-2.5 pt-2">
                  {[
                    { id: 'hide', label: 'Transfer it into savings immediately before anyone asks' },
                    { id: 'treat', label: 'Take myself out for a quality dinner or order that pending item' },
                    { id: 'invest', label: 'Put it toward an asset, skill, or practical project' },
                    { id: 'share', label: 'Treat my circle or buy drinks for the people around me' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('windfall', opt.id, 6)}
                      className="w-full p-4 rounded-2xl border border-white/10 bg-white/[0.02] hover:bg-emerald-500/10 hover:border-emerald-500/40 text-left transition-all text-sm text-zinc-200 hover:text-white"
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
                  className="w-full py-2 text-xs text-zinc-400 hover:text-white transition-colors flex items-center justify-center gap-1"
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
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div className="space-y-2">
                  <span className="text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
                    [ 05 // ENERGY RECOVERY ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    Sunday 18:00: What are you doing?
                  </h2>
                  <p className="text-xs text-zinc-300">
                    The week is restarting tomorrow morning. How do you recharge?
                  </p>
                </div>

                <div className="space-y-2.5 pt-2">
                  {[
                    { id: 'solitude', label: 'Complete silence, phone face-down, alone with thoughts' },
                    { id: 'deep_talk', label: 'A 2-hour phone call with the one person who truly understands me' },
                    { id: 'planning', label: 'Strict calendar review, setting priorities for Monday morning' },
                    { id: 'vibes', label: 'Blasting a playlist in my earphones while organizing my space' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('sunday', opt.id, 7)}
                      className="w-full p-4 rounded-2xl border border-white/10 bg-white/[0.02] hover:bg-emerald-500/10 hover:border-emerald-500/40 text-left transition-all text-sm text-zinc-200 hover:text-white"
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
                  className="w-full py-2 text-xs text-zinc-400 hover:text-white transition-colors flex items-center justify-center gap-1"
                >
                  <ArrowLeft className="w-3 h-3" /> Back
                </button>
              </motion.div>
            )}

            {/* STEP 7: MUSIC SOUNDBOARD (RATE AT LEAST 3) */}
            {step === 7 && (
              <motion.div
                key="step7"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-emerald-500/25 bg-black/60 backdrop-blur-2xl p-5 sm:p-8 shadow-[0_0_24px_rgba(16,185,129,0.08)]"
              >
                {/* Header & Guidance */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold tracking-wider text-emerald-400 uppercase flex items-center gap-1.5">
                      <Music2 className="w-3.5 h-3.5" /> [ 06 // MUSIC & VIBE CHECK ]
                    </span>
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                      Music & Vibe Check
                    </h2>
                    <p className="text-xs text-zinc-300 mt-0.5">
                      Tap any song to preview. Rate at least 3 tracks to match your vibe.
                    </p>
                  </div>

                  <div className="self-start sm:self-auto flex items-center gap-2">
                    <div className={`px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1.5 transition-all ${
                      isMinRated 
                        ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300' 
                        : 'bg-white/[0.05] border-white/10 text-zinc-300'
                    }`}>
                      {isMinRated && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      )}
                      <span>{ratedCount} / 3 rated</span>
                    </div>
                  </div>
                </div>

                {/* Animated Compact Player Drawer (Smooth Framer-Motion Spring) */}
                <AnimatePresence mode="wait">
                  {selectedTrackId && (
                    <motion.div
                      key={activeTrack.id}
                      initial={{ opacity: 0, height: 0, scale: 0.98 }}
                      animate={{ opacity: 1, height: 'auto', scale: 1 }}
                      exit={{ opacity: 0, height: 0, scale: 0.98 }}
                      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                      className="rounded-2xl border border-emerald-500/40 bg-[#0C1017]/95 p-4 sm:p-5 shadow-2xl relative overflow-hidden"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="pr-4">
                          <span className="text-[10px] text-emerald-400 uppercase tracking-wider block mb-0.5">
                            Now Previewing
                          </span>
                          <h3 className="text-base font-bold text-white tracking-tight leading-snug">
                            {activeTrack.track}
                          </h3>
                          <p className="text-xs text-zinc-300">
                            {activeTrack.artist} • <span className="text-zinc-400">{activeTrack.genre}</span>
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedTrackId(null)}
                          className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Official Spotify 30-second preview embed */}
                      <div className="rounded-xl overflow-hidden border border-white/10 bg-black/60 shadow-md">
                        <iframe
                          src={`https://open.spotify.com/embed/track/${activeTrack.spotifyId}?utm_source=generator&theme=0`}
                          width="100%"
                          height="152"
                          frameBorder="0"
                          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                          loading="lazy"
                          title={`${activeTrack.artist} - ${activeTrack.track}`}
                        />
                      </div>

                      {/* Clean Explicit Note */}
                      <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-zinc-400 px-1">
                        <Info className="w-3.5 h-3.5 text-zinc-500 flex-shrink-0" />
                        <span>Explicit songs (songs with insults) won't be able to play preview, but you can still rate them.</span>
                      </div>

                      {/* Tactical Reaction Segmented Controller */}
                      <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() => handleRate('pass', activeTrack.id)}
                          className={`py-2.5 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all ${
                            ratings[activeTrack.id] === 'pass'
                              ? 'bg-zinc-700/80 border-zinc-500 text-white shadow-inner'
                              : 'bg-white/[0.04] border-white/10 text-zinc-300 hover:bg-white/[0.08] hover:text-white'
                          }`}
                        >
                          <SkipForward className="w-3.5 h-3.5" />
                          <span>Pass</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRate('vibe', activeTrack.id)}
                          className={`py-2.5 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all ${
                            ratings[activeTrack.id] === 'vibe'
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-inner'
                              : 'bg-white/[0.04] border-white/10 text-zinc-300 hover:bg-white/[0.08] hover:text-white'
                          }`}
                        >
                          <Headphones className="w-3.5 h-3.5" />
                          <span>I can vibe to this</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRate('repeat', activeTrack.id)}
                          className={`py-2.5 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all ${
                            ratings[activeTrack.id] === 'repeat'
                              ? 'bg-emerald-500 border-emerald-400 text-black shadow-lg font-bold'
                              : 'bg-white/[0.04] border-white/10 text-zinc-300 hover:bg-white/[0.08] hover:text-white'
                          }`}
                        >
                          <Flame className="w-3.5 h-3.5" />
                          <span>On Repeat</span>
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
                            ? 'border-emerald-400 bg-emerald-500/10 shadow-md ring-1 ring-emerald-400/50'
                            : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/20'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white truncate block">
                              {track.track}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                            {track.artist}
                          </p>
                          <span className="inline-block mt-1 text-[9px] px-1.5 py-0.2 rounded-md bg-white/[0.05] text-zinc-300 border border-white/5">
                            {track.genre}
                          </span>
                        </div>

                        {/* Status / Rating Badge */}
                        <div className="flex-shrink-0">
                          {rating === 'repeat' && (
                            <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-emerald-500 text-black flex items-center gap-1 shadow-sm">
                              <Flame className="w-3 h-3" /> Repeat
                            </span>
                          )}
                          {rating === 'vibe' && (
                            <span className="text-[10px] font-medium px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
                              <Headphones className="w-3 h-3" /> Vibe
                            </span>
                          )}
                          {rating === 'pass' && (
                            <span className="text-[10px] font-medium px-2 py-1 rounded-full bg-zinc-800 text-zinc-400 border border-zinc-700">
                              Passed
                            </span>
                          )}
                          {!rating && (
                            <span className="text-[10px] font-medium px-2 py-1 rounded-full bg-white/[0.04] text-zinc-400 border border-white/10">
                              Preview ›
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Collapsible "Paste Your Own Spotify Song" Drawer */}
                <div className="pt-2 border-t border-white/10">
                  {!showCustomInput ? (
                    <button
                      type="button"
                      onClick={() => setShowCustomInput(true)}
                      className="text-xs text-zinc-400 hover:text-emerald-400 transition-colors flex items-center gap-1.5 py-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Can't find your sound? Paste a Spotify track link</span>
                    </button>
                  ) : (
                    <div className="p-3.5 rounded-2xl border border-white/10 bg-[#0C1017] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-white">
                          Paste Spotify Song Link
                        </span>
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
                          className="bg-black/50 border-white/15 text-white text-xs h-9 rounded-xl"
                        />
                        <Button
                          onClick={handleParseSpotifyLink}
                          size="sm"
                          className="h-9 bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold rounded-xl"
                        >
                          Load
                        </Button>
                      </div>

                      {customTrackId && (
                        <div className="space-y-2 pt-1">
                          <iframe
                            src={`https://open.spotify.com/embed/track/${customTrackId}?utm_source=generator&theme=0`}
                            width="100%"
                            height="80"
                            frameBorder="0"
                            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                            loading="lazy"
                            className="rounded-xl border border-white/10"
                            title="Custom Track"
                          />
                          <div className="flex gap-2 pt-1">
                            <Button
                              onClick={() => handleAddCustomTrackRating('vibe')}
                              size="sm"
                              variant="outline"
                              className="flex-1 h-8 text-xs border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10"
                            >
                              Add as Vibe
                            </Button>
                            <Button
                              onClick={() => handleAddCustomTrackRating('repeat')}
                              size="sm"
                              className="flex-1 h-8 text-xs bg-emerald-500 hover:bg-emerald-400 text-black font-semibold"
                            >
                              Add as Repeat 🔥
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Back & Unlock Buttons */}
                <div className="space-y-2 pt-2">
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
                      <>Lock In Vibe Profile ({ratedCount} Rated) <ArrowRight className="w-4 h-4 ml-1.5" /></>
                    ) : (
                      `Rate ${3 - ratedCount} more track${3 - ratedCount === 1 ? '' : 's'} to match your vibe`
                    )}
                  </Button>

                  <button
                    type="button"
                    onClick={() => {
                      haptics.tap();
                      setStep(6);
                    }}
                    className="w-full py-2 text-xs text-zinc-400 hover:text-white transition-colors flex items-center justify-center gap-1"
                  >
                    <ArrowLeft className="w-3 h-3" /> Back to Scenarios
                  </button>
                </div>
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
                <div className="space-y-2">
                  <span className="text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
                    [ 07 // DELIVERY & VIBE TWIN RADAR ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    Where should Fin send your vibe card?
                  </h2>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    Our WhatsApp mentor (Fin) will send you your official 9:16 card and alert you whenever someone in Zambia matches your vibe.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs text-zinc-300 uppercase tracking-wider block">
                      WhatsApp Phone Number
                    </label>
                    <Input
                      placeholder="097... or 096... or 095..."
                      value={whatsappPhone}
                      onChange={(e) => setWhatsappPhone(e.target.value)}
                      className="bg-black/50 border-white/15 text-white placeholder:text-zinc-500 h-11 rounded-xl"
                    />
                  </div>

                  <label className="flex items-start gap-3 cursor-pointer p-3 rounded-xl border border-white/10 bg-white/[0.02]">
                    <input
                      type="checkbox"
                      checked={allowContact}
                      onChange={(e) => setAllowContact(e.target.checked)}
                      className="mt-1 rounded bg-zinc-800 border-zinc-700 text-emerald-500 focus:ring-emerald-500"
                    />
                    <span className="text-xs text-zinc-300 leading-relaxed">
                      Allow Fin to notify me on WhatsApp when an 85%+ kindred vibe match is found in Zambia.
                    </span>
                  </label>
                </div>

                <div className="space-y-3 pt-2">
                  <Button
                    onClick={handleNotifyFin}
                    className="w-full h-12 rounded-2xl bg-emerald-500 text-black font-semibold hover:bg-emerald-400 transition-all shadow-[0_0_20px_rgba(16,185,129,0.25)] flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Open WhatsApp & Receive Card from Fin ›</span>
                  </Button>

                  <p className="text-[11px] text-center text-zinc-400">
                    Takes you to WhatsApp with Fin (+260 958 213 083) to send your result.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      haptics.tap();
                      setStep(9);
                    }}
                    className="w-full text-center text-xs text-zinc-400 hover:text-white transition-colors py-1"
                  >
                    Skip WhatsApp and view my card directly →
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 9: REVEAL & SHARE CARD */}
            {step === 9 && (
              <motion.div
                key="step9"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="space-y-6 rounded-3xl border border-emerald-500/30 bg-[#0C1017]/95 backdrop-blur-2xl p-6 sm:p-8 shadow-[0_0_30px_rgba(16,185,129,0.1)] text-center"
              >
                <div className="space-y-2">
                  <span className="text-[11px] font-bold tracking-widest text-emerald-400 uppercase">
                    2026 ZAMBIA VIBE TWIN INDEX
                  </span>
                  <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white uppercase">
                    {matchedWord.word}
                  </h2>
                  <p className="text-xs text-zinc-400">
                    {matchedWord.phonetic} • {matchedWord.partOfSpeech}
                  </p>
                  <p className="text-sm text-zinc-300 italic max-w-md mx-auto pt-1">
                    "{matchedWord.definition}"
                  </p>
                </div>

                {/* Trait Tags */}
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                  {matchedWord.traits.map((t) => (
                    <span
                      key={t}
                      className="text-[10px] px-2 py-0.5 rounded-full border border-white/10 bg-white/[0.04] text-zinc-300"
                    >
                      #{t}
                    </span>
                  ))}
                </div>

                {/* Status Rhyme Caption Box */}
                <div className="rounded-2xl border border-white/10 bg-black/50 p-4 text-left space-y-2 relative group">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-zinc-400 uppercase">
                      Suggested Status Caption
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCaption}
                      className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="text-xs text-white/90 whitespace-pre-wrap leading-relaxed select-all">
                    {shareCaption}
                  </pre>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <Button
                    onClick={handleDownloadCard}
                    variant="outline"
                    className="h-11 rounded-xl border-white/15 bg-white/[0.03] text-white hover:bg-white/[0.08] text-xs font-medium flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Save 9:16 Photo</span>
                  </Button>

                  <Button
                    onClick={handleShareStatus}
                    className="h-11 rounded-xl bg-emerald-500 text-black hover:bg-emerald-400 text-xs font-semibold flex items-center justify-center gap-1.5 shadow-lg"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Post to Status</span>
                  </Button>
                </div>

                          {/* FinLit Free Lesson & Subscription Bridge */}
                <div className="mt-8 p-5 rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-white/[0.02] to-transparent text-left space-y-3 relative overflow-hidden">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs font-bold text-white uppercase tracking-wider">
                        Tailored for {matchedWord.word}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/20 border border-emerald-500/30 px-2 py-0.5 rounded-full uppercase tracking-wider">
                      100% Free Starter
                    </span>
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-white">
                      How does a {matchedWord.word} handle money in Lusaka?
                    </h3>
                    <p className="text-xs text-zinc-300 leading-relaxed pt-1">
                      Your vibe indicates how you handle peer pressure, negotiations, and cash flow. We've unlocked your tailored diagnostic test and your first practical lesson for free — zero card or payment required.
                    </p>
                  </div>
                  <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                    <Button
                      onClick={() => navigate('/diagnostic')}
                      className="h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold flex-1 shadow-[0_0_20px_rgba(16,185,129,0.25)] flex items-center justify-center gap-1.5"
                    >
                      <span>Unlock Free Starter Lesson →</span>
                    </Button>
                    <Button
                      onClick={() => navigate('/skills')}
                      variant="outline"
                      className="h-11 rounded-xl border-white/15 bg-white/[0.03] text-white hover:bg-white/[0.08] text-xs font-medium flex-1"
                    >
                      Explore Skills Hub
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}

        {/* Offscreen High-Res 9:16 Canvas Poster (Pre-mounted for instant export on Step 8 & 9) */}
        <FrequencyCardCanvas
          ref={cardRef}
          nickname={nickname.trim() || 'Learner'}
          city={city || 'Lusaka'}
          ageBracket={ageBracket || '21-25'}
          word={matchedWord}
          soundSnippet={
            Object.entries(ratings).find(([, r]) => r === 'repeat')?.[0]?.replace('custom-', '') ||
            Object.entries(ratings).find(([, r]) => r === 'vibe')?.[0]?.replace('custom-', '') ||
            'Acoustic / Soul'
          }
        />
      </div>
      </div>
    </Layout>
  );
}
    
export default TwinProject;
