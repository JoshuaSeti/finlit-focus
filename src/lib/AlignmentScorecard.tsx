import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Award, Gamepad2, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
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

// Lightweight celebration confetti particles using existing framer-motion
interface Particle {
  id: number;
  x: number;
  y: number;
  r: number;
  color: string;
  size: number;
  delay: number;
}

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
  const aggregateScore = Math.min(100, Math.max(0, Math.round((mentorshipScore + personalScore) / 2)));
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    // Generate 32 celebratory particles
    const colors = ['#10b981', '#059669', '#34d399', '#f59e0b', '#fbbf24', '#ffffff'];
    const p: Particle[] = [];
    for (let i = 0; i < 32; i++) {
      p.push({
        id: i,
        x: (Math.random() - 0.5) * 360,
        y: -120 - Math.random() * 260,
        r: Math.random() * 360,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: Math.random() * 6 + 4,
        delay: Math.random() * 0.15,
      });
    }
    setParticles(p);
  }, []);

  const getPerformanceBadge = (score: number) => {
    if (score >= 85) return { label: 'Mastery Certified', color: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' };
    if (score >= 70) return { label: 'Proficient Alignment', color: 'bg-primary/15 text-primary border-primary/30' };
    return { label: 'Competency Verified', color: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30' };
  };

  const badge = getPerformanceBadge(aggregateScore);

  return (
    <div className="relative w-full max-w-xl mx-auto flex flex-col items-center">
      {/* Celebration Particle Burst */}
      <AnimatePresence>
        <div className="absolute top-12 left-1/2 -translate-x-1/2 pointer-events-none z-30">
          {particles.map((particle) => (
            <motion.div
              key={particle.id}
              initial={{ opacity: 1, scale: 0, x: 0, y: 0, rotate: 0 }}
              animate={{
                opacity: [1, 1, 0],
                scale: [0, 1.2, 0.8],
                x: particle.x,
                y: particle.y,
                rotate: particle.r,
              }}
              transition={{
                duration: 1.6,
                delay: particle.delay,
                ease: [0.16, 1, 0.3, 1],
              }}
              style={{
                position: 'absolute',
                width: particle.size,
                height: particle.size * 1.5,
                borderRadius: 2,
                backgroundColor: particle.color,
              }}
            />
          ))}
        </div>
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="w-full flex flex-col gap-5 py-2 pb-10 font-sans"
      >
        {/* Title & Celebration Eyebrow */}
        <div className="text-center space-y-1.5">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.3 }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            <span>Lesson Complete</span>
          </motion.div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
            Lesson Complete
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto">
            You navigated the principle, guided {protegeName}, and proved discipline under pressure.
          </p>
        </div>

        {/* Aggregate Score Card (No Breakdown Chips) */}
        <motion.div
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.15, duration: 0.3 }}
          className="relative overflow-hidden bg-card/95 border border-border/80 rounded-2xl p-5 sm:p-6 text-center space-y-3.5 shadow-lg shadow-black/5"
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider border shadow-xs mx-auto">
            <span className={`px-2 py-0.5 rounded-full border ${badge.color}`}>
              {badge.label}
            </span>
          </div>

          <div className="space-y-0.5">
            <div className="text-5xl sm:text-6xl font-black text-foreground tracking-tight font-mono">
              {aggregateScore}<span className="text-primary text-3xl sm:text-4xl font-sans">%</span>
            </div>
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
              Aggregate FinLit Score
            </p>
          </div>

          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-md mx-auto pt-2 border-t border-border/60">
            {aggregateScore >= 80
              ? `Outstanding practical execution. The standard you advised ${protegeName} to keep is the exact one you honored in the hot-seat.`
              : `Solid effort. Your decision-making established the foundation needed to handle real-world Kwacha constraints.`}
          </p>
        </motion.div>

        {/* Action Buttons: Certificate is the Hero Button */}
        <div className="space-y-2.5 pt-1 w-full">
          {/* Main Hero CTA */}
          <Button
            onClick={() => onClaimCertificate(aggregateScore)}
            size="lg"
            className="w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl min-h-[3.5rem] h-auto py-3.5 shadow-lg shadow-emerald-950/20 hover:shadow-xl transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2.5 text-base border border-emerald-400/30"
          >
            <Award className="w-5 h-5 stroke-[2.5]" />
            <span>Claim Official Certificate ({aggregateScore}%)</span>
            <Sparkles className="w-4 h-4 text-emerald-200" />
          </Button>

          {/* Secondary Progression Action */}
          {nextModule ? (
            <Button
              onClick={onContinueNextLesson}
              variant="outline"
              size="lg"
              className="w-full rounded-xl min-h-[3rem] h-auto py-2.5 border-border/90 hover:bg-secondary font-semibold text-foreground flex items-center justify-center gap-2 text-sm active:scale-[0.98]"
            >
              <span>Continue to Next Lesson: {nextModule.title}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Button>
          ) : null}

          {/* Tertiary Utility Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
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
          </div>
        </div>
      </motion.div>
    </div>
  );
};
