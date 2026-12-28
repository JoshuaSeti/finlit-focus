import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUp } from 'lucide-react';

interface FinAskBarProps {
  lessonTitle: string;
  /** Called with the question currently showing, so the chat can open with it ready to send. */
  onOpen: (draft: string) => void;
}

/**
 * Sits at the very top of the lesson, above the stage bar (part of the page, not floating over it).
 * Uses the Apple pill layout with Adobe-style clear liquid glass and cycles through lesson prompts.
 */
export function FinAskBar({ lessonTitle, onOpen }: FinAskBarProps) {
  const questions = useMemo(() => {
    const t = lessonTitle?.trim();
    return [
      t ? `What does "${t}" mean in real life?` : 'What does this mean in real life?',
      'Where would I use this in my own week?',
      'What mistakes do people make with this?',
      'Explain this like I\u2019m new to money',
      'Quiz me on what I just read',
    ];
  }, [lessonTitle]);

  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % questions.length), 4200);
    return () => window.clearInterval(id);
  }, [paused, questions.length]);

  const current = questions[i % questions.length];

  return (
    <div className="shrink-0 relative px-3 sm:px-6 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 z-30 border-b border-border/40 bg-gradient-to-b from-background/85 via-background/70 to-background/60 backdrop-blur-xl">
      {/* Soft ambient sheen behind the clear glass bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-full bg-[radial-gradient(60%_120%_at_20%_0%,hsl(var(--primary)/0.10),transparent_65%),radial-gradient(50%_120%_at_85%_0%,hsl(var(--copper,var(--primary))/0.08),transparent_65%)]"
      />
      <button
        type="button"
        onClick={() => onOpen(current)}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        aria-label="Ask Fin a question about this lesson"
        className="relative group mx-auto w-full max-w-2xl h-11 flex items-center gap-3 pl-2.5 pr-1.5 rounded-full liquid-glass text-left transition-all duration-200 hover:bg-background/75 active:scale-[0.992]"
      >
        <span className="w-7 h-7 rounded-full liquid-glass-pill flex items-center justify-center shrink-0">
          <img src="/finlit-logo.png" alt="" className="w-4.5 h-4.5 object-contain" />
        </span>
        <span className="flex-1 min-w-0 flex items-baseline gap-2 text-[15px] tracking-tight">
          <span className="font-semibold text-foreground shrink-0">Ask Fin</span>
          <span
            key={i}
            className="truncate text-muted-foreground animate-in fade-in slide-in-from-bottom-1 duration-500"
          >
            {current}
          </span>
        </span>
        <span className="h-8 w-8 shrink-0 rounded-full liquid-glass-pill-green text-primary flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
          <ArrowUp className="w-4 h-4" strokeWidth={2.5} />
        </span>
      </button>
    </div>
  );
}
