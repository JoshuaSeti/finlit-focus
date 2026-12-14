import React from 'react';

interface FinLauncherProps {
  onClick: () => void;
}

/** Always-visible entry point to Fin, floating in the corner where thumbs and cursors already are. */
export function FinLauncher({ onClick }: FinLauncherProps) {
  return (
    <button
      onClick={onClick}
      aria-label="Ask Fin, your study buddy"
      className="fixed z-30 right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] sm:right-6 sm:bottom-6 flex items-center gap-2.5 h-12 pl-2 pr-5 rounded-full bg-background/80 backdrop-blur-xl border border-border/70 shadow-[0_8px_30px_-6px_rgba(0,0,0,0.25)] hover:shadow-[0_10px_36px_-6px_rgba(0,0,0,0.32)] hover:bg-background active:scale-95 transition-all animate-in fade-in slide-in-from-bottom-4 duration-500"
    >
      <span className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center">
        <img src="/finlit-logo.png" alt="" className="w-5 h-5 object-contain" />
      </span>
      <span className="text-[15px] font-medium tracking-tight text-foreground">Ask Fin</span>
    </button>
  );
}
