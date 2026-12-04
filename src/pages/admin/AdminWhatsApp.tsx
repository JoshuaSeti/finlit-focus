import { useEffect, useState } from 'react';
import { ArrowLeft, MessageCircle, RefreshCw, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { AdminWhatsAppMessages } from './AdminWhatsAppMessages';

interface Convo {
  phone: string;
  name: string | null;
  lastText: string;
  lastAt: string;
  lastDirection: 'in' | 'out';
  windowOpen: boolean;
  optedOut: boolean;
}
interface Msg {
  id: string;
  dir: 'in' | 'out';
  text: string;
  at: string;
  status: string | null;
}
interface Stats {
  confirmed: number;
  learning: number;
  subscribe: number;
  waitingConfirmation: number;
  optedOut: number;
  paused: number;
  sentLast24h: Record<string, number>;
  failedLast24h: number;
}

const kindLabels: Record<string, string> = {
  streak_reminder: 'streak reminders',
  learning_reminder: 'learning reminders',
  subscribe_reminder: 'unlock reminders',
  ask_learning: 'daily-reminder questions',
  optin_confirm: 'confirmations',
  admin_text: 'replies',
  admin_template: 'templates',
  auto_reply: 'auto replies',
};

const statusText: Record<string, string> = { sent: 'Sent', delivered: 'Delivered', read: 'Read', failed: 'Failed' };

const AdminWhatsApp = () => {
  const { toast } = useToast();
  const [tab, setTab] = useState<'chats' | 'messages'>('chats');
  const [stats, setStats] = useState<Stats | null>(null);
  const [convos, setConvos] = useState<Convo[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [openPhone, setOpenPhone] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [meta, setMeta] = useState<{ name: string | null; windowOpen: boolean; optedOut: boolean; templates: { name: string; label: string }[] }>({
    name: null, windowOpen: false, optedOut: false, templates: [],
  });
  const [loadingThread, setLoadingThread] = useState(false);
  const [text, setText] = useState('');
  const [template, setTemplate] = useState('');
  const [sending, setSending] = useState(false);

  const invoke = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke('admin-whatsapp', { body });
    if (error) throw new Error('Could not reach the WhatsApp service. Please try again.');
    if (data?.error) throw new Error(data.error);
    return data;
  };

  const loadList = async () => {
    setLoading(true);
    setListError(null);
    try {
      setConvos((await invoke({ action: 'conversations' })).conversations ?? []);
      invoke({ action: 'stats' }).then(setStats).catch(() => undefined);
    } catch (e) {
      setListError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const openThread = async (phone: string) => {
    setOpenPhone(phone);
    setLoadingThread(true);
    setText('');
    try {
      const d = await invoke({ action: 'thread', phone });
      setMessages(d.messages ?? []);
      setMeta({ name: d.name, windowOpen: d.windowOpen, optedOut: d.optedOut, templates: d.templates ?? [] });
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
      setOpenPhone(null);
    } finally {
      setLoadingThread(false);
    }
  };

  useEffect(() => {
    loadList();
  }, []);

  const sendText = async () => {
    if (!openPhone || !text.trim()) return;
    setSending(true);
    try {
      await invoke({ action: 'send_text', phone: openPhone, text });
      setText('');
      await openThread(openPhone);
      loadList();
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    } finally {
      setSending(false);
    }
  };

  const sendTemplate = async () => {
    if (!openPhone || !template) return;
    setSending(true);
    try {
      await invoke({ action: 'send_template', phone: openPhone, template });
      toast({ title: 'Template sent' });
      await openThread(openPhone);
      loadList();
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    } finally {
      setSending(false);
    }
  };

  const title = (c: { name: string | null; phone: string }) => c.name || `+${c.phone}`;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">WhatsApp</h1>
          <p className="text-muted-foreground">Messages from learners and everyone who writes to FinLit on WhatsApp.</p>
        </div>
        <Button variant="outline" size="sm" onClick={loadList} disabled={loading}>
          <RefreshCw size={14} className="mr-2" />
          Refresh
        </Button>
      </div>

      <div className="flex gap-2">
        <Button size="sm" variant={tab === 'chats' ? 'default' : 'outline'} onClick={() => setTab('chats')}>Conversations</Button>
        <Button size="sm" variant={tab === 'messages' ? 'default' : 'outline'} onClick={() => setTab('messages')}>Reminder messages</Button>
      </div>

      {tab === 'messages' && <AdminWhatsAppMessages />}

      {tab === 'chats' && stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            ['Confirmed for reminders', stats.confirmed],
            ['Daily learning on', stats.learning],
            ['Unlock reminders on', stats.subscribe],
            ['Waiting to confirm', stats.waitingConfirmation],
          ].map(([label, n]) => (
            <div key={label as string} className="bg-card rounded-xl p-3 shadow-soft">
              <div className="text-xl font-bold text-foreground">{n}</div>
              <div className="text-xs text-muted-foreground">{label}</div>
            </div>
          ))}
          <div className="col-span-2 sm:col-span-4 text-xs text-muted-foreground">
            Last 24 hours:{' '}
            {Object.keys(stats.sentLast24h).length
              ? Object.entries(stats.sentLast24h).map(([k, v]) => `${v} ${kindLabels[k] ?? k}`).join(', ')
              : 'nothing sent'}
            {stats.failedLast24h > 0 && `, ${stats.failedLast24h} failed`}. {stats.paused} paused after a missed day, {stats.optedOut} opted out.
          </div>
        </div>
      )}

      {tab === 'chats' && (
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className={`lg:col-span-2 space-y-2 ${openPhone ? 'hidden lg:block' : ''}`}>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : listError ? (
            <div className="bg-card rounded-xl p-4 shadow-soft text-sm text-destructive">{listError}</div>
          ) : convos.length === 0 ? (
            <div className="bg-card rounded-xl p-6 shadow-soft text-center text-sm text-muted-foreground">
              <MessageCircle className="mx-auto mb-2" size={22} />
              No WhatsApp messages yet.
            </div>
          ) : (
            convos.map((c) => (
              <button
                key={c.phone}
                type="button"
                onClick={() => openThread(c.phone)}
                className={`w-full text-left bg-card rounded-xl p-4 shadow-soft border ${openPhone === c.phone ? 'border-primary' : 'border-transparent'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-foreground">{title(c)}</span>
                  {c.lastDirection === 'in' && c.windowOpen && <span className="shrink-0 h-2 w-2 rounded-full bg-primary" aria-label="They wrote last" />}
                </div>
                <div className="truncate text-sm text-muted-foreground">
                  {c.lastDirection === 'out' ? 'You: ' : ''}
                  {c.lastText}
                </div>
                <div className="text-xs text-muted-foreground">
                  {new Date(c.lastAt).toLocaleString()}
                  {c.optedOut && ' · opted out'}
                </div>
              </button>
            ))
          )}
        </div>

        <div className={`lg:col-span-3 ${openPhone ? '' : 'hidden lg:block'}`}>
          {!openPhone ? (
            <div className="bg-card rounded-xl p-6 shadow-soft text-sm text-muted-foreground">Choose a conversation to read it.</div>
          ) : (
            <div className="bg-card rounded-xl p-5 shadow-soft space-y-4">
              <div>
                <Button variant="ghost" size="sm" className="lg:hidden -ml-2 mb-1" onClick={() => setOpenPhone(null)}>
                  <ArrowLeft size={14} className="mr-1" />
                  Back
                </Button>
                <h2 className="text-lg font-semibold text-foreground">{title({ name: meta.name, phone: openPhone })}</h2>
                {meta.name && <p className="text-xs text-muted-foreground">+{openPhone}</p>}
              </div>

              {loadingThread ? (
                <p className="text-sm text-muted-foreground">Loading...</p>
              ) : (
                <div className="space-y-2 max-h-[420px] overflow-y-auto">
                  {messages.map((m, i) => (
                    <div key={`${m.id}-${i}`} className={`flex ${m.dir === 'out' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] rounded-lg p-3 text-sm ${m.dir === 'out' ? 'bg-primary/10' : 'bg-secondary/50'}`}>
                        <p className="whitespace-pre-wrap break-words text-foreground">{m.text || '(no text)'}</p>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {new Date(m.at).toLocaleString()}
                          {m.dir === 'out' && m.status && ` · ${statusText[m.status] ?? m.status}`}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!loadingThread && meta.optedOut && (
                <p className="text-sm text-destructive">This person replied STOP, so you can't message them.</p>
              )}

              {!loadingThread && !meta.optedOut && meta.windowOpen && (
                <div className="space-y-2 border-t pt-4">
                  <Textarea rows={3} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a reply" />
                  <Button onClick={sendText} disabled={sending || !text.trim()}>
                    <Send size={16} className="mr-2" />
                    {sending ? 'Sending...' : 'Send'}
                  </Button>
                </div>
              )}

              {!loadingThread && !meta.optedOut && !meta.windowOpen && (
                <div className="space-y-2 border-t pt-4">
                  <p className="text-sm text-muted-foreground">
                    It has been more than 24 hours since they last wrote, so WhatsApp only allows a pre-approved template message.
                  </p>
                  <div className="flex gap-2">
                    <Select value={template || undefined} onValueChange={setTemplate}>
                      <SelectTrigger><SelectValue placeholder="Choose a template" /></SelectTrigger>
                      <SelectContent>
                        {meta.templates.map((t) => (
                          <SelectItem key={t.name} value={t.name}>{t.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button onClick={sendTemplate} disabled={sending || !template}>Send</Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
};

export default AdminWhatsApp;