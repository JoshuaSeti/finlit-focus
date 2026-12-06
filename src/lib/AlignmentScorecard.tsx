import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Award, Gamepad2, ArrowRight, Sparkles, Trophy, CheckCircle2 } from 'lucide-react';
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

const COLORS = ['#059669', '#10b981', '#34d399', '#f59e0b', '#fbbf24', '#ffffff', '#047857'];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

const useCountUp = (target: number, duration = 1800, delay = 350) => {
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
          // Trigger the dramatic long vibration right as the final score slams in!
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
/* Directional Confetti Particles (Ecstatic, crisp physics)            */
/* ------------------------------------------------------------------ */

interface Particle {
  id: number;
  left: number;
  top: number;
  xk: number[];
  yk: number[];
  color: string;
  w: number;
  h: number;
  rot: number;
  delay: number;
  dur: number;
  round: boolean;
}

const buildParticles = (): Particle[] => {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 400;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 700;
  const out: Particle[] = [];
  let id = 0;

  for (let i = 0; i < 70; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const xEnd = rand(0.1, 0.75) * vw * side;
    out.push({
      id: id++,
      color: pick(COLORS),
      w: rand(7, 13),
      h: rand(10, 20),
      round: Math.random() < 0.25,
      rot: rand(360, 1080) * (Math.random() < 0.5 ? -1 : 1),
      left: side === 1 ? 5 : 95,
      top: 85,
      xk: [0, xEnd * 0.55, xEnd],
      yk: [0, -rand(0.45, 0.85) * vh, rand(0.1, 0.3) * vh],
      delay: rand(0, 0.25),
      dur: rand(1.8, 2.8),
    });
  }
  return out;
};

/* ------------------------------------------------------------------ */
/* Workruthi-inspired Angled Celebratory Swipe Ribbons                */
/* ------------------------------------------------------------------ */

const CelebratoryRibbons: React.FC = () => {
  const tickerText = 'FINLIT VERIFIED ★ KWACHA DEFENDED ★ DISCIPLINE HONORED ★ LEVEL UNLOCKED ★ ';
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-0 select-none">
      {/* Ribbon 1: Dark Forest Ink angled banner sweeping from left */}
      <motion.div
        initial={{ x: '-120%', rotate: -3 }}
        animate={{ x: '-5%', rotate: -3 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        className="absolute top-16 sm:top-24 -left-10 w-[120vw] bg-emerald-950/85 dark:bg-emerald-950/95 border-y border-emerald-500/30 py-2 sm:py-2.5 shadow-2xl backdrop-blur-xs flex items-center justify-center"
      >
        <span className="text-[11px] sm:text-xs font-black uppercase tracking-[0.22em] text-emerald-300/90 whitespace-nowrap">
          DECISION VERIFIED UNDER REAL KWACHA CONSTRAINTS
        </span>
      </motion.div>

      {/* Ribbon 2: Emerald ticker band angled in opposite direction */}
      <motion.div
        initial={{ x: '120%', rotate: 4 }}
        animate={{ x: '-10%', rotate: 4 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        className="absolute top-28 sm:top-36 -left-12 w-[130vw] bg-emerald-600 text-white font-mono py-1.5 shadow-xl flex items-center overflow-hidden border-y border-emerald-400/40"
      >
        <motion.div
          animate={{ x: ['0%', '-50%'] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
          className="whitespace-nowrap text-[11px] font-bold tracking-widest text-emerald-50"
        >
          {tickerText.repeat(8)}
        </motion.div>
      </motion.div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Apple-Style Tactile Score Ring                                      */
/* ------------------------------------------------------------------ */

const RING_R = 64;
const RING_C = 2 * Math.PI * RING_R;

const ScoreRing: React.FC<{ score: number; onTap: () => void }> = ({ score, onTap }) => {
  const shown = useCountUp(score);
  return (
    <motion.button
      type="button"
      onClick={() => {
        haptics.longScoreReveal();
        onTap();
      }}
      aria-label={`Score ${score} percent. Tap to celebrate again`}
      whileTap={{ scale: 0.94 }}
      whileHover={{ scale: 1.02 }}
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 18, delay: 0.2 }}
      className="relative mx-auto w-40 h-40 sm:w-48 sm:h-48 cursor-pointer outline-none rounded-full flex items-center justify-center bg-card/60 backdrop-blur-md shadow-inner border border-border/60"
    >
      <svg viewBox="0 0 160 160" className="absolute inset-0 w-full h-full -rotate-90">
        <circle cx="80" cy="80" r={RING_R} fill="none" stroke="currentColor" className="text-muted/20" strokeWidth="9" />
        <motion.circle
          cx="80"
          cy="80"
          r={RING_R}
          fill="none"
          stroke="#10b981"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={RING_C}
          initial={{ strokeDashoffset: RING_C }}
          animate={{ strokeDashoffset: RING_C * (1 - score / 100) }}
          transition={{ duration: 1.8, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
          style={{ filter: 'drop-shadow(0 0 8px rgba(16,185,129,0.5))' }}
        />
      </svg>

      <div className="relative z-10 flex flex-col items-center justify-center">
        <div className="text-5xl sm:text-6xl font-black text-foreground tracking-tight font-mono tabular-nums leading-none">
          {shown}
          <span className="text-emerald-500 text-2xl sm:text-3xl font-sans font-bold ml-0.5">%</span>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-1.5">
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

  const [particles, setParticles] = useState<Particle[]>([]);

  const fireParticles = useCallback(() => {
    if (reduce) return;
    setParticles(buildParticles());
    const t = window.setTimeout(() => setParticles([]), 3200);
    return () => window.clearTimeout(t);
  }, [reduce]);

  useEffect(() => {
    fireParticles();
  }, [fireParticles]);

  return (
    <div className="relative w-full max-w-lg mx-auto flex flex-col items-center overflow-x-clip px-2 sm:px-0">
      {/* Background Ribbons */}
      {!reduce && <CelebratoryRibbons />}

      {/* Confetti Burst */}
      {!reduce && (
        <div className="fixed inset-0 pointer-events-none z-[60] overflow-hidden" aria-hidden>
          {particles.map((p) => (
            <motion.div
              key={p.id}
              className="absolute"
              style={{
                left: `${p.left}%`,
                top: `${p.top}%`,
                width: p.w,
                height: p.h,
                background: p.color,
                borderRadius: p.round ? 999 : 2,
              }}
              initial={{ x: 0, y: 0, opacity: 0 }}
              animate={{ x: p.xk, y: p.yk, rotate: p.rot, opacity: [0, 1, 1, 0] }}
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
        {/* Header: Trophy & Title */}
        <div className="text-center space-y-2 pt-2">
          <motion.div
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 16 }}
            className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 shadow-lg shadow-amber-500/25 flex items-center justify-center border border-amber-200/50"
          >
            <Trophy className="w-7 h-7 text-white drop-shadow-xs" />
          </motion.div>

          <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            Lesson Complete
          </h2>

          <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
            You completed the principle, guided {protegeName}, and held discipline in your hot-seat.
          </p>
        </div>

        {/* Center Scorecard Surface */}
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 18, delay: 0.15 }}
          className="bg-card/95 backdrop-blur-lg border border-border/80 rounded-3xl p-5 sm:p-7 text-center space-y-4 shadow-xl shadow-black/5"
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            <span>Mastery Verified</span>
          </div>

          <ScoreRing score={aggregateScore} onTap={fireParticles} />

          <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed pt-2 border-t border-border/50">
            {aggregateScore >= 80
              ? `Outstanding practical execution. The standard you advised ${protegeName} to keep is the exact one you honored in the hot-seat.`
              : `Solid effort. Your decisions established the foundation needed to handle real-world Kwacha constraints.`}
          </p>
        </motion.div>

        {/* ============================================================== */}
        {/* BUTTON HIERARCHY: Claim Certificate is the supreme hero button */}
        {/* ============================================================== */}
        <div className="w-full space-y-3 pt-2">
          {/* 1. HERO BUTTON: Claim Certificate */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
          >
            <Button
              onClick={() => {
                haptics.certClaim();
                onClaimCertificate(aggregateScore);
              }}
              size="lg"
              className="relative w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-2xl min-h-[4rem] h-auto p-4 shadow-xl shadow-emerald-950/25 hover:shadow-2xl transition-all duration-200 border border-emerald-400/30 flex items-center justify-between gap-3 text-left group overflow-hidden"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0 border border-white/20">
                  <Award className="w-5 h-5 text-white stroke-[2.5]" />
                </div>
                <div className="min-w-0">
                  <div className="text-base sm:text-lg font-extrabold tracking-tight leading-tight text-white truncate">
                    Claim Official Certificate
                  </div>
                  <div className="text-xs font-semibold text-emerald-100/90 flex items-center gap-1.5 mt-0.5">
                    <span>FinLit Verified</span>
                    <span>•</span>
                    <span>{aggregateScore}% Score</span>
                  </div>
                </div>
              </div>

              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
                <Sparkles className="w-4 h-4 text-emerald-100" />
              </div>
            </Button>
          </motion.div>

          {/* 2. SECONDARY: Continue to Next Lesson (Safely formatted to prevent overflow) */}
          {nextModule ? (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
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
            transition={{ delay: 0.55 }}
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
