import React, { useState, useEffect } from 'react';
import { Shield, Target, AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { Scenario } from '@/negotiation/types';
import { supabase } from '@/integrations/supabase/client';

interface PrepRoomProps {
  scenario: Scenario;
  onComplete: (picks: string[], walkMain: number, targetMain: number) => void;
}

export const PrepRoom: React.FC<PrepRoomProps> = ({ scenario, onComplete }) => {
  const [picks, setPicks] = useState<string[]>([]);
  const [videoId, setVideoId] = useState<string | null>(null);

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
    <div className="max-w-2xl mx-auto p-6 space-y-8 animate-fade-in">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
          <Shield className="w-3.5 h-3.5" /> Prep Room • Step 1 of 2
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{scenario.title}</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">{scenario.setup}</p>
      </div>

      {videoId && (
        <div className="bg-card border border-border/60 rounded-2xl p-4 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <h2 className="text-xs font-semibold text-foreground uppercase tracking-wider">
              Stage Briefing Video
            </h2>
          </div>
<div className="flex justify-center w-full py-2">
  <div className="aspect-[9/16] w-full max-w-[320px] rounded-2xl overflow-hidden border border-border/70 bg-black shadow-md ring-1 ring-black/5">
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

      <div className="bg-card border border-border/60 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">
            Your Homework (Pick up to {scenario.prepLimit})
          </h2>
          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            {picks.length} of {scenario.prepLimit} chosen
          </span>
        </div>
        <div className="space-y-2.5">
          {scenario.prep.map((action) => {
            const selected = picks.includes(action.id);
            return (
              <button
                key={action.id}
                onClick={() => togglePick(action.id)}
                className={`w-full flex items-center justify-between text-left p-3.5 rounded-xl border transition-all text-sm ${
                  selected
                    ? 'border-emerald-600 bg-emerald-500/10 text-foreground font-medium'
                    : 'border-border/60 bg-muted/30 text-muted-foreground hover:bg-muted/60'
                }`}
              >
                <span>{action.label}</span>
                {selected ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 ml-2" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-muted-foreground/30 shrink-0 ml-2" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-card border border-border/60 rounded-2xl p-5 shadow-sm space-y-6">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-emerald-600" />
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">
            Set Your Numbers Before You Speak
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-muted/40 border border-border/50 space-y-2">
            <label className="text-xs font-medium text-muted-foreground">Your Target (Ideal)</label>
            <div className="text-xl font-bold text-foreground">K{targetMain}</div>
            <select
              value={targetMain}
              onChange={(e) => setTargetMain(Number(e.target.value))}
              className="w-full text-xs rounded-lg border border-border bg-background p-2"
            >
              {options.map((opt) => (
                <option key={opt} value={opt}>K{opt}</option>
              ))}
            </select>
          </div>

          <div className="p-4 rounded-xl bg-muted/40 border border-border/50 space-y-2">
            <label className="text-xs font-medium text-muted-foreground">Your Walk-Away (Limit)</label>
            <div className="text-xl font-bold text-emerald-600">K{walkMain}</div>
            <select
              value={walkMain}
              onChange={(e) => setWalkMain(Number(e.target.value))}
              className="w-full text-xs rounded-lg border border-border bg-background p-2"
            >
              {options.map((opt) => (
                <option key={opt} value={opt}>K{opt}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <button
        onClick={() => onComplete(picks, walkMain, targetMain)}
        className="w-full py-3.5 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-sm"
      >
        <span>Enter Negotiation Table</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
};
