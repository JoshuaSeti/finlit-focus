import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { ArrowUp, BookOpen, ChevronRight, FileText, SquarePen, X } from 'lucide-react';
import { FinMessageText } from './FinMessageText';

interface Message {
  role: 'user' | 'assistant';
  text: string;
  ts?: number;
  sources?: { title?: string; kind?: string; slug?: string; page?: number }[];
}

interface Usage {
  tier: 'admin' | 'paid' | 'free';
  period: 'day' | 'lifetime' | null;
  limit: number | null;
  used: number;
  remaining: number | null;
}

interface FinStudyBuddyProps {
  currentModuleSlug?: string;
  currentModuleName?: string;
  initialPrompt?: string;
  initialDraft?: string;
  isOpen: boolean;
  onClose: () => void;
}

// Chat history is kept on this device, per learner, so it survives refreshes and moving between lessons.
const STORAGE_PREFIX = 'finlit:fin-chat:v1:';
const MAX_STORED_MESSAGES = 60;

const dayKey = (ts: number) => new Date(ts).toDateString();
function dayLabel(ts: number) {
  const now = Date.now();
  if (dayKey(ts) === dayKey(now)) return 'Today';
  if (dayKey(ts) === dayKey(now - 86_400_000)) return 'Yesterday';
  return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
}

export function FinStudyBuddy({ currentModuleSlug, currentModuleName, initialPrompt, initialDraft, isOpen, onClose }: FinStudyBuddyProps) {
  const { user } = useAuth();
  const storageKey = user?.id ? `${STORAGE_PREFIX}${user.id}` : null;

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [interactionId, setInteractionId] = useState<string | null>(null);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const consumedPromptRef = useRef<string | undefined>(undefined);
  const consumedDraftRef = useRef<string | undefined>(undefined);

  const ready = !storageKey || hydratedKey === storageKey;
  const moduleLabel = currentModuleName || 'this lesson';

  // ── Load saved history for this learner ───────────────────────────────────
  useEffect(() => {
    if (!storageKey) return;
    try {
      const raw = localStorage.getItem(storageKey);
      const saved = raw ? JSON.parse(raw) : null;
      setMessages(Array.isArray(saved?.messages) ? saved.messages.slice(-MAX_STORED_MESSAGES) : []);
      setInteractionId(typeof saved?.interactionId === 'string' ? saved.interactionId : null);
    } catch {
      setMessages([]);
      setInteractionId(null);
    }
    setHydratedKey(storageKey);
  }, [storageKey]);

  // ── Save after every change (only once the saved copy has been loaded) ────
  useEffect(() => {
    if (!storageKey || hydratedKey !== storageKey) return;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ messages: messages.slice(-MAX_STORED_MESSAGES), interactionId, updatedAt: Date.now() }),
      );
    } catch { /* storage full or blocked: the chat still works, it just won't be remembered */ }
  }, [messages, interactionId, storageKey, hydratedKey]);

  // ── Scrolling, focus, Escape ──────────────────────────────────────────────
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (!isOpen) return;
    const t = window.setTimeout(() => {
      const el = scrollRef.current;
      if (el) el.scrollTo({ top: el.scrollHeight });
      // Only auto-focus on larger screens so phones don't throw the keyboard up immediately.
      if (window.matchMedia('(min-width: 640px)').matches) inputRef.current?.focus();
    }, 60);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { window.clearTimeout(t); window.removeEventListener('keydown', onKey); };
  }, [isOpen, onClose]);

  const resizeInput = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  };
  useEffect(resizeInput, [input]);

  // ── Sending ───────────────────────────────────────────────────────────────
  const send = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || loading || !ready) return;

    // The last few turns go along too, so Fin can pick the thread back up even if an old chat has expired on the server.
    const recentMessages = messages.slice(-6).map((m) => ({ role: m.role, text: m.text.slice(0, 500) }));

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text, ts: Date.now() }]);
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('fin-buddy', {
        body: {
          message: text,
          previousInteractionId: interactionId,
          currentModule: currentModuleName || currentModuleSlug,
          recentMessages,
        },
      });

      if (error) throw error;

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data?.reply ?? "I couldn't put an answer together that time. Could you try asking it another way?",
          ts: Date.now(),
          sources: data?.sources,
        },
      ]);
      if (data?.interactionId) setInteractionId(data.interactionId);
      if (data?.usage) setUsage(data.usage);
    } catch (err: any) {
      // supabase-js hides the function's JSON error body inside err.context.
      let body: any = null;
      try {
        body = await err?.context?.json?.();
      } catch { /* body wasn't JSON */ }
      console.error('fin-buddy failed:', body ?? err?.message);

      // Limit messages are written for learners, so show them as-is; anything else stays generic.
      const friendly = body?.code === 'limit_reached' || body?.code === 'busy';
      if (body?.usage) setUsage(body.usage);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: friendly ? body.error : "I couldn't connect just now. Check your connection and try again in a moment.",
          ts: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const newChat = () => {
    if (loading) return;
    setMessages([]);
    setInteractionId(null);
    setInput('');
  };

  // A suggestion tapped on the ask bar arrives as a draft: it lands in the box, ready to send or edit.
  useEffect(() => {
    if (!isOpen) {
      consumedDraftRef.current = undefined;
      return;
    }
    if (initialDraft && consumedDraftRef.current !== initialDraft) {
      consumedDraftRef.current = initialDraft;
      setInput(initialDraft);
    }
  }, [isOpen, initialDraft]);

  // Auto-send a prompt handed in by the first-lesson guide ("Ask Fin"), once per opening.
  useEffect(() => {
    if (!isOpen) {
      consumedPromptRef.current = undefined;
      return;
    }
    if (initialPrompt && ready && consumedPromptRef.current !== initialPrompt) {
      consumedPromptRef.current = initialPrompt;
      send(initialPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialPrompt, ready]);

  // Learn how many prompts are left each time the drawer opens (this does not use one up).
  useEffect(() => {
    if (!isOpen) return;
    supabase.functions.invoke('fin-buddy', { body: { action: 'usage' } }).then(({ data }) => {
      if (data?.usage) setUsage(data.usage);
    });
  }, [isOpen]);

  const exhausted = usage?.remaining === 0;
  const counter =
    usage?.remaining == null
      ? null
      : usage.tier === 'free'
        ? `${usage.remaining} free question${usage.remaining === 1 ? '' : 's'} left`
        : `${usage.remaining} of ${usage.limit} questions left today`;

  if (!isOpen) return null;

  const starters = [
    { label: 'Explain this lesson simply', prompt: `Explain the main idea of ${moduleLabel} in simple terms.` },
    { label: 'Show me a Zambian example', prompt: `Give me a practical everyday Zambian example of how ${moduleLabel} works.` },
    { label: 'Why does this matter?', prompt: `Why does ${moduleLabel} matter in real life?` },
  ];

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[2px] animate-in fade-in duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Fin, your study buddy"
        className="fixed z-50 inset-x-0 bottom-0 h-[92dvh] rounded-t-[28px] sm:inset-x-auto sm:right-3 sm:top-3 sm:bottom-3 sm:h-auto sm:w-[420px] sm:rounded-[28px] bg-background/85 backdrop-blur-2xl border border-border/60 shadow-[0_24px_80px_-12px_rgba(0,0,0,0.35)] flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-10 sm:slide-in-from-bottom-0 sm:slide-in-from-right-10 duration-300"
      >
        {/* Header */}
        <header className="grid grid-cols-[40px_1fr_40px] items-center px-3 h-14 shrink-0 border-b border-border/40">
          {messages.length > 0 ? (
            <button
              onClick={newChat}
              disabled={loading}
              aria-label="Start a new conversation"
              className="h-8 w-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors disabled:opacity-40"
            >
              <SquarePen className="w-[18px] h-[18px]" />
            </button>
          ) : (
            <span />
          )}
          <div className="text-center min-w-0">
            <h2 className="text-[15px] font-semibold tracking-tight leading-tight text-foreground">Fin</h2>
            <p className="text-[11px] text-muted-foreground truncate leading-tight">{currentModuleName || 'Your study buddy'}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="h-8 w-8 justify-self-end rounded-full bg-muted/70 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Conversation */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          {messages.length === 0 && !loading ? (
            <div className="min-h-full flex flex-col justify-center pb-6">
              <img src="/finlit-logo.png" alt="" className="w-14 h-14 rounded-2xl object-contain mb-5" />
              <h3 className="text-[28px] leading-tight font-semibold tracking-tight text-foreground">Ask Fin</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground max-w-[32ch]">
                Questions about {moduleLabel}, answered in plain language.
              </p>
              <div className="mt-7 space-y-2">
                {starters.map((s) => (
                  <button
                    key={s.label}
                    onClick={() => send(s.prompt)}
                    disabled={loading || exhausted || !ready}
                    className="w-full flex items-center justify-between gap-3 text-left text-[15px] text-foreground px-4 py-3 rounded-2xl bg-muted/60 hover:bg-muted active:scale-[0.99] transition disabled:opacity-50 disabled:pointer-events-none"
                  >
                    <span>{s.label}</span>
                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {messages.map((m, idx) => {
                const prev = messages[idx - 1];
                const showDay = m.ts && (!prev?.ts || dayKey(prev.ts) !== dayKey(m.ts));
                const titles = Array.from(new Map((m.sources ?? []).map((s) => [s.title ?? 'Lesson guide', s])).values());
                return (
                  <React.Fragment key={idx}>
                    {showDay && (
                      <p className="text-center text-[11px] font-medium text-muted-foreground/80 pt-1">{dayLabel(m.ts!)}</p>
                    )}
                    {m.role === 'user' ? (
                      <div className="flex justify-end">
                        <div className="max-w-[82%] rounded-[22px] bg-primary text-primary-foreground px-4 py-2.5 text-[15px] leading-snug whitespace-pre-wrap break-words">
                          {m.text}
                        </div>
                      </div>
                    ) : (
                      <div className="max-w-[96%] text-[15px] leading-[1.6] text-foreground/90 break-words">
                        <FinMessageText text={m.text} />
                        {titles.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            {titles.map((s, i) => (
                              <span key={i} className="inline-flex items-center gap-1.5">
                                {s.kind === 'reference' ? <FileText className="w-3.5 h-3.5" /> : <BookOpen className="w-3.5 h-3.5" />}
                                {s.title}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
              {loading && (
                <div className="flex items-center gap-1.5 h-6" aria-label="Fin is typing">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-pulse"
                      style={{ animationDelay: `${i * 180}ms`, animationDuration: '1s' }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="shrink-0 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <form
            onSubmit={(e) => { e.preventDefault(); send(); }}
            className="flex items-end gap-2 rounded-[26px] bg-muted/70 border border-border/60 focus-within:bg-background focus-within:border-primary/50 transition-colors p-1.5 pl-4"
          >
            <textarea
              ref={inputRef}
              value={input}
              rows={1}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder={exhausted ? 'No questions left for now' : 'Ask Fin'}
              disabled={loading || exhausted}
              maxLength={1000}
              className="flex-1 resize-none bg-transparent outline-none text-[15px] leading-snug py-2 max-h-[120px] placeholder:text-muted-foreground/80 disabled:opacity-60"
            />
            <button
              type="submit"
              aria-label="Send"
              disabled={!input.trim() || loading || exhausted}
              className="h-9 w-9 shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center transition disabled:bg-foreground/10 disabled:text-muted-foreground active:scale-95"
            >
              <ArrowUp className="w-[18px] h-[18px]" strokeWidth={2.5} />
            </button>
          </form>
          <p className={`mt-2 text-center text-[11px] leading-tight ${exhausted ? 'text-destructive' : 'text-muted-foreground/80'}`}>
            {counter ? `${counter} · ` : ''}Educational guidance, not financial advice
          </p>
        </div>
      </aside>
    </>
  );
}
