import React, { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Award, Gamepad2, ArrowRight, Flame } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { haptics } from '@/lib/haptics';
import { StreakCelebrationModal } from '@/components/learning/StreakCelebrationModal';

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
          // Precise score lock rumble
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
/* Dual Corner Physics Confetti Cannons                               */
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
/* Continuous Cinematic Ribbon Glide                                  */
/* ------------------------------------------------------------------ */

const CelebratoryRibbons: React.FC = () => {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-20 select-none">
      <motion.div
        initial={{ x: '-110%', rotate: -2.5, opacity: 0 }}
        animate={{
          x: ['-110%', '0%', '0%', '110%'],
          opacity: [0, 0.95, 0.95, 0],
        }}
        transition={{
          duration: 3.8,
          times: [0, 0.2, 0.8, 1],
          ease: 'easeInOut',
          delay: 0.1,
        }}
        className="absolute top-44 -left-12 w-[130vw] bg-neutral-950/85 dark:bg-black/90 border-y border-primary/30 py-2 shadow-2xl backdrop-blur-md flex items-center justify-center"
      >
        <span className="text-[11px] font-black uppercase tracking-[0.3em] text-primary whitespace-nowrap">
          ★ FINLIT VERIFIED ★ KWACHA DEFENDED ★ DISCIPLINE HONORED ★
        </span>
      </motion.div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Apple Semi-Circle Speedometer Gauge (No chronometer lines)         */
/* ------------------------------------------------------------------ */

// 180° semi-circle: Radius = 76, Length = PI * 76 = 238.76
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
        {/* Background Neutral Track (180° arc) */}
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

      {/* Centered Tabular Score in Arc Cradle */}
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
  const [streakModalOpen, setStreakModalOpen] = useState(false);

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
      {/* Sliding Celebration Ribbons */}
      {!reduce && <CelebratoryRibbons />}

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

      {/* Streak Ignited Celebration Modal */}
      <StreakCelebrationModal
        open={streakModalOpen}
        onClose={() => setStreakModalOpen(false)}
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full flex flex-col gap-5 py-4 pb-12 font-sans"
      >
        {/* Header: Clean Editorial Title */}
        <div className="text-center space-y-1.5 pt-2">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            Lesson Complete
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
            You completed the principle, guided {protegeName}, and held discipline in your hot-seat.
          </p>
        </div>

        {/* Center Scorecard Card with Ambient Bloom */}
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 18, delay: 0.1 }}
          className="relative bg-card/90 backdrop-blur-xl border border-border/80 rounded-3xl p-6 sm:p-7 text-center space-y-3 shadow-xl shadow-black/5 overflow-hidden"
        >
          {/* Subtle Ambient Radial Glow */}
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

          {/* Clean 180° Semi-Circle Gauge */}
          <SemiCircleGauge score={aggregateScore} onTap={fireCannons} />

          <p className="relative text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed pt-2 border-t border-border/50">
            {aggregateScore >= 80
              ? `Outstanding practical execution. The standard you advised ${protegeName} to keep is the exact one you honored in the hot-seat.`
              : `Solid effort. Your decisions established the foundation needed to handle real-world Kwacha constraints.`}
          </p>
        </motion.div>

        {/* Streak Highlight Banner */}
        <motion.button
          type="button"
          onClick={() => {
            haptics.tap();
            setStreakModalOpen(true);
          }}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-card border border-border/70 hover:border-primary/40 transition-colors shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <img src="/assets/streak-flame.svg" alt="Flame" className="w-5 h-5 object-contain" />
            </div>
            <div className="text-left">
              <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <span>Streak Burning Today</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-primary/15 text-primary font-mono font-bold">Active</span>
              </div>
              <div className="text-[11px] text-muted-foreground">Tap to view your daily coin streak</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-muted-foreground" />
        </motion.button>

        {/* Button Hierarchy */}
        <div className="w-full space-y-3 pt-1">
          {/* 1. HERO ACTION: Claim Official Certificate */}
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
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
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
            transition={{ delay: 0.45 }}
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
