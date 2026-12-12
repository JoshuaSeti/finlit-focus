import React, { useState, useEffect } from 'react';
import { GraduationCap, ArrowRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FinFirstLessonGuideProps {
  moduleTitle: string;
  onAskFin: (prompt: string) => void;
}

export function FinFirstLessonGuide({ moduleTitle, onAskFin }: FinFirstLessonGuideProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Only show on first lesson if the learner hasn't dismissed it
    const hasSeen = localStorage.getItem('finlit_seen_fin_tour');
    if (!hasSeen) {
      const timer = setTimeout(() => setVisible(true), 1800); // polite 1.8s delay
      return () => clearTimeout(timer);
    }
  }, []);

  const dismiss = () => {
    localStorage.setItem('finlit_seen_fin_tour', 'true');
    setVisible(false);
  };

  const handlePromptClick = (question: string) => {
    dismiss();
    onAskFin(question);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-6 right-6 z-40 max-w-sm w-[calc(100vw-3rem)] p-4 rounded-2xl bg-card/95 backdrop-blur-xl border border-primary/30 shadow-2xl space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <GraduationCap className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-foreground">Meet Fin · Your Study Buddy</h4>
            <p className="text-[11px] text-muted-foreground">Always here while you study</p>
          </div>
        </div>
        <button
          onClick={dismiss}
          className="p-1 text-muted-foreground hover:text-foreground rounded-md transition-colors"
          aria-label="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        Stuck on a financial term or want a relatable Zambian example? Tap an option below to see how Fin helps you understand <strong>{moduleTitle}</strong>:
      </p>

      <div className="space-y-1.5 pt-1">
        <Button
          variant="outline"
          size="sm"
          onClick={() => handlePromptClick(`Explain the main lesson of ${moduleTitle} in 2 simple sentences.`)}
          className="w-full justify-between text-xs font-medium rounded-xl h-9 bg-background/80 hover:bg-primary/5 hover:border-primary/50 text-foreground"
        >
          <span>💡 "Summarize this lesson simply"</span>
          <ArrowRight className="w-3.5 h-3.5 text-primary" />
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => handlePromptClick(`Give me a practical Zambian everyday example of how ${moduleTitle} works.`)}
          className="w-full justify-between text-xs font-medium rounded-xl h-9 bg-background/80 hover:bg-primary/5 hover:border-primary/50 text-foreground"
        >
          <span>🇿🇲 "Give me a Zambian example"</span>
          <ArrowRight className="w-3.5 h-3.5 text-primary" />
        </Button>
      </div>
    </div>
  );
}
