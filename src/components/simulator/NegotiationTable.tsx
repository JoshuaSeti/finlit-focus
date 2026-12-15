import React, { useState, useEffect, useRef } from 'react';
import { NegotiationSession } from '@/negotiation/session';
import type { GameEvent, Move } from '@/negotiation/types';
import { 
  HelpCircle, ShieldCheck, Tag, XOctagon, Clock, BookOpen, 
  ArrowRight, CheckCircle2, TrendingDown, Timer, Volume2, VolumeX,
  Sparkles, Minus, Plus
} from 'lucide-react';
import { isSoundOn, setSoundOn, primeSound, playSend, playReceive } from '@/lib/fin-sounds';

interface NegotiationTableProps {
  session: NegotiationSession;
  onFinish: () => void;
}

const COUNTERPART_AVATARS: Record<string, { face: string; icon: string }> = {
  s1_market_phone: { face: '👨🏾', icon: '📱' },       // Ba Kelvin (Market phone seller)
  s2_flour_supplier: { face: '👨🏾‍🌾', icon: '🌾' },     // Ba Mwenya (Flour wholesaler)
  s3_pay_review: { face: '👨🏾‍💼', icon: '📊' },         // Mr Phiri (Manager)
  s4_school_fees: { face: '👨🏾‍🏫', icon: '🏫' },       // Ba Chilufya (School bursar)
  s5_cousin_loan: { face: '🧑🏾', icon: '🤝' },         // Cousin Mulenga (Family)
  s6_lender_terms: { face: '👨🏾‍💼', icon: '🏦' },        // Ba Chola (Loan officer)
  s7_customer_discount: { face: '👩🏾‍💼', icon: '🛍️' },  // Ba Namwaka (Customer)
  s8_fridge_refund: { face: '👨🏾', icon: '🏬' },        // Ba Daka (Shop owner)
  s9_contractor_fee: { face: '👨🏾‍🔧', icon: '🔨' },     // Ba Joe (Contractor)
};

const TOTAL_SECONDS = 120;

export const NegotiationTable: React.FC<NegotiationTableProps> = ({ session, onFinish }) => {
  const [events, setEvents] = useState<GameEvent[]>(session.events);
  const [activeStep, setActiveStep] = useState<'discover' | 'ground' | 'deal'>('discover');
  const [showNotes, setShowNotes] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(TOTAL_SECONDS);
  const [soundOn, setSoundOnState] = useState(() => isSoundOn());

  const mainIssueId = session.scenario.mainIssue;
  const mainIssue = session.scenario.issues.find(i => i.id === mainIssueId);
  const priceOptions = mainIssue?.options || [600, 700, 800, 900, 1000];

  const [offerPrice, setOfferPrice] = useState<number>(() => {
    return priceOptions[Math.floor(priceOptions.length / 2)] || 700;
  });

  const chatEndRef = useRef<HTMLDivElement>(null);
  const sc = session.scenario;
  const available = session.moves_available();
  const state = session.state;
  const notes = session.notes();

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundOnState(next);
    if (next) { primeSound(); playReceive(); }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [events, isTyping]);

  // Active timer
  useEffect(() => {
    if (session.finished) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          session.play({ t: 'walk_away' });
          playReceive();
          setEvents([...session.events, {
            speaker: 'system',
            text: `⏱️ Time expired: ${sc.counterpart.name} had to attend to another customer.`
          }]);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [session.finished, sc.counterpart.name]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Move handler with Fin sounds and typing cadence
  const handleMove = (m: Move) => {
    if (isTyping || session.finished || secondsLeft <= 0) return;

    primeSound();
    playSend();

    session.play(m);
    const updatedEvents = [...session.events];

    const lastEvent = updatedEvents[updatedEvents.length - 1];
    if (lastEvent && lastEvent.speaker === 'counterpart') {
      const userAndSystemEvents = updatedEvents.slice(0, updatedEvents.length - 1);
      setEvents(userAndSystemEvents);
      setIsTyping(true);

      setTimeout(() => {
        setIsTyping(false);
        setEvents(updatedEvents);
        playReceive();

        // Auto-advance guide: if learner asked questions, suggest moving to Ground or Deal
        if (state.questionsAsked.length >= 2 && activeStep === 'discover') {
          setActiveStep('ground');
        } else if (state.criteriaCited.length >= 1 && activeStep === 'ground') {
          setActiveStep('deal');
        }
      }, 950);
    } else {
      setEvents(updatedEvents);
    }
  };

  const openingAsk = sc.counterpart.openingLine.match(/K\s?(\d+)/i) 
    ? Number(sc.counterpart.openingLine.match(/K\s?(\d+)/i)![1]) 
    : Math.max(...priceOptions);

  const currentTheirAsk = typeof state.position[mainIssueId] === 'number' 
    ? state.position[mainIssueId] 
    : openingAsk;

  const currentSaved = Math.max(0, openingAsk - currentTheirAsk);
  const walkLimit = state.limits?.walkMain || Math.max(...priceOptions);
  const finalDealPrice = state.outcome?.deal 
    ? state.outcome.deal[mainIssueId] 
    : (typeof state.position[mainIssueId] === 'number' ? state.position[mainIssueId] : null);

   const renderAvatar = () => {
    const avatar = COUNTERPART_AVATARS[sc.id] || { face: '👤', icon: '💼' };
    return (
      <div className="relative w-8 h-8 shrink-0 select-none">
        <span className="w-8 h-8 rounded-full bg-muted border border-border/60 flex items-center justify-center text-lg shadow-xs">
          {avatar.face}
        </span>
        <span className="absolute -bottom-1 -right-1 text-[10px] w-4 h-4 rounded-full bg-background border border-border/80 flex items-center justify-center shadow-xs">
          {avatar.icon}
        </span>
      </div>
    );
  };


  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)] max-w-xl mx-auto bg-background border-x border-border/40 shadow-sm relative">
      <style>{`
        @keyframes fin-dot { 0%, 60%, 100% { transform: translateY(0); opacity: .4; } 30% { transform: translateY(-4px); opacity: 1; } }
        .fin-dot { animation: fin-dot 1.2s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .fin-dot { animation: none; opacity: .7; } }
      `}</style>

      {/* 1. Minimal Apple-Style Header */}
      <header className="px-4 py-3 border-b border-border/50 bg-card/80 backdrop-blur-xl flex items-center justify-between gap-3 sticky top-0 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          {renderAvatar()}
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-foreground truncate leading-tight">{sc.counterpart.name}</h2>
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-0.5">
              <span>Ask: <strong className="text-foreground">K{currentTheirAsk}</strong></span>
              <span>➔</span>
              <span>Ceiling: <strong className="text-rose-600 dark:text-rose-400">K{walkLimit}</strong></span>
            </div>
          </div>
        </div>

        {/* Right side: Savings Pill + Timer Pill + Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {currentSaved > 0 && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              <TrendingDown className="w-3 h-3" />
              <span>K{currentSaved} saved</span>
            </span>
          )}

          <div className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 border transition-colors ${
            secondsLeft <= 25 
              ? 'bg-rose-500/10 text-rose-600 border-rose-500/30 animate-pulse' 
              : 'bg-muted/60 text-foreground border-border/60'
          }`}>
            <Timer className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="tabular-nums">{formatTime(secondsLeft)}</span>
          </div>

          <button
            onClick={toggleSound}
            className="p-1.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setShowNotes(!showNotes)}
            className="p-1.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            <BookOpen className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Quick Notes Dropdown */}
      {showNotes && (
        <div className="p-4 bg-muted/40 border-b border-border text-xs space-y-1.5 animate-in fade-in duration-200">
          <div className="font-bold text-foreground">Discovered Constraints:</div>
          <div className="text-muted-foreground leading-relaxed">
            {notes.whatYouLearned.length ? notes.whatYouLearned.join(' • ') : 'Ask open questions to uncover what matters to them.'}
          </div>
        </div>
      )}

      {/* 2. Conversation Thread (Clean, Spacious, Vibrant Bubbles) */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {events.map((e, idx) => {
          if (e.speaker === 'coach') {
            return (
              <div key={idx} className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 dark:text-amber-200 animate-in fade-in duration-200">
                <span className="font-bold">Coach:</span> {e.text}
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
            <div key={idx} className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
              {!isUser && renderAvatar()}
              <div
                className={`max-w-[82%] px-4 py-2.5 text-xs sm:text-[14px] leading-[1.45] break-words shadow-xs animate-in fade-in zoom-in-95 slide-in-from-bottom-2 duration-200 ${
                  isUser
                    ? 'origin-bottom-right bg-emerald-600 text-white font-medium rounded-[20px] rounded-br-[6px]'
                    : 'origin-bottom-left bg-muted text-foreground rounded-[20px] rounded-bl-[6px]'
                }`}
              >
                {e.text}
              </div>
            </div>
          );
        })}

        {/* Counterpart Typing Wave */}
        {isTyping && (
          <div className="flex items-end gap-2 animate-in fade-in duration-200">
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

        {/* Deal Resolution Card */}
        {session.finished && (
          <div className="p-5 rounded-3xl bg-card border border-emerald-500/40 shadow-xl space-y-3.5 my-3 animate-in fade-in zoom-in-95 duration-300">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-base">
              <CheckCircle2 className="w-5 h-5" />
              <span>
                {state.outcome?.kind === 'deal' 
                  ? `Deal Reached: K${finalDealPrice}` 
                  : 'Negotiation Ended (Budget Protected)'}
              </span>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              {state.outcome?.kind === 'deal'
                ? `You brought them down from K${openingAsk} to K${finalDealPrice}, saving K${Math.max(0, openingAsk - (finalDealPrice || 0))} for your Protégé's wallet.`
                : 'You held firm to your walk-away limit and prevented an unbudgeted loss.'}
            </p>

            <button
              onClick={onFinish}
              className="w-full py-3.5 px-6 rounded-2xl bg-primary text-primary-foreground font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-primary/20"
            >
              <span>Review Alignment & Scorecard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* 3. Apple-Style Guided 3-Step Action Tray */}
      {!session.finished && (
        <div className="border-t border-border/50 bg-card/95 backdrop-blur-xl p-3.5 space-y-3 shadow-lg">
          {/* Step Segmented Control */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-muted/60 border border-border/40">
            <button
              onClick={() => setActiveStep('discover')}
              className={`py-1.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeStep === 'discover'
                  ? 'bg-sky-500 text-white shadow-md'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>1. Discover</span>
            </button>

            <button
              onClick={() => setActiveStep('ground')}
              className={`py-1.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeStep === 'ground'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>2. Ground</span>
            </button>

            <button
              onClick={() => setActiveStep('deal')}
              className={`py-1.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeStep === 'deal'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>3. Propose Deal</span>
            </button>
          </div>

          {/* Clean Options (Max 2-3 per step) */}
          <div className="space-y-2">
            {/* STEP 1: DISCOVER */}
            {activeStep === 'discover' && (
              <div className="space-y-2 animate-in fade-in duration-200">
                {available.questions.slice(0, 3).map((q) => (
                  <button
                    key={q.id}
                    disabled={isTyping}
                    onClick={() => handleMove({ t: 'ask', id: q.id })}
                    className="w-full text-left p-3 rounded-2xl border border-sky-500/20 bg-sky-500/5 hover:bg-sky-500/10 text-xs font-medium text-foreground transition-all flex items-center justify-between active:scale-[0.99]"
                  >
                    <span>"{q.text}"</span>
                    <span className="text-[10px] font-bold text-sky-600 shrink-0 ml-2">Ask</span>
                  </button>
                ))}
              </div>
            )}

            {/* STEP 2: GROUND */}
            {activeStep === 'ground' && (
              <div className="space-y-2 animate-in fade-in duration-200">
                {available.criteria.map((c) => (
                  <button
                    key={c.id}
                    disabled={isTyping}
                    onClick={() => handleMove({ t: 'cite', id: c.id })}
                    className="w-full text-left p-3 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 hover:bg-indigo-500/10 text-xs font-medium text-foreground transition-all flex items-center justify-between active:scale-[0.99]"
                  >
                    <span>Cite: {c.label}</span>
                    <span className="text-[10px] font-bold text-indigo-600 shrink-0 ml-2">Market Fact</span>
                  </button>
                ))}

                {state.batnaKnown && (
                  <button
                    disabled={isTyping}
                    onClick={() => handleMove({ t: 'use_alternative' })}
                    className="w-full text-left p-3 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 text-xs font-bold text-indigo-700 dark:text-indigo-300 transition-all flex items-center justify-between active:scale-[0.99]"
                  >
                    <span>Mention alternative: {sc.batnaText}</span>
                    <span className="text-[10px] shrink-0 ml-2">Alternative</span>
                  </button>
                )}
              </div>
            )}

            {/* STEP 3: DEAL */}
            {activeStep === 'deal' && (
              <div className="space-y-3 p-1 animate-in fade-in duration-200">
                {/* Stepper Control */}
                <div className="flex items-center justify-between p-2.5 rounded-2xl bg-muted/40 border border-border/50">
                  <span className="text-xs font-bold text-foreground">Counter-Offer:</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        const idx = priceOptions.indexOf(offerPrice);
                        if (idx > 0) setOfferPrice(priceOptions[idx - 1]);
                      }}
                      className="w-8 h-8 rounded-full bg-card border border-border flex items-center justify-center font-bold text-foreground hover:bg-muted active:scale-95"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>

                    <span className="text-base font-black text-foreground min-w-[60px] text-center">
                      K{offerPrice}
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        const idx = priceOptions.indexOf(offerPrice);
                        if (idx < priceOptions.length - 1) setOfferPrice(priceOptions[idx + 1]);
                      }}
                      className="w-8 h-8 rounded-full bg-card border border-border flex items-center justify-center font-bold text-foreground hover:bg-muted active:scale-95"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Primary Action Button */}
                <button
                  disabled={isTyping}
                  onClick={() => handleMove({ t: 'offer', offer: { [mainIssueId]: offerPrice } })}
                  className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 active:scale-[0.98]"
                >
                  <Tag className="w-4 h-4" />
                  <span>Propose K{offerPrice} Deal</span>
                </button>

                {/* Walk Away Ghost Button */}
                <button
                  disabled={isTyping}
                  onClick={() => handleMove({ t: 'walk_away' })}
                  className="w-full py-2 text-center text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
                >
                  Cannot agree? Walk away to protect K{walkLimit} ceiling
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
