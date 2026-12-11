import React, { useState, useEffect, useRef } from 'react';
import { NegotiationSession } from '@/negotiation/session';
import type { GameEvent, Move, Offer } from '@/negotiation/types';
import { 
  HelpCircle, MessageSquare, ShieldCheck, Tag, Handshake, 
  XOctagon, Clock, BookOpen, ChevronUp, AlertTriangle, ArrowRight 
} from 'lucide-react';

interface NegotiationTableProps {
  session: NegotiationSession;
  onFinish: () => void;
}

export const NegotiationTable: React.FC<NegotiationTableProps> = ({ session, onFinish }) => {
  const [events, setEvents] = useState<GameEvent[]>(session.events);
  const [activeTab, setActiveTab] = useState<'ask' | 'understand' | 'back' | 'offer' | 'step'>('ask');
  const [showNotes, setShowNotes] = useState(false);
  const [offerPrice, setOfferPrice] = useState<number>(() => {
    const main = session.scenario.issues.find(i => i.id === session.scenario.mainIssue);
    return main?.options[0] || 700;
  });

  const chatEndRef = useRef<HTMLDivElement>(null);
  const sc = session.scenario;
  const mood = session.visibleMood();
  const timeLeft = session.timeLeft();
  const available = session.moves_available();
  const state = session.state;
  const notes = session.notes();

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    if (session.finished) {
      onFinish();
    }
  }, [events, session.finished, onFinish]);

  const handleMove = (m: Move) => {
    const newEvents = session.play(m);
    setEvents([...session.events]);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-2xl mx-auto bg-background border-x border-border/40 shadow-sm relative">
      {/* Header with Counterpart status */}
      <div className="p-4 border-b border-border/60 bg-card/60 backdrop-blur-md flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center font-bold text-emerald-700 dark:text-emerald-300 text-sm">
            {sc.counterpart.name.substring(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="text-sm font-semibold text-foreground flex items-center gap-2">
              {sc.counterpart.name}
              <span className="text-[11px] font-normal text-muted-foreground">({sc.counterpart.role})</span>
            </div>
            {mood && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className={`w-2 h-2 rounded-full ${
                  mood === 'relaxed' ? 'bg-emerald-500' :
                  mood === 'neutral' ? 'bg-blue-500' :
                  mood === 'tense' ? 'bg-amber-500' : 'bg-red-500'
                }`} />
                <span className="capitalize">{mood}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end gap-1">
            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
              <Clock className="w-3 h-3" /> Patience
            </span>
            <div className="w-20 h-1.5 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${Math.round(timeLeft * 100)}%` }}
              />
            </div>
          </div>
          <button
            onClick={() => setShowNotes(!showNotes)}
            className="p-2 rounded-xl bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground text-xs flex items-center gap-1 transition-colors"
          >
            <BookOpen className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Notes Drawer */}
      {showNotes && (
        <div className="p-4 bg-muted/30 border-b border-border text-xs space-y-2 animate-fade-in">
          <div className="font-semibold text-foreground">Your Walk-Away: K{notes.yourLimits?.walkMain}</div>
          <div className="text-muted-foreground">Discovered Facts: {notes.whatYouLearned.length || 'None yet'}</div>
          {notes.yourAlternative && (
            <div className="text-emerald-600 font-medium">Alternative: {notes.yourAlternative}</div>
          )}
        </div>
      )}

      {/* Dialogue Thread */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        {events.map((e, idx) => {
          if (e.speaker === 'coach') {
            return (
              <div key={idx} className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 dark:text-amber-200">
                <span className="font-semibold">Coach Tip:</span> {e.text}
              </div>
            );
          }
          if (e.speaker === 'system') {
            return (
              <div key={idx} className="text-center text-[11px] text-muted-foreground italic py-1">
                {e.text}
              </div>
            );
          }
          const isUser = e.speaker === 'you';
          return (
            <div key={idx} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] p-3 rounded-2xl text-xs leading-relaxed shadow-sm ${
                isUser 
                  ? 'bg-emerald-600 text-white rounded-br-xs' 
                  : 'bg-card border border-border/80 text-foreground rounded-bl-xs'
              }`}>
                {e.text}
              </div>
            </div>
          );
        })}
        <div ref={chatEndRef} />
      </div>

      {/* Pressure Moment Alert Card */}
      {state.pendingTactic && (
        <div className="p-4 bg-card border-t border-border shadow-md space-y-3 animate-slide-up">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-600">
            <AlertTriangle className="w-4 h-4" /> Pressure Moment: Choose Your Reaction
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => handleMove({ t: 'tactic_response', r: 'test_it' })}
              className="p-2.5 rounded-xl border border-border hover:bg-muted text-left font-medium"
            >
              Test the pressure
            </button>
            <button
              onClick={() => handleMove({ t: 'tactic_response', r: 'name_it' })}
              className="p-2.5 rounded-xl border border-border hover:bg-muted text-left font-medium"
            >
              Name the feeling
            </button>
            <button
              onClick={() => handleMove({ t: 'tactic_response', r: 'take_a_break' })}
              className="p-2.5 rounded-xl border border-border hover:bg-muted text-left font-medium"
            >
              Step back & think
            </button>
            <button
              onClick={() => handleMove({ t: 'tactic_response', r: 'give_in' })}
              className="p-2.5 rounded-xl border border-red-500/20 text-red-600 hover:bg-red-500/10 text-left font-medium"
            >
              Concede
            </button>
          </div>
        </div>
      )}

      {/* Move Tray */}
      {!state.pendingTactic && (
        <div className="border-t border-border/60 bg-card p-3 space-y-3">
          <div className="flex gap-1.5 border-b border-border/40 pb-2">
            {[
              { id: 'ask', label: 'Ask', icon: HelpCircle },
              { id: 'understand', label: 'Listen', icon: MessageSquare },
              { id: 'back', label: 'Proof', icon: ShieldCheck },
              { id: 'offer', label: 'Offer', icon: Tag },
              { id: 'step', label: 'Step Back', icon: XOctagon },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1 transition-all ${
                    activeTab === tab.id
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold'
                      : 'text-muted-foreground hover:bg-muted/40'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="max-h-36 overflow-y-auto space-y-1.5 text-xs">
            {activeTab === 'ask' && available.questions.map((q) => (
              <button
                key={q.id}
                onClick={() => handleMove({ t: 'ask', id: q.id })}
                className="w-full text-left p-2.5 rounded-xl border border-border/60 hover:bg-muted/50 transition-colors"
              >
                "{q.text}"
              </button>
            ))}

            {activeTab === 'understand' && (
              <div className="space-y-1.5">
                <button
                  onClick={() => handleMove({ t: 'mirror' })}
                  className="w-full text-left p-2.5 rounded-xl border border-border/60 hover:bg-muted/50"
                >
                  Mirror their last words
                </button>
                {sc.labels.map((l) => (
                  <button
                    key={l.id}
                    onClick={() => handleMove({ t: 'label', id: l.id })}
                    className="w-full text-left p-2.5 rounded-xl border border-border/60 hover:bg-muted/50"
                  >
                    "{l.text}"
                  </button>
                ))}
              </div>
            )}

            {activeTab === 'back' && (
              <div className="space-y-1.5">
                {available.criteria.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleMove({ t: 'cite', id: c.id })}
                    className="w-full text-left p-2.5 rounded-xl border border-border/60 hover:bg-muted/50"
                  >
                    Cite: {c.label}
                  </button>
                ))}
                {state.batnaKnown && (
                  <button
                    onClick={() => handleMove({ t: 'use_alternative' })}
                    className="w-full text-left p-2.5 rounded-xl border border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10 font-medium"
                  >
                    Mention your alternative: {sc.batnaText}
                  </button>
                )}
              </div>
            )}

            {activeTab === 'offer' && (
              <div className="space-y-2 p-1">
                <div className="flex items-center justify-between text-xs">
                  <span>Propose Price: <strong>K{offerPrice}</strong></span>
                  <select 
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(Number(e.target.value))}
                    className="p-1 rounded border border-border bg-background"
                  >
                    {sc.issues.find(i => i.id === sc.mainIssue)?.options.map(opt => (
                      <option key={opt} value={opt}>K{opt}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={() => handleMove({ t: 'offer', offer: { [sc.mainIssue]: offerPrice } })}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-medium"
                >
                  Make Offer
                </button>
              </div>
            )}

            {activeTab === 'step' && (
              <div className="space-y-1.5">
                <button
                  onClick={() => handleMove({ t: 'pause' })}
                  className="w-full text-left p-2.5 rounded-xl border border-border/60 hover:bg-muted/50"
                >
                  Take a moment to think (Pause)
                </button>
                <button
                  onClick={() => handleMove({ t: 'walk_away' })}
                  className="w-full text-left p-2.5 rounded-xl border border-red-500/30 text-red-600 hover:bg-red-500/10 font-medium"
                >
                  Walk away from this deal
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
