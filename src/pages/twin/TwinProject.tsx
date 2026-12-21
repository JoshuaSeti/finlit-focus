import React, { useState, useRef } from 'react';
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
  Film, 
  Plus,
  X,
  MessageCircle,
  BookOpen,
  AudioWaveform,
  ShieldCheck
} from 'lucide-react';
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

const BINGE_CHOICES = [
  { id: 'thrillers', label: 'Psychological thrillers & mind-benders', desc: 'Inception, Shutter Island, Dark' },
  { id: 'power', label: 'High-stakes money, crime & power', desc: 'Succession, Peaky Blinders, Money Heist' },
  { id: 'zambian', label: 'Local Zambian drama & storytelling', desc: 'Mpali, Zuba, local telenovelas' },
  { id: 'sci_fi', label: 'Anime, sci-fi & alternate realities', desc: 'Attack on Titan, Interstellar, Marvel' }
];

const MONEY_INSTINCTS = [
  { id: 'shield', label: 'Save it immediately.', desc: 'Peace of mind beats instant gratification every time' },
  { id: 'experience', label: 'Enjoy the weekend with friends.', desc: 'Money is meant to create memories with the circle' },
  { id: 'compound', label: 'Look for something to flip or invest.', desc: 'Never leave capital idle when it could be working' }
];

export function TwinProject() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const cardRef = useRef<FrequencyCardHandle | null>(null);

  const [step, setStep] = useState<number>(1);
  const [nickname, setNickname] = useState('');
  const [city, setCity] = useState(CITIES[0]);
  const [ageBracket, setAgeBracket] = useState(AGES[1]);

  // Soundcheck deck state
  const [trackIndex, setTrackIndex] = useState(0);
  const [ratings, setRatings] = useState<Record<string, 'pass' | 'rotation' | 'repeat'>>({});
  const [customLink, setCustomLink] = useState('');
  const [customTrackId, setCustomTrackId] = useState<string | null>(null);
  const [showCustomInput, setShowCustomInput] = useState(false);

  // Focus & Reflex
  const [binge, setBinge] = useState(BINGE_CHOICES[0].id);
  const [moneyInstinct, setMoneyInstinct] = useState(MONEY_INSTINCTS[0].id);

  // WhatsApp Match Notification Step
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [shareConsent, setShareConsent] = useState(true);

  const [copied, setCopied] = useState(false);

  const ratedCount = Object.keys(ratings).length;
  const isMinRated = ratedCount >= 3;
  const currentTrack = SOUNDCHECK_DECK[trackIndex];

  const handleRate = (type: 'pass' | 'rotation' | 'repeat') => {
    if (!currentTrack) return;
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
    } else {
      setCustomTrackId(null);
    }
  };

  const matchedWord: FrequencyWord = determineFrequencyWord({
    music: Object.keys(ratings)[0] || 'eclectic',
    binge,
    moneyInstinct,
    socialVibe: city
  });

  const viralCaption = `${matchedWord.word}.\nQuiet pace, different space.\nTake this real quick: https://finlit-zm.org/twin?ref=${encodeURIComponent((nickname || 'you').toLowerCase())}`;

  const handleCopyCaption = () => {
    navigator.clipboard.writeText(viralCaption);
    setCopied(true);
    toast({
      title: 'Caption copied to clipboard',
      description: 'Paste it directly on WhatsApp Status or IG Story!',
    });
    setTimeout(() => setCopied(false), 2500);
  };

  const handleShareToWhatsApp = () => {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(viralCaption)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleNotifyFin = () => {
    const cleanPhone = whatsappPhone.replace(/\D/g, '');
    const prefilled = `Hi Fin! 👋 I completed my Twin Frequency Test as "${nickname || 'Learner'}" from ${city}. My frequency word is "${matchedWord.word}". Notify me when my twin is found!`;
    const target = cleanPhone ? `https://wa.me/260958213083?text=${encodeURIComponent(prefilled)}` : `https://wa.me/260958213083`;
    window.open(target, '_blank', 'noopener,noreferrer');
  };

  return (
    <Layout>
      <div className="min-h-screen pt-28 pb-20 px-4 flex flex-col items-center justify-center relative overflow-hidden bg-[#07090D]">
        
        {/* Flowing Chromatic Ambience */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <motion.div
            animate={{
              x: [-40, 50, -20, -40],
              y: [-30, 40, -50, -30],
              scale: [1, 1.25, 0.95, 1],
            }}
            transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-24 left-1/4 w-[540px] h-[540px] bg-emerald-600/15 rounded-full blur-[140px]"
          />
          <motion.div
            animate={{
              x: [40, -30, 20, 40],
              y: [20, -40, 30, 20],
              scale: [1.1, 0.9, 1.2, 1.1],
            }}
            transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-1/3 right-10 w-[500px] h-[500px] bg-indigo-600/15 rounded-full blur-[160px]"
          />
          <motion.div
            animate={{
              x: [-20, 30, -40, -20],
              y: [40, -20, -30, 40],
            }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -bottom-20 left-1/3 w-[480px] h-[480px] bg-teal-500/10 rounded-full blur-[150px]"
          />
        </div>

        <div className="w-full max-w-xl relative z-10">
          <AnimatePresence mode="wait">
            
            {/* STEP 1: INTRO */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="space-y-6 text-center"
              >
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold uppercase tracking-wider">
                  <Radio className="w-3.5 h-3.5 animate-pulse" />
                  The Frequency Project
                </div>

                <h1 className="text-3xl sm:text-5xl font-black text-foreground tracking-tight leading-[1.1]">
                  Find Your Mindset Twin in Zambia.
                </h1>

                <p className="text-sm sm:text-base text-muted-foreground max-w-md mx-auto leading-relaxed">
                  There are over 20 million Zambians. Rate a few sounds and reflexes to discover your frequency word and find who actually thinks, reacts, and listens like you.
                </p>

                <div className="pt-4 flex justify-center">
                  <Button
                    onClick={() => setStep(2)}
                    size="lg"
                    className="rounded-full px-8 h-12 font-semibold text-base gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20 active:scale-[0.98]"
                  >
                    <span>Find My Twin</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* STEP 2: DEMOGRAPHICS */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="rounded-3xl border border-white/[0.08] bg-card/75 backdrop-blur-2xl p-6 sm:p-8 space-y-6 shadow-2xl"
              >
                <div>
                  <span className="text-xs font-semibold text-primary uppercase tracking-wider">Step 1 of 5</span>
                  <h2 className="text-xl font-bold text-foreground mt-1">First, the basics</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">Twins are matched geographically and generationally.</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-foreground block mb-1.5">What should we call you?</label>
                    <Input
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      placeholder="e.g. Mwape or Chileshe"
                      className="bg-background/50 border-border/80 h-11 text-sm rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-foreground block mb-1.5">City / Town</label>
                    <div className="grid grid-cols-4 gap-2">
                      {CITIES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setCity(c)}
                          className={`h-10 text-xs font-medium rounded-xl border transition-all ${
                            city === c 
                              ? 'border-primary bg-primary/10 text-primary font-bold' 
                              : 'border-border/60 bg-muted/40 text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-foreground block mb-1.5">Age Bracket</label>
                    <div className="grid grid-cols-4 gap-2">
                      {AGES.map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => setAgeBracket(a)}
                          className={`h-10 text-xs font-medium rounded-xl border transition-all ${
                            ageBracket === a 
                              ? 'border-primary bg-primary/10 text-primary font-bold' 
                              : 'border-border/60 bg-muted/40 text-muted-foreground hover:text-foreground'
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
                    if (!nickname.trim()) {
                      toast({ title: 'Please enter a nickname or name' });
                      return;
                    }
                    setStep(3);
                  }}
                  className="w-full rounded-full h-11 font-semibold gap-2"
                >
                  <span>Continue to Soundcheck</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </motion.div>
            )}

            {/* STEP 3: THE SPOTIFY SOUNDCHECK DECK */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="rounded-3xl border border-white/[0.08] bg-card/75 backdrop-blur-2xl p-6 sm:p-8 space-y-6 shadow-2xl relative z-10"
              >
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
                  <div>
                    <span className="text-[11px] font-mono tracking-wider text-muted-foreground uppercase">
                      Track {String(trackIndex + 1).padStart(2, '0')} / {String(SOUNDCHECK_DECK.length).padStart(2, '0')}
                    </span>
                    <h2 className="text-xl font-bold text-foreground mt-0.5">Soundcheck</h2>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs font-mono font-semibold px-2.5 py-1 rounded-full border ${
                      isMinRated 
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                        : 'bg-white/[0.04] text-muted-foreground border-white/[0.08]'
                    }`}>
                      {ratedCount} of 3 required
                    </span>
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentTrack.id}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    <div className="flex items-baseline justify-between">
                      <div>
                        <div className="text-lg font-bold text-foreground tracking-tight">{currentTrack.artist}</div>
                        <div className="text-xs text-muted-foreground">{currentTrack.title}</div>
                      </div>
                      <span className="text-[10px] font-mono font-medium tracking-wider uppercase px-2 py-0.5 rounded-md bg-white/[0.04] text-muted-foreground border border-white/[0.08]">
                        {currentTrack.genre}
                      </span>
                    </div>

                    <div className="rounded-2xl overflow-hidden border border-white/[0.08] bg-black/40 shadow-xl">
                      <iframe
                        src={`https://open.spotify.com/embed/track/${currentTrack.spotifyId}?utm_source=generator&theme=0`}
                        width="100%"
                        height="152"
                        frameBorder="0"
                        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                        loading="lazy"
                        className="rounded-2xl"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleRate('pass')}
                        className={`h-11 rounded-xl text-xs font-medium border transition-all ${
                          ratings[currentTrack.id] === 'pass'
                            ? 'bg-white/[0.08] text-foreground border-white/20'
                            : 'bg-white/[0.02] text-muted-foreground border-white/[0.06] hover:bg-white/[0.05]'
                        }`}
                      >
                        ⏭️ Pass
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRate('rotation')}
                        className={`h-11 rounded-xl text-xs font-medium border transition-all ${
                          ratings[currentTrack.id] === 'rotation'
                            ? 'bg-white/10 text-foreground border-white/30'
                            : 'bg-white/[0.02] text-muted-foreground border-white/[0.06] hover:bg-white/[0.05]'
                        }`}
                      >
                        🎧 Rotation
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRate('repeat')}
                        className={`h-11 rounded-xl text-xs font-semibold border transition-all ${
                          ratings[currentTrack.id] === 'repeat'
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                            : 'bg-emerald-500/[0.04] text-emerald-400/80 border-emerald-500/15 hover:bg-emerald-500/[0.08]'
                        }`}
                      >
                        🔥 Repeat
                      </button>
                    </div>
                  </motion.div>
                </AnimatePresence>

                {/* Collapsible Custom Spotify Link Bar */}
                <div className="pt-2 border-t border-white/[0.06]">
                  {!showCustomInput ? (
                    <button
                      type="button"
                      onClick={() => setShowCustomInput(true)}
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5 text-primary" />
                      <span>Can't find your sound? Paste a Spotify link</span>
                    </button>
                  ) : (
                    <div className="space-y-3 p-3 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-mono text-muted-foreground uppercase">Paste Spotify Track URL</label>
                        <button
                          type="button"
                          onClick={() => {
                            setShowCustomInput(false);
                            setCustomLink('');
                            setCustomTrackId(null);
                          }}
                          className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1"
                        >
                          <X className="w-3 h-3" />
                          <span>Cancel</span>
                        </button>
                      </div>
                      <Input
                        value={customLink}
                        onChange={(e) => handleParseSpotifyLink(e.target.value)}
                        placeholder="https://open.spotify.com/track/..."
                        className="bg-black/30 border-white/10 text-xs h-9"
                      />
                      {customTrackId && (
                        <div className="space-y-2 pt-1">
                          <iframe
                            src={`https://open.spotify.com/embed/track/${customTrackId}?utm_source=generator&theme=0`}
                            width="100%"
                            height="80"
                            frameBorder="0"
                            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                            loading="lazy"
                            className="rounded-xl"
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setRatings((prev) => ({ ...prev, [`custom_${customTrackId}`]: 'repeat' }));
                              setShowCustomInput(false);
                              toast({ title: 'Custom track added to your profile' });
                            }}
                            className="w-full text-xs h-8 border-emerald-500/30 text-emerald-400 bg-emerald-500/10"
                          >
                            Add to My Rotation
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <Button
                  onClick={() => setStep(4)}
                  disabled={!isMinRated}
                  className={`w-full rounded-full h-11 font-semibold gap-2 transition-all ${
                    isMinRated 
                      ? 'bg-primary text-primary-foreground hover:bg-primary/90' 
                      : 'bg-muted/40 text-muted-foreground cursor-not-allowed opacity-60'
                  }`}
                >
                  <span>{isMinRated ? 'Lock In Sound & Continue' : `Rate ${3 - ratedCount} more track${3 - ratedCount === 1 ? '' : 's'} to continue`}</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </motion.div>
            )}

            {/* STEP 4: BINGE & REFLEX */}
            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="rounded-3xl border border-white/[0.08] bg-card/75 backdrop-blur-2xl p-6 sm:p-8 space-y-6 shadow-2xl"
              >
                <div>
                  <span className="text-xs font-semibold text-primary uppercase tracking-wider">Step 3 of 5</span>
                  <h2 className="text-xl font-bold text-foreground mt-1">Reflex & Focus</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">How your mind resets and reacts.</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-foreground block mb-2 flex items-center gap-1.5">
                      <Film className="w-3.5 h-3.5 text-primary" />
                      Your Watch Obsession
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {BINGE_CHOICES.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setBinge(b.id)}
                          className={`p-3 text-left rounded-2xl border transition-all ${
                            binge === b.id
                              ? 'border-primary bg-primary/10 text-foreground font-semibold'
                              : 'border-border/60 bg-muted/30 text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          <div className="text-xs font-bold text-foreground">{b.label}</div>
                          <div className="text-[11px] text-muted-foreground mt-0.5">{b.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-foreground block mb-2">
                      You unexpectedly receive an extra K800 this Friday:
                    </label>
                    <div className="space-y-2">
                      {MONEY_INSTINCTS.map((instinct) => (
                        <button
                          key={instinct.id}
                          type="button"
                          onClick={() => setMoneyInstinct(instinct.id)}
                          className={`w-full text-left p-3.5 rounded-2xl border transition-all ${
                            moneyInstinct === instinct.id
                              ? 'border-primary bg-primary/10 text-foreground font-semibold'
                              : 'border-border/60 bg-muted/30 text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          <div className="text-xs font-bold text-foreground">{instinct.label}</div>
                          <div className="text-[11px] text-muted-foreground mt-0.5">{instinct.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <Button
                  onClick={() => setStep(5)}
                  className="w-full rounded-full h-11 font-semibold gap-2"
                >
                  <span>Continue to Match Setup</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </motion.div>
            )}

            {/* STEP 5: WHATSAPP MATCH NOTIFICATION STEP */}
            {step === 5 && (
              <motion.div
                key="step5"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="rounded-3xl border border-white/[0.08] bg-card/75 backdrop-blur-2xl p-6 sm:p-8 space-y-6 shadow-2xl"
              >
                <div>
                  <span className="text-xs font-semibold text-primary uppercase tracking-wider">Step 4 of 5</span>
                  <h2 className="text-xl font-bold text-foreground mt-1">Receive Your Twin Match</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Fin will send your official 9:16 Frequency Card to WhatsApp and alert you the moment someone matches your exact frequency.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-foreground block mb-1.5 flex items-center gap-1.5">
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Your WhatsApp Number</span>
                    </label>
                    <Input
                      value={whatsappPhone}
                      onChange={(e) => setWhatsappPhone(e.target.value)}
                      placeholder="e.g. 0965098112 or 097..."
                      className="bg-background/50 border-border/80 h-11 text-sm rounded-xl font-mono"
                    />
                    <span className="text-[11px] text-muted-foreground mt-1 block">
                      Zero spam. Fin only messages you your card and confirmed twin matches.
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl border border-white/[0.06] bg-white/[0.02] flex items-start gap-3">
                    <input
                      type="checkbox"
                      id="consent"
                      checked={shareConsent}
                      onChange={(e) => setShareConsent(e.target.checked)}
                      className="mt-1 rounded border-border"
                    />
                    <label htmlFor="consent" className="text-xs text-muted-foreground leading-relaxed cursor-pointer">
                      When an 85%+ frequency match is found in {city}, allow Fin to introduce us on WhatsApp.
                    </label>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <Button
                    onClick={() => {
                      setStep(6);
                      if (whatsappPhone.trim()) {
                        handleNotifyFin();
                      }
                    }}
                    size="lg"
                    className="w-full rounded-full h-12 font-bold text-base bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20 gap-2"
                  >
                    <AudioWaveform className="w-4 h-4" />
                    <span>Reveal My Frequency Word</span>
                  </Button>

                  <button
                    type="button"
                    onClick={() => setStep(6)}
                    className="w-full text-center text-xs text-muted-foreground hover:text-foreground py-1.5 transition-colors"
                  >
                    Skip WhatsApp and view frequency word now
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 6: REVEAL & FINLIT BRIDGE */}
            {step === 6 && (
              <motion.div
                key="step6"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6"
              >
                {/* Result Card */}
                <div className="rounded-3xl border border-white/[0.08] bg-card/85 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl space-y-6 text-center">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
                    <AudioWaveform className="w-3.5 h-3.5" />
                    <span>Your Frequency Word</span>
                  </div>

                  <div>
                    <h2 className="text-4xl sm:text-5xl font-black text-foreground tracking-tight">
                      {matchedWord.word}
                    </h2>
                    <p className="text-xs font-medium text-primary mt-1">
                      {matchedWord.phonetic} • {matchedWord.partOfSpeech}
                    </p>
                  </div>

                  <p className="text-sm sm:text-base text-foreground/90 italic max-w-md mx-auto font-serif leading-relaxed">
                    "{matchedWord.definition}"
                  </p>

                  <div className="rounded-2xl border border-white/[0.08] bg-black/20 p-4 text-left text-xs space-y-1.5 max-w-md mx-auto">
                    <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2">Frequency DNA</div>
                    <div className="text-foreground"><span className="text-muted-foreground">Location:</span> {city} • {ageBracket}</div>
                    <div className="text-foreground"><span className="text-muted-foreground">Sound:</span> {ratedCount} curated rotation picks</div>
                    <div className="text-foreground"><span className="text-muted-foreground">Reflex:</span> {matchedWord.traits[1]}</div>
                  </div>

                  {/* Status Caption Box */}
                  <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 text-left space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-primary">Your Status Caption:</span>
                      <button
                        onClick={handleCopyCaption}
                        className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
                      >
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copied ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <p className="text-xs text-foreground font-mono bg-background/60 p-3 rounded-xl border border-border/50 whitespace-pre-line select-all">
                      {viralCaption}
                    </p>
                  </div>

                  {/* Viral Share Actions */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <Button
                      onClick={() => cardRef.current?.downloadImage()}
                      variant="outline"
                      className="rounded-full h-11 font-semibold gap-1.5"
                    >
                      <Download className="w-4 h-4" />
                      <span>Save 9:16 Photo</span>
                    </Button>

                    <Button
                      onClick={handleShareToWhatsApp}
                      className="rounded-full h-11 font-semibold gap-1.5 bg-[#25D366] hover:bg-[#20ba59] text-white shadow-md"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>Post to Status</span>
                    </Button>
                  </div>
                </div>

                {/* THE FINLIT CONVERSION BRIDGE */}
                <div className="rounded-3xl border border-primary/20 bg-gradient-to-b from-card/90 to-primary/5 backdrop-blur-2xl p-6 sm:p-8 space-y-4 text-left shadow-2xl">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-semibold uppercase tracking-wider">
                    <ShieldCheck className="w-3 h-3" />
                    <span>FinLit Zambia • Beyond Theory</span>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
                    Put Your Instinct to the Test.
                  </h3>

                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Your frequency reveals how you make decisions under pressure. In FinLit's interactive modules, practice negotiating real deals, handling sudden financial traps, and building wealth with zero real-world risk.
                  </p>

                  <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                    <Button
                      onClick={() => navigate('/modules')}
                      className="rounded-full h-12 px-6 font-semibold bg-primary text-primary-foreground hover:bg-primary/90 gap-2 flex-1"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>Start Real-World Lessons</span>
                      <ArrowRight className="w-4 h-4" />
                    </Button>

                    <Button
                      onClick={() => navigate('/skills')}
                      variant="outline"
                      className="rounded-full h-12 px-6 font-semibold border-white/10 hover:bg-white/5 flex-1"
                    >
                      <span>Explore Skills Lab</span>
                    </Button>
                  </div>
                </div>

                {/* Generator Canvas */}
                <FrequencyCardCanvas
                  ref={cardRef}
                  nickname={nickname || 'Learner'}
                  city={city}
                  ageBracket={ageBracket}
                  word={matchedWord}
                  soundSnippet={`${ratedCount} curated tracks`}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Layout>
  );
}
