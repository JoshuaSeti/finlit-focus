import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const audiences = [
  { value: 'custom', label: 'Specific email addresses' },
  { value: 'facilitators', label: 'All facilitators' },
  { value: 'learners', label: 'All learners' },
];

interface SentRecord {
  id: string;
  created_at: string;
  sent_by_email: string | null;
  audience: string;
  subject: string;
  message: string;
  recipients: string[];
  sent_count: number;
  failed: string[];
}

const audienceLabel = (a: string) => audiences.find((x) => x.value === a)?.label ?? a;

const AdminSendEmail = () => {
  const { toast } = useToast();
  const [audience, setAudience] = useState('custom');
  const [emails, setEmails] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [history, setHistory] = useState<SentRecord[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);

  const loadHistory = async () => {
    const { data } = await supabase.functions.invoke('admin-send-email', { body: { action: 'history' } });
    if (data?.history) setHistory(data.history);
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const call = async (dryRun: boolean) => {
    const { data, error } = await supabase.functions.invoke('admin-send-email', {
      body: { audience, emails, subject, message, dryRun },
    });
    if (error) throw new Error('Could not reach the email service. Please try again.');
    if (data?.error) throw new Error(data.error);
    return data;
  };

  const handleSend = async () => {
    if (!subject.trim() || !message.trim()) {
      toast({ title: 'Please add a subject and a message', variant: 'destructive' });
      return;
    }
    setIsSending(true);
    try {
      const preview = await call(true);
      const ok = window.confirm(`Send this email to ${preview.count} ${preview.count === 1 ? 'person' : 'people'}?`);
      if (!ok) return;
      const result = await call(false);
      if (result.failed?.length) {
        toast({
          title: `Sent to ${result.sent}, but ${result.failed.length} failed`,
          description: `Failed: ${result.failed.slice(0, 5).join(', ')}`,
          variant: 'destructive',
        });
      } else {
        toast({ title: `Email sent to ${result.sent} ${result.sent === 1 ? 'person' : 'people'}` });
        setSubject('');
        setMessage('');
        setEmails('');
      }
      loadHistory();
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Send Email</h1>
        <p className="text-muted-foreground">Email learners, facilitators, or anyone else. Each person gets their own copy.</p>
      </div>

      <div className="bg-card rounded-xl p-6 shadow-soft space-y-4">
        <div className="space-y-2">
          <Label>Send to</Label>
          <Select value={audience} onValueChange={setAudience}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {audiences.map((a) => (
                <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {audience === 'custom' && (
          <div className="space-y-2">
            <Label htmlFor="emails">Email addresses</Label>
            <Textarea
              id="emails"
              rows={3}
              placeholder="name@example.com, another@example.com"
              value={emails}
              onChange={(e) => setEmails(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">Separate addresses with commas, spaces, or new lines.</p>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="subject">Subject</Label>
          <Input id="subject" maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="message">Message</Label>
          <Textarea id="message" rows={8} maxLength={10000} value={message} onChange={(e) => setMessage(e.target.value)} />
        </div>

        <Button onClick={handleSend} disabled={isSending}>
          <Send size={16} className="mr-2" />
          {isSending ? 'Sending...' : 'Send email'}
        </Button>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">Sent emails</h2>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing sent yet.</p>
        ) : (
          history.map((r) => (
            <div key={r.id} className="bg-card rounded-xl p-4 shadow-soft">
              <button
                type="button"
                className="w-full text-left"
                onClick={() => setOpenId(openId === r.id ? null : r.id)}
              >
                <div className="font-medium text-foreground">{r.subject}</div>
                <div className="text-xs text-muted-foreground">
                  {new Date(r.created_at).toLocaleString()} · {audienceLabel(r.audience)} · sent to {r.sent_count} of{' '}
                  {r.recipients.length}
                  {r.failed.length > 0 && ` · ${r.failed.length} failed`}
                  {r.sent_by_email && ` · by ${r.sent_by_email}`}
                </div>
              </button>
              {openId === r.id && (
                <div className="mt-3 space-y-3 text-sm">
                  <p className="whitespace-pre-wrap text-foreground">{r.message}</p>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Recipients</p>
                    <p className="text-foreground break-words">{r.recipients.join(', ')}</p>
                  </div>
                  {r.failed.length > 0 && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Failed</p>
                      <p className="text-destructive break-words">{r.failed.join(', ')}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default AdminSendEmail;
