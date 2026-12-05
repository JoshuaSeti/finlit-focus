import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Award, Gamepad2, ArrowRight, Sparkles, Trophy, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';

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

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const COLORS = ['#10b981', '#34d399', '#059669', '#f59e0b', '#fbbf24', '#f472b6', '#60a5fa', '#a78bfa', '#ffffff'];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

const useCountUp = (target: number, duration = 2200, delay = 500) => {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let raf = 0;
    let start = 0;
    const t = window.setTimeout(() => {
      const step = (ts: number) => {
        if (!start) start = ts;
        const p = Math.min(1, (ts - start) / duration);
        setValue(Math.round(target * (1 - Math.pow(1 - p, 4))));
        if (p < 1) raf = requestAnimationFrame(step);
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
/* Confetti + fireworks (full-screen, one "wave" at a time)            */
/* ------------------------------------------------------------------ */

interface Piece {
  id: number;
  left: number;
  top: number;
  xk: number[];
  yk: number[];
  tt: number[];
  ease: string | string[];
  rot: number;
  color: string;
  w: number;
  h: number;
  delay: number;
  dur: number;
  round: boolean;
}

const buildPieces = (): Piece[] => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const out: Piece[] = [];
  let id = 0;
  const base = () => ({
    id: id++,
    color: pick(COLORS),
    w: rand(6, 12),
    h: rand(8, 18),
    round: Math.random() < 0.25,
    rot: rand(360, 1440) * (Math.random() < 0.5 ? -1 : 1),
  });

  // Cannons from both bottom corners
  for (let i = 0; i < 46; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const xEnd = rand(0.15, 0.8) * vw * side;
    out.push({
      ...base(),
      left: side === 1 ? 0 : 100,
      top: 100,
      xk: [0, xEnd * 0.6, xEnd],
      yk: [0, -rand(0.45, 0.95) * vh, rand(0.05, 0.25) * vh],
      tt: [0, 0.4, 1],
      ease: ['easeOut', 'easeIn'],
      delay: rand(0, 0.35),
      dur: rand(2.2, 3.6),
    });
  }

  // Rain from the top
  for (let i = 0; i < 70; i++) {
    const sway = rand(-90, 90);
    out.push({
      ...base(),
      left: rand(0, 100),
      top: -6,
      xk: [0, sway, -sway * 0.6],
      yk: [0, vh * 0.6, vh * 1.2],
      tt: [0, 0.5, 1],
      ease: 'linear',
      delay: rand(0, 1.6),
      dur: rand(2.8, 5),
    });
  }

  // Center burst
  for (let i = 0; i < 50; i++) {
    const ang = rand(0, Math.PI * 2);
    const d = rand(140, 380);
    const cx = Math.cos(ang) * d;
    const cy = Math.sin(ang) * d;
    out.push({
      ...base(),
      left: 50,
      top: 38,
      xk: [0, cx, cx * 1.05],
      yk: [0, cy, cy + 200],
      tt: [0, 0.35, 1],
      ease: ['easeOut', 'easeIn'],
      delay: rand(0, 0.2),
      dur: rand(1.8, 2.8),
    });
  }
  return out;
};

const Firework: React.FC<{ x: number; y: number; delay: number; color: string }> = ({ x, y, delay, color }) => {
  const sparks = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) => {
        const ang = (i / 20) * Math.PI * 2;
        const d = rand(70, 130);
        return { i, x: Math.cos(ang) * d, y: Math.sin(ang) * d };
      }),
    []
  );
  return (
    <div className="absolute" style={{ left: `${x}%`, top: `${y}%` }}>
      <motion.span
        className="absolute rounded-full border-2"
        style={{ width: 40, height: 40, marginLeft: -20, marginTop: -20, borderColor: color }}
        initial={{ scale: 0, opacity: 0.9 }}
        animate={{ scale: 4.5, opacity: 0 }}
        transition={{ duration: 0.9, delay, ease: 'easeOut' }}
      />
      {sparks.map((s) => (
        <motion.span
          key={s.i}
          className="absolute rounded-full"
          style={{ width: 7, height: 7, marginLeft: -3.5, marginTop: -3.5, background: color, boxShadow: `0 0 10px ${color}` }}
          initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
          animate={{ x: s.x, y: s.y + 24, scale: [0, 1.5, 0], opacity: [1, 1, 0] }}
          transition={{ duration: 1.2, delay, ease: 'easeOut' }}
        />
      ))}
    </div>
  );
};

const CelebrationWave: React.FC = () => {
  const { pieces, fireworks } = useMemo(
    () => ({
      pieces: buildPieces(),
      fireworks: Array.from({ length: 5 }, (_, i) => ({
        i,
        x: rand(12, 88),
        y: rand(10, 55),
        delay: i * 0.22 + rand(0, 0.2),
        color: pick(COLORS.slice(0, 8)),
      })),
    }),
    []
  );
  return (
    <>
      {fireworks.map((f) => (
        <Firework key={f.i} x={f.x} y={f.y} delay={f.delay} color={f.color} />
      ))}
      {pieces.map((p) => (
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
            x: { duration: p.dur, delay: p.delay, times: p.tt, ease: p.ease as never },
            y: { duration: p.dur, delay: p.delay, times: p.tt, ease: p.ease as never },
            rotate: { duration: p.dur, delay: p.delay, ease: 'linear' },
            opacity: { duration: p.dur, delay: p.delay, times: [0, 0.05, 0.85, 1] },
          }}
        />
      ))}
    </>
  );
};

/* Coins / stars that keep drifting up the screen */
const FLOATERS = ['💰', '🪙', '✨', '⭐', '🎉', '💚', '🏆', '🪙'];
const Floaters: React.FC = () => {
  const items = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        i,
        emoji: FLOATERS[i % FLOATERS.length],
        left: rand(3, 95),
        size: rand(18, 34),
        dur: rand(6, 11),
        delay: rand(0, 6),
        sway: rand(-40, 40),
      })),
    []
  );
  return (
    <>
      {items.map((f) => (
        <motion.span
          key={f.i}
          className="absolute select-none"
          style={{ left: `${f.left}%`, top: '100%', fontSize: f.size }}
          animate={{ y: [0, -(window.innerHeight + 120)], x: [0, f.sway, -f.sway, 0], rotate: [0, 20, -20, 0], opacity: [0, 0.9, 0.9, 0] }}
          transition={{ duration: f.dur, delay: f.delay, repeat: Infinity, ease: 'linear' }}
        >
          {f.emoji}
        </motion.span>
      ))}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Score ring                                                          */
/* ------------------------------------------------------------------ */

const RING_R = 68;
const RING_C = 2 * Math.PI * RING_R;

const ScoreRing: React.FC<{ score: number; reduce: boolean; onTap: () => void }> = ({ score, reduce, onTap }) => {
  const shown = useCountUp(score);
  return (
    <motion.button
      type="button"
      onClick={onTap}
      aria-label={`Score ${score} percent. Tap to celebrate again`}
      whileTap={{ scale: 0.93 }}
      whileHover={{ scale: 1.04 }}
      initial={{ scale: 0, rotate: -90 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 160, damping: 14, delay: 0.3 }}
      className="relative mx-auto w-44 h-44 sm:w-52 sm:h-52 cursor-pointer outline-none"
    >
      {!reduce && (
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{ background: 'radial-gradient(closest-side, rgba(16,185,129,0.35), transparent 70%)' }}
          animate={{ scale: [1, 1.25, 1], opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
      <svg viewBox="0 0 160 160" className="relative w-full h-full -rotate-90">
        <defs>
          <linearGradient id="fl-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="55%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#fbbf24" />
          </linearGradient>
        </defs>
        <circle cx="80" cy="80" r={RING_R} fill="none" stroke="currentColor" className="text-border/70" strokeWidth="10" />
        <motion.circle
          cx="80"
          cy="80"
          r={RING_R}
          fill="none"
          stroke="url(#fl-ring)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={RING_C}
          initial={{ strokeDashoffset: RING_C }}
          animate={{ strokeDashoffset: RING_C * (1 - score / 100) }}
          transition={{ duration: 2.2, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
          style={{ filter: 'drop-shadow(0 0 6px rgba(16,185,129,0.7))' }}
        />
      </svg>

      {/* Orbiting sparkle */}
      {!reduce && (
        <motion.div
          className="absolute inset-0"
          animate={{ rotate: 360 }}
          transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
        >
          <Star className="absolute -top-1 left-1/2 -translate-x-1/2 w-5 h-5 text-amber-400 fill-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
        </motion.div>
      )}

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-5xl sm:text-6xl font-black text-foreground tracking-tight font-mono tabular-nums">
          {shown}
          <span className="text-primary text-2xl sm:text-3xl font-sans">%</span>
        </div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">FinLit Score</p>
      </div>
    </motion.button>
  );
};

/* ------------------------------------------------------------------ */
/* Main component                                                      */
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

  const [waves, setWaves] = useState<number[]>([]);
  const nextWave = useRef(1);

  const fire = useCallback(() => {
    const id = nextWave.current++;
    setWaves((w) => [...w, id]);
    window.setTimeout(() => setWaves((w) => w.filter((x) => x !== id)), 7000);
  }, []);

  useEffect(() => {
    if (reduce) return;
    fire();
    const t1 = window.setTimeout(fire, 1300);
    const t2 = window.setTimeout(fire, 2800);
    try {
      navigator.vibrate?.([30, 40, 30, 40, 120]);
    } catch {
      /* vibration not supported */
    }
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [fire, reduce]);

  const getPerformanceBadge = (score: number) => {
    if (score >= 85) return { label: 'Mastery Certified', color: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' };
    if (score >= 70) return { label: 'Proficient Alignment', color: 'bg-primary/15 text-primary border-primary/30' };
    return { label: 'Competency Verified', color: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30' };
  };
  const badge = getPerformanceBadge(aggregateScore);

  const title = 'Lesson Complete';

  return (
    <div className="relative w-full max-w-xl mx-auto flex flex-col items-center overflow-x-clip">
      {/* Full-screen celebration layer */}
      {!reduce && (
        <div className="fixed inset-0 pointer-events-none z-[60] overflow-hidden" aria-hidden>
          <Floaters />
          {waves.map((id) => (
            <CelebrationWave key={id} />
          ))}
        </div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="w-full flex flex-col gap-5 py-2 pb-10 font-sans"
      >
        {/* Medal + title */}
        <div className="text-center space-y-2">
          <div className="relative mx-auto w-20 h-20 flex items-center justify-center">
            {!reduce &&
              [0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="absolute inset-0 rounded-full border-2 border-amber-400/70"
                  animate={{ scale: [1, 2.3], opacity: [0.7, 0] }}
                  transition={{ duration: 2, repeat: Infinity, delay: i * 0.65, ease: 'easeOut' }}
                />
              ))}
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.1 }}
              className="relative w-16 h-16 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-amber-500 flex items-center justify-center shadow-xl shadow-amber-500/40 border border-amber-200/60"
            >
              <motion.div
                animate={reduce ? undefined : { rotate: [0, -10, 10, -10, 0], y: [0, -3, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 0.8 }}
              >
                <Trophy className="w-8 h-8 text-white drop-shadow" />
              </motion.div>
            </motion.div>
          </div>

          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.25 }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Achievement unlocked</span>
          </motion.div>

          <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight" aria-label={title}>
            {title.split('').map((ch, i) => (
              <motion.span
                key={i}
                aria-hidden
                className="inline-block"
                initial={{ y: 40, opacity: 0, rotate: -14, scale: 0.4 }}
                animate={{ y: 0, opacity: 1, rotate: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 14, delay: 0.35 + i * 0.04 }}
              >
                {ch === ' ' ? '\u00A0' : ch}
              </motion.span>
            ))}
          </h2>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1, duration: 0.4 }}
            className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto"
          >
            You navigated the principle, guided {protegeName}, and proved discipline under pressure.
          </motion.p>
        </div>

        {/* Score card with rotating light rays */}
        <div className="relative">
          {!reduce && (
            <motion.div
              aria-hidden
              className="absolute inset-[-15%] pointer-events-none z-0"
              style={{
                background:
                  'repeating-conic-gradient(from 0deg, rgba(251,191,36,0.28) 0deg 8deg, transparent 8deg 24deg)',
                WebkitMaskImage: 'radial-gradient(closest-side, black 35%, transparent 100%)',
                maskImage: 'radial-gradient(closest-side, black 35%, transparent 100%)',
              }}
              animate={{ rotate: 360 }}
              transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
            />
          )}

          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 24 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 180, damping: 16, delay: 0.2 }}
            className="relative z-10 overflow-hidden bg-card/95 border border-border/80 rounded-2xl p-5 sm:p-6 text-center space-y-4 shadow-xl shadow-black/10"
          >
            {/* Badge with shimmer */}
            <motion.div
              initial={{ scale: 0, rotate: -8 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 12, delay: 0.5 }}
              className="relative inline-flex overflow-hidden rounded-full"
            >
              <span className={`px-3 py-1 rounded-full border text-xs font-bold uppercase tracking-wider ${badge.color}`}>
                {badge.label}
              </span>
              {!reduce && (
                <motion.span
                  aria-hidden
                  className="absolute inset-y-0 w-1/3 bg-white/50 -skew-x-12"
                  animate={{ x: ['-150%', '450%'] }}
                  transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 1.4, ease: 'easeInOut' }}
                />
              )}
            </motion.div>

            <ScoreRing score={aggregateScore} reduce={reduce} onTap={fire} />

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.6 }}
              className="text-[10px] uppercase tracking-widest text-muted-foreground/70"
            >
              Tap the score to celebrate again 🎉
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2, duration: 0.4 }}
              className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-md mx-auto pt-3 border-t border-border/60"
            >
              {aggregateScore >= 80
                ? `Outstanding practical execution. The standard you advised ${protegeName} to keep is the exact one you honored in the hot-seat.`
                : `Solid effort. Your decision-making established the foundation needed to handle real-world Kwacha constraints.`}
            </motion.p>
          </motion.div>
        </div>

        {/* Action Buttons: Certificate is the Hero Button */}
        <div className="space-y-2.5 pt-1 w-full">
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.9 }}
            animate={
              reduce
                ? { opacity: 1, y: 0, scale: 1 }
                : {
                    opacity: 1,
                    y: 0,
                    scale: [1, 1.02, 1],
                    boxShadow: [
                      '0 0 0 0 rgba(16,185,129,0)',
                      '0 0 32px 6px rgba(16,185,129,0.55)',
                      '0 0 0 0 rgba(16,185,129,0)',
                    ],
                  }
            }
            transition={{
              opacity: { delay: 1.4, duration: 0.4 },
              y: { type: 'spring', stiffness: 200, damping: 14, delay: 1.4 },
              scale: { delay: 2.2, duration: 1.8, repeat: Infinity, ease: 'easeInOut' },
              boxShadow: { delay: 2.2, duration: 1.8, repeat: Infinity, ease: 'easeInOut' },
            }}
            className="rounded-xl"
          >
            <Button
              onClick={() => onClaimCertificate(aggregateScore)}
              size="lg"
              className="relative overflow-hidden w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl min-h-[3.5rem] h-auto py-3.5 shadow-lg shadow-emerald-950/20 hover:shadow-xl transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2.5 text-base border border-emerald-400/30"
            >
              <Award className="w-5 h-5 stroke-[2.5]" />
              <span>Claim Official Certificate ({aggregateScore}%)</span>
              <Sparkles className="w-4 h-4 text-emerald-200" />
              {!reduce && (
                <motion.span
                  aria-hidden
                  className="absolute inset-y-0 w-1/4 bg-white/30 -skew-x-12 pointer-events-none"
                  animate={{ x: ['-200%', '500%'] }}
                  transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 1.2, ease: 'easeInOut' }}
                />
              )}
            </Button>
          </motion.div>

          {nextModule ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 16, delay: 1.6 }}
            >
              <Button
                onClick={onContinueNextLesson}
                variant="outline"
                size="lg"
                className="w-full rounded-xl min-h-[3rem] h-auto py-2.5 border-border/90 hover:bg-secondary font-semibold text-foreground flex items-center justify-center gap-2 text-sm active:scale-[0.98]"
              >
                <span>Continue to Next Lesson: {nextModule.title}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Button>
            </motion.div>
          ) : null}

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 16, delay: 1.8 }}
            className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1"
          >
            <Button
              onClick={onEnterSimulator}
              variant="outline"
              className="rounded-xl h-11 border-border/80 font-medium text-xs sm:text-sm flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <Gamepad2 className="w-4 h-4 text-primary" />
              <span>Enter Simulator</span>
            </Button>

            <Button
              onClick={onReturnToLessons}
              variant="ghost"
              className="rounded-xl h-11 text-muted-foreground hover:text-foreground text-xs sm:text-sm flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <span>Back to Lessons Path</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
};
