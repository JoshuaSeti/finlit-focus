import React, { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Award, Gamepad2, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { haptics } from '@/lib/haptics';

interface Props {
  protegeName: string;
  mentorshipScore: number;
  personalScore: number;
  protectedKwacha: number;
  verdict: string;
  nextModule?: { slug: string; title: string } | null;
  onClaimCertificate: (score: number) => void;
  onEnterSimulator: () => void;
  onContinueNextLesson: () => void;
  onReturnToLessons: () => void;
}

// FinLit brand palette: FinLit Primary Green at 126°
const FINLIT_COLORS = [
  'hsl(126, 72%, 55%)', // FinLit Primary Green
  'hsl(130, 70%, 42%)',
  'hsl(135, 65%, 32%)',
  '#f59e0b',            // Amber accent
  '#ffffff',
  'hsl(128, 35%, 75%)',
];

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

// Dynamic tier color: Full FinLit green (100%) down to crimson red (lowest)
export const getScoreTier = (score: number) => {
  const val = Math.min(100, Math.max(0, score));

  if (val >= 85) {
    return {
      stroke: 'hsl(var(--primary))', // FinLit Primary Green (126°)
      glow: 'hsl(var(--primary) / 0.55)',
      text: 'text-primary',
      badge: 'Top Tier!',
      badgeBg: 'bg-primary/10 text-primary border-primary/25',
    };
  }
  if (val >= 70) {
    return {
      stroke: 'hsl(96, 72%, 46%)', // Lime green
      glow: 'hsl(96, 72%, 46% / 0.45)',
      text: 'text-lime-500 dark:text-lime-400',
      badge: 'Strong Alignment',
      badgeBg: 'bg-lime-500/10 text-lime-600 dark:text-lime-400 border-lime-500/25',
    };
  }
  if (val >= 50) {
    return {
      stroke: 'hsl(40, 95%, 48%)', // Warm Amber / Gold
      glow: 'hsl(40, 95%, 48% / 0.45)',
      text: 'text-amber-500 dark:text-amber-400',
      badge: 'Balanced Foundation',
      badgeBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25',
    };
  }
  if (val >= 30) {
    return {
      stroke: 'hsl(22, 92%, 52%)', // Tangerine Orange
      glow: 'hsl(22, 92%, 52% / 0.45)',
      text: 'text-orange-500 dark:text-orange-400',
      badge: 'Developing Awareness',
      badgeBg: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/25',
    };
  }
  return {
    stroke: 'hsl(0, 84%, 58%)', // Crimson Red
    glow: 'hsl(0, 84%, 58% / 0.45)',
    text: 'text-rose-500 dark:text-rose-400',
    badge: 'Needs Realignment',
    badgeBg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25',
  };
};

const useCountUp = (target: number, duration = 1600, delay = 300) => {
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
/* Confetti Shower                                                    */
/* ------------------------------------------------------------------ */

interface Particle {
  id: number;
  startX: number;
  startY: number;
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

const buildParticles = (): Particle[] => {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 500;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const out: Particle[] = [];
  let id = 0;

  for (let i = 0; i < 85; i++) {
    const fromLeft = i % 2 === 0;
    const startX = fromLeft ? rand(-20, vw * 0.25) : rand(vw * 0.75, vw + 20);
    const startY = rand(-40, vh * 0.35);
    const endX = fromLeft ? startX + rand(vw * 0.4, vw * 0.9) : startX - rand(vw * 0.4, vw * 0.9);
    const endY = startY + rand(vh * 0.5, vh * 0.95);

    out.push({
      id: id++,
      startX,
      startY,
      endX,
      endY,
      color: pick(FINLIT_COLORS),
      w: rand(8, 13),
      h: rand(10, 20),
      round: Math.random() < 0.25,
      rot: rand(540, 1440) * (Math.random() < 0.5 ? -1 : 1),
      delay: rand(0, 0.35),
      dur: rand(2.2, 3.2),
    });
  }
  return out;
};

/* ------------------------------------------------------------------ */
/* Sliding Ribbons                                                    */
/* ------------------------------------------------------------------ */

const CelebratoryRibbons: React.FC = () => {
  const tickerText = 'FINLIT VERIFIED ★ KWACHA DEFENDED ★ DISCIPLINE HONORED ★ LEVEL UNLOCKED ★ ';

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-30 select-none">
      <motion.div
        initial={{ x: '-130%', rotate: -3.5, opacity: 0 }}
        animate={{
          x: ['-130%', '-2%', '-2%', '140%'],
          opacity: [0, 1, 1, 0],
          rotate: [-3.5, -3.5, -3.5, -2],
        }}
        transition={{
          duration: 3.2,
          times: [0, 0.22, 0.78, 1],
          ease: [0.16, 1, 0.3, 1],
          delay: 0.15,
        }}
        className="absolute top-48 sm:top-56 -left-12 w-[140vw] bg-neutral-950/90 dark:bg-black/95 border-y border-primary/40 py-2 sm:py-2.5 shadow-2xl backdrop-blur-md flex items-center justify-center"
      >
        <span className="text-[11px] sm:text-xs font-black uppercase tracking-[0.25em] text-primary whitespace-nowrap">
          ZAMBIA KUCHALOOOOOOOOO!!!
        </span>
      </motion.div>

      <motion.div
        initial={{ x: '130%', rotate: 3, opacity: 0 }}
        animate={{
          x: ['130%', '-6%', '-6%', '-140%'],
          opacity: [0, 1, 1, 0],
          rotate: [3, 3, 3, 2],
        }}
        transition={{
          duration: 3.4,
          times: [0, 0.22, 0.78, 1],
          ease: [0.16, 1, 0.3, 1],
          delay: 0.25,
        }}
        className="absolute top-64 sm:top-72 -left-12 w-[145vw] bg-primary text-primary-foreground font-mono py-1.5 shadow-xl flex items-center overflow-hidden border-y border-white/20"
      >
        <motion.div
          animate={{ x: ['0%', '-50%'] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
          className="whitespace-nowrap text-[11px] font-bold tracking-widest text-primary-foreground"
        >
          {tickerText.repeat(8)}
        </motion.div>
      </motion.div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Tiered Chronometer Score Dial                                      */
/* ------------------------------------------------------------------ */

const RING_R = 64;
const RING_C = 2 * Math.PI * RING_R;

const ScoreRing: React.FC<{ score: number; onTap: () => void }> = ({ score, onTap }) => {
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
      whileTap={{ scale: 0.95 }}
      whileHover={{ scale: 1.02 }}
      initial={{ scale: 0.85, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 18, delay: 0.15 }}
      className="relative mx-auto w-44 h-44 sm:w-52 sm:h-52 cursor-pointer outline-none rounded-full flex items-center justify-center bg-card/75 backdrop-blur-md shadow-lg border border-border/70"
    >
      <svg viewBox="0 0 160 160" className="absolute inset-0 w-full h-full -rotate-90">
        {/* Subtle chronometer tick marks */}
        {Array.from({ length: 24 }).map((_, i) => {
          const angle = (i * 360) / 24;
          return (
            <line
              key={i}
              x1="80"
              y1="9"
              x2="80"
              y2={i % 6 === 0 ? "14" : "12"}
              stroke="currentColor"
              className={i % 6 === 0 ? "text-muted-foreground/35" : "text-muted-foreground/20"}
              strokeWidth={i % 6 === 0 ? "1.5" : "1"}
              transform={`rotate(${angle} 80 80)`}
            />
          );
        })}

        {/* Outer neutral track */}
        <circle
          cx="80"
          cy="80"
          r={RING_R}
          fill="none"
          stroke="currentColor"
          className="text-muted/30"
          strokeWidth="8"
        />

        {/* Tier-colored dynamic progress line */}
        <motion.circle
          cx="80"
          cy="80"
          r={RING_R}
          fill="none"
          stroke={tier.stroke}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={RING_C}
          initial={{ strokeDashoffset: RING_C }}
          animate={{ strokeDashoffset: RING_C * (1 - score / 100) }}
          transition={{ duration: 1.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
          style={{
            filter: `drop-shadow(0 0 8px ${tier.glow})`,
            transition: 'stroke 0.35s ease, filter 0.35s ease',
          }}
        />
      </svg>

      <div className="relative z-10 flex flex-col items-center justify-center">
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
  mentorshipScore,
  personalScore,
  nextModule,
  onClaimCertificate,
  onEnterSimulator,
  onContinueNextLesson,
  onReturnToLessons,
}) => {
  const reduce = !!useReducedMotion();
  const aggregateScore = Math.min(100, Math.max(0, Math.round((mentorshipScore + personalScore) / 2)));
  const finalTier = getScoreTier(aggregateScore);

  const [particles, setParticles] = useState<Particle[]>([]);

  const fireParticles = useCallback(() => {
    if (reduce) return;
    setParticles(buildParticles());
    const t = window.setTimeout(() => setParticles([]), 3400);
    return () => window.clearTimeout(t);
  }, [reduce]);

  useEffect(() => {
    fireParticles();
  }, [fireParticles]);

  return (
    <div className="relative w-full max-w-lg mx-auto flex flex-col items-center overflow-x-clip px-2 sm:px-0">
      {/* Sliding Celebration Ribbons */}
      {!reduce && <CelebratoryRibbons />}

      {/* Cross-Screen Confetti Shower */}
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
                x: [p.startX, (p.startX + p.endX) / 2, p.endX],
                y: [p.startY, p.endY],
                rotate: p.rot,
                opacity: [0, 1, 1, 0],
              }}
              transition={{
                duration: p.dur,
                delay: p.delay,
                ease: 'easeOut',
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
        {/* Header: Clean Editorial Title */}
        <div className="text-center space-y-2 pt-2">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            Lesson Complete
          </h2>

          <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
            You completed the principle, guided {protegeName}, and held discipline in your hot-seat.
          </p>
        </div>

        {/* Center Scorecard Surface */}
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 18, delay: 0.1 }}
          className="relative bg-card/90 backdrop-blur-lg border border-border/80 rounded-3xl p-5 sm:p-7 text-center space-y-4 shadow-xl shadow-black/5"
        >
          <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${finalTier.badgeBg}`}>
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{finalTier.badge}</span>
          </div>

          <ScoreRing score={aggregateScore} onTap={fireParticles} />

          <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed pt-2 border-t border-border/50">
            {aggregateScore >= 80
              ? `Outstanding practical execution. The standard you advised ${protegeName} to keep is the exact one you honored in the hot-seat.`
              : `Solid effort. Your decisions established the foundation needed to handle real-world Kwacha constraints.`}
          </p>
        </motion.div>

        {/* Button Hierarchy */}
        <div className="w-full space-y-3 pt-2">
          {/* 1. HERO ACTION: Claim Official Certificate */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
          >
            <Button
              onClick={() => {
                haptics.certClaim();
                onClaimCertificate(aggregateScore);
              }}
              size="lg"
              className="relative w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-2xl min-h-[4rem] h-auto p-4 shadow-lg shadow-primary/25 hover:shadow-xl transition-all duration-200 border border-primary-foreground/20 flex items-center justify-between gap-3 text-left group overflow-hidden"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-primary-foreground/15 flex items-center justify-center shrink-0 border border-primary-foreground/20">
                  <Award className="w-5 h-5 text-primary-foreground stroke-[2.5]" />
                </div>
                <div className="min-w-0">
                  <div className="text-base sm:text-lg font-extrabold tracking-tight leading-tight text-primary-foreground truncate">
                    Claim Official Certificate
                  </div>
                  <div className="text-xs font-semibold text-primary-foreground/80 flex items-center gap-1.5 mt-0.5">
                    <span>FinLit Verified</span>
                    <span>•</span>
                    <span>{aggregateScore}% Score</span>
                  </div>
                </div>
              </div>

              <div className="w-8 h-8 rounded-full bg-primary-foreground/15 flex items-center justify-center shrink-0 group-hover:translate-x-1 transition-transform">
                <ArrowRight className="w-4 h-4 text-primary-foreground" />
              </div>
            </Button>
          </motion.div>

          {/* 2. SECONDARY: Continue to Next Lesson */}
          {nextModule ? (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
              <Button
                onClick={() => {
                  haptics.tap();
                  onContinueNextLesson();
                }}
                variant="outline"
                size="lg"
                className="w-full rounded-2xl min-h-[3.5rem] h-auto py-3 px-4 border-border/80 hover:bg-secondary/70 flex items-center justify-between gap-3 text-left transition-all active:scale-[0.98]"
              >
                <div className="min-w-0 flex-1">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Next Lesson
                  </span>
                  <span className="block text-sm font-semibold text-foreground truncate mt-0.5">
                    {nextModule.title}
                  </span>
                </div>
                <div className="w-7 h-7 rounded-full bg-muted/60 flex items-center justify-center shrink-0">
                  <ArrowRight className="w-3.5 h-3.5 text-foreground" />
                </div>
              </Button>
            </motion.div>
          ) : null}

          {/* 3. TERTIARY UTILITIES: Simulator & Lessons Path */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1"
          >
            <Button
              onClick={() => {
                haptics.tap();
                onEnterSimulator();
              }}
              variant="outline"
              className="rounded-xl h-12 border-border/70 font-medium text-xs sm:text-sm flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <Gamepad2 className="w-4 h-4 text-primary" />
              <span>Enter Simulator</span>
            </Button>

            <Button
              onClick={() => {
                haptics.tap();
                onReturnToLessons();
              }}
              variant="ghost"
              className="rounded-xl h-12 text-muted-foreground hover:text-foreground text-xs sm:text-sm flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <span>Back to Lessons</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
};
