import React from 'react';
import { motion } from 'framer-motion';
import { Award, Gamepad2, ArrowRight, ShieldCheck } from 'lucide-react';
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

export const AlignmentScorecard: React.FC<Props> = ({
  protegeName,
  mentorshipScore,
  personalScore,
  protectedKwacha,
  nextModule,
  onClaimCertificate,
  onEnterSimulator,
  onContinueNextLesson,
  onReturnToLessons,
}) => {
  const aggregateScore = Math.min(100, Math.max(0, Math.round((mentorshipScore + personalScore) / 2)));
  const alignmentGap = Math.abs(mentorshipScore - personalScore);

  const getPerformanceBadge = (score: number) => {
    if (score >= 85) return { label: 'Mastery Certified', color: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30' };
    if (score >= 70) return { label: 'Proficient Alignment', color: 'bg-primary/10 text-primary border-primary/30' };
    return { label: 'Competency Verified', color: 'bg-amber-500/10 text-amber-600 border-amber-500/30' };
  };

  const badge = getPerformanceBadge(aggregateScore);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full max-w-2xl mx-auto flex flex-col gap-6 py-4 pb-20 font-sans"
    >
      {/* Title & Eyebrow */}
      <div className="text-center space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-secondary text-secondary-foreground border border-border">
          <ShieldCheck className="w-3.5 h-3.5 text-primary" />
          Lesson Debrief Complete
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
          Module Mastery & Certification
        </h2>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Your mentorship of {protegeName} and your own hot-seat decisions have been evaluated.
        </p>
      </div>

      {/* Aggregate Score Card */}
      <div className="relative overflow-hidden bg-card border border-border rounded-3xl p-6 sm:p-8 text-center space-y-4 shadow-xl shadow-primary/5">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider border shadow-sm mx-auto">
          <span className={`px-2.5 py-0.5 rounded-full border ${badge.color}`}>
            {badge.label}
          </span>
        </div>

        <div className="space-y-1">
          <div className="text-5xl sm:text-6xl font-black text-foreground tracking-tight font-mono">
            {aggregateScore}<span className="text-primary text-3xl sm:text-4xl font-sans">%</span>
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
            Aggregate FinLit Score
          </p>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed max-w-lg mx-auto pt-2 border-t border-border/60">
          {alignmentGap <= 15
            ? `Exceptional alignment. The financial discipline you advised ${protegeName} to follow is the exact standard you applied under pressure.`
            : `Good practical effort. You recognized the principle with ${protegeName}, and the hot seat provided real-world pressure testing.`}
        </p>

        {/* Breakdown */}
        <div className="flex items-center justify-center gap-3 pt-2 text-xs text-muted-foreground flex-wrap">
          <span className="px-3 py-1 rounded-full bg-muted/60 border border-border">
            Mentorship: <strong className="text-foreground">{mentorshipScore}%</strong>
          </span>
          <span className="px-3 py-1 rounded-full bg-muted/60 border border-border">
            Personal Execution: <strong className="text-foreground">{personalScore}%</strong>
          </span>
          <span className="px-3 py-1 rounded-full bg-muted/60 border border-border">
            Protected: <strong className="text-foreground">K{protectedKwacha}</strong>
          </span>
        </div>
      </div>

      {/* Action Buttons with Direct Next Lesson Continuation */}
      <div className="space-y-3 pt-2">
        {nextModule ? (
          <Button
            onClick={onContinueNextLesson}
            size="lg"
            className="w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold rounded-full h-14 shadow-lg shadow-emerald-950/20 hover:shadow-xl transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2.5 text-base border border-emerald-400/30"
          >
            <span>Continue to Next Lesson: {nextModule.title}</span>
            <ArrowRight className="w-5 h-5 stroke-[2.5]" />
          </Button>
        ) : null}

        <Button
          onClick={() => onClaimCertificate(aggregateScore)}
          variant={nextModule ? "outline" : "default"}
          size="lg"
          className="w-full font-bold rounded-full h-13 flex items-center justify-center gap-2.5 text-base"
        >
          <Award className="w-5 h-5 stroke-[2.5]" />
          <span>Claim Official Certificate ({aggregateScore}%)</span>
        </Button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Button
            onClick={onEnterSimulator}
            variant="outline"
            className="rounded-full h-12 border-border/80 font-semibold flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <Gamepad2 className="w-4 h-4 text-primary" />
            <span>Enter Simulator</span>
          </Button>

          <Button
            onClick={onReturnToLessons}
            variant="ghost"
            className="rounded-full h-12 text-muted-foreground hover:text-foreground flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <span>Back to Lessons Path</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
};
