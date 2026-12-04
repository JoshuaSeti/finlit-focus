import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Status {
  phone: string;
  confirmed: boolean;
  paused: boolean;
  opted_out: boolean;
  remind_learning: boolean;
  remind_subscribe: boolean;
}

/** WhatsApp reminders. They only continue while the learner keeps replying, and the card says so before they sign up. */
export function WhatsAppReminders({ variant = 'card' }: { variant?: 'card' | 'prompt' } = {}) {
  const isPrompt = variant === 'prompt';
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [paid, setPaid] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);
  const [businessNumber, setBusinessNumber] = useState<string | null>(null);
  const [graceDays, setGraceDays] = useState(1);
  const [phone, setPhone] = useState('');
  const [learning, setLearning] = useState(true);
  const [subscribe, setSubscribe] = useState(true);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  // On the placement-test screen, "Not now" hides the prompt for 3 days (the Account page card is always there).
  const [dismissed, setDismissed] = useState(() => {
    try { return Date.now() - Number(localStorage.getItem('finlit-wa-prompt-dismissed') ?? 0) < 3 * 86400_000; } catch { return false; }
  });

  const invoke = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke('whatsapp-optin', { body });
    if (error) throw new Error('Could not reach the reminder service. Please try again.');
    if (data?.error) throw new Error(data.error);
    return data;
  };

  const load = async () => {
    try {
      const d = await invoke({ action: 'status' });
      setPaid(!!d.paid);
      setBusinessNumber(d.businessNumber ?? null);
      setGraceDays(Number(d.graceDays ?? 1));
      setStatus(d.contact ?? null);
      if (d.contact) {
        setPhone(`+${d.contact.phone}`);
        setLearning(!!d.contact.remind_learning);
        setSubscribe(!!d.contact.remind_subscribe);
      }
    } catch {
      /* the card just shows the empty form */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const wanted = !!status && (status.remind_learning || status.remind_subscribe) && !status.opted_out;
  const locked = wanted && status!.confirmed; // already locked in and confirmed
  const needsStart = wanted && !status!.confirmed; // saved, but must send START (first time or after a pause)

  const save = async () => {
    setBusy(true);
    try {
      const d = await invoke({ action: 'save', phone, remind_learning: learning, remind_subscribe: subscribe && !paid });
      if (d.businessNumber) setBusinessNumber(d.businessNumber);
      toast({
        title: d.needsConfirmation ? 'One more step' : 'Saved',
        description: d.needsConfirmation ? 'Open WhatsApp and send START to lock in your reminders.' : undefined,
      });
      await load();
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    setBusy(true);
    try {
      await invoke({ action: 'disable' });
      toast({ title: 'WhatsApp reminders are off' });
      await load();
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return null;
  if (isPrompt && (locked || dismissed)) return null; // already set up, or asked not to be bothered

  const startButton = businessNumber && (
    <Button asChild size="sm">
      <a href={`https://wa.me/${businessNumber}?text=START`} target="_blank" rel="noopener noreferrer">
        Open WhatsApp and send START
      </a>
    </Button>
  );

  return (
    <div className={isPrompt ? 'rounded-2xl border border-primary/30 bg-primary/5 p-5 space-y-4' : 'bg-card rounded-2xl p-6 shadow-soft space-y-4'}>
      <h2 className="font-semibold text-foreground flex items-center gap-2">
        <MessageCircle className="w-5 h-5 text-primary" />
        <span>{isPrompt ? 'Keep your streak going on WhatsApp 🪙' : 'Daily WhatsApp reminders'}</span>
      </h2>
      {isPrompt && (
        <p className="text-sm text-muted-foreground">
          Great start! Want a friendly nudge every day so you keep coming back? Lock in your WhatsApp reminders below.
        </p>
      )}

      {status?.opted_out && (
        <p className="text-sm text-destructive">
          You replied STOP, so reminders are off. Send START on WhatsApp, or lock in again below.
        </p>
      )}

      {status?.paused && wanted && (
        <div className="space-y-2 rounded-lg border border-destructive/40 p-3">
          <p className="text-sm font-medium text-destructive">Your reminders are paused.</p>
          <p className="text-sm text-muted-foreground">A day passed without a reply, so we stopped. Send START to lock in again.</p>
          {startButton}
        </div>
      )}

      {needsStart && !status?.paused && (
        <div className="space-y-2 rounded-lg border border-amber-500/40 p-3">
          <p className="text-sm text-amber-600">One more step: send START from {phone} to lock in your reminders.</p>
          {startButton}
        </div>
      )}

      {locked && (
        <p className="text-sm text-primary">
          Locked in. Reply to each reminder within 24 hours to keep them coming.{' '}
          {graceDays > 0 ? `You get ${graceDays} grace day${graceDays > 1 ? 's' : ''} a week; miss more than that and they stop.` : 'Miss a day and they stop.'}
        </p>
      )}

      {!locked && (
        <div className="rounded-lg bg-secondary/40 p-4 space-y-2">
          <p className="text-sm font-medium text-foreground">Before you lock in, please read this:</p>
          <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1">
            <li>We'll remind you every day on WhatsApp, around the time you usually study.</li>
            <li>To keep them coming, you must reply to each reminder within 24 hours (a 👍 is enough).</li>
            {graceDays > 0 ? (
              <li>
                <strong>You get {graceDays} grace day{graceDays > 1 ? 's' : ''} a week.</strong> Miss more than that and your reminders
                stop. We won't send more until you send START again.
              </li>
            ) : (
              <li><strong>Miss one day and your reminders stop.</strong> We won't send more until you send START again.</li>
            )}
            <li>You can stop any time by replying STOP.</li>
          </ul>
        </div>
      )}

      <div className="space-y-1">
        <Label htmlFor="wa-phone">Your WhatsApp number</Label>
        <Input id="wa-phone" inputMode="tel" placeholder="+260 97 123 4567" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>

      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-foreground">Daily reminder to learn</p>
          <p className="text-xs text-muted-foreground">Around the time you usually study.</p>
        </div>
        <Switch checked={learning} onCheckedChange={setLearning} />
      </div>

      {!paid && (
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-foreground">Reminders to unlock all lessons</p>
            <p className="text-xs text-muted-foreground">A short daily reminder for a week, until you unlock FinLit.</p>
          </div>
          <Switch checked={subscribe} onCheckedChange={setSubscribe} />
        </div>
      )}

      {!locked && (
        <label className="flex items-start gap-2 text-sm text-foreground">
          <input type="checkbox" className="mt-1" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>
            I understand: I must reply to each reminder, and if I miss {graceDays > 0 ? `more than ${graceDays} day${graceDays > 1 ? 's' : ''} a week` : 'a day'} my reminders stop.
          </span>
        </label>
      )}

      <div className="flex flex-wrap gap-2">
        <Button onClick={save} disabled={busy || !phone.trim() || (!locked && !agree)}>
          {busy ? 'Saving…' : locked ? 'Save changes' : 'Lock in my reminders'}
        </Button>
        {wanted && !isPrompt && <Button variant="outline" onClick={turnOff} disabled={busy}>Turn off</Button>}
        {isPrompt && (
          <Button
            variant="ghost"
            onClick={() => {
              try { localStorage.setItem('finlit-wa-prompt-dismissed', String(Date.now())); } catch { /* ignore */ }
              setDismissed(true);
            }}
          >
            Not now
          </Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        By locking in, you agree to receive WhatsApp messages from FinLit Zambia on this number.
      </p>
    </div>
  );
}
