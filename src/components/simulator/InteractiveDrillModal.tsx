import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Clock, CheckCircle2, XCircle, ArrowRight, RotateCcw, Award } from 'lucide-react';
import drillsData from '@/negotiation/drills.json';
import { isDrillAnswerCorrect, type Drill } from '@/negotiation/drills';

interface InteractiveDrillModalProps {
  drillId: string | null;
  onClose: () => void;
  onComplete?: (drillId: string, passed: boolean, score: number) => void;
  onLaunchScenario?: () => void;
}

export const InteractiveDrillModal: React.FC<InteractiveDrillModalProps> = ({
  drillId,
  onClose,
  onComplete,
  onLaunchScenario,
}) => {
  const drill = (drillsData as Drill[]).find((d) => d.id === drillId);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [activityAnswers, setActivityAnswers] = useState<string[]>([]);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(180); // 3 minutes
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!drillId) return;
    setCurrentIndex(0);
    setSelectedOption(null);
    setActivityAnswers([]);
    setIsAnswered(false);
    setScore(0);
    setTimeLeft(drill?.minutes * 60 || 180);
    setFinished(false);
  }, [drillId, drill?.minutes]);

  // Countdown timer
  useEffect(() => {
    if (!drillId || finished) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [drillId, finished]);

  if (!drill) return null;

  const currentItem = drill.items[currentIndex];
  const passed = score >= drill.passMark;
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const handleSelect = (optionId: string) => {
    if (isAnswered) return;
    setSelectedOption(optionId);
    setIsAnswered(true);
    if (isDrillAnswerCorrect(currentItem, optionId)) {
      setScore((s) => s + 1);
    }
  };

  const handleCheckActivity = () => {
    if (isAnswered) return;
    setIsAnswered(true);
    if (isDrillAnswerCorrect(currentItem, activityAnswers)) setScore((s) => s + 1);
  };

  const handleNext = () => {
    if (currentIndex < drill.items.length - 1) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setActivityAnswers([]);
      setIsAnswered(false);
    } else {
      setFinished(true);
      if (onComplete) onComplete(drill.id, score >= drill.passMark, score);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setActivityAnswers([]);
    setIsAnswered(false);
    setScore(0);
    setTimeLeft(drill.minutes * 60);
    setFinished(false);
  };

  return (
    <Dialog open={!!drillId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto p-6 bg-card border-border">
        <DialogHeader className="space-y-1 text-left border-b border-border/60 pb-4">
          <div className="flex items-center justify-between">
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-xs font-semibold">
              Drill {drill.id} • {drill.minutes} min practice
            </Badge>
            <div className={`flex items-center gap-1.5 font-mono text-xs font-semibold ${timeLeft < 30 ? 'text-destructive animate-pulse' : 'text-muted-foreground'}`}>
              <Clock className="w-3.5 h-3.5" />
              <span>{String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}</span>
            </div>
          </div>
          <DialogTitle className="text-xl font-bold tracking-tight text-foreground">{drill.title}</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed">{drill.intro}</DialogDescription>
        </DialogHeader>

        {!finished ? (
          <div className="py-4 space-y-5">
            {/* Progress */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium text-muted-foreground">
                <span>Question {currentIndex + 1} of {drill.items.length}</span>
                <span className="text-primary font-semibold">{currentItem.context}</span>
              </div>
              <Progress value={((currentIndex + 1) / drill.items.length) * 100} className="h-1.5" />
            </div>

            {/* Prompt */}
            <div className="p-4 rounded-xl bg-muted/40 border border-border/80">
              <p className="text-sm md:text-base font-semibold text-foreground leading-snug">
                {currentItem.prompt}
              </p>
            </div>

            {/* Options */}
            <div className="space-y-2.5">
              {currentItem.type === 'choice' && currentItem.options.map((opt) => {
                const isSelected = selectedOption === opt.id;
                const isCorrect = opt.id === currentItem.correct;

                let btnStyle = 'border-border/80 bg-background hover:bg-muted/50 text-foreground';
                if (isAnswered) {
                  if (isCorrect) {
                    btnStyle = 'border-emerald-500/80 bg-emerald-500/10 text-emerald-950 dark:text-emerald-200 font-semibold';
                  } else if (isSelected) {
                    btnStyle = 'border-destructive/80 bg-destructive/10 text-destructive font-medium';
                  } else {
                    btnStyle = 'opacity-50 border-border/50 bg-background text-muted-foreground';
                  }
                }

                return (
                  <button
                    key={opt.id}
                    onClick={() => handleSelect(opt.id)}
                    disabled={isAnswered}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all text-xs md:text-sm flex items-start justify-between gap-3 ${btnStyle}`}
                  >
                    <span>{opt.text}</span>
                    {isAnswered && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />}
                    {isAnswered && isSelected && !isCorrect && <XCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />}
                  </button>
                );
              })}

              {currentItem.type === 'match' && (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">Choose the underlying interest for each position.</p>
                  {currentItem.pairs.map((pair, index) => (
                    <label key={pair.position} className="block space-y-2 text-sm">
                      <span className="font-medium">{pair.position}</span>
                      <select
                        aria-label={pair.position}
                        className="w-full rounded-xl border border-border bg-background p-3 text-sm"
                        value={activityAnswers[index] || ''}
                        disabled={isAnswered}
                        onChange={(event) => setActivityAnswers((previous) => {
                          const next = [...previous];
                          next[index] = event.target.value;
                          return next;
                        })}
                      >
                        <option value="">Choose an interest</option>
                        {[...currentItem.pairs].reverse().map((option) => (
                          <option key={option.interest} value={option.interest}>{option.interest}</option>
                        ))}
                      </select>
                      {isAnswered && <span className="block text-xs text-primary">Correct interest: {pair.interest}</span>}
                    </label>
                  ))}
                  {!isAnswered && <Button onClick={handleCheckActivity} disabled={!currentItem.pairs.every((_, index) => !!activityAnswers[index])} className="w-full">Check Answer</Button>}
                </div>
              )}

              {currentItem.type === 'order' && (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">Tap the moves in the order you would make them.</p>
                  {activityAnswers.length > 0 && <ol className="list-decimal pl-5 space-y-2 text-sm">{activityAnswers.map((move) => <li key={move}>{move}</li>)}</ol>}
                  {!isAnswered && [...currentItem.correctOrder].reverse().filter((move) => !activityAnswers.includes(move)).map((move) => (
                    <button key={move} onClick={() => setActivityAnswers((previous) => [...previous, move])} className="w-full text-left p-3.5 rounded-xl border border-border bg-background text-sm">{move}</button>
                  ))}
                  {!isAnswered && <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setActivityAnswers([])} disabled={!activityAnswers.length}>Reset Order</Button>
                    <Button onClick={handleCheckActivity} disabled={activityAnswers.length !== currentItem.correctOrder.length}>Check Answer</Button>
                  </div>}
                  {isAnswered && <div className="text-sm text-primary"><p className="font-semibold">Correct order</p><ol className="list-decimal pl-5 space-y-2">{currentItem.correctOrder.map((move) => <li key={move}>{move}</li>)}</ol></div>}
                </div>
              )}
            </div>

            {/* Why explanation */}
            {isAnswered && (
              <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 space-y-1 animate-in fade-in duration-200">
                <p className="text-xs font-bold uppercase tracking-wider text-primary">Insight</p>
                <p className="text-xs text-foreground leading-relaxed">{currentItem.why}</p>
              </div>
            )}

            {isAnswered && (
              <Button onClick={handleNext} className="w-full gap-2 font-semibold">
                <span>{currentIndex < drill.items.length - 1 ? 'Next Question' : 'View Results'}</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            )}
          </div>
        ) : (
          /* Results screen */
          <div className="py-6 space-y-6 text-center">
            <div className="w-16 h-16 rounded-full mx-auto flex items-center justify-center bg-primary/10 text-primary border border-primary/20">
              <Award className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-2xl font-extrabold text-foreground">
                {passed ? 'Drill Mastered!' : 'Good Practice'}
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {passed
                  ? `You scored ${score}/${drill.items.length}. You understand how to apply this principle in Zambian market conditions.`
                  : `You scored ${score}/${drill.items.length} (Pass mark: ${drill.passMark}). Review the feedback and try again.`}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
              <Button variant="outline" onClick={handleRestart} className="gap-2">
                <RotateCcw className="w-4 h-4" />
                <span>Retry Drill</span>
              </Button>
              {onLaunchScenario && (
                <Button onClick={() => { onClose(); onLaunchScenario(); }} className="gap-2 font-semibold">
                  <span>Enter Negotiation Table</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
