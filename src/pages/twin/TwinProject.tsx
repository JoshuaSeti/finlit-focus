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
  Music2,
  CheckCircle2,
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

  // Soundboard Reaction handler
  const handleRate = (action: 'pass' | 'vibe' | 'repeat', trackId?: string) => {
    const targetId = trackId || selectedTrackId || SOUNDCHECK_DECK[0].id;
    if (action === 'pass') {
      haptics.tap();
      sounds.tap();
    } else {
      haptics.success();
      sounds.confirm();
    }

    setRatings((prev) => ({ ...prev, [targetId]: action }));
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
    toast({
      title: 'Custom Track Added',
      description: `Saved to your profile as ${rating === 'repeat' ? 'On Repeat' : 'Vibe'}.`
    });
    setCustomLink('');
    setCustomTrackId(null);
    setShowCustomInput(false);
  };

  // Notify Fin on WhatsApp to claim official frequency card
  const handleNotifyFin = () => {
    haptics.success();
    sounds.confirm();

    const cleanPhone = whatsappPhone.replace(/\D/g, '');
    const nick = nickname.trim() || 'Fellow Learner';
    const text = encodeURIComponent(
      `Mwaiseni Fin! I just completed the 2026 Zambia Frequency Test as "${nick}". My Frequency Word is "${matchedWord.word}". Please send my official frequency card and twin resonance status!`
    );

    window.open(`https://wa.me/260958213083?text=${text}`, '_blank');
    setStep(9);
  };

  // Share caption template with locked rhyme
  const shareCaption = `${matchedWord.word}.
Quiet pace, different space.
Take this real quick: finlit-zm.org/twin?ref=${encodeURIComponent(nickname.toLowerCase().replace(/\s+/g, '') || 'you')}`;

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
    cardRef.current?.downloadImage(`Frequency-${matchedWord.word}-${nickname || 'Me'}.png`);
  };

  const handleShareStatus = () => {
    haptics.tap();
    sounds.confirm();
    window.open(`https://wa.me/?text=${encodeURIComponent(shareCaption)}`, '_blank');
  };

  return (
    <Layout>
      <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden bg-[#07090D] text-white flex items-center justify-center p-4 sm:p-6">
        
        {/* Dynamic PlayStation-Style Wave Ribbons (Active flowing ambience) */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-45">
          <svg className="w-full h-full min-w-[1000px]" preserveAspectRatio="none" viewBox="0 0 1200 800">
            <defs>
              <linearGradient id="psRibbon1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.4" />
                <stop offset="50%" stopColor="#065F46" stopOpacity="0.15" />
                <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.3" />
              </linearGradient>
              <linearGradient id="psRibbon2" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#6366F1" stopOpacity="0.35" />
                <stop offset="50%" stopColor="#14B8A6" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#047857" stopOpacity="0.3" />
              </linearGradient>
            </defs>

            <motion.path
              fill="none"
              stroke="url(#psRibbon1)"
              strokeWidth="120"
              strokeLinecap="round"
              initial={{ d: "M -200 400 Q 200 150, 600 450 T 1400 350" }}
              animate={{
                d: [
                  "M -200 400 Q 200 150, 600 450 T 1400 350",
                  "M -200 350 Q 300 600, 700 300 T 1400 450",
                  "M -200 450 Q 250 250, 650 500 T 1400 300",
                  "M -200 400 Q 200 150, 600 450 T 1400 350"
                ]
              }}
              transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
              className="blur-3xl"
            />

            <motion.path
              fill="none"
              stroke="url(#psRibbon2)"
              strokeWidth="90"
              strokeLinecap="round"
              initial={{ d: "M -200 550 Q 350 250, 750 550 T 1400 200" }}
              animate={{
                d: [
                  "M -200 550 Q 350 250, 750 550 T 1400 200",
                  "M -200 250 Q 250 500, 650 200 T 1400 550",
                  "M -200 480 Q 400 300, 800 450 T 1400 280",
                  "M -200 550 Q 350 250, 750 550 T 1400 200"
                ]
              }}
              transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
              className="blur-2xl"
            />
          </svg>
        </div>

        {/* Ambient Halo Spheres */}
        <div className="absolute top-1/4 left-1/3 w-96 h-96 rounded-full bg-emerald-500/10 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-indigo-500/10 blur-[130px] pointer-events-none" />

        {/* Main Chassis Card */}
        <div className="relative z-10 w-full max-w-xl">
          <AnimatePresence mode="wait">

            {/* STEP 1: WELCOME & PROFILE */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-mono font-medium">
                    <AudioWaveform className="w-3.5 h-3.5" />
                    <span>2026 Resonance Project</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                    Find Your Frequency.
                  </h1>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    Six fast Zambian scenarios and a soundboard check. Discover the singular word that defines your wavelength.
                  </p>
                </div>

                <div className="space-y-4 pt-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-zinc-300 uppercase tracking-wider block">
                      What should we call you?
                    </label>
                    <Input
                      placeholder="e.g. Mwape, Chanda, Joseph"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      className="bg-black/50 border-white/15 text-white placeholder:text-zinc-500 h-11 rounded-xl"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-mono text-zinc-300 uppercase tracking-wider block">
                        Town / City
                      </label>
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full bg-black/50 border border-white/15 text-white text-sm h-11 rounded-xl px-3 focus:outline-none focus:border-emerald-400"
                      >
                        {CITIES.map((c) => (
                          <option key={c} value={c} className="bg-zinc-900 text-white">
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-mono text-zinc-300 uppercase tracking-wider block">
                        Age Bracket
                      </label>
                      <select
                        value={ageBracket}
                        onChange={(e) => setAgeBracket(e.target.value)}
                        className="w-full bg-black/50 border border-white/15 text-white text-sm h-11 rounded-xl px-3 focus:outline-none focus:border-emerald-400"
                      >
                        {AGES.map((a) => (
                          <option key={a} value={a} className="bg-zinc-900 text-white">
                            {a}
                          </option>
                        ))}
                      </select>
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
                  <span>Begin Soundcheck</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </motion.div>
            )}

            {/* STEP 2: EKSAY REFLEX */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div>
                  <span className="text-[11px] font-mono font-bold tracking-wider text-emerald-400 uppercase">
                    [ 01 // CULTURAL DIALECT ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                    Do you use the word "Eksay"?
                  </h2>
                  <p className="text-xs text-zinc-300 mt-1">
                    Select your natural reflex to advance.
                  </p>
                </div>

                <div className="space-y-3">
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

            {/* STEP 3: FRIDAY NIGHT */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div>
                  <span className="text-[11px] font-mono font-bold tracking-wider text-emerald-400 uppercase">
                    [ 02 // SOCIAL FREQUENCY ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                    Friday, 21:15.
                  </h2>
                  <p className="text-xs text-zinc-300 mt-1">
                    "Pull up right now, we're at the spot."
                  </p>
                </div>

                <div className="space-y-3">
                  {[
                    { id: 'outside', label: 'Calling a cab right now — I live for spontaneous nights' },
                    { id: 'seen', label: 'Leave it on delivered and order food in bed' },
                    { id: 'depends', label: 'Ask who is there before I even consider getting dressed' },
                    { id: 'pregame', label: 'Tell them I’ll pass by for 30 minutes, then disappear' }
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

            {/* STEP 4: TUESDAY PINCH */}
            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div>
                  <span className="text-[11px] font-mono font-bold tracking-wider text-emerald-400 uppercase">
                    [ 03 // VALUE SYSTEM ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                    Tuesday, 14:00.
                  </h2>
                  <p className="text-xs text-zinc-300 mt-1">
                    "My guy, please toss me K500 till Friday morning sharp."
                  </p>
                </div>

                <div className="space-y-3">
                  {[
                    { id: 'send', label: 'Send it immediately without asking questions' },
                    { id: 'half', label: 'Send K200 as a gift and tell them not to bother returning it' },
                    { id: 'excuse', label: 'Invent a convincing financial struggle of my own' },
                    { id: 'ignore', label: 'Read it at 22:00 and reply "Aweh ba guy, just seeing this"' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('tuesday', opt.id, 5)}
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

            {/* STEP 5: SUDDEN 2 PIN */}
            {step === 5 && (
              <motion.div
                key="step5"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div>
                  <span className="text-[11px] font-mono font-bold tracking-wider text-emerald-400 uppercase">
                    [ 04 // REWARD INSTINCT ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                    Sudden 2 Pin.
                  </h2>
                  <p className="text-xs text-zinc-300 mt-1">
                    An unexpected K2,000 cash enters your mobile money right now.
                  </p>
                </div>

                <div className="space-y-3">
                  {[
                    { id: 'save', label: 'Lock it away into savings before anyone notices' },
                    { id: 'treat', label: 'Order fine dining and treat myself immediately' },
                    { id: 'clear', label: 'Clear that pending bill or obligation that was stressing me' },
                    { id: 'invest', label: 'Turn it into inventory, stock, or business capital' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectScenario('twopin', opt.id, 6)}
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

            {/* STEP 6: SUNDAY EVENING */}
            {step === 6 && (
              <motion.div
                key="step6"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 rounded-3xl border border-white/10 bg-[#0C1017]/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl"
              >
                <div>
                  <span className="text-[11px] font-mono font-bold tracking-wider text-emerald-400 uppercase">
                    [ 05 // INTERNAL PACE ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                    Sunday, 18:00.
                  </h2>
                  <p className="text-xs text-zinc-300 mt-1">
                    The weekend is wrapping up. Where is your head?
                  </p>
                </div>

                <div className="space-y-3">
                  {[
                    { id: 'anxiety', label: 'Anxious about the week ahead and unanswered work chats' },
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

            {/* STEP 7: SOUNDBOARD GRID (RATE AT LEAST 3) */}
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
                    <span className="text-[11px] font-mono font-bold tracking-wider text-emerald-400 uppercase flex items-center gap-1.5">
                      <Music2 className="w-3.5 h-3.5" /> [ 06 // SONIC SOUNDBOARD ]
                    </span>
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                      Sonic Frequency
                    </h2>
                    <p className="text-xs text-zinc-300 mt-0.5">
                      Tap any song to preview. Rate at least 3 tracks to calibrate.
                    </p>
                  </div>

                  <div className="self-start sm:self-auto flex items-center gap-2">
                    <div className={`px-3 py-1.5 rounded-full border text-xs font-mono font-bold flex items-center gap-1.5 transition-all ${
                      isMinRated 
                        ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300' 
                        : 'bg-white/[0.05] border-white/10 text-zinc-300'
                    }`}>
                      {isMinRated ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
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
                          <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider block mb-0.5">
                            Now Previewing
                          </span>
                          <h3 className="text-base font-bold text-white tracking-tight leading-snug">
                            {activeTrack.track}
                          </h3>
                          <p className="text-xs text-zinc-300 font-medium">
                            {activeTrack.artist}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-zinc-300 tracking-wide bg-white/[0.06] px-2 py-0.5 rounded-md border border-white/[0.1]">
                            {activeTrack.genre}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedTrackId(null)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.08] transition-colors"
                            aria-label="Close player"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Official Spotify Embed */}
                      <div className="rounded-xl overflow-hidden bg-black/40 border border-white/[0.08] shadow-inner">
                        <iframe
                          src={`https://open.spotify.com/embed/track/${activeTrack.spotifyId}?utm_source=generator&theme=0`}
                          width="100%"
                          height="152"
                          frameBorder="0"
                          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                          loading="lazy"
                          title={`${activeTrack.artist} - ${activeTrack.track}`}
                          className="w-full"
                        />
                      </div>

                      {/* Explicit Playback Notice */}
                      <div className="mt-2.5 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center gap-2">
                        <Info className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        <p className="text-[11px] text-zinc-300 leading-snug">
                          Explicit songs (songs with insults) won’t be able to play, but you can still rate them.
                        </p>
                      </div>

                      {/* Reaction Controls */}
                      <div className="grid grid-cols-3 gap-2 mt-3.5">
                        <button
                          type="button"
                          onClick={() => handleRate('pass', activeTrack.id)}
                          className={`py-2.5 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-all ${
                            ratings[activeTrack.id] === 'pass'
                              ? 'bg-white/[0.15] border-white/40 text-white shadow-sm'
                              : 'bg-white/[0.02] border-white/[0.08] text-zinc-400 hover:bg-white/[0.06] hover:text-white'
                          }`}
                        >
                          <SkipForward className="w-3.5 h-3.5" /> Skip
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRate('vibe', activeTrack.id)}
                          className={`py-2.5 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-all ${
                            ratings[activeTrack.id] === 'vibe'
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                              : 'bg-white/[0.02] border-white/[0.08] text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                          }`}
                        >
                          <Headphones className="w-3.5 h-3.5" /> Vibe
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRate('repeat', activeTrack.id)}
                          className={`py-2.5 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-all ${
                            ratings[activeTrack.id] === 'repeat'
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                              : 'bg-white/[0.02] border-white/[0.08] text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                          }`}
                        >
                          <Flame className="w-3.5 h-3.5 text-orange-400" /> On Repeat
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* 2-Column Soundboard Grid */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {SOUNDCHECK_DECK.map((item) => {
                    const rating = ratings[item.id];
                    const isSelected = selectedTrackId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          haptics.tap();
                          sounds.tap();
                          setSelectedTrackId(item.id);
                        }}
                        className={`text-left p-3.5 rounded-2xl border transition-all duration-200 flex flex-col justify-between min-h-[96px] group relative ${
                          isSelected
                            ? 'border-emerald-400 bg-emerald-500/10 shadow-[0_0_16px_rgba(16,185,129,0.2)] scale-[1.01]'
                            : rating === 'repeat'
                            ? 'border-orange-500/40 bg-orange-500/[0.06]'
                            : rating === 'vibe'
                            ? 'border-emerald-500/40 bg-emerald-500/[0.05]'
                            : rating === 'pass'
                            ? 'border-white/10 bg-white/[0.01] opacity-60'
                            : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.06] hover:border-white/20'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider truncate">
                              {item.genre}
                            </span>
                            {isSelected && (
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                            )}
                          </div>
                          <h4 className="text-xs sm:text-sm font-bold text-white tracking-tight line-clamp-1 group-hover:text-emerald-300 transition-colors">
                            {item.track}
                          </h4>
                          <p className="text-[11px] text-zinc-300 font-medium line-clamp-1">
                            {item.artist}
                          </p>
                        </div>

                        {/* Status Badge */}
                        <div className="mt-2.5 pt-2 border-t border-white/[0.06] flex items-center justify-between">
                          {rating === 'repeat' ? (
                            <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-orange-400">
                              <Flame className="w-3 h-3" /> On Repeat
                            </span>
                          ) : rating === 'vibe' ? (
                            <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-300">
                              <Headphones className="w-3 h-3" /> Can Vibe
                            </span>
                          ) : rating === 'pass' ? (
                            <span className="flex items-center gap-1 text-[10px] font-mono text-zinc-400">
                              <SkipForward className="w-3 h-3" /> Skipped
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono text-zinc-400 group-hover:text-zinc-200 transition-colors">
                              Tap to preview
                            </span>
                          )}
                          <span className="text-[10px] text-zinc-400 group-hover:text-emerald-400 font-mono">
                            ›
                          </span>
                        </div>
                      </button>
                    );
                  })}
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
                      <>Lock In Frequency ({ratedCount} Rated) <ArrowRight className="w-4 h-4 ml-1.5" /></>
                    ) : (
                      `Rate ${3 - ratedCount} more track${3 - ratedCount === 1 ? '' : 's'} to unlock`
                    )}
                  </Button>

                  <button
                    type="button"
                    onClick={() => {
                      haptics.tap();
                      setStep(6);
                    }}
                    className="w-full py-2 text-xs font-mono text-zinc-400 hover:text-white transition-colors flex items-center justify-center gap-1"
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
                  <span className="text-[11px] font-mono font-bold tracking-wider text-emerald-400 uppercase">
                    [ 07 // DELIVERY & TWIN RADAR ]
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    Where should Fin send your card?
                  </h2>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    Our WhatsApp AI Mentor (Fin) will send you your official 9:16 poster and alert you whenever someone in Zambia shares your resonance frequency.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-zinc-300 uppercase tracking-wider block">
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
                      Allow Fin to notify me on WhatsApp when an 85%+ kindred frequency match is found in Zambia.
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
                  <span className="text-[11px] font-mono font-bold tracking-widest text-emerald-400 uppercase">
                    2026 ZAMBIA FREQUENCY INDEX
                  </span>
                  <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white uppercase">
                    {matchedWord.word}
                  </h2>
                  <p className="text-xs font-mono text-zinc-400">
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
                      className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-white/10 bg-white/[0.04] text-zinc-300"
                    >
                      #{t}
                    </span>
                  ))}
                </div>

                {/* Status Rhyme Caption Box */}
                <div className="rounded-2xl border border-white/10 bg-black/50 p-4 text-left space-y-2 relative group">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-zinc-400 uppercase">
                      Suggested Status Caption
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCaption}
                      className="text-xs font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="text-xs font-mono text-white/90 whitespace-pre-wrap leading-relaxed select-all">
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

                {/* FinLit Connection Bridge */}
                <div className="mt-8 pt-6 border-t border-white/10 text-left space-y-3">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                      Take Your Frequency to Real Decisions
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Financial literacy is simply making choices aligned with who you are. Test your instincts in our risk-free simulators.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <Button
                      onClick={() => navigate('/modules')}
                      size="sm"
                      className="h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium flex-1"
                    >
                      Start Practical Lessons ›
                    </Button>
                    <Button
                      onClick={() => navigate('/skills')}
                      size="sm"
                      variant="ghost"
                      className="h-9 rounded-xl text-zinc-400 hover:text-white text-xs font-mono flex-1"
                    >
                      Explore Skills Lab →
                    </Button>
                  </div>
                </div>

                {/* Offscreen High-Res 9:16 Canvas Poster (Pre-rendered for Instant Export) */}
                <FrequencyCardCanvas
                  ref={cardRef}
                  nickname={nickname || 'Learner'}
                  city={city}
                  frequencyWord={matchedWord}
                  topVibe={
                    Object.entries(ratings).find(([, r]) => r === 'repeat')?.[0] || 'Acoustic / Soul'
                  }
                  className="fixed -left-[9999px] -top-[9999px] opacity-0 pointer-events-none"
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
