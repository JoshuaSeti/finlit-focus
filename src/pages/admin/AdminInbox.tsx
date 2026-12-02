import { useEffect, useState } from 'react';
import { Archive, ArrowLeft, Inbox as InboxIcon, RefreshCw, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

type Folder = 'inbox' | 'sent' | 'archive';

interface ThreadRow {
  id: string;
  subject: string;
  people: string[];
  lastMessageAt: string;
  lastDirection: 'inbound' | 'outbound';
  unread: number;
  messageCount: number;
}

interface Msg {
  id: string;
  direction: 'inbound' | 'outbound';
  from: string;
  fromName: string | null;
  to: string[];
  text: string;
  at: string;
  status: string | null;
  attachments: string[];
}

const folders: { value: Folder; label: string }[] = [
  { value: 'inbox', label: 'Inbox' },
  { value: 'sent', label: 'Sent' },
  { value: 'archive', label: 'Archived' },
];

const AdminInbox = () => {
  const { toast } = useToast();
  const [folder, setFolder] = useState<Folder>('inbox');
  const [mailboxes, setMailboxes] = useState<string[]>([]);
  const [mailbox, setMailbox] = useState('');
  const [inboxAddress, setInboxAddress] = useState('');
  const [threads, setThreads] = useState<ThreadRow[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [openId, setOpenId] = useState<string | null>(null);
  const [openSubject, setOpenSubject] = useState('');
  const [messages, setMessages] = useState<Msg[]>([]);
  const [replyTo, setReplyTo] = useState<{ id: string | null; address: string | null }>({ id: null, address: null });
  const [loadingThread, setLoadingThread] = useState(false);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);

  const invoke = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke('admin-inbox', { body });
    if (error) throw new Error('Could not reach the inbox service. Please try again.');
    if (data?.error) throw new Error(data.error);
    return data;
  };

  const loadList = async (f: Folder = folder, box: string = mailbox) => {
    if (!box) return;
    setLoadingList(true);
    setListError(null);
    try {
      const data = await invoke({ action: 'threads', folder: f, mailbox: box });
      setThreads(data.threads ?? []);
      setInboxAddress(data.inbox ?? '');
    } catch (e) {
      setListError((e as Error).message);
      setThreads([]);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    invoke({ action: 'mailboxes' })
      .then((d) => {
        setMailboxes(d.mailboxes ?? []);
        setMailbox((d.mailboxes ?? [])[0] ?? '');
      })
      .catch((e) => {
        setListError((e as Error).message);
        setLoadingList(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadList(folder, mailbox);
    setOpenId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folder, mailbox]);

  const openThread = async (t: ThreadRow) => {
    setOpenId(t.id);
    setOpenSubject(t.subject);
    setMessages([]);
    setReply('');
    setLoadingThread(true);
    try {
      const data = await invoke({ action: 'thread', threadId: t.id });
      setMessages(data.messages ?? []);
      setReplyTo({ id: data.replyToMessageId, address: data.replyToAddress });
      setThreads((rows) => rows.map((r) => (r.id === t.id ? { ...r, unread: 0 } : r)));
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
      setOpenId(null);
    } finally {
      setLoadingThread(false);
    }
  };

  const sendReply = async () => {
    if (!openId || !replyTo.id || !reply.trim()) return;
    setSending(true);
    try {
      await invoke({ action: 'reply', threadId: openId, messageId: replyTo.id, text: reply });
      toast({ title: 'Reply sent' });
      setReply('');
      const t = threads.find((x) => x.id === openId);
      if (t) await openThread(t);
      loadList();
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    } finally {
      setSending(false);
    }
  };

  const move = async (to: 'archive' | 'inbox') => {
    if (!openId) return;
    try {
      await invoke({ action: 'update', threadId: openId, folder: to });
      toast({ title: to === 'archive' ? 'Archived' : 'Moved to inbox' });
      setOpenId(null);
      loadList();
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Inbox</h1>
          <p className="text-muted-foreground">
            Messages sent to {inboxAddress || 'your FinLit email addresses'}. Answer them here.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => loadList()} disabled={loadingList}>
          <RefreshCw size={14} className="mr-2" />
          Refresh
        </Button>
      </div>

      {mailboxes.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {mailboxes.map((m) => (
            <Button key={m} size="sm" variant={mailbox === m ? 'default' : 'outline'} onClick={() => setMailbox(m)}>
              {m.split('@')[0]}
            </Button>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        {folders.map((f) => (
          <Button key={f.value} size="sm" variant={folder === f.value ? 'default' : 'outline'} onClick={() => setFolder(f.value)}>
            {f.label}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Conversation list (hidden on small screens while a conversation is open) */}
        <div className={`lg:col-span-2 space-y-2 ${openId ? 'hidden lg:block' : ''}`}>
          {loadingList ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : listError ? (
            <div className="bg-card rounded-xl p-4 shadow-soft text-sm text-destructive">{listError}</div>
          ) : threads.length === 0 ? (
            <div className="bg-card rounded-xl p-6 shadow-soft text-center text-sm text-muted-foreground">
              <InboxIcon className="mx-auto mb-2" size={22} />
              Nothing here yet.
            </div>
          ) : (
            threads.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => openThread(t)}
                className={`w-full text-left bg-card rounded-xl p-4 shadow-soft border ${
                  openId === t.id ? 'border-primary' : 'border-transparent'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`truncate text-foreground ${t.unread > 0 ? 'font-bold' : 'font-medium'}`}>{t.subject}</span>
                  {t.unread > 0 && (
                    <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
                      {t.unread}
                    </span>
                  )}
                </div>
                <div className="truncate text-xs text-muted-foreground">{t.people.join(', ') || 'No other people'}</div>
                <div className="text-xs text-muted-foreground">
                  {new Date(t.lastMessageAt).toLocaleString()} · {t.lastDirection === 'inbound' ? 'they wrote last' : 'you wrote last'}
                </div>
              </button>
            ))
          )}
        </div>

        {/* Conversation */}
        <div className={`lg:col-span-3 ${openId ? '' : 'hidden lg:block'}`}>
          {!openId ? (
            <div className="bg-card rounded-xl p-6 shadow-soft text-sm text-muted-foreground">Choose a conversation to read it.</div>
          ) : (
            <div className="bg-card rounded-xl p-5 shadow-soft space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Button variant="ghost" size="sm" className="lg:hidden -ml-2 mb-1" onClick={() => setOpenId(null)}>
                    <ArrowLeft size={14} className="mr-1" />
                    Back
                  </Button>
                  <h2 className="text-lg font-semibold text-foreground break-words">{openSubject}</h2>
                </div>
                {folder === 'archive' ? (
                  <Button variant="outline" size="sm" onClick={() => move('inbox')}>Move to inbox</Button>
                ) : (
                  <Button variant="outline" size="sm" onClick={() => move('archive')}>
                    <Archive size={14} className="mr-2" />
                    Archive
                  </Button>
                )}
              </div>

              {loadingThread ? (
                <p className="text-sm text-muted-foreground">Loading...</p>
              ) : (
                <div className="space-y-3">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-lg p-3 text-sm ${m.direction === 'inbound' ? 'bg-secondary/50' : 'bg-primary/10'}`}
                    >
                      <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>
                          {m.direction === 'inbound' ? (m.fromName ? `${m.fromName} <${m.from}>` : m.from) : `You (${m.from})`}
                        </span>
                        <span>{new Date(m.at).toLocaleString()}</span>
                      </div>
                      <p className="whitespace-pre-wrap break-words text-foreground">{m.text || '(no text)'}</p>
                      {m.attachments.length > 0 && (
                        <p className="mt-2 text-xs text-muted-foreground">Attachments (open in Bird): {m.attachments.join(', ')}</p>
                      )}
                      {m.direction === 'outbound' && m.status === 'failed' && (
                        <p className="mt-2 text-xs text-destructive">This message failed to send.</p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {!loadingThread && replyTo.id && (
                <div className="space-y-2 border-t pt-4">
                  <p className="text-xs text-muted-foreground">
                    Reply to {replyTo.address ?? 'the last message'}, sent from {inboxAddress || 'your FinLit address'}
                  </p>
                  <Textarea rows={5} maxLength={10000} value={reply} onChange={(e) => setReply(e.target.value)} />
                  <Button onClick={sendReply} disabled={sending || !reply.trim()}>
                    <Send size={16} className="mr-2" />
                    {sending ? 'Sending...' : 'Send reply'}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminInbox;
