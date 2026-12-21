import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { 
  Sparkles, 
  ArrowRight, 
  Copy, 
  Check, 
  Download, 
  Share2, 
  Radio, 
  Compass, 
  Music, 
  Film, 
  Wallet,
  Users
} from 'lucide-react';
import { determineFrequencyWord, type FrequencyWord } from '@/data/frequencyWords';
import { FrequencyCardCanvas, type FrequencyCardHandle } from '@/components/twin/FrequencyCardCanvas';

const CITIES = ['Lusaka', 'Kitwe', 'Ndola', 'Livingstone', 'Kabwe', 'Solwezi', 'Chipata', 'Other'];
const AGES = ['18–21', '22–26', '27–34', '35+'];

const MUSIC_VIBES = [
  { id: 'nocturnal', label: 'Don Toliver, Drake & Travis Scott', desc: 'Nocturnal ambition, moody melodic beats' },
  { id: 'lyrical', label: 'J. Cole, Kendrick Lamar & Chef 187', desc: 'Lyrical substance, sharp wit, zero cap' },
  { id: 'outside', label: 'Amapiano, Asake & Burna Boy', desc: 'High momentum, always outside, vibrant energy' },
  { id: 'conscious', label: 'Pompi, Abel Chungu & SZA', desc: 'Grounded soul, quiet peace, deep conversations' },
  { id: 'kopala', label: 'Yo Maps, Dizmo & Chanda Na Kay', desc: 'Relatable storytelling, grassroots warmth and grit' }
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
  const cardRef = useRef<FrequencyCardHandle | null>(null);

  const [step, setStep] = useState<number>(1);
  const [nickname, setNickname] = useState('');
  const [city, setCity] = useState(CITIES[0]);
  const [ageBracket, setAgeBracket] = useState(AGES[1]);
  const [music, setMusic] = useState(MUSIC_VIBES[0].id);
  const [binge, setBinge] = useState(BINGE_CHOICES[0].id);
  const [moneyInstinct, setMoneyInstinct] = useState(MONEY_INSTINCTS[0].id);
  const [copied, setCopied] = useState(false);

  const matchedWord: FrequencyWord = determineFrequencyWord({
    music,
    binge,
    moneyInstinct,
    socialVibe: city
  });

  const selectedMusicLabel = MUSIC_VIBES.find(m => m.id === music)?.label ?? 'Melodic Hip-Hop & R&B';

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

  return (
    <Layout>
      <div className="min-h-screen pt-28 pb-20 px-4 flex flex-col items-center justify-center relative overflow-hidden">
        {/* Ambient Emerald Lighting */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[140px] pointer-events-none" />

        <div className="w-full max-w-xl relative z-10">
          <AnimatePresence mode="wait">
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
                  There are over 20 million Zambians. Answer 5 fast questions to uncover your frequency word and find who actually thinks, reacts, and listens like you.
                </p>

                <div className="pt-4 flex justify-center">
                  <Button
                    onClick={() => setStep(2)}
                    size="lg"
                    className="rounded-full px-8 h-12 font-semibold text-base gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20 active:scale-[0.98]"
                  >
                    <span>Start in 60 Seconds</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="rounded-3xl border border-border/80 bg-card/80 backdrop-blur-xl p-6 sm:p-8 space-y-6 shadow-2xl"
              >
                <div>
                  <span className="text-xs font-semibold text-primary uppercase tracking-wider">Step 1 of 3</span>
                  <h2 className="text-xl font-bold text-foreground mt-1">Who is taking the test?</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">Your nickname is stamped onto your card.</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-foreground block mb-1.5">Your First Name or Nickname</label>
                    <Input
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      placeholder="e.g. Mwape"
                      className="rounded-xl h-11 bg-background"
                      maxLength={20}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-foreground block mb-1.5">Your Town / City</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="rounded-3xl border border-border/80 bg-card/80 backdrop-blur-xl p-6 sm:p-8 space-y-6 shadow-2xl"
              >
                <div>
                  <span className="text-xs font-semibold text-primary uppercase tracking-wider">Step 2 of 3</span>
                  <h2 className="text-xl font-bold text-foreground mt-1">What frequency are you tuned to?</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">Pick what resonates most right now.</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-foreground block mb-2 flex items-center gap-1.5">
                      <Music className="w-3.5 h-3.5 text-primary" />
                      Your Music Vibe
                    </label>
                    <div className="space-y-2">
                      {MUSIC_VIBES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMusic(m.id)}
                          className={`w-full text-left p-3 rounded-2xl border transition-all ${
                            music === m.id
                              ? 'border-primary bg-primary/10 text-foreground'
                              : 'border-border/60 bg-muted/30 text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          <div className="text-xs font-bold text-foreground">{m.label}</div>
                          <div className="text-[11px] text-muted-foreground mt-0.5">{m.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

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
                              ? 'border-primary bg-primary/10 text-foreground'
                              : 'border-border/60 bg-muted/30 text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          <div className="text-xs font-bold text-foreground">{b.label}</div>
                          <div className="text-[10px] text-muted-foreground mt-0.5">{b.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => setStep(2)} className="rounded-full flex-1">Back</Button>
                  <Button onClick={() => setStep(4)} className="rounded-full flex-[2]">Next</Button>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="rounded-3xl border border-border/80 bg-card/80 backdrop-blur-xl p-6 sm:p-8 space-y-6 shadow-2xl"
              >
                <div>
                  <span className="text-xs font-semibold text-primary uppercase tracking-wider">Step 3 of 3</span>
                  <h2 className="text-xl font-bold text-foreground mt-1">The Reflex Test</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">You unexpectedly receive an extra K800 this Friday.</p>
                </div>

                <div className="space-y-2.5">
                  {MONEY_INSTINCTS.map((instinct) => (
                    <button
                      key={instinct.id}
                      type="button"
                      onClick={() => setMoneyInstinct(instinct.id)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all ${
                        moneyInstinct === instinct.id
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-border/60 bg-muted/30 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <div className="text-sm font-bold text-foreground">{instinct.label}</div>
                      <div className="text-xs text-muted-foreground mt-1">{instinct.desc}</div>
                    </button>
                  ))}
                </div>

                <Button
                  onClick={() => setStep(5)}
                  size="lg"
                  className="w-full rounded-full h-12 font-bold text-base bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20"
                >
                  <Sparkles className="w-4 h-4 mr-1.5" />
                  <span>Reveal My Frequency Word</span>
                </Button>
              </motion.div>
            )}

            {step === 5 && (
              <motion.div
                key="step5"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6"
              >
                {/* Result Card Preview */}
                <div className="rounded-3xl border border-border/80 bg-card/90 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl space-y-6 text-center">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
                    <Sparkles className="w-3 h-3" />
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

                  <div className="rounded-2xl border border-border/60 bg-muted/30 p-4 text-left text-xs space-y-1.5 max-w-md mx-auto">
                    <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2">Frequency DNA</div>
                    <div className="text-foreground"><span className="text-muted-foreground">Sound:</span> {selectedMusicLabel}</div>
                    <div className="text-foreground"><span className="text-muted-foreground">Pace:</span> {matchedWord.traits[0]}</div>
                    <div className="text-foreground"><span className="text-muted-foreground">Reflex:</span> {matchedWord.traits[1]}</div>
                  </div>

                  {/* The Status Caption Box */}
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

                  {/* Actions */}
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

                {/* Hidden Generator Canvas */}
                <FrequencyCardCanvas
                  ref={cardRef}
                  nickname={nickname || 'Learner'}
                  city={city}
                  ageBracket={ageBracket}
                  word={matchedWord}
                  soundSnippet={selectedMusicLabel}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Layout>
  );
}
