import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUp } from 'lucide-react';

interface FinAskBarProps {
  lessonTitle: string;
  /** Called with the question currently showing, so the chat can open with it ready to send. */
  onOpen: (draft: string) => void;
}

/**
 * Sits at the very top of the lesson, above the progress bar (part of the page, not floating over it). It looks like an input,
 * and it quietly cycles through real questions about this lesson, which shows people what to ask.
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
    <div className="shrink-0 bg-background/80 backdrop-blur-xl px-3 sm:px-6 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 z-20">
      <button
        type="button"
        onClick={() => onOpen(current)}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        aria-label="Ask Fin a question about this lesson"
        className="group mx-auto w-full max-w-2xl h-11 flex items-center gap-3 pl-3.5 pr-1.5 rounded-full bg-muted/70 hover:bg-muted border border-border/50 shadow-[0_1px_2px_rgba(0,0,0,0.04)] text-left transition-colors active:scale-[0.995]"
      >
        <img src="/finlit-logo.png" alt="" className="w-6 h-6 object-contain shrink-0" />
        <span className="flex-1 min-w-0 flex items-baseline gap-2 text-[15px]">
          <span className="font-semibold text-foreground shrink-0">Ask Fin</span>
          <span
            key={i}
            className="truncate text-muted-foreground animate-in fade-in slide-in-from-bottom-1 duration-500"
          >
            {current}
          </span>
        </span>
        <span className="h-8 w-8 shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center transition-transform group-hover:scale-105">
          <ArrowUp className="w-4 h-4" strokeWidth={2.5} />
        </span>
      </button>
    </div>
  );
}
