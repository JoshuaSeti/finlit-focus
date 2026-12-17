import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Result, Scenario } from '@/negotiation/types';
import { NegotiationSession } from '@/negotiation/session';
import { 
  Star, Award, RotateCcw, ArrowRight, CheckCircle2, 
  XCircle, Wallet, TrendingDown, ShieldAlert, Lightbulb, BookOpen 
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface DebriefScorecardProps {
  result: Result;
  scenario?: Scenario;
  session?: NegotiationSession | null;
  onRestart: () => void;
  onNext: () => void;
}

export const DebriefScorecard: React.FC<DebriefScorecardProps> = ({ 
  result, 
  scenario, 
  session, 
  onRestart, 
  onNext 
}) => {
  const navigate = useNavigate();
  const [characterName, setCharacterName] = useState('Your Protégé');

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        (supabase as any)
          .from('sim_profiles')
          .select('character_name')
          .eq('id', data.user.id)
          .maybeSingle()
          .then(({ data: prof }: any) => {
            if (prof?.character_name) setCharacterName(prof.character_name);
          });
      }
    });
  }, []);

  const mainIssueId = scenario?.mainIssue || 'price';
  const dealPrice = result.dealOffer?.[mainIssueId] ?? null;

  // Extract opening ask from scenario
  const openingAsk = scenario?.counterpart.openingLine.match(/K\s?(\d+)/i) 
    ? Number(scenario.counterpart.openingLine.match(/K\s?(\d+)/i)![1]) 
    : (dealPrice ? dealPrice + 150 : 800);

  const cashSaved = dealPrice ? Math.max(0, openingAsk - dealPrice) : 0;
  const isDeal = result.outcome === 'deal';
  const isWalk = result.outcome === 'walk';

  return (
    <div className="max-w-xl mx-auto p-4 sm:p-6 space-y-6 animate-fade-in pb-12">
      {/* 1. Header with Outcome & Star Rating */}
      <div className="text-center space-y-2 pt-2">
        <div className="inline-flex items-center justify-center p-3.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 mb-1">
          <Award className="w-8 h-8" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          {isDeal ? 'Deal Reached!' : isWalk ? 'Walked Away Safely' : 'Negotiation Ended'}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          {isDeal 
            ? `${characterName} successfully closed terms with ${scenario?.counterpart.name || 'the seller'}.`
            : `${characterName} refused to accept terms that exceeded the budget limit.`}
        </p>

        {/* 5-Star Rating */}
        <div className="flex items-center justify-center gap-1.5 text-amber-500 pt-1">
          {[1, 2, 3, 4, 5].map((s) => (
            <Star
              key={s}
              className={`w-5 h-5 ${s <= result.stars ? 'fill-amber-500 text-amber-500' : 'text-muted-foreground/30'}`}
            />
          ))}
        </div>
      </div>

      {/* 2. Character Storyline & Financial Impact Card */}
      <div className="p-5 sm:p-6 rounded-3xl bg-card/70 backdrop-blur-md border border-border/70 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-border/50 pb-3">
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-emerald-600" />
            <span className="text-xs font-bold uppercase tracking-wider text-foreground">
              Storyline Wallet Impact
            </span>
          </div>
          <span className="text-xs font-bold text-emerald-600 px-2.5 py-0.5 rounded-full bg-emerald-500/10">
            {isDeal ? `Final Price: K${dealPrice}` : 'Budget Protected'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="p-3 rounded-2xl bg-muted/40 border border-border/40">
            <div className="text-[11px] text-muted-foreground font-medium">Opening Ask</div>
            <div className="text-base sm:text-lg font-bold text-foreground">K{openingAsk}</div>
          </div>
          <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
            <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">Kwacha Saved</div>
            <div className="text-base sm:text-lg font-bold text-emerald-600">
              {cashSaved > 0 ? `+K${cashSaved}` : 'K0'}
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed">
          {isDeal ? (
            <>
              By standing your ground and anchoring on market facts, you kept <strong className="text-foreground font-semibold">K{cashSaved}</strong> in {characterName}'s pocket. That Kwacha can now go toward stock, food, or emergency savings.
            </>
          ) : (
            <>
              Walking away when the price exceeds your limit is a crucial financial victory. Paying more than you budgeted triggers high-interest debt.
            </>
          )}
        </p>
      </div>

      {/* 3. Three Negotiation Pillars */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="p-3.5 bg-card/70 backdrop-blur-md border border-border/60 rounded-2xl text-center space-y-1">
          <div className="text-[11px] text-muted-foreground font-medium">Price Value</div>
          <div className="text-lg font-black text-foreground">{result.value}%</div>
        </div>
        <div className="p-3.5 bg-card/70 backdrop-blur-md border border-border/60 rounded-2xl text-center space-y-1">
          <div className="text-[11px] text-muted-foreground font-medium">Process</div>
          <div className="text-lg font-black text-foreground">{result.process}%</div>
        </div>
        <div className="p-3.5 bg-card/70 backdrop-blur-md border border-border/60 rounded-2xl text-center space-y-1">
          <div className="text-[11px] text-muted-foreground font-medium">Relationship</div>
          <div className="text-lg font-black text-foreground">{result.relationship}%</div>
        </div>
      </div>

      {/* 4. Process Skills Badges */}
      <div className="bg-card/70 backdrop-blur-md border border-border/60 rounded-3xl p-5 space-y-3 shadow-sm">
        <h2 className="text-xs font-bold text-foreground uppercase tracking-wider">
          Techniques Used
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {result.badges.map((b) => (
            <div
              key={b.id}
              className={`p-3 rounded-2xl border flex items-center justify-between text-xs ${
                b.earned 
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-foreground font-semibold'
                  : 'border-border/40 text-muted-foreground opacity-50'
              }`}
            >
              <span>{b.label}</span>
              {b.earned ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 text-muted-foreground shrink-0" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 5. What was left on the table */}
      {result.unlearnedFacts.length > 0 && (
        <div className="p-4 sm:p-5 bg-muted/30 border border-border/60 rounded-3xl space-y-2">
          <h2 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
            <span>Information Left on the Table</span>
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Negotiators who uncover hidden constraints gain extra leverage. You didn't find out:
          </p>
          <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4 pt-1">
            {result.unlearnedFacts.map((fact, idx) => (
              <li key={idx}>{fact}</li>
            ))}
          </ul>
        </div>
      )}

      {/* 6. Action Navigation */}
      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <button
          onClick={onRestart}
          className="flex-1 py-3.5 px-4 rounded-2xl border border-border hover:bg-muted font-bold text-xs flex items-center justify-center gap-2 transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Replay This Deal</span>
        </button>
        <button
          onClick={() => navigate('/modules')}
          className="flex-1 py-3.5 px-4 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-primary/20"
        >
          <span>Return to Lessons & Skills Lab</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
