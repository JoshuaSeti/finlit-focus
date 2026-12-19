import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Compass, ArrowRight, CheckCircle2, MessageSquare, Lock, ArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

const GUEST_STORAGE_KEY = 'finlit:guest_fin_prompts';
const MAX_GUEST_PROMPTS = 2;

const SAMPLE_PROMPTS = [
  'How does ZRA Turnover Tax work?',
  'How do Bank of Zambia policy rates affect my bank loan?',
  'What are the steps to register a small business with PACRA?',
  'What is a practical emergency fund target in Kwacha?',
  'How can I become a millionaire in 30 days?',
];

export function FinHomeAskSection() {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [waitPhase, setWaitPhase] = useState<0 | 1 | 2>(0);
  const [promptsUsed, setPromptsUsed] = useState(0);
  const isGuestExhausted = !user && remainingGuestPrompts <= 0;
  const [answer, setAnswer] = useState<string | null>(null);
  const [sources, setSources] = useState<{ title?: string; kind?: string }[]>([]);
  const [sampleIndex, setSampleIndex] = useState(0);
  const [isFocused, setIsFocused] = useState(false);

  // Cycle placeholder prompt every 4 seconds unless user is typing or focused
  useEffect(() => {
    if (isFocused || query.trim() || loading || isGuestExhausted) return;
    const timer = window.setInterval(() => {
      setSampleIndex((prev) => (prev + 1) % SAMPLE_PROMPTS.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [isFocused, query, loading, isGuestExhausted]);

  const currentSample = SAMPLE_PROMPTS[sampleIndex];

  useEffect(() => {
    if (!user) {
      const stored = localStorage.getItem(GUEST_STORAGE_KEY);
      setPromptsUsed(stored ? parseInt(stored, 10) || 0 : 0);
    }
  }, [user]);

  useEffect(() => {
    if (!loading) {
      setWaitPhase(0);
      return;
    }
    const t1 = window.setTimeout(() => setWaitPhase(1), 3500);
    const t2 = window.setTimeout(() => setWaitPhase(2), 10000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [loading]);

  const remainingGuestPrompts = Math.max(0, MAX_GUEST_PROMPTS - promptsUsed);
  

  const handleAsk = async (promptToAsk?: string) => {
    const text = (promptToAsk || query).trim();
    if (!text || loading) return;

    if (!user && promptsUsed >= MAX_GUEST_PROMPTS) {
      return;
    }

    setLoading(true);
    setAnswer(null);
    setSources([]);

    try {
      const guestId = user?.id || localStorage.getItem('finlit:guest_id') || `guest_${Date.now()}`;
      if (!localStorage.getItem('finlit:guest_id')) {
        localStorage.setItem('finlit:guest_id', guestId);
      }

      const { data, error } = await supabase.functions.invoke('fin-buddy', {
        body: {
          message: text,
          guestId: user ? undefined : guestId,
        },
      });

      if (error) throw error;

      setAnswer(data?.reply || "I couldn't put an answer together right now. Please try again shortly.");
      setSources(data?.sources || []);

      if (!user) {
        const nextUsed = promptsUsed + 1;
        setPromptsUsed(nextUsed);
        localStorage.setItem(GUEST_STORAGE_KEY, String(nextUsed));
      }
    } catch (err: any) {
      let body: any = null;
      try {
        body = await err?.context?.json?.();
      } catch { /* ignore */ }

      const friendly = body?.code === 'limit_reached' || body?.code === 'busy' || body?.code === 'unavailable';
      setAnswer(
        friendly
          ? body.error
          : "Fin is temporarily connecting to live sources. You can also message Fin directly on WhatsApp at +260 958 213 083."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="relative py-12 md:py-16 bg-gradient-to-b from-background via-muted/20 to-background border-b border-border/40 overflow-hidden">
      <div
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-primary/10 rounded-full blur-[120px] -z-10"
        aria-hidden="true"
      />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
        <div className="text-center space-y-3 mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span>FinLit AI Mentor</span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Meet Fin. Your 24/7 Zambian Money Mentor.
          </h2>

          <p className="text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Accurate answers based on the Zambian economic landscape. From taxes, currency dynamics, and Bank of Zambia
            policies to business registration and daily savings—grounded in official records and practical context.
          </p>
        </div>

        <div className="relative">
                   <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk();
            }}
            className="group relative flex items-center gap-3 pl-4 pr-1.5 py-1.5 rounded-full bg-card/90 dark:bg-card/60 backdrop-blur-2xl border border-border/70 shadow-lg hover:border-primary/40 focus-within:border-primary/60 transition-all max-w-2xl mx-auto"
          >
            <img
              src="/finlit-logo.png"
              alt="Fin"
              className="w-7 h-7 object-contain shrink-0"
            />

            <span className="font-bold text-foreground text-sm sm:text-base shrink-0">
              Ask Fin
            </span>

                       <div className="relative flex-1 min-w-0 flex items-center">
              <input
                type="text"
                value={query}
                disabled={isGuestExhausted || loading}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full bg-transparent text-xs sm:text-sm text-foreground focus:outline-none disabled:opacity-60 relative z-10"
              />

              <AnimatePresence mode="wait">
                {!query && (
                  <motion.span
                    key={isGuestExhausted ? 'exhausted' : sampleIndex}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: isFocused ? 0.3 : 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.35, ease: 'easeOut' }}
                    className="pointer-events-none absolute inset-y-0 left-0 flex items-center select-none truncate text-xs sm:text-sm text-muted-foreground/80 pr-2"
                  >
                    {isGuestExhausted
                      ? 'Free guest questions used. Unlock access below.'
                      : currentSample}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>


            <button
              type="submit"
              disabled={loading || !query.trim() || isGuestExhausted}
              aria-label="Ask Fin"
              className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-sm transition-transform hover:scale-105 active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
            >
              <ArrowUp className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.5} />
            </button>
          </form>


          {!user && (
            <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-2 px-2">
              <span>
                {isGuestExhausted ? (
                  <span className="text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    2 of 2 free questions used
                  </span>
                ) : (
                  <span>
                    {remainingGuestPrompts} free {remainingGuestPrompts === 1 ? 'question' : 'questions'} remaining for
                    first-time visitors
                  </span>
                )}
              </span>
              <a
                href="https://wa.me/260958213083"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-primary transition-colors flex items-center gap-1"
              >
                <MessageSquare className="w-3 h-3 text-emerald-500" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          )}
        </div>

        {/* Calm Apple-style progress assurance when HIGH thinking takes a moment */}
        <AnimatePresence>
          {loading && waitPhase > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-5 flex items-center justify-center"
            >
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-card/80 backdrop-blur-xl border border-border/70 shadow-sm text-xs text-muted-foreground">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                <span>
                  {waitPhase === 1
                    ? 'Reading FinLit guides and Zambian reference figures…'
                    : 'Thinking deeply to put together a thorough answer…'}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!isGuestExhausted && !loading && (
          <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
            {SAMPLE_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                onClick={() => {
                  setQuery(prompt);
                  handleAsk(prompt);
                }}
                className="text-xs px-3 py-1.5 rounded-full bg-card/60 dark:bg-card/40 border border-border/60 hover:border-primary/40 text-muted-foreground hover:text-foreground transition-all shadow-2xs text-left"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        <AnimatePresence>
          {answer && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mt-6 p-5 sm:p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4"
            >
              <div className="flex items-center gap-2.5 text-xs text-primary font-semibold">
                <span className="w-2 h-2 rounded-full bg-primary" />
                <span>Fin's Answer</span>
              </div>

              <div className="text-sm sm:text-base leading-relaxed text-foreground whitespace-pre-wrap">
                {answer}
              </div>

              {sources.length > 0 && (
                <div className="pt-3 border-t border-border/40 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-medium">Sources:</span>
                  {sources.map((s, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded-md bg-muted text-[11px]">
                      {s.title || 'Zambian Economic Reference'}
                    </span>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {isGuestExhausted && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 p-6 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 backdrop-blur-xl text-center space-y-4 shadow-sm"
          >
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-bold text-foreground">
                Unlock 24/7 Unlimited Access to Fin
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-lg mx-auto leading-relaxed">
                You've experienced Fin! Subscribe to FinLit for only K20/month for unlimited questions on Web &
                WhatsApp, 30+ interactive lesson modules, and officially verified certificates.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Button asChild className="w-full sm:w-auto gap-2 rounded-xl">
                <a href="/diagnostic">
                  <span>Start Free Placement Test</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </Button>

              <Button asChild variant="outline" className="w-full sm:w-auto gap-2 rounded-xl border-emerald-500/30">
                <a href="/pricing">
                  <span>View Membership Plan (K20/mo)</span>
                </a>
              </Button>

              <Button asChild variant="ghost" className="w-full sm:w-auto gap-2 rounded-xl text-xs text-muted-foreground">
                <a href="https://wa.me/260958213083" target="_blank" rel="noopener noreferrer">
                  <MessageSquare className="w-4 h-4 text-emerald-500" />
                  <span>Chat on WhatsApp</span>
                </a>
              </Button>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
