import React, { useState, useEffect, useRef } from 'react';
import { NegotiationSession } from '@/negotiation/session';
import type { GameEvent, Move, Offer } from '@/negotiation/types';
import { 
  HelpCircle, HeartHandshake, ShieldCheck, Tag, 
  XOctagon, Clock, BookOpen, AlertTriangle, ArrowRight,
  CheckCircle2, Wallet, Sparkles, TrendingDown, Info, Timer,
  Volume2, VolumeX
} from 'lucide-react';
import { isSoundOn, setSoundOn, primeSound, playSend, playReceive } from '@/lib/fin-sounds';

interface NegotiationTableProps {
  session: NegotiationSession;
  onFinish: () => void;
}

const TOTAL_SECONDS = 120; // 2-minute realistic market negotiation timer

export const NegotiationTable: React.FC<NegotiationTableProps> = ({ session, onFinish }) => {
  const [events, setEvents] = useState<GameEvent[]>(session.events);
  const [activeTab, setActiveTab] = useState<'ask' | 'understand' | 'back' | 'offer' | 'step'>('ask');
  const [showNotes, setShowNotes] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(TOTAL_SECONDS);
  const [soundOn, setSoundOnState] = useState(() => isSoundOn());

  const mainIssueId = session.scenario.mainIssue;
  const mainIssue = session.scenario.issues.find(i => i.id === mainIssueId);
  const priceOptions = mainIssue?.options || [600, 700, 800, 900, 1000];

  const [offerPrice, setOfferPrice] = useState<number>(() => {
    return priceOptions[0] || 700;
  });

  const chatEndRef = useRef<HTMLDivElement>(null);
  const sc = session.scenario;
  const mood = session.visibleMood();
  const timeLeft = session.timeLeft();
  const available = session.moves_available();
  const state = session.state;
  const notes = session.notes();

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundOnState(next);
    if (next) { primeSound(); playReceive(); }
  };

  // Scroll to bottom when events update or typing state changes
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [events, isTyping]);

  // Active countdown timer
  useEffect(() => {
    if (session.finished) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          // Time expired: Counterpart walks away
          session.play({ t: 'walk_away' });
          playReceive();
          setEvents([...session.events, {
            speaker: 'system',
            text: `⏱️ Time expired: ${sc.counterpart.name} had to leave for other customers.`
          }]);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [session.finished, sc.counterpart.name]);

  // Format mm:ss
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Handle move with Fin sound effects and realistic typing cadence
  const handleMove = (m: Move) => {
    if (isTyping || session.finished || secondsLeft <= 0) return;

    // Play send pop sound
    primeSound();
    playSend();

    // Execute move in engine
    session.play(m);
    const updatedEvents = [...session.events];

    // If counterpart replied, delay and chime
    const lastEvent = updatedEvents[updatedEvents.length - 1];
    if (lastEvent && lastEvent.speaker === 'counterpart') {
      const userAndSystemEvents = updatedEvents.slice(0, updatedEvents.length - 1);
      setEvents(userAndSystemEvents);
      setIsTyping(true);

      setTimeout(() => {
        setIsTyping(false);
        setEvents(updatedEvents);
        playReceive(); // Two-tone chime on counterpart arrival
      }, 950);
    } else {
      setEvents(updatedEvents);
    }
  };

  // Derived financial stakes numbers
  const openingAsk = sc.counterpart.openingLine.match(/K\s?(\d+)/i) 
    ? Number(sc.counterpart.openingLine.match(/K\s?(\d+)/i)![1]) 
    : Math.max(...priceOptions);

  const currentTheirAsk = typeof state.position[mainIssueId] === 'number' 
    ? state.position[mainIssueId] 
    : openingAsk;

  const currentSaved = Math.max(0, openingAsk - currentTheirAsk);
  const walkLimit = state.limits?.walkMain || Math.max(...priceOptions);
  const targetGoal = state.limits?.targetMain || Math.min(...priceOptions);

  const finalDealPrice = state.outcome?.deal 
    ? state.outcome.deal[mainIssueId] 
    : (typeof state.position[mainIssueId] === 'number' ? state.position[mainIssueId] : null);

  const timerStyle = secondsLeft <= 20
    ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 animate-pulse font-extrabold'
    : secondsLeft <= 45
    ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20 font-bold'
    : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20 font-semibold';

  const renderAvatar = () => (
    <span className="w-7 h-7 shrink-0 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center font-bold text-emerald-700 dark:text-emerald-300 text-[11px]">
      {sc.counterpart.name.substring(0, 2).toUpperCase()}
    </span>
  );

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-2xl mx-auto bg-background border-x border-border/40 shadow-sm relative">
      <style>{`
        @keyframes fin-dot { 0%, 60%, 100% { transform: translateY(0); opacity: .4; } 30% { transform: translateY(-4px); opacity: 1; } }
        .fin-dot { animation: fin-dot 1.2s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .fin-dot { animation: none; opacity: .7; } }
      `}</style>

      {/* 1. Header with Counterpart status, Active Timer, Sound Toggle & Patience */}
      <div className="p-3 sm:p-4 border-b border-border/60 bg-card/70 backdrop-blur-md flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {renderAvatar()}
          <div>
            <div className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-1.5">
              <span>{sc.counterpart.name}</span>
              <span className="text-[11px] font-normal text-muted-foreground hidden sm:inline">({sc.counterpart.role})</span>
            </div>
            {mood && (
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-0.5">
                <span className={`w-2 h-2 rounded-full ${
                  mood === 'relaxed' ? 'bg-emerald-500' :
                  mood === 'neutral' ? 'bg-sky-500' :
                  mood === 'tense' ? 'bg-amber-500' : 'bg-red-500'
                }`} />
                <span className="capitalize font-medium">{mood} mood</span>
              </div>
            )}
          </div>
        </div>

        {/* Center/Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Timer Pill */}
          <div className={`px-2.5 py-1 rounded-full text-xs flex items-center gap-1.5 border transition-colors ${timerStyle}`}>
            <Timer className="w-3.5 h-3.5" />
            <span className="tabular-nums tracking-wide">{formatTime(secondsLeft)}</span>
          </div>

          {/* Mute/Unmute Sound */}
          <button
            onClick={toggleSound}
            aria-label={soundOn ? 'Mute sounds' : 'Turn sounds on'}
            className="p-2 rounded-xl bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground text-xs flex items-center transition-colors"
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Notes Toggle */}
          <button
            onClick={() => setShowNotes(!showNotes)}
            title="Toggle Negotiation Notes"
            className="p-2 rounded-xl bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground text-xs flex items-center transition-colors"
          >
            <BookOpen className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. Live Wallet Impact Bar */}
      <div className="px-4 py-2 bg-muted/20 border-b border-border/50 flex flex-wrap items-center justify-between text-[11px] gap-2">
        <div className="flex items-center gap-2 text-muted-foreground">
          <span>Current Ask: <strong className="text-foreground">K{currentTheirAsk}</strong></span>
          <span>•</span>
          <span>Ceiling: <strong className="text-rose-600 dark:text-rose-400">K{walkLimit}</strong></span>
        </div>

        {currentSaved > 0 && (
          <div className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
            <TrendingDown className="w-3.5 h-3.5" />
            <span>K{currentSaved} saved off opening ask!</span>
          </div>
        )}
      </div>

      {/* 3. Notes Sheet Drawer */}
      {showNotes && (
        <div className="p-4 bg-muted/30 border-b border-border text-xs space-y-2.5 animate-in fade-in duration-200">
          <div className="flex items-center justify-between font-bold text-foreground">
            <span>Target: K{targetGoal}</span>
            <span>Walk-Away Limit: K{walkLimit}</span>
          </div>
          <div className="text-muted-foreground text-[11px] leading-relaxed">
            <strong className="text-foreground">Discovered Facts:</strong> {notes.whatYouLearned.length ? notes.whatYouLearned.join(' • ') : 'Ask open questions to uncover needs.'}
          </div>
          {notes.yourAlternative && (
            <div className="text-emerald-600 text-[11px] font-semibold">
              Outside Alternative: {notes.yourAlternative}
            </div>
          )}
        </div>
      )}

      {/* 4. Dialogue Thread with Fin's Bubble Physics */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {events.map((e, idx) => {
          if (e.speaker === 'coach') {
            return (
              <div key={idx} className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 dark:text-amber-200 animate-in fade-in slide-in-from-bottom-1 duration-200">
                <span className="font-bold">Coach Advice:</span> {e.text}
              </div>
            );
          }
          if (e.speaker === 'system') {
            return (
              <div key={idx} className="text-center text-[11px] text-muted-foreground italic py-1 animate-in fade-in duration-200">
                {e.text}
              </div>
            );
          }

          const isUser = e.speaker === 'you';
          return (
            <div 
              key={idx} 
              className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && renderAvatar()}
              <div
                className={`max-w-[80%] px-4 py-2.5 text-xs sm:text-[14px] leading-[1.45] break-words shadow-xs animate-in fade-in zoom-in-90 slide-in-from-bottom-2 duration-300 ${
                  isUser
                    ? 'origin-bottom-right bg-primary text-primary-foreground rounded-[20px] rounded-br-[6px]'
                    : 'origin-bottom-left bg-muted text-foreground rounded-[20px] rounded-bl-[6px]'
                }`}
              >
                {e.text}
              </div>
            </div>
          );
        })}

        {/* Counterpart Bouncing Typing Bubble */}
        {isTyping && (
          <div className="flex items-end gap-2 animate-in fade-in zoom-in-90 slide-in-from-bottom-2 origin-bottom-left duration-300">
            {renderAvatar()}
            <div className="bg-muted rounded-[20px] rounded-bl-[6px] px-4 py-3 flex items-center gap-1.5 shadow-xs">
              {[0, 1, 2].map((d) => (
                <span 
                  key={d} 
                  className="fin-dot w-2 h-2 rounded-full bg-muted-foreground" 
                  style={{ animationDelay: `${d * 160}ms` }} 
                />
              ))}
            </div>
          </div>
        )}

        {/* 5. In-Table Deal Resolution Card */}
        {session.finished && (
          <div className="p-5 sm:p-6 rounded-3xl bg-card border border-emerald-500/40 shadow-lg space-y-4 my-3 animate-in fade-in zoom-in-95 duration-300">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-sm sm:text-base">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>
                {state.outcome?.kind === 'deal' 
                  ? `Deal Reached at K${finalDealPrice}` 
                  : state.outcome?.kind === 'walk'
                  ? 'Walked Away to Protect Budget'
                  : 'Negotiation Concluded'}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {state.outcome?.kind === 'deal' ? (
                <>
                  You successfully negotiated the price from <strong className="text-foreground">K{openingAsk}</strong> down to <strong className="text-emerald-600 font-bold">K{finalDealPrice}</strong>. 
                  You retained <strong className="text-foreground">K{Math.max(0, openingAsk - (finalDealPrice || 0))}</strong> in your character's wallet!
                </>
              ) : (
                <>
                  You held your ground and refused to exceed your walk-away limit. Your character's working capital is protected from overspending.
                </>
              )}
            </p>

            <button
              onClick={onFinish}
              className="w-full py-3.5 px-6 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary/20 active:scale-[0.98]"
            >
              <span>Review Your Alignment & Scorecard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* 6. Pressure Moment Alert Card */}
      {state.pendingTactic && !session.finished && (
        <div className="p-4 bg-card border-t border-border shadow-md space-y-3 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-600">
            <AlertTriangle className="w-4 h-4" /> High-Pressure Moment: Choose Your Reaction
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => handleMove({ t: 'tactic_response', r: 'test_it' })}
              className="p-2.5 rounded-xl border border-border hover:bg-muted text-left font-medium transition-colors"
            >
              Test the pressure
            </button>
            <button
              onClick={() => handleMove({ t: 'tactic_response', r: 'name_it' })}
              className="p-2.5 rounded-xl border border-border hover:bg-muted text-left font-medium transition-colors"
            >
              Name the feeling
            </button>
            <button
              onClick={() => handleMove({ t: 'tactic_response', r: 'take_a_break' })}
              className="p-2.5 rounded-xl border border-border hover:bg-muted text-left font-medium transition-colors"
            >
              Step back & pause
            </button>
            <button
              onClick={() => handleMove({ t: 'tactic_response', r: 'give_in' })}
              className="p-2.5 rounded-xl border border-rose-500/20 text-rose-600 hover:bg-rose-500/10 text-left font-medium transition-colors"
            >
              Give in (Concede)
            </button>
          </div>
        </div>
      )}

      {/* 7. Action Tray with Semantic Colors and Cues */}
      {!state.pendingTactic && !session.finished && (
        <div className="border-t border-border/60 bg-card p-3 space-y-3">
          {/* Action Navigation Tabs */}
          <div className="grid grid-cols-5 gap-1 border-b border-border/40 pb-2">
            {[
              { id: 'ask', label: 'Inquire', icon: HelpCircle, active: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30' },
              { id: 'understand', label: 'Connect', icon: HeartHandshake, active: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' },
              { id: 'back', label: 'Proof', icon: ShieldCheck, active: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/30' },
              { id: 'offer', label: 'Deal', icon: Tag, active: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30' },
              { id: 'step', label: 'Boundary', icon: XOctagon, active: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30' },
            ].map((tab) => {
              const Icon = tab.icon;
              const isCurrent = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`py-1.5 px-1 rounded-xl text-[11px] font-bold flex flex-col sm:flex-row items-center justify-center gap-1 transition-all border ${
                    isCurrent
                      ? `${tab.active} shadow-xs font-extrabold`
                      : 'border-transparent text-muted-foreground hover:bg-muted/40'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Action Options List */}
          <div className="max-h-40 overflow-y-auto space-y-1.5 text-xs">
            {/* INQUIRE (Ask Questions) */}
            {activeTab === 'ask' && (
              <>
                <p className="text-[11px] text-muted-foreground pb-1">
                  Ask open questions to uncover their timeline and financial flexibility.
                </p>
                {available.questions.map((q) => (
                  <button
                    key={q.id}
                    disabled={isTyping}
                    onClick={() => handleMove({ t: 'ask', id: q.id })}
                    className="w-full text-left p-3 rounded-xl border border-sky-500/20 bg-sky-500/5 hover:bg-sky-500/10 transition-colors flex items-center justify-between active:scale-[0.99]"
                  >
                    <span className="font-medium text-foreground">"{q.text}"</span>
                    <span className="text-[10px] font-semibold text-sky-600 dark:text-sky-400 shrink-0 ml-2">
                      💡 Uncovers Need
                    </span>
                  </button>
                ))}
              </>
            )}

            {/* CONNECT (Listen & Mirror) */}
            {activeTab === 'understand' && (
              <div className="space-y-1.5">
                <p className="text-[11px] text-muted-foreground pb-1">
                  De-escalate tension and build mutual trust by validating feelings.
                </p>
                <button
                  disabled={isTyping}
                  onClick={() => handleMove({ t: 'mirror' })}
                  className="w-full text-left p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10 flex items-center justify-between active:scale-[0.99]"
                >
                  <span className="font-medium text-foreground">Mirror their last words</span>
                  <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0 ml-2">
                    🤝 Lowers Tension (-15%)
                  </span>
                </button>
                {sc.labels.map((l) => (
                  <button
                    key={l.id}
                    disabled={isTyping}
                    onClick={() => handleMove({ t: 'label', id: l.id })}
                    className="w-full text-left p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10 flex items-center justify-between active:scale-[0.99]"
                  >
                    <span className="font-medium text-foreground">"{l.text}"</span>
                    <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0 ml-2">
                      ❤️ Builds Trust
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* PROOF (Cite Homework) */}
            {activeTab === 'back' && (
              <div className="space-y-1.5">
                <p className="text-[11px] text-muted-foreground pb-1">
                  Deploy the verified facts you researched in the Prep Room.
                </p>
                {available.criteria.map((c) => (
                  <button
                    key={c.id}
                    disabled={isTyping}
                    onClick={() => handleMove({ t: 'cite', id: c.id })}
                    className="w-full text-left p-3 rounded-xl border border-indigo-500/20 bg-indigo-500/5 hover:bg-indigo-500/10 flex items-center justify-between active:scale-[0.99]"
                  >
                    <span className="font-medium text-foreground">Cite: {c.label}</span>
                    <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 shrink-0 ml-2">
                      📊 Market Standard
                    </span>
                  </button>
                ))}
                {state.batnaKnown && (
                  <button
                    disabled={isTyping}
                    onClick={() => handleMove({ t: 'use_alternative' })}
                    className="w-full text-left p-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold hover:bg-emerald-500/20 flex items-center justify-between active:scale-[0.99]"
                  >
                    <span>Mention alternative: {sc.batnaText}</span>
                    <span className="text-[10px] shrink-0 ml-2">🛡️ Credible Alternative</span>
                  </button>
                )}
              </div>
            )}

            {/* DEAL (Propose Numbers) */}
            {activeTab === 'offer' && (
              <div className="space-y-2 p-1">
                <p className="text-[11px] text-muted-foreground">
                  Propose figures that keep your character's wallet safe and within budget.
                </p>
                <div className="flex items-center justify-between text-xs p-2 rounded-xl bg-muted/40 border border-border">
                  <span className="font-medium">Your Counter-Offer: <strong className="text-foreground">K{offerPrice}</strong></span>
                  <select 
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(Number(e.target.value))}
                    className="p-1.5 rounded-lg border border-border bg-background text-xs font-bold"
                  >
                    {priceOptions.map(opt => (
                      <option key={opt} value={opt}>K{opt}</option>
                    ))}
                  </select>
                </div>
                <button
                  disabled={isTyping}
                  onClick={() => handleMove({ t: 'offer', offer: { [mainIssueId]: offerPrice } })}
                  className="w-full py-3 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-sm active:scale-[0.98]"
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>Propose K{offerPrice} Deal</span>
                </button>
              </div>
            )}

            {/* BOUNDARY (Pause / Walk Away) */}
            {activeTab === 'step' && (
              <div className="space-y-1.5">
                <p className="text-[11px] text-muted-foreground pb-1">
                  Enforce your limits when numbers exceed your walk-away boundary.
                </p>
                <button
                  disabled={isTyping}
                  onClick={() => handleMove({ t: 'pause' })}
                  className="w-full text-left p-3 rounded-xl border border-border/60 hover:bg-muted/50 flex items-center justify-between active:scale-[0.99]"
                >
                  <span className="font-medium text-foreground">Take a moment to pause and think</span>
                  <span className="text-[10px] font-semibold text-muted-foreground shrink-0 ml-2">
                    ⏱️ Buys Time
                  </span>
                </button>
                <button
                  disabled={isTyping}
                  onClick={() => handleMove({ t: 'walk_away' })}
                  className="w-full text-left p-3 rounded-xl border border-rose-500/30 bg-rose-500/5 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 font-bold flex items-center justify-between active:scale-[0.99]"
                >
                  <span>Walk away from this deal (Exceeds K{walkLimit} ceiling)</span>
                  <span className="text-[10px] shrink-0 ml-2">🛑 Walk Away</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
