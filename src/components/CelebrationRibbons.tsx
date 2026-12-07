import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { haptics } from '@/lib/haptics';
import { sounds } from '@/lib/sound';




interface CelebrationRibbonsProps {
  active: boolean;
  title?: string;
  subtitle?: string;
  durationMs?: number;
  onComplete?: () => void;
}

export const CelebrationRibbons: React.FC<CelebrationRibbonsProps> = ({
  active,
  title = "FINLIT VICTORY · MASTER NEGOTIATOR",
  subtitle = "LEDGER RESOLVED · FLAWLESS STRATEGY · 100% UNLOCKED",
  durationMs = 3200,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;

    // Trigger aggressive victory vibration & synthesized victory chord
    haptics.longScoreReveal();
    sounds.victory();

    const canvas = canvasRef.current;
    if (!canvas) return;


    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#166534', '#22c55e', '#15803d', '#facc15', '#ffffff', '#0f172a'];
    const particles = Array.from({ length: 70 }).map(() => ({
      x: canvas.width / 2 + (Math.random() - 0.5) * 200,
      y: canvas.height * 0.45,
      vx: (Math.random() - 0.5) * 16,
      vy: (Math.random() - 0.85) * 14,
      size: Math.random() * 8 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.2,
      opacity: 1,
    }));

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.35; // gravity
        p.rotation += p.vRot;
        p.opacity -= 0.008;

        if (p.opacity > 0) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.opacity);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
          ctx.restore();
        }
      });

      if (particles.some((p) => p.opacity > 0)) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    render();

    const timer = setTimeout(() => {
      onComplete?.();
    }, durationMs);

    return () => {
      cancelAnimationFrame(animationFrameId);
      clearTimeout(timer);
    };
  }, [active, durationMs, onComplete]);

  return (
    <AnimatePresence>
      {active && (
        <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center overflow-hidden">
          {/* Confetti Particle Layer */}
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

          {/* Dual Slanted Editorial Ticker Ribbons */}
          <div className="relative w-full flex flex-col items-center justify-center gap-3">
            {/* Top Primary Green Ribbon */}
            <motion.div
              initial={{ x: '-110%', rotate: -3.5, opacity: 0 }}
              animate={{ x: '0%', rotate: -3.5, opacity: 1 }}
              exit={{ x: '110%', rotate: -3.5, opacity: 0 }}
              transition={{
                duration: 0.55,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="w-[120vw] -ml-[10vw] py-3.5 bg-primary text-primary-foreground shadow-2xl border-y border-primary-foreground/20 flex items-center justify-center select-none"
            >
              <div className="text-center tracking-widest font-black text-sm sm:text-base md:text-lg uppercase whitespace-nowrap px-4 drop-shadow-sm">
                ✦ {title} ✦ {title} ✦
              </div>
            </motion.div>

            {/* Bottom High-Contrast Inverted Ribbon */}
            <motion.div
              initial={{ x: '110%', rotate: 2.5, opacity: 0 }}
              animate={{ x: '0%', rotate: 2.5, opacity: 1 }}
              exit={{ x: '-110%', rotate: 2.5, opacity: 0 }}
              transition={{
                duration: 0.55,
                delay: 0.08,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="w-[120vw] -ml-[10vw] py-2.5 bg-foreground text-background shadow-2xl border-y border-background/20 flex items-center justify-center select-none"
            >
              <div className="text-center tracking-wider font-extrabold text-xs sm:text-sm uppercase whitespace-nowrap px-4 opacity-95">
                {subtitle}
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
