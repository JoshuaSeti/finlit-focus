import React from 'react';
import type { Result } from '@/negotiation/types';
import { Star, Award, RotateCcw, ArrowRight, CheckCircle2, XCircle } from 'lucide-react';

interface DebriefScorecardProps {
  result: Result;
  onRestart: () => void;
  onNext: () => void;
}

export const DebriefScorecard: React.FC<DebriefScorecardProps> = ({ result, onRestart, onNext }) => {
  return (
    <div className="max-w-xl mx-auto p-6 space-y-6 animate-fade-in">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center p-3 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 mb-1">
          <Award className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {result.outcome === 'deal' ? 'Deal Reached' : 'Negotiation Ended'}
        </h1>
        <div className="flex items-center justify-center gap-1 text-amber-500">
          {[1, 2, 3, 4, 5].map((s) => (
            <Star
              key={s}
              className={`w-5 h-5 ${s <= result.stars ? 'fill-amber-500' : 'text-muted-foreground/30'}`}
            />
          ))}
        </div>
      </div>

      {/* 3 Pillars Score Breakdown */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3.5 bg-card border border-border/60 rounded-xl text-center space-y-1">
          <div className="text-xs text-muted-foreground">Value (50%)</div>
          <div className="text-lg font-bold text-foreground">{result.value}%</div>
        </div>
        <div className="p-3.5 bg-card border border-border/60 rounded-xl text-center space-y-1">
          <div className="text-xs text-muted-foreground">Process (30%)</div>
          <div className="text-lg font-bold text-foreground">{result.process}%</div>
        </div>
        <div className="p-3.5 bg-card border border-border/60 rounded-xl text-center space-y-1">
          <div className="text-xs text-muted-foreground">Trust (20%)</div>
          <div className="text-lg font-bold text-foreground">{result.relationship}%</div>
        </div>
      </div>

      {/* Process Badges */}
      <div className="bg-card border border-border/60 rounded-2xl p-4 space-y-3">
        <h2 className="text-xs font-semibold text-foreground uppercase tracking-wider">Process Skills</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {result.badges.map((b) => (
            <div
              key={b.id}
              className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${
                b.earned 
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-foreground font-medium'
                  : 'border-border/40 text-muted-foreground opacity-60'
              }`}
            >
              <span>{b.label}</span>
              {b.earned ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-muted-foreground" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Hidden facts uncovered */}
      {result.unlearnedFacts.length > 0 && (
        <div className="p-4 bg-muted/40 border border-border/60 rounded-2xl space-y-2">
          <h2 className="text-xs font-semibold text-foreground uppercase tracking-wider">
            What You Didn't Find Out
          </h2>
          <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4">
            {result.unlearnedFacts.map((fact, idx) => (
              <li key={idx}>{fact}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={onRestart}
          className="flex-1 py-3 px-4 rounded-xl border border-border hover:bg-muted font-medium text-xs flex items-center justify-center gap-1.5 transition-colors"
        >
          <RotateCcw className="w-4 h-4" /> Try Again
        </button>
        <button
          onClick={onNext}
          className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs flex items-center justify-center gap-1.5 transition-colors"
        >
          <span>Continue</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
