import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { haptics } from '@/lib/haptics';
import { ArrowRight, Flame } from 'lucide-react';
import { touchStreak, type Streak } from '@/lib/streak';

interface Props {
  open: boolean;
  onClose: () => void;
}

export const StreakCelebrationModal: React.FC<Props> = ({ open, onClose }) => {
  const [streak, setStreak] = useState<Streak | null>(null);

  useEffect(() => {
    if (!open) return;
    haptics.success();
    touchStreak().then((s) => {
      if (s) setStreak(s);
    });
  }, [open]);

  if (!open) return null;

  const currentCount = streak?.current ?? 1;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-xl">
        <motion.div
          initial={{ scale: 0.85, opacity: 0, y: 24 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 280, damping: 22 }}
          className="relative w-full max-w-sm bg-card border border-border/80 rounded-3xl p-6 sm:p-8 text-center shadow-2xl overflow-hidden"
        >
          {/* Ambient Flame Radial Glow */}
          <div
            className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full pointer-events-none opacity-40 blur-3xl"
            style={{ background: 'radial-gradient(circle, hsl(var(--primary)) 0%, transparent 70%)' }}
            aria-hidden
          />

          {/* Micro Pill */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-widest uppercase bg-primary/10 text-primary border border-primary/20 mb-4">
            <Flame className="w-3.5 h-3.5" />
            <span>Streak Protected</span>
          </div>

          {/* Animated Hero Flame (Your SVG) */}
          <motion.div
            initial={{ scale: 0.5, y: -20, rotate: -6 }}
            animate={{ scale: 1, y: 0, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 16, delay: 0.1 }}
            className="relative w-40 h-40 mx-auto my-2 flex items-center justify-center"
          >
            <img
              src="/assets/streak-flame.svg"
              alt="FinLit Streak Flame"
              className="w-full h-full object-contain drop-shadow-[0_0_24px_hsl(var(--primary)/0.4)]"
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
              {currentCount} <span className="text-primary font-sans text-2xl sm:text-3xl">DAYS</span>
            </div>
            <p className="text-sm font-semibold text-foreground">
              Your money discipline is burning bright!
            </p>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto pt-1 leading-relaxed">
              You practiced today in Lusaka time. Keep the habit alive tomorrow to extend your streak.
            </p>
          </motion.div>

          {/* Continue CTA */}
          <div className="pt-6">
            <Button
              onClick={() => {
                haptics.tap();
                onClose();
              }}
              size="lg"
              className="w-full rounded-2xl h-14 bg-primary text-primary-foreground font-bold text-base shadow-lg shadow-primary/25 hover:shadow-xl flex items-center justify-center gap-2"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
