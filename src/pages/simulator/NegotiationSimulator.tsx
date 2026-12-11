import React, { useState } from 'react';
import { NegotiationSession } from '@/negotiation/session';
import scenarios from '@/negotiation/scenarios.json';
import type { Scenario, Result } from '@/negotiation/types';
import { PrepRoom } from '@/components/simulator/PrepRoom';
import { NegotiationTable } from '@/components/simulator/NegotiationTable';
import { DebriefScorecard } from '@/components/simulator/DebriefScorecard';

export const NegotiationSimulator: React.FC = () => {
  const [selectedScenario, setSelectedScenario] = useState<Scenario>(scenarios[0] as Scenario);
  const [session, setSession] = useState<NegotiationSession | null>(null);
  const [stage, setStage] = useState<'prep' | 'table' | 'debrief'>('prep');
  const [result, setResult] = useState<Result | null>(null);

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
    <div className="min-h-screen bg-background text-foreground">
      {stage === 'prep' && (
        <PrepRoom scenario={selectedScenario} onComplete={startSession} />
      )}
      {stage === 'table' && session && (
        <NegotiationTable session={session} onFinish={finishNegotiation} />
      )}
      {stage === 'debrief' && result && (
        <DebriefScorecard
          result={result}
          onRestart={() => setStage('prep')}
          onNext={() => setStage('prep')}
        />
      )}
    </div>
  );
};
