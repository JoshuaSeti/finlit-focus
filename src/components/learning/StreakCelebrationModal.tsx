import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { haptics } from '@/lib/haptics';
import { ArrowRight, Flame } from 'lucide-react';
import { touchStreak, onStreak, getCachedStreak, type Streak } from '@/lib/streak';

interface ScreenProps {
  onContinue: () => void;
}

export const StreakCelebrationScreen: React.FC<ScreenProps> = ({ onContinue }) => {
  const [streak, setStreak] = useState<Streak | null>(() => getCachedStreak());

  useEffect(() => {
    haptics.streakIgnite();
    const unsubscribe = onStreak(setStreak);
    touchStreak().then((s) => {
      if (s) setStreak(s);
    });
    return unsubscribe;
  }, []);

  const currentCount = streak?.current ?? 1;

  return (
    <div className="relative w-full max-w-sm mx-auto flex flex-col items-center justify-center text-center p-6 sm:p-8">
      {/* Ambient Flame Radial Glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full pointer-events-none opacity-35 blur-3xl"
        style={{ background: 'radial-gradient(circle, hsl(var(--primary)) 0%, transparent 70%)' }}
        aria-hidden
      />

      <motion.div
        initial={{ scale: 0.85, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 280, damping: 22 }}
        className="relative z-10 w-full bg-card/95 border border-border/80 rounded-3xl p-6 sm:p-8 text-center shadow-2xl backdrop-blur-xl"
      >
        {/* Micro Pill */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-widest uppercase bg-primary/10 text-primary border border-primary/20 mb-3">
          <Flame className="w-3.5 h-3.5" />
          <span>Streak Protected</span>
        </div>

        {/* Animated Hero Flame (Your SVG) */}
        <motion.div
          initial={{ scale: 0.5, y: -20, rotate: -6 }}
          animate={{ scale: 1, y: 0, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 16, delay: 0.1 }}
          className="relative w-44 h-44 mx-auto my-2 flex items-center justify-center"
        >
          <img
            src="/assets/streak-flame.svg"
            alt="FinLit Streak Flame"
            className="w-full h-full object-contain drop-shadow-[0_0_28px_hsl(var(--primary)/0.45)]"
          />
        </motion.div>

        {/* Day Streak Big Counter */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.25 }}
          className="space-y-1.5 mt-2"
        >
                             <div className="text-4xl sm:text-5xl font-black text-foreground font-mono tabular-nums tracking-tight">
            {currentCount} <span className="text-primary font-sans text-2xl sm:text-3xl">{currentCount === 1 ? 'DAY' : 'DAYS'}</span>
          </div>

          <p className="text-sm font-semibold text-foreground">
            {currentCount === 1
              ? "Today's daily streak is locked in!"
              : `${currentCount}-day money streak burning bright!`}
          </p>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto pt-1 leading-relaxed">
            Lock in again tomorrow to extend to your {currentCount + 1} day streak!!!
          </p>

        </motion.div>

               {/* Continue CTA */}
        <div className="pt-6">
          <Button
            onClick={() => {
              haptics.success(); // Firm, satisfying confirmation thud
              onContinue();
            }}
            size="lg"
            className="w-full rounded-2xl h-14 bg-primary text-primary-foreground font-bold text-base shadow-lg shadow-primary/25 hover:shadow-xl flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <span>Lock in!</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </motion.div>
    </div>
  );
};
