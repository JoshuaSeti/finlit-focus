import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Award, Gamepad2, ArrowRight, Search, Compass, ArrowUp, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { haptics } from '@/lib/haptics';

interface Props {
  protegeName: string;
  score: number;
  nextModule?: { slug: string; title: string } | null;
  onClaimCertificate: (score: number) => void;
  onEnterSimulator: () => void;
  onContinueNextLesson: () => void;
  onReturnToLessons: () => void;
  onAskFin?: (query: string) => void;
}

const FINLIT_COLORS = [
  'hsl(126, 72%, 55%)', // FinLit Primary Green
  'hsl(130, 70%, 42%)',
  '#fbbf24',            // Gold
  '#ffffff',            // White
  'hsl(140, 60%, 25%)',
  'hsl(128, 35%, 75%)',
];

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

export const getScoreTier = (score: number) => {
  const val = Math.min(100, Math.max(0, score));

  if (val >= 85) {
    return {
      stroke: 'hsl(var(--primary))',
      glow: 'hsl(var(--primary) / 0.55)',
      text: 'text-primary',
      badge: 'Whaaaaat!',
    };
  }
  if (val >= 70) {
    return {
      stroke: 'hsl(96, 72%, 46%)',
      glow: 'hsl(96, 72%, 46% / 0.45)',
      text: 'text-lime-500 dark:text-lime-400',
      badge: 'Locked in!',
    };
  }
  if (val >= 50) {
    return {
      stroke: 'hsl(40, 95%, 48%)',
      glow: 'hsl(40, 95%, 48% / 0.45)',
      text: 'text-amber-500 dark:text-amber-400',
      badge: 'Levels!',
    };
  }
  if (val >= 30) {
    return {
      stroke: 'hsl(22, 92%, 52%)',
      glow: 'hsl(22, 92%, 52% / 0.45)',
      text: 'text-orange-500 dark:text-orange-400',
      badge: 'Developing Awareness',
    };
  }
  return {
    stroke: 'hsl(0, 84%, 58%)',
    glow: 'hsl(0, 84%, 58% / 0.45)',
    text: 'text-rose-500 dark:text-rose-400',
    badge: 'Needs Realignment',
  };
};

const useCountUp = (target: number, duration = 1200, delay = 200) => {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let raf = 0;
    let start = 0;
    const t = window.setTimeout(() => {
      const step = (ts: number) => {
        if (!start) start = ts;
        const p = Math.min(1, (ts - start) / duration);
        setValue(Math.round(target * (1 - Math.pow(1 - p, 4))));
        if (p < 1) {
          raf = requestAnimationFrame(step);
        } else {
          haptics.longScoreReveal();
        }
      };
      raf = requestAnimationFrame(step);
    }, delay);
    return () => {
      window.clearTimeout(t);
      cancelAnimationFrame(raf);
    };
  }, [target, duration, delay]);
  return value;
};

/* ------------------------------------------------------------------ */
/* Dual Corner Confetti Cannons                                       */
/* ------------------------------------------------------------------ */

interface Particle {
  id: number;
  startX: number;
  startY: number;
  midX: number;
  midY: number;
  endX: number;
  endY: number;
  color: string;
  w: number;
  h: number;
  rot: number;
  delay: number;
  dur: number;
  round: boolean;
}

const buildCornerParticles = (): Particle[] => {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 500;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const out: Particle[] = [];
  let id = 0;

  for (let i = 0; i < 90; i++) {
    const fromLeft = i % 2 === 0;
    const startX = fromLeft ? rand(-10, vw * 0.15) : rand(vw * 0.85, vw + 10);
    const startY = vh + 10;
    const midX = fromLeft ? rand(vw * 0.2, vw * 0.65) : rand(vw * 0.35, vw * 0.8);
    const midY = rand(vh * 0.15, vh * 0.45);
    const endX = midX + rand(-vw * 0.15, vw * 0.15);
    const endY = vh + rand(20, 60);

    out.push({
      id: id++,
      startX,
      startY,
      midX,
      midY,
      endX,
      endY,
      color: pick(FINLIT_COLORS),
      w: rand(8, 14),
      h: rand(12, 22),
      round: Math.random() < 0.3,
      rot: rand(720, 1800) * (Math.random() < 0.5 ? -1 : 1),
      delay: rand(0, 0.25),
      dur: rand(2.4, 3.4),
    });
  }
  return out;
};

/* ------------------------------------------------------------------ */
/* 180° Semi-Circle Speedometer Gauge                                 */
/* ------------------------------------------------------------------ */

const ARC_LEN = Math.PI * 76;

const SemiCircleGauge: React.FC<{ score: number; onTap: () => void }> = ({ score, onTap }) => {
  const shown = useCountUp(score);
  const tier = getScoreTier(shown);

  return (
    <motion.button
      type="button"
      onClick={() => {
        haptics.longScoreReveal();
        onTap();
      }}
      aria-label={`Score ${score} percent. Tap to celebrate again`}
      whileTap={{ scale: 0.97 }}
      whileHover={{ scale: 1.02 }}
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 240, damping: 18, delay: 0.1 }}
      className="relative mx-auto w-64 h-40 sm:w-72 sm:h-44 cursor-pointer outline-none flex flex-col items-center justify-end pb-3 select-none"
    >
      <svg viewBox="0 0 200 120" className="absolute inset-0 w-full h-full overflow-visible">
        {/* Neutral Track */}
        <path
          d="M 24,100 A 76,76 0 0,1 176,100"
          fill="none"
          stroke="currentColor"
          className="text-muted/20"
          strokeWidth="11"
          strokeLinecap="round"
        />

        {/* Tier-Colored Progress Arc */}
        <motion.path
          d="M 24,100 A 76,76 0 0,1 176,100"
          fill="none"
          stroke={tier.stroke}
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={ARC_LEN}
          initial={{ strokeDashoffset: ARC_LEN }}
          animate={{ strokeDashoffset: ARC_LEN * (1 - score / 100) }}
          transition={{ duration: 1.4, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          style={{
            filter: `drop-shadow(0 0 10px ${tier.glow})`,
            transition: 'stroke 0.35s ease, filter 0.35s ease',
          }}
        />
      </svg>

      {/* Centered Tabular Score */}
      <div className="relative z-10 flex flex-col items-center justify-center -mb-1">
        <div className="text-5xl sm:text-6xl font-black text-foreground tracking-tight font-mono tabular-nums leading-none">
          {shown}
          <span className={`${tier.text} text-2xl sm:text-3xl font-sans font-bold ml-0.5 transition-colors duration-300`}>
            %
          </span>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-2">
          FinLit Score
        </span>
      </div>
    </motion.button>
  );
};

/* ------------------------------------------------------------------ */
/* Main Alignment Scorecard Component                                 */
/* ------------------------------------------------------------------ */

export const AlignmentScorecard: React.FC<Props> = ({
  protegeName,
  score,
  nextModule,
  onClaimCertificate,
  onEnterSimulator,
  onContinueNextLesson,
  onReturnToLessons,
  onAskFin,
}) => {

  const reduce = !!useReducedMotion();
  const aggregateScore = Math.min(100, Math.max(0, Math.round(score)));
  const finalTier = getScoreTier(aggregateScore);
    const REVISION_PROMPTS = [
    'Can you summarize the key takeaways from this lesson?',
    'What real-life mistakes do people make with this topic in Zambia?',
    'Quiz me on the main concept I just learned',
    'How do I apply this to my budget this month?', // <--- Add this comma
    'How cool is the FinLit Team?',
  ];

  const [sampleIndex, setSampleIndex] = useState(0);
  const [finQuery, setFinQuery] = useState('');
  const [isFinFocused, setIsFinFocused] = useState(false);

  useEffect(() => {
    if (isFinFocused || finQuery.trim()) return;
    const timer = window.setInterval(() => {
      setSampleIndex((prev) => (prev + 1) % REVISION_PROMPTS.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [isFinFocused, finQuery]);

  const currentRevisionPrompt = REVISION_PROMPTS[sampleIndex];

  const [particles, setParticles] = useState<Particle[]>([]);

  const fireCannons = useCallback(() => {
    if (reduce) return;
    haptics.success();
    setParticles(buildCornerParticles());
    const t = window.setTimeout(() => setParticles([]), 3800);
    return () => window.clearTimeout(t);
  }, [reduce]);

  useEffect(() => {
    fireCannons();
  }, [fireCannons]);

  return (
    <div className="relative w-full max-w-lg mx-auto flex flex-col items-center overflow-x-clip px-2 sm:px-0">
      {/* Dual Corner Cannon Confetti */}
      {!reduce && (
        <div className="fixed inset-0 pointer-events-none z-[60] overflow-hidden" aria-hidden>
          {particles.map((p) => (
            <motion.div
              key={p.id}
              className="absolute"
              style={{
                left: 0,
                top: 0,
                width: p.w,
                height: p.h,
                background: p.color,
                borderRadius: p.round ? 999 : 2,
              }}
              initial={{ x: p.startX, y: p.startY, opacity: 0 }}
              animate={{
                x: [p.startX, p.midX, p.endX],
                y: [p.startY, p.midY, p.endY],
                rotate: p.rot,
                opacity: [0, 1, 1, 0],
              }}
              transition={{
                duration: p.dur,
                delay: p.delay,
                ease: [0.22, 1, 0.36, 1],
              }}
            />
          ))}
        </div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full flex flex-col gap-5 py-4 pb-12 font-sans"
      >
        {/* Header */}
        <div className="text-center space-y-1.5 pt-2">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            Lesson Complete
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
            You completed the principle, guided {protegeName}, and held discipline in your decisions.
          </p>
        </div>

        {/* Center Scorecard Card with Ambient Bloom */}
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 18, delay: 0.1 }}
          className="relative bg-card/90 backdrop-blur-xl border border-border/80 rounded-3xl p-6 sm:p-7 text-center space-y-3 shadow-xl shadow-black/5 overflow-hidden"
        >
          {/* Ambient Glow */}
          <div
            className="absolute inset-0 pointer-events-none opacity-20 blur-2xl"
            style={{ background: 'radial-gradient(circle, hsl(var(--primary)) 0%, transparent 70%)' }}
            aria-hidden
          />

          {/* Apple-Style Glass Frosted Pill */}
          <div className="relative inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-semibold tracking-widest uppercase bg-background/60 backdrop-blur-md border border-foreground/10 text-muted-foreground shadow-sm">
            <span
              className="w-1.5 h-1.5 rounded-full animate-pulse"
              style={{ backgroundColor: finalTier.stroke }}
            />
            <span>{finalTier.badge}</span>
          </div>

          {/* 180° Semi-Circle Gauge */}
          <SemiCircleGauge score={aggregateScore} onTap={fireCannons} />

          <p className="relative text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed pt-2 border-t border-border/50">
            {aggregateScore >= 70
              ? `Outstanding practical execution. The standards you advised ${protegeName} to keep were honored throughout.`
              : `Solid effort. Your decisions established the foundation needed to handle real-world Kwacha constraints.`}
          </p>
        </motion.div>

         {/* Button Hierarchy — Focused Hero Action */}
        <div className="w-full space-y-3 pt-2">


          {/* Apple-Style Fin Revision Bar (Matching Module Top Bar) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            className="w-full"
          >
                      <form
              onSubmit={(e) => {
                e.preventDefault();
                const text = finQuery.trim() || currentRevisionPrompt;
                setFinQuery('');
                if (onAskFin) onAskFin(text);
              }}
              className="group w-full h-11 flex items-center gap-2.5 pl-3.5 pr-1.5 rounded-full bg-muted/70 hover:bg-muted/90 border border-border/60 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all focus-within:border-primary/50 focus-within:bg-muted"
            >
              <img
                src="/finlit-logo.png"
                alt="Fin"
                className="w-6 h-6 object-contain shrink-0"
              />
              <span className="font-semibold text-foreground text-sm shrink-0">Ask Fin</span>
              
              <div className="relative flex-1 min-w-0 flex items-center">
                <input
                  type="text"
                  name="finQuery"
                  value={finQuery}
                  onFocus={() => setIsFinFocused(true)}
                  onBlur={() => setIsFinFocused(false)}
                  onChange={(e) => setFinQuery(e.target.value)}
                  className="w-full bg-transparent text-xs text-foreground focus:outline-none relative z-10"
                />

                <AnimatePresence mode="wait">
                  {!finQuery && (
                    <motion.span
                      key={sampleIndex}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: isFinFocused ? 0.3 : 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.35, ease: 'easeOut' }}
                      className="pointer-events-none absolute inset-y-0 left-0 right-2 flex items-center select-none truncate text-xs text-muted-foreground pr-2 overflow-hidden"
                    >
                      {currentRevisionPrompt}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              <button
                type="submit"
                aria-label="Send question to Fin"
                className="h-8 w-8 shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center transition-transform group-hover:scale-105 active:scale-95"
              >
                <ArrowUp className="w-4 h-4" strokeWidth={2.5} />
              </button>
            </form>

          </motion.div>


          
          {/* HERO ACTION: Claim Official Certificate */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
          >
            <Button
              onClick={() => {
                haptics.certClaim();
                onClaimCertificate(aggregateScore);
              }}
              size="lg"
              className="relative w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-2xl min-h-[4.25rem] h-auto p-4 shadow-lg shadow-primary/20 hover:shadow-xl transition-all duration-200 border border-primary-foreground/15 flex items-center justify-between gap-3 text-left group overflow-hidden active:scale-[0.98]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-primary-foreground/15 flex items-center justify-center shrink-0 border border-primary-foreground/20">
                  <Award className="w-5 h-5 text-primary-foreground stroke-[2.5]" />
                </div>
                <div className="min-w-0">
                  <div className="text-base sm:text-lg font-extrabold tracking-tight leading-tight text-primary-foreground truncate">
                    Claim Official Certificate
                  </div>
                  <div className="text-xs font-medium text-primary-foreground/85 flex items-center gap-1.5 mt-0.5">
                    <span>FinLit Verified</span>
                    <span>•</span>
                    <span>{aggregateScore}% Score</span>
                  </div>
                </div>
              </div>

              <div className="w-9 h-9 rounded-full bg-primary-foreground/15 flex items-center justify-center shrink-0 group-hover:translate-x-1 transition-transform">
                <ArrowRight className="w-4 h-4 text-primary-foreground" />
              </div>
            </Button>
          </motion.div>

          {/* Secondary Actions: Practice Skills or Return to Lessons */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="flex items-center justify-center gap-2 pt-1 flex-wrap"
          >
            <Button
              onClick={() => {
                haptics.tap();
                onReturnToLessons();
              }}
              variant="outline"
              className="rounded-full h-10 px-4 font-semibold text-xs border-border/70 hover:bg-muted text-foreground flex items-center gap-1.5 active:scale-[0.98]"
            >
              <span>← Back to All Lessons</span>
            </Button>

           <Button
  onClick={() => {
    haptics.tap();
    onEnterSimulator();
  }}
  variant="ghost"
  className="rounded-full h-10 px-4 font-medium text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5 active:scale-[0.98]"
>
  <Zap className="w-3.5 h-3.5 text-primary fill-primary/20 shrink-0" />
  <span>Practice Real-World Skills</span>
  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 leading-none">
    Beta
  </span>
  <span className="text-muted-foreground text-xs">›</span>
</Button>

          </motion.div>

          
        </div>
      </motion.div>
    </div>
  );
};
