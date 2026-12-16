import { useEffect, useState } from 'react';
import { ClipboardPaste, Plus, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

type Kind = 'learning' | 'comeback' | 'lapsed' | 'streak' | 'subscribe' | 'keepalive';

interface Variant {
  id: string; // 'new-…' until it is saved
  kind: Kind;
  text: string;
  enabled: boolean;
}

const MAX_LENGTH = 3000; // WhatsApp allows 4,096 characters in one message

const PERSONAL = ' Details you can use: {module}, {percent}, {sections_left}, {last_module}, {score}, {days_away}, {best_streak}, {part_of_day}. A message that uses one is skipped for anyone we don\'t have it for.';
const TIMING = ' Timing switches (they print nothing, they just limit the message to those days): {only_monday}, {only_friday}, {only_sunday}, {only_weekend}, {only_month_end} (25th onwards), {only_month_start} (first 5 days). {weekday} prints the day name.';
const WHOLE = ' This is the whole message: write the greeting, the link (just type finlit-zm.org) and how it ends. Nothing is added after it.';

const sections: { kind: Kind; title: string; help: string }[] = [
  { kind: 'learning', title: 'Daily reminder to learn', help: 'The usual nudge, at the hour they normally study, for people with no streak who were here recently. You can use {first_name}.' + PERSONAL + TIMING + WHOLE },
  { kind: 'comeback', title: 'Gone a few days (3 to 6 days)', help: 'Instead of the daily reminder when someone has been away 3 to 6 days. If you switch every one of these off, they get the daily reminder instead. You can use {first_name} and {days_away}.' + PERSONAL },
  { kind: 'lapsed', title: 'Gone a week or more', help: 'Instead of the daily reminder when someone has been away 7 days or more. If you switch every one of these off, they get the daily reminder instead. You can use {first_name} and {days_away}.' + PERSONAL },
  { kind: 'streak', title: 'Streak reminder', help: 'For people on a streak who haven\'t studied yet today. You can use {first_name} and {streak_days} (write it as "{streak_days}-day streak" so it reads right for a 1-day streak).' + PERSONAL },
  { kind: 'subscribe', title: 'Reminder to unlock FinLit', help: 'For people with an account who have not paid yet. You can use {first_name}.' + PERSONAL },
  { kind: 'keepalive', title: 'Well-done message', help: 'Sent when they already studied that day. You can use {first_name}, and {streak_days} (only used once they\'re on 2 or more days).' + PERSONAL },
];

const KNOWN = new Set(['first_name', 'streak_days', 'link', 'weekday', 'only_monday', 'only_friday', 'only_sunday', 'only_weekend', 'only_month_end', 'only_month_start', 'module', 'percent', 'sections_left', 'last_module', 'score', 'days_away', 'best_streak', 'part_of_day']);
const unknownPlaceholders = (t: string) => Array.from(new Set(Array.from(t.matchAll(/\{(\w+)\}/g)).map((m) => m[1]).filter((k) => !KNOWN.has(k))));

const SAMPLE: Record<string, string> = {
  weekday: 'Friday',
  first_name: 'Chanda', streak_days: '5', link: 'finlit-zm.org', module: 'Mobile Money in Practice', percent: '60',
  sections_left: '2 sections', last_module: 'Saving Basics', score: '85', days_away: '4', best_streak: '9', part_of_day: 'evening',
};
const fillSample = (t: string) => t.replace(/\{(\w+)\}/g, (_m, k: string) => (k.startsWith('only_') ? '' : SAMPLE[k] ?? ''));

/** Soft reminders only: a message can be saved without them. */
function hints(kind: Kind, text: string) {
  const out: string[] = [];
  if (kind !== 'keepalive' && !/finlit-zm\.org|\{link\}/i.test(text)) out.push('No link in this message.');
  if (!/👍|🔥|✅|🙌|\breply\b|\bsend\b|\btell me\b|\bsay something\b|\bshout\b|\bdrop a\b|\bwrite back\b|\?\s*$/i.test(text))
    out.push('It doesn\'t ask for a reply. Reminders only reach people who have written to you in the last 24 hours, so a few of these in a row can pause someone.');
  return out;
}

/** Several messages pasted in one go: separate them with a line containing only --- */
const splitBulk = (raw: string) =>
  raw.replace(/\r\n/g, '\n').split(/\n\s*-{3,}\s*\n/).map((t) => t.trim()).filter((t) => t.length >= 3);

export function AdminWhatsAppMessages() {
  const { toast } = useToast();
  const [variants, setVariants] = useState<Variant[]>([]);
  const [graceDays, setGraceDays] = useState('1');
  const [loading, setLoading] = useState(true);
  const [bulkKind, setBulkKind] = useState<Kind | null>(null);
  const [bulkText, setBulkText] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  const invoke = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke('admin-whatsapp', { body });
    if (error) throw new Error('Could not reach the WhatsApp service. Please try again.');
    if (data?.error) throw new Error(data.error);
    return data;
  };

  const load = async () => {
    try {
      const d = await invoke({ action: 'messages_list' });
      setVariants(d.variants ?? []);
      setGraceDays(String(d.graceDays ?? 1));
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (id: string, patch: Partial<Variant>) =>
    setVariants((rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const add = (kind: Kind) =>
    setVariants((rows) => [...rows, { id: `new-${Date.now()}`, kind, text: '', enabled: true }]);

  const save = async (v: Variant) => {
    try {
      await invoke({ action: 'message_save', id: v.id.startsWith('new-') ? undefined : v.id, kind: v.kind, text: v.text, enabled: v.enabled });
      toast({ title: 'Saved' });
      await load();
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    }
  };

  const remove = async (v: Variant) => {
    if (v.id.startsWith('new-')) {
      setVariants((rows) => rows.filter((r) => r.id !== v.id));
      return;
    }
    if (!window.confirm('Delete this message?')) return;
    try {
      await invoke({ action: 'message_delete', id: v.id });
      await load();
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    }
  };

  const saveBulk = async () => {
    if (!bulkKind) return;
    const messages = splitBulk(bulkText);
    if (!messages.length) return;
    setBulkBusy(true);
    let saved = 0;
    try {
      for (const text of messages) {
        await invoke({ action: 'message_save', kind: bulkKind, text, enabled: true });
        saved++;
      }
      toast({ title: `Added ${saved} message${saved === 1 ? '' : 's'}` });
      setBulkKind(null);
      setBulkText('');
    } catch (e) {
      toast({ title: `${saved} added, then it stopped: ${(e as Error).message}`, variant: 'destructive' });
    } finally {
      setBulkBusy(false);
      await load();
    }
  };

  const saveGrace = async () => {
    try {
      await invoke({ action: 'settings_save', graceDays: Number(graceDays) });
      toast({ title: 'Grace days saved' });
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    }
  };

  if (loading) return <p className="text-sm text-muted-foreground">Loading...</p>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="bg-card rounded-xl p-5 shadow-soft space-y-3">
        <h2 className="text-lg font-semibold text-foreground">Grace days</h2>
        <p className="text-sm text-muted-foreground">
          How many days a week a learner can go without replying before their reminders stop. After that they must send START again.
          0 means one missed day stops them. Learners see this number on their Account page.
        </p>
        <div className="flex gap-2 items-center">
          <Select value={graceDays} onValueChange={setGraceDays}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              {['0', '1', '2', '3'].map((n) => (
                <SelectItem key={n} value={n}>{n === '0' ? '0 (strict)' : `${n} a week`}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={saveGrace}>Save</Button>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        Reminders rotate through the messages below, one a day per person, so they never sound the same two days running. Each message
        is sent exactly as you write it: greeting, link, ending and all, so they can all look different. Paste in whole messages, with
        line breaks and emojis, up to {MAX_LENGTH.toLocaleString()} characters each. One thing to know: WhatsApp only lets us send these
        to someone who has written to us in the last 24 hours, and any reply (a 👍 is enough) keeps their reminders going. So ask for a reply in
        most messages, worded differently each time, and mention STOP now and then. Changes apply to the next reminder.
      </p>

      {sections.map((sec) => {
        const rows = variants.filter((v) => v.kind === sec.kind);
        return (
          <div key={sec.kind} className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold text-foreground">{sec.title}</h2>
              <p className="text-xs text-muted-foreground">{sec.help}</p>
            </div>

            {rows.map((v) => {
              const unknown = unknownPlaceholders(v.text);
              const notes = hints(sec.kind, v.text);
              return (
                <div key={v.id} className="bg-card rounded-xl p-4 shadow-soft space-y-3">
                  <Textarea
                    rows={Math.min(16, Math.max(5, v.text.split('\n').length + 2))}
                    maxLength={MAX_LENGTH}
                    value={v.text}
                    placeholder="Paste or write the whole message here"
                    className="resize-y leading-relaxed"
                    onChange={(e) => update(v.id, { text: e.target.value })}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{v.text.length.toLocaleString()} / {MAX_LENGTH.toLocaleString()} characters</span>
                  </div>
                  {unknown.length > 0 && (
                    <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
                      {unknown.map((k) => `{${k}}`).join(', ')} isn't something we can fill in, so this message would never be sent. Remove it or fix the spelling.
                    </p>
                  )}
                  {v.text.trim() && notes.length > 0 && (
                    <ul className="text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2 space-y-1 list-disc pl-6">
                      {notes.map((n) => <li key={n}>{n}</li>)}
                    </ul>
                  )}
                  {v.text.trim() && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">What a learner receives, exactly</p>
                      <div className="text-sm text-foreground whitespace-pre-wrap break-words bg-muted rounded-2xl rounded-tl-md px-4 py-3 max-w-[34rem]">
                        {fillSample(v.text)}
                      </div>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-2 text-sm text-foreground">
                      <Switch checked={v.enabled} onCheckedChange={(on) => update(v.id, { enabled: on })} />
                      {v.enabled ? 'In use' : 'Off'}
                    </label>
                    <Button size="sm" onClick={() => save(v)} disabled={v.text.trim().length < 3 || unknown.length > 0}>
                      <Save size={14} className="mr-2" />
                      Save
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => remove(v)} aria-label="Delete message">
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              );
            })}

            {bulkKind === sec.kind ? (
              <div className="bg-card rounded-xl p-4 shadow-soft space-y-3">
                <p className="text-sm text-foreground">
                  Paste several messages at once. Put a line with just <code className="px-1 rounded bg-muted">---</code> between them.
                </p>
                <Textarea
                  rows={12}
                  value={bulkText}
                  placeholder={'First whole message…\n\n---\n\nSecond whole message…'}
                  className="resize-y leading-relaxed"
                  onChange={(e) => setBulkText(e.target.value)}
                />
                <div className="flex flex-wrap items-center gap-3">
                  <Button size="sm" onClick={saveBulk} disabled={bulkBusy || splitBulk(bulkText).length === 0}>
                    {bulkBusy ? 'Adding…' : `Add ${splitBulk(bulkText).length || ''} message${splitBulk(bulkText).length === 1 ? '' : 's'}`}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => { setBulkKind(null); setBulkText(''); }} disabled={bulkBusy}>Cancel</Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => add(sec.kind)}>
                  <Plus size={14} className="mr-2" />
                  Add a message
                </Button>
                <Button size="sm" variant="outline" onClick={() => { setBulkKind(sec.kind); setBulkText(''); }}>
                  <ClipboardPaste size={14} className="mr-2" />
                  Paste several
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
