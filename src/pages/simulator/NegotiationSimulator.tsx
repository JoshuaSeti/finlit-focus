import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { NegotiationSession } from '@/negotiation/session';
import scenarios from '@/negotiation/scenarios.json';
import type { Scenario, Result } from '@/negotiation/types';
import { PrepRoom } from '@/components/simulator/PrepRoom';
import { NegotiationTable } from '@/components/simulator/NegotiationTable';
import { DebriefScorecard } from '@/components/simulator/DebriefScorecard';
import { supabase } from '@/integrations/supabase/client';
import { 
  ChevronDown, ArrowLeft, Sparkles, User, Shield, 
  Layers, CheckCircle2, ArrowRight, X 
} from 'lucide-react';

export const NegotiationSimulator: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const scenarioId = searchParams.get('scenario');

  const [selectedScenario, setSelectedScenario] = useState<Scenario>(() => {
    if (scenarioId) {
      const found = (scenarios as Scenario[]).find((s) => s.id === scenarioId);
      if (found) return found;
    }
    return scenarios[0] as Scenario;
  });

  const [session, setSession] = useState<NegotiationSession | null>(null);
  const [stage, setStage] = useState<'prep' | 'table' | 'debrief'>('prep');
  const [result, setResult] = useState<Result | null>(null);
  const [showScenarioPicker, setShowScenarioPicker] = useState(false);
  const [userTrack, setUserTrack] = useState<string>('trader');

  // Load user track to highlight recommended scenarios
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        (supabase as any)
          .from('sim_profiles')
          .select('initial_situation')
          .eq('id', data.user.id)
          .maybeSingle()
          .then(({ data: prof }: any) => {
            if (prof?.initial_situation) setUserTrack(prof.initial_situation);
          });
      }
    });
  }, []);

  // Sync with URL query parameter
  useEffect(() => {
    if (scenarioId) {
      const match = (scenarios as Scenario[]).find((s) => s.id === scenarioId);
      if (match && match.id !== selectedScenario.id) {
        setSelectedScenario(match);
        setStage('prep');
        setSession(null);
        setResult(null);
      }
    }
  }, [scenarioId]);

  const selectScenario = (sc: Scenario) => {
    setSelectedScenario(sc);
    setSearchParams({ scenario: sc.id });
    setStage('prep');
    setSession(null);
    setResult(null);
    setShowScenarioPicker(false);
  };

  const startSession = (picks: string[], walkMain: number, targetMain: number) => {
    const s = new NegotiationSession(selectedScenario, 'coached');
    picks.forEach((p) => s.play({ t: 'prep_pick', id: p }));
    s.play({ t: 'set_limits', walkMain, targetMain });
    setSession(s);
    setStage('table');
  };

  const finishNegotiation = () => {
    if (session) {
      setResult(session.result());
      setStage('debrief');
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Apple-Style Global Bar */}
      <header className="border-b border-border/50 bg-card/60 backdrop-blur-md px-4 py-2.5 flex items-center justify-between sticky top-0 z-40">
        <button
          onClick={() => navigate('/modules')}
          className="text-xs font-semibold text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Skills Lab</span>
        </button>

        {stage === 'prep' && (
          <button
            onClick={() => setShowScenarioPicker(true)}
            className="px-3 py-1.5 rounded-full text-xs font-bold bg-muted/60 hover:bg-muted border border-border text-foreground flex items-center gap-1.5 transition-all"
          >
            <span className="truncate max-w-[160px] sm:max-w-xs">{selectedScenario.title}</span>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
          </button>
        )}

        <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
          Level {selectedScenario.level || 1}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1">
        {stage === 'prep' && (
          <PrepRoom scenario={selectedScenario} onComplete={startSession} />
        )}
        {stage === 'table' && session && (
          <NegotiationTable session={session} onFinish={finishNegotiation} />
        )}
        {stage === 'debrief' && result && (
          <DebriefScorecard
            result={result}
            scenario={selectedScenario}
            session={session}
            onRestart={() => setStage('prep')}
            onNext={() => setStage('prep')}
          />
        )}
      </main>

      {/* Apple-Style Scenario Switcher Sheet */}
      {showScenarioPicker && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
          <div className="bg-card border border-border rounded-t-3xl sm:rounded-3xl w-full max-w-lg max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-border/60 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-foreground">Choose Negotiation Deal</h2>
                <p className="text-xs text-muted-foreground">9 Zambian situations with real financial stakes</p>
              </div>
              <button
                onClick={() => setShowScenarioPicker(false)}
                className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scenarios Scrollable List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {(scenarios as Scenario[]).map((sc) => {
                const isSelected = sc.id === selectedScenario.id;
                const isRecommended = sc.tracks?.includes(userTrack);

                return (
                  <button
                    key={sc.id}
                    onClick={() => selectScenario(sc)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all space-y-1.5 ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-500/10 shadow-sm ring-1 ring-emerald-500/20'
                        : 'border-border/60 hover:bg-muted/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs sm:text-sm font-bold text-foreground">
                        {sc.title}
                      </span>
                      {isRecommended && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
                          🎯 Your Track
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {sc.setup}
                    </p>
                    <div className="flex items-center gap-2 pt-1 text-[11px] text-muted-foreground">
                      <span>Counterpart: <strong className="text-foreground">{sc.counterpart.name}</strong></span>
                      <span>•</span>
                      <span>{sc.counterpart.role}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
