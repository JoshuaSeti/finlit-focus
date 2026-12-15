import React, { useState, useEffect } from 'react';
import { 
  Shield, Target, ArrowRight, CheckCircle2, Wallet, 
  User, Sparkles, Scale, Info, AlertTriangle 
} from 'lucide-react';
import type { Scenario } from '@/negotiation/types';
import { supabase } from '@/integrations/supabase/client';

interface PrepRoomProps {
  scenario: Scenario;
  onComplete: (picks: string[], walkMain: number, targetMain: number) => void;
}

interface CharacterStakes {
  name: string;
  track: string;
  cashBalance: number;
}

export const PrepRoom: React.FC<PrepRoomProps> = ({ scenario, onComplete }) => {
  const [picks, setPicks] = useState<string[]>([]);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [character, setCharacter] = useState<CharacterStakes>({
    name: 'Your Protégé',
    track: 'Story Track',
    cashBalance: 800,
  });

  // Load Protégé character profile from database
  useEffect(() => {
    async function loadCharacter() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: prof } = await (supabase as any)
          .from('sim_profiles')
          .select('character_name, initial_situation, cash_balance')
          .eq('id', user.id)
          .maybeSingle();

        if (prof) {
          const situationLabels: Record<string, string> = {
            student: 'Student Track',
            employee: 'First Job / Employee',
            trader: 'Market Trader / Business',
            family: 'Family Breadwinner',
            piecework: 'Piecework & Hustle',
          };

          setCharacter({
            name: prof.character_name || 'Your Protégé',
            track: situationLabels[prof.initial_situation] || 'Diagnostic Track',
            cashBalance: Number(prof.cash_balance) || 800,
          });
        }
      } catch (err) {
        console.warn('Could not load sim profile stakes:', err);
      }
    }
    loadCharacter();
  }, []);

  // Fetch YouTube Shorts briefing ID for this scenario's principle
  useEffect(() => {
    const principleId = scenario.principles?.[0] || 'p1_numbers';
    (supabase as any)
      .from('skill_stages')
      .select('youtube_video_id')
      .eq('principle_id', principleId)
      .maybeSingle()
      .then(({ data }: any) => {
        if (data?.youtube_video_id) setVideoId(data.youtube_video_id);
      });
  }, [scenario.id]);

  const mainIssue = scenario.issues.find((i) => i.id === scenario.mainIssue);
  const options = mainIssue?.options || [600, 700, 800, 900, 1000];

  const [walkMain, setWalkMain] = useState<number>(options[Math.floor(options.length * 0.75)]);
  const [targetMain, setTargetMain] = useState<number>(options[Math.floor(options.length * 0.25)]);

  const togglePick = (id: string) => {
    if (picks.includes(id)) {
      setPicks(picks.filter((p) => p !== id));
    } else if (picks.length < scenario.prepLimit) {
      setPicks([...picks, id]);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 sm:p-6 space-y-6 animate-fade-in pb-12">
      {/* 1. Character & Storyline Stakes Header */}
      <div className="bg-card/70 backdrop-blur-md border border-border/70 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
            <User className="w-3.5 h-3.5" />
            <span>{character.name}</span>
            <span className="text-muted-foreground">•</span>
            <span>{character.track}</span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-muted/60 border border-border text-foreground">
            <Wallet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Pocket Cash: K{character.cashBalance}</span>
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {scenario.title}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {scenario.setup}
          </p>
        </div>

        {/* Why negotiation is required instead of paying upfront */}
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5 leading-relaxed">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Why not just pay upfront? </span>
            Paying the opening sticker price depletes your hard-earned Kwacha. Every Kwacha you negotiate down remains in {character.name}'s wallet for essentials.
          </div>
        </div>
      </div>

      {/* 2. 9:16 Vertical Briefing Video */}
      {videoId && (
        <div className="bg-card/70 backdrop-blur-md border border-border/70 rounded-3xl p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <h2 className="text-xs font-bold text-foreground uppercase tracking-wider">
                Stage Video Briefing
              </h2>
            </div>
            <span className="text-[11px] text-muted-foreground font-medium">9:16 Shorts</span>
          </div>

          <div className="flex justify-center w-full py-1">
            <div className="aspect-[9/16] w-full max-w-[280px] sm:max-w-[320px] rounded-2xl overflow-hidden border border-border/70 bg-black shadow-md ring-1 ring-black/5">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0&playsinline=1`}
                title="Stage Briefing"
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}

      {/* 3. Your Leverage: The Homework */}
      <div className="bg-card/70 backdrop-blur-md border border-border/70 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-emerald-600" />
              <span>1. Gather Your Leverage</span>
            </h2>
            <p className="text-xs text-muted-foreground pt-1 leading-relaxed">
              Researching facts before you speak unlocks verified <span className="font-semibold text-foreground">Proof</span> cards at the table.
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
            {picks.length} of {scenario.prepLimit}
          </span>
        </div>

        <div className="space-y-2.5 pt-1">
          {scenario.prep.map((action) => {
            const selected = picks.includes(action.id);
            return (
              <button
                key={action.id}
                onClick={() => togglePick(action.id)}
                className={`w-full flex items-center justify-between text-left p-3.5 sm:p-4 rounded-2xl border transition-all text-xs sm:text-sm ${
                  selected
                    ? 'border-emerald-600 bg-emerald-500/10 text-foreground font-semibold shadow-sm ring-1 ring-emerald-500/20'
                    : 'border-border/60 bg-muted/20 text-muted-foreground hover:bg-muted/50'
                }`}
              >
                <div className="space-y-0.5 pr-3">
                  <span className="block font-medium text-foreground">{action.label}</span>
                  <span className="block text-[11px] text-muted-foreground">
                    {action.id.includes('market') || action.id.includes('check')
                      ? '📊 Unlocks verified market price benchmark'
                      : '🛡️ Gives you a credible outside alternative'}
                  </span>
                </div>
                {selected ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <div className="w-5 h-5 rounded-full border border-border shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Set Your Boundaries Before Speaking */}
      <div className="bg-card/70 backdrop-blur-md border border-border/70 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5">
        <div>
          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
            <Target className="w-4 h-4 text-emerald-600" />
            <span>2. Lock In Your Boundaries</span>
          </h2>
          <p className="text-xs text-muted-foreground pt-1 leading-relaxed">
            Having explicit numbers written down prevents you from conceding out of pressure.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Target Goal */}
          <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">
                🎯 Ideal Target
              </label>
              <span className="text-[11px] text-emerald-600 font-medium">Where you smile</span>
            </div>
            <div className="text-2xl font-black text-foreground">K{targetMain}</div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Your realistic goal. Closes the deal with healthy savings in your wallet.
            </p>
            <select
              value={targetMain}
              onChange={(e) => setTargetMain(Number(e.target.value))}
              className="w-full text-xs font-medium rounded-xl border border-border bg-background p-2.5 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              {options.map((opt) => (
                <option key={opt} value={opt}>K{opt} Target</option>
              ))}
            </select>
          </div>

          {/* Walk-Away Limit */}
          <div className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/20 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider">
                🛑 Walk-Away Limit
              </label>
              <span className="text-[11px] text-rose-600 font-medium">Hard ceiling</span>
            </div>
            <div className="text-2xl font-black text-rose-600 dark:text-rose-400">K{walkMain}</div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Paying K1 more breaks your budget. If they won't meet this, you stand up and walk.
            </p>
            <select
              value={walkMain}
              onChange={(e) => setWalkMain(Number(e.target.value))}
              className="w-full text-xs font-medium rounded-xl border border-border bg-background p-2.5 focus:outline-none focus:ring-1 focus:ring-rose-500"
            >
              {options.map((opt) => (
                <option key={opt} value={opt}>K{opt} Ceiling</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 5. Sticky Bottom Action Pill */}
      <button
        onClick={() => onComplete(picks, walkMain, targetMain)}
        className="w-full py-4 px-6 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary/20 active:scale-[0.98]"
      >
        <span>Enter Negotiation Table</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
};
