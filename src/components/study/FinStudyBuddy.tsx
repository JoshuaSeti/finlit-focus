import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Sparkles, Send, X, Bot, BookOpen, FileText, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface Message {
  role: 'user' | 'assistant';
  text: string;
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
  isOpen: boolean;
  onClose: () => void;
}

export function FinStudyBuddy({ currentModuleSlug, currentModuleName, initialPrompt, isOpen, onClose }: FinStudyBuddyProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: `Mwaiseni mukwai! I'm **Fin**, your FinLit study buddy. I'm here to answer any questions or explain concepts from ${currentModuleName || 'this lesson'} in plain Zambian terms. What would you like to explore?`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [interactionId, setInteractionId] = useState<string | null>(null);
  const [usage, setUsage] = useState<Usage | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const consumedPromptRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const send = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || loading) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('fin-buddy', {
        body: {
          message: text,
          previousInteractionId: interactionId,
          currentModule: currentModuleName || currentModuleSlug,
        },
      });

      if (error) throw error;

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data?.reply ?? "I couldn't generate a response. Could you rephrase your question?",
          sources: data.sources,
        },
      ]);
      if (data.interactionId) setInteractionId(data.interactionId);
      if (data.usage) setUsage(data.usage);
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
          text: friendly ? body.error : "Sorry, I couldn't reach my lesson guides just now. Please try again in a moment.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Auto-send a prompt handed in by the first-lesson guide ("Ask Fin"), once per opening.
  useEffect(() => {
    if (!isOpen) {
      consumedPromptRef.current = undefined;
      return;
    }
    if (initialPrompt && consumedPromptRef.current !== initialPrompt) {
      consumedPromptRef.current = initialPrompt;
      send(initialPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialPrompt]);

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

  return (
    <aside className="fixed inset-y-0 right-0 z-50 w-full sm:w-[420px] bg-background/95 backdrop-blur-xl border-l border-border/80 shadow-2xl flex flex-col transition-all">
      {/* Header */}
      <div className="p-4 border-b border-border/60 flex items-center justify-between bg-primary/5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-primary/15 text-primary flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground text-sm flex items-center gap-1.5">
              Fin <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary uppercase font-mono font-medium">Study Buddy</span>
            </h3>
            <p className="text-xs text-muted-foreground truncate max-w-[220px]">
              {currentModuleName || 'FinLit Guide Tutor'}
            </p>
          </div>
        </div>
        <button onClick={onClose} className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 text-sm">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div
              className={`max-w-[88%] p-3.5 rounded-2xl whitespace-pre-wrap leading-relaxed ${
                m.role === 'user'
                  ? 'bg-primary text-primary-foreground rounded-br-xs shadow-sm font-medium'
                  : 'bg-muted/80 text-foreground border border-border/60 rounded-bl-xs'
              }`}
            >
              {m.text}
            </div>
            {m.sources && m.sources.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1 max-w-[85%]">
                {m.sources.map((s: any, sIdx: number) => (
                  <span key={sIdx} className="inline-flex items-center gap-1 text-[10px] text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-full border border-border/40">
                    {s.kind === 'reference' ? <FileText className="w-3 h-3 text-primary" /> : <BookOpen className="w-3 h-3 text-primary" />}
                    {s.title || `Guide reference ${sIdx + 1}`}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground p-3 bg-muted/40 rounded-2xl max-w-[70%] border border-border/40 animate-pulse">
            <Bot className="w-4 h-4 text-primary animate-spin" />
            <span>Fin is consulting the lesson guide…</span>
          </div>
        )}
      </div>

      {/* Suggested Prompts */}
      <div className="px-4 py-2 border-t border-border/40 bg-muted/20 flex gap-1.5 overflow-x-auto no-scrollbar">
        {['Explain in simple terms', 'Give me a Zambian example', 'Why does this matter?'].map((p) => (
          <button
            key={p}
            onClick={() => send(p)}
            disabled={loading || exhausted}
            className="text-xs whitespace-nowrap px-2.5 py-1 rounded-full bg-background border border-border/70 hover:border-primary/60 text-muted-foreground hover:text-foreground transition-all disabled:opacity-50 disabled:pointer-events-none"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Input */}
      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="p-3 border-t border-border/60 flex gap-2 bg-background">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={exhausted ? 'No questions left for now' : 'Ask Fin a question…'}
          disabled={loading || exhausted}
          className="rounded-full bg-muted/50 border-border/80 focus-visible:ring-primary text-sm"
        />
        <Button type="submit" size="icon" disabled={!input.trim() || loading || exhausted} className="rounded-full shrink-0">
          <Send className="w-4 h-4" />
        </Button>
      </form>

      {counter && (
        <div className={`px-3 py-1 text-center text-[11px] border-t border-border/30 ${exhausted ? 'text-destructive bg-destructive/5' : 'text-muted-foreground bg-muted/20'}`}>
          {counter}
        </div>
      )}

      {/* Educational notice */}
      <div className="px-3 py-1.5 text-center text-[10px] text-muted-foreground/75 bg-muted/30 border-t border-border/30 flex items-center justify-center gap-1">
        <AlertCircle className="w-3 h-3" />
        <span>Fin provides educational guidance, not formal financial advice.</span>
      </div>
    </aside>
  );
}
