import { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

type Kind = 'learning' | 'streak' | 'subscribe' | 'keepalive' | 'footer';

interface Variant {
  id: string; // 'new-…' until it is saved
  kind: Kind;
  text: string;
  enabled: boolean;
}

const sections: { kind: Kind; title: string; help: string }[] = [
  { kind: 'learning', title: 'Daily reminder to learn', help: 'Sent at the hour they usually study, if they have no streak yet. You can use {first_name}.' },
  { kind: 'streak', title: 'Streak reminder', help: 'Same, for people on a streak. You can use {first_name} and {streak_days}.' },
  { kind: 'subscribe', title: 'Reminder to unlock FinLit', help: 'For people with an account who have not paid yet. You can use {first_name}.' },
  { kind: 'keepalive', title: 'Well-done message', help: 'Sent when they already studied that day. You can use {first_name} and {streak_days}.' },
  { kind: 'footer', title: 'Ending line (asks for a reply)', help: 'Added to the end of every message. Keep asking for a reply: it keeps their reminders going.' },
];

const preview = (t: string) =>
  t.replace(/\{first_name\}/g, 'Chanda').replace(/\{streak_days\}/g, '5').replace(/\{link\}/g, 'https://www.finlit-zm.org/modules');

export function AdminWhatsAppMessages() {
  const { toast } = useToast();
  const [variants, setVariants] = useState<Variant[]>([]);
  const [graceDays, setGraceDays] = useState('1');
  const [loading, setLoading] = useState(true);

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
        Reminders rotate through the messages below, one a day per person, so they never sound the same two days running. Turn a
        message off to stop using it, or add your own. Changes apply to the next reminder.
      </p>

      {sections.map((sec) => {
        const rows = variants.filter((v) => v.kind === sec.kind);
        return (
          <div key={sec.kind} className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold text-foreground">{sec.title}</h2>
              <p className="text-xs text-muted-foreground">{sec.help}</p>
            </div>
            {rows.map((v) => (
              <div key={v.id} className="bg-card rounded-xl p-4 shadow-soft space-y-2">
                <Textarea rows={2} maxLength={500} value={v.text} onChange={(e) => update(v.id, { text: e.target.value })} />
                {v.text.trim() && <p className="text-xs text-muted-foreground">Preview: {preview(v.text)}</p>}
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-sm text-foreground">
                    <Switch checked={v.enabled} onCheckedChange={(on) => update(v.id, { enabled: on })} />
                    {v.enabled ? 'In use' : 'Off'}
                  </label>
                  <Button size="sm" onClick={() => save(v)} disabled={v.text.trim().length < 3}>
                    <Save size={14} className="mr-2" />
                    Save
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => remove(v)} aria-label="Delete message">
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            ))}
            <Button size="sm" variant="outline" onClick={() => add(sec.kind)}>
              <Plus size={14} className="mr-2" />
              Add a message
            </Button>
          </div>
        );
      })}
    </div>
  );
}
