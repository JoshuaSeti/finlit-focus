import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  ClipboardPaste,
  Download,
  MessageSquare,
  MousePointerClick,
  Plus,
  Save,
  Send,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { csvToObjects, downloadText, toCsv } from '@/lib/csv';
import { buttonLabels, stripForButtons } from '@/lib/whatsappButtons';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

type Kind = 'learning' | 'comeback' | 'lapsed' | 'streak' | 'subscribe' | 'keepalive';
type SortMode = 'default' | 'best' | 'most_sent' | 'high_stop';

interface Variant {
  id: string; // 'new-…' until it is saved
  kind: Kind;
  text: string;
  enabled: boolean;
}

interface VariantStat {
  variant_id: string;
  kind: Kind;
  sent_count: number;
  positive_replies: number;
  action_taps: number;
  stop_count: number;
  reply_rate_pct: number | null;
  action_rate_pct: number | null;
  stop_rate_pct: number | null;
}

const MAX_LENGTH = 3000; // WhatsApp allows 4,096 characters in one message

const sections: { kind: Kind; title: string; help: string }[] = [
  { kind: 'learning', title: 'Daily reminder', help: 'At their usual study time.' },
  { kind: 'comeback', title: 'Gone a few days', help: 'Away 3 to 6 days.' },
  { kind: 'lapsed', title: 'Gone a week or more', help: 'Away 7 days or more.' },
  { kind: 'streak', title: 'Streak', help: 'On a streak, not studied yet today.' },
  { kind: 'subscribe', title: 'Unlock FinLit', help: 'Has an account, not paid.' },
  { kind: 'keepalive', title: 'Well done', help: 'Already studied today.' },
];

const KNOWN = new Set([
  'first_name', 'streak_days', 'link', 'weekday', 'only_monday', 'only_friday', 'only_sunday',
  'only_weekend', 'only_month_end', 'only_month_start', 'module', 'percent', 'sections_left',
  'last_module', 'score', 'days_away', 'best_streak', 'part_of_day',
]);
const unknownPlaceholders = (t: string) =>
  Array.from(new Set(Array.from(t.matchAll(/\{(\w+)\}/g)).map((m) => m[1]).filter((k) => !KNOWN.has(k))));

const SAMPLE: Record<string, string> = {
  weekday: 'Friday',
  first_name: 'Chanda', streak_days: '5', link: 'finlit-zm.org', module: 'Mobile Money in Practice', percent: '60',
  sections_left: '2 sections', last_module: 'Saving Basics', score: '85', days_away: '4', best_streak: '9', part_of_day: 'evening',
};
const fillSample = (t: string) => t.replace(/\{(\w+)\}/g, (_m, k: string) => (k.startsWith('only_') ? '' : SAMPLE[k] ?? ''));

function hints(_kind: Kind, text: string) {
  return stripForButtons(text).length > 400 ? ['Long message. Shorter ones get more taps.'] : [];
}

const KIND_NAMES: Record<string, Kind> = {
  learning: 'learning', daily: 'learning', comeback: 'comeback', lapsed: 'lapsed', streak: 'streak',
  subscribe: 'subscribe', unlock: 'subscribe', keepalive: 'keepalive', 'well done': 'keepalive', welldone: 'keepalive',
};

function parseImport(raw: string): { items: { kind: Kind; text: string; enabled: boolean }[]; problems: string[] } {
  const items: { kind: Kind; text: string; enabled: boolean }[] = [];
  const problems: string[] = [];
  const text = raw.replace(/\r\n/g, '\n').trim();
  if (!text) return { items, problems };
  const first = text.split('\n')[0].toLowerCase();
  if (first.includes(',') && first.includes('kind') && first.includes('text')) {
    csvToObjects(text).forEach((r, i) => {
      const kind = KIND_NAMES[(r.kind || '').toLowerCase()];
      if (!kind) { problems.push(`Row ${i + 1}: unknown kind "${r.kind}"`); return; }
      items.push({ kind, text: r.text ?? '', enabled: !/^(0|false|no|off)$/i.test(r.enabled ?? '') });
    });
  } else {
    let kind: Kind | null = null;
    for (const part of text.split(/\n\s*-{3,}\s*\n/)) {
      let block = part.trim();
      const m = block.match(/^##\s*(.+)\n?/);
      if (m) {
        kind = KIND_NAMES[m[1].trim().toLowerCase()] ?? null;
        if (!kind) problems.push(`Unknown heading "${m[1].trim()}"`);
        block = block.slice(m[0].length).trim();
      }
      if (!block) continue;
      if (!kind) { problems.push('A message has no kind. Start with a line like "## learning".'); continue; }
      items.push({ kind, text: block, enabled: true });
    }
  }
  return { items, problems };
}

const splitBulk = (raw: string) =>
  raw.replace(/\r\n/g, '\n').split(/\n\s*-{3,}\s*\n/).map((t) => t.trim()).filter((t) => t.length >= 3);

const formatPct = (num: number, den: number) => (den > 0 ? `${((num / den) * 100).toFixed(1)}%` : '0.0%');

export function AdminWhatsAppMessages() {
  const { toast } = useToast();
  const [variants, setVariants] = useState<Variant[]>([]);
  const [stats, setStats] = useState<Record<string, VariantStat>>({});
  const [sortBy, setSortBy] = useState<SortMode>('default');
  const [graceDays, setGraceDays] = useState('1');
  const [loading, setLoading] = useState(true);
  const [bulkKind, setBulkKind] = useState<Kind | null>(null);
  const [bulkText, setBulkText] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [moveTo, setMoveTo] = useState<Kind | ''>('');
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importBusy, setImportBusy] = useState(false);
  const [importNotes, setImportNotes] = useState<string[]>([]);
  const parsed = useMemo(() => parseImport(importText), [importText]);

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
      setStats(d.stats ?? {});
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

  const summary = useMemo(() => {
    let sent = 0;
    let actionTaps = 0;
    let replies = 0;
    let stops = 0;
    Object.values(stats).forEach((s) => {
      sent += s.sent_count || 0;
      actionTaps += s.action_taps || 0;
      replies += s.positive_replies || 0;
      stops += s.stop_count || 0;
    });
    return { sent, actionTaps, replies, stops };
  }, [stats]);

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

  const toggle = (id: string) =>
    setSelected((cur) => { const n = new Set(cur); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const toggleSection = (kind: Kind, on: boolean) =>
    setSelected((cur) => {
      const n = new Set(cur);
      variants.filter((v) => v.kind === kind && !v.id.startsWith('new-')).forEach((v) => (on ? n.add(v.id) : n.delete(v.id)));
      return n;
    });

  const bulk = async (op: 'enable' | 'disable' | 'delete' | 'move') => {
    const ids = [...selected].filter((id) => !id.startsWith('new-'));
    if (!ids.length) return;
    if (op === 'move' && !moveTo) { toast({ title: 'Choose where to move them first', variant: 'destructive' }); return; }
    if (op === 'delete' && !window.confirm(`Delete ${ids.length} message${ids.length === 1 ? '' : 's'}? This can't be undone.`)) return;
    try {
      for (let i = 0; i < ids.length; i += 400) {
        await invoke({ action: 'messages_bulk', ids: ids.slice(i, i + 400), op, kind: op === 'move' ? moveTo : undefined });
      }
      toast({ title: `${ids.length} message${ids.length === 1 ? '' : 's'} ${op === 'enable' ? 'turned on' : op === 'disable' ? 'turned off' : op === 'delete' ? 'deleted' : 'moved'}` });
      setSelected(new Set());
      await load();
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    }
  };

  const runImport = async () => {
    if (!parsed.items.length) return;
    setImportBusy(true);
    setImportNotes([]);
    let added = 0;
    let dup = 0;
    const rejected: string[] = [];
    try {
      for (let i = 0; i < parsed.items.length; i += 400) {
        const d = await invoke({ action: 'messages_import', items: parsed.items.slice(i, i + 400) });
        added += d.added;
        dup += d.duplicates;
        (d.rejected ?? []).forEach((r: { row: number; reason: string }) => rejected.push(`Message ${i + r.row}: ${r.reason}`));
      }
      toast({ title: `Added ${added}. ${dup} were already there.${rejected.length ? ` ${rejected.length} not added.` : ''}` });
      setImportNotes(rejected.slice(0, 10));
      if (!rejected.length) { setImportOpen(false); setImportText(''); }
      await load();
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    } finally {
      setImportBusy(false);
    }
  };

  const exportAll = () =>
    downloadText(
      'finlit-whatsapp-messages.csv',
      toCsv(
        ['kind', 'text', 'enabled', 'sent_count', 'action_taps', 'positive_replies', 'stop_count'],
        variants
          .filter((v) => !v.id.startsWith('new-'))
          .map((v) => {
            const st = stats[v.id];
            return [
              v.kind,
              v.text,
              v.enabled ? '1' : '0',
              String(st?.sent_count ?? 0),
              String(st?.action_taps ?? 0),
              String(st?.positive_replies ?? 0),
              String(st?.stop_count ?? 0),
            ];
          })
      )
    );

  const saveGrace = async () => {
    try {
      await invoke({ action: 'settings_save', graceDays: Number(graceDays) });
      toast({ title: 'Grace days saved' });
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    }
  };

  const sortRows = (rows: Variant[]) => {
    if (sortBy === 'default') return rows;
    const saved = rows.filter((r) => !r.id.startsWith('new-'));
    const drafts = rows.filter((r) => r.id.startsWith('new-'));
    saved.sort((a, b) => {
      const sa = stats[a.id];
      const sb = stats[b.id];
      if (sortBy === 'best') {
        const diffAction = (sb?.action_rate_pct ?? -1) - (sa?.action_rate_pct ?? -1);
        if (diffAction !== 0) return diffAction;
        const diffReply = (sb?.reply_rate_pct ?? -1) - (sa?.reply_rate_pct ?? -1);
        if (diffReply !== 0) return diffReply;
        return (sb?.sent_count ?? 0) - (sa?.sent_count ?? 0);
      }
      if (sortBy === 'most_sent') {
        return (sb?.sent_count ?? 0) - (sa?.sent_count ?? 0);
      }
      if (sortBy === 'high_stop') {
        const diffStop = (sb?.stop_rate_pct ?? -1) - (sa?.stop_rate_pct ?? -1);
        if (diffStop !== 0) return diffStop;
        return (sb?.stop_count ?? 0) - (sa?.stop_count ?? 0);
      }
      return 0;
    });
    return [...saved, ...drafts];
  };

  if (loading) return <p className="text-sm text-muted-foreground">Loading...</p>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="bg-card rounded-xl p-5 shadow-soft space-y-3">
        <h2 className="text-lg font-semibold text-foreground">Grace days</h2>
        <p className="text-sm text-muted-foreground">Missed days forgiven each week before reminders pause.</p>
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

      {/* Response & Conversion Performance Overview */}
      <div className="bg-card rounded-xl p-5 shadow-soft space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
              <BarChart3 size={16} className="text-primary" />
              Message Performance
            </h2>
            <p className="text-xs text-muted-foreground">24-hour attribution after each tracked reminder send.</p>
          </div>
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortMode)}>
            <SelectTrigger className="w-44 h-8 text-xs">
              <SelectValue placeholder="Sort messages" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="default">Default order</SelectItem>
              <SelectItem value="best">Top converters first</SelectItem>
              <SelectItem value="most_sent">Most sent first</SelectItem>
              <SelectItem value="high_stop">Highest STOP rate</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-border/60 bg-muted/30 px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <Send size={12} />
              Tracked sends
            </div>
            <p className="mt-1 text-lg font-bold tabular-nums text-foreground">{summary.sent.toLocaleString()}</p>
          </div>

          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              <MousePointerClick size={12} />
              Action taps
            </div>
            <p className="mt-1 text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
              {formatPct(summary.actionTaps, summary.sent)}
            </p>
            <p className="text-[11px] tabular-nums text-muted-foreground">{summary.actionTaps.toLocaleString()} tapped Start/Unlock</p>
          </div>

          <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-sky-700 dark:text-sky-400">
              <MessageSquare size={12} />
              Positive replies
            </div>
            <p className="mt-1 text-lg font-bold tabular-nums text-sky-700 dark:text-sky-400">
              {formatPct(summary.replies, summary.sent)}
            </p>
            <p className="text-[11px] tabular-nums text-muted-foreground">{summary.replies.toLocaleString()} non-STOP replies</p>
          </div>

          <div className={`rounded-xl border px-3.5 py-3 ${summary.stops > 0 ? 'border-rose-500/20 bg-rose-500/5' : 'border-border/60 bg-muted/30'}`}>
            <div className={`flex items-center gap-1.5 text-[11px] font-medium ${summary.stops > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-muted-foreground'}`}>
              <AlertTriangle size={12} />
              Opt-outs (STOP)
            </div>
            <p className={`mt-1 text-lg font-bold tabular-nums ${summary.stops > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-foreground'}`}>
              {formatPct(summary.stops, summary.sent)}
            </p>
            <p className="text-[11px] tabular-nums text-muted-foreground">{summary.stops.toLocaleString()} stopped</p>
          </div>
        </div>
      </div>

      <details className="text-xs text-muted-foreground">
        <summary className="cursor-pointer">Words you can use: {'{first_name}'}, {'{streak_days}'} and more</summary>
        <p className="mt-2">
          {'{first_name} {streak_days} {best_streak} {days_away} {module} {percent} {sections_left} {last_module} {score} {part_of_day} {weekday}'}
          <br />
          Send only on certain days: {'{only_monday} {only_friday} {only_sunday} {only_weekend} {only_month_start} {only_month_end}'}
        </p>
      </details>

      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setImportOpen((o) => !o)}>
          <Upload size={14} className="mr-2" />
          Import many
        </Button>
        <Button size="sm" variant="outline" onClick={exportAll}>
          <Download size={14} className="mr-2" />
          Export all
        </Button>
        <span className="text-xs text-muted-foreground">
          {variants.filter((v) => v.enabled).length} in use, {variants.length} in total
        </span>
      </div>

      {importOpen && (
        <div className="bg-card rounded-xl p-4 shadow-soft space-y-3">
          <details className="text-xs text-muted-foreground">
            <summary className="cursor-pointer">File format</summary>
            <p className="mt-2">CSV with columns kind,text,enabled. Or plain text: a heading like ## learning, then messages separated by ---.</p>
          </details>
          <input
            type="file"
            accept=".csv,.txt,text/csv,text/plain"
            className="text-sm"
            onChange={async (e) => { const f = e.target.files?.[0]; if (f) setImportText(await f.text()); e.target.value = ''; }}
          />
          <Textarea rows={10} value={importText} onChange={(e) => setImportText(e.target.value)} placeholder={'## learning\nHi {first_name}, got 3 minutes?\n\n---\n\nSecond message…\n\n## streak\n…'} className="resize-y text-sm" />
          {importText.trim() && (
            <p className="text-xs text-muted-foreground">
              Found {parsed.items.length} message{parsed.items.length === 1 ? '' : 's'}.
              {parsed.problems.length > 0 && <span className="text-amber-700"> {parsed.problems.slice(0, 3).join(' ')}</span>}
            </p>
          )}
          {importNotes.length > 0 && (
            <ul className="text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2 space-y-1 list-disc pl-6">{importNotes.map((n) => <li key={n}>{n}</li>)}</ul>
          )}
          <div className="flex gap-2">
            <Button size="sm" onClick={runImport} disabled={importBusy || parsed.items.length === 0}>
              {importBusy ? 'Importing…' : `Import ${parsed.items.length || ''} message${parsed.items.length === 1 ? '' : 's'}`}
            </Button>
            <Button size="sm" variant="outline" onClick={() => { setImportOpen(false); setImportText(''); setImportNotes([]); }} disabled={importBusy}>Cancel</Button>
          </div>
        </div>
      )}

      {selected.size > 0 && (
        <div className="sticky top-2 z-10 flex flex-wrap items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-3 shadow-lg">
          <span className="text-sm font-medium mr-2">{selected.size} selected</span>
          <Button size="sm" variant="secondary" onClick={() => bulk('enable')}>Turn on</Button>
          <Button size="sm" variant="secondary" onClick={() => bulk('disable')}>Turn off</Button>
          <select className="h-9 rounded-md px-2 text-sm text-foreground bg-background" value={moveTo} onChange={(e) => setMoveTo(e.target.value as Kind | '')}>
            <option value="">Move to…</option>
            {sections.map((x) => <option key={x.kind} value={x.kind}>{x.title}</option>)}
          </select>
          <Button size="sm" variant="secondary" onClick={() => bulk('move')} disabled={!moveTo}>Move</Button>
          <Button size="sm" variant="destructive" onClick={() => bulk('delete')}>
            <Trash2 size={14} className="mr-2" />
            Delete
          </Button>
          <Button size="sm" variant="ghost" className="ml-auto text-primary-foreground" onClick={() => setSelected(new Set())}>Clear</Button>
        </div>
      )}

      {sections.map((sec) => {
        const rows = sortRows(variants.filter((v) => v.kind === sec.kind));
        const ids = rows.filter((v) => !v.id.startsWith('new-')).map((v) => v.id);
        const allSelected = ids.length > 0 && ids.every((id) => selected.has(id));
        return (
          <div key={sec.kind} className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-foreground">{sec.title}</h2>
                <p className="text-xs text-muted-foreground">{sec.help}</p>
              </div>
              {ids.length > 0 && (
                <label className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                  <input type="checkbox" checked={allSelected} onChange={(e) => toggleSection(sec.kind, e.target.checked)} />
                  Select all ({ids.length})
                </label>
              )}
            </div>

            {rows.map((v) => {
              const unknown = unknownPlaceholders(v.text);
              const notes = hints(sec.kind, v.text);
              const st = !v.id.startsWith('new-') ? stats[v.id] : undefined;
              const sentCount = st?.sent_count ?? 0;
              const actionPct = st?.action_rate_pct ?? 0;
              const replyPct = st?.reply_rate_pct ?? 0;
              const stopPct = st?.stop_rate_pct ?? 0;
              const isWinner = sentCount >= 10 && actionPct >= 15 && stopPct < 3;
              const isRisky = sentCount >= 5 && stopPct >= 5;
              const extraReplyPct = Math.max(0, replyPct - actionPct);

              return (
                <div key={v.id} className={`bg-card rounded-xl p-4 shadow-soft space-y-3 ${selected.has(v.id) ? 'ring-2 ring-primary' : ''}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {!v.id.startsWith('new-') ? (
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <input type="checkbox" checked={selected.has(v.id)} onChange={() => toggle(v.id)} />
                        Select
                      </label>
                    ) : (
                      <span className="text-xs font-medium text-primary">New draft</span>
                    )}

                    <div className="flex items-center gap-2">
                      {isWinner && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                          <Sparkles size={11} />
                          Top performer
                        </span>
                      )}
                      {isRisky && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 border border-rose-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-400">
                          <AlertTriangle size={11} />
                          High STOP rate
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Per-variant Analytics Bar */}
                  {!v.id.startsWith('new-') && (
                    sentCount > 0 ? (
                      <div className="rounded-xl border border-border/60 bg-muted/30 px-3 py-2.5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs">
                          <span className="inline-flex items-center gap-1.5 text-muted-foreground tabular-nums">
                            <Send size={12} />
                            <strong className="text-foreground font-semibold">{sentCount}</strong> sent
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 tabular-nums">
                            <MousePointerClick size={12} />
                            <strong>{st!.action_taps}</strong> tapped Start/Unlock ({actionPct}%)
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-sky-700 dark:text-sky-400 tabular-nums">
                            <MessageSquare size={12} />
                            <strong>{st!.positive_replies}</strong> replied ({replyPct}%)
                          </span>
                          <span className={`inline-flex items-center gap-1.5 tabular-nums ${(st?.stop_count ?? 0) > 0 ? 'text-rose-700 dark:text-rose-400 font-medium' : 'text-muted-foreground'}`}>
                            <AlertTriangle size={12} />
                            <strong>{st!.stop_count}</strong> stopped ({stopPct}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden flex">
                          <div
                            className="bg-emerald-500 transition-all"
                            style={{ width: `${Math.min(100, actionPct)}%` }}
                            title={`Action taps: ${actionPct}%`}
                          />
                          <div
                            className="bg-sky-400 transition-all"
                            style={{ width: `${Math.min(Math.max(0, 100 - actionPct), extraReplyPct)}%` }}
                            title={`Other replies: ${extraReplyPct.toFixed(1)}%`}
                          />
                          <div
                            className="bg-rose-500 transition-all"
                            style={{ width: `${Math.min(Math.max(0, 100 - replyPct), stopPct)}%` }}
                            title={`STOPs: ${stopPct}%`}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="text-[11px] text-muted-foreground/80 flex items-center gap-1.5">
                        <Send size={11} />
                        <span>No tracked sends yet</span>
                      </div>
                    )
                  )}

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
                      <p className="text-xs text-muted-foreground mb-1">Preview</p>
                      <div className="text-sm text-foreground whitespace-pre-wrap break-words bg-muted rounded-2xl rounded-tl-md px-4 py-3 max-w-[34rem]">
                        {fillSample(stripForButtons(v.text))}
                      </div>
                      <div className="mt-1 flex max-w-[34rem] flex-col gap-1">
                        {buttonLabels(sec.kind).map((b) => (
                          <div key={b} className="rounded-xl bg-muted/60 px-4 py-2 text-center text-sm font-medium text-primary">{b}</div>
                        ))}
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
                <p className="text-xs text-muted-foreground">Separate messages with a line of ---.</p>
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
