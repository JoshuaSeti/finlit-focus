import React from 'react';
import { motion } from 'framer-motion';
import finlitLogo from '@/assets/finlit-logo.png';

interface FlywheelLoaderProps {
  label?: string;
  sublabel?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const FlywheelLoader: React.FC<FlywheelLoaderProps> = ({
  label = 'FINLIT',
  sublabel = 'Learn it. Earn it. Lead it.',
  size = 'md',
}) => {
  const isSm = size === 'sm';
  const stageSize = isSm ? 'w-24 h-24' : 'w-32 h-32';
  const coreSize = isSm ? 'w-12 h-12 rounded-xl' : 'w-16 h-16 rounded-2xl';
  const logoSize = isSm ? 'w-8 h-8' : 'w-10 h-10';
  const coinSize = isSm ? 'w-5 h-5 text-[9px]' : 'w-6 h-6 text-[10px]';

  return (
    <div className="flex flex-col items-center justify-center p-8 select-none">
      <div className={`relative ${stageSize} flex items-center justify-center`}>
        {/* Orbital Track */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 3.6, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0 rounded-full border border-dashed border-primary/30"
        >
          {/* Emerald Kwacha Coin */}
          <div className={`absolute -top-3 left-[calc(50%-12px)] ${coinSize} rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 text-white font-bold flex items-center justify-center shadow-md border border-white/40`}>
            <span>K</span>
          </div>

          {/* Copper Kwacha Coin */}
          <div className={`absolute -bottom-3 left-[calc(50%-12px)] ${coinSize} rounded-full bg-gradient-to-br from-amber-500 to-amber-700 text-white font-bold flex items-center justify-center shadow-md border border-white/40`}>
            <span>K</span>
          </div>
        </motion.div>

        {/* Center Logo Core */}
        <motion.div
          animate={{ scale: [0.97, 1.02, 0.97] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          className={`relative z-10 ${coreSize} bg-card border border-border/80 flex items-center justify-center shadow-lg`}
        >
          <img src={finlitLogo} alt="FinLit" className={`${logoSize} object-contain`} />
        </motion.div>
      </div>

      {label && (
        <div className="text-center mt-5">
          <div className="text-xs font-black tracking-widest text-foreground uppercase">{label}</div>
          {sublabel && <div className="text-[11px] text-muted-foreground font-medium mt-0.5">{sublabel}</div>}
        </div>
      )}
    </div>
  );
};
