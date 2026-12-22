import { useEffect, useMemo, useState } from 'react';
import { ClipboardPaste, Download, Plus, Save, Trash2, Upload } from 'lucide-react';
import { csvToObjects, downloadText, toCsv } from '@/lib/csv';
import { buttonLabels, stripForButtons } from '@/lib/whatsappButtons';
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

const sections: { kind: Kind; title: string; help: string }[] = [
  { kind: 'learning', title: 'Daily reminder', help: 'At their usual study time.' },
  { kind: 'comeback', title: 'Gone a few days', help: 'Away 3 to 6 days.' },
  { kind: 'lapsed', title: 'Gone a week or more', help: 'Away 7 days or more.' },
  { kind: 'streak', title: 'Streak', help: 'On a streak, not studied yet today.' },
  { kind: 'subscribe', title: 'Unlock FinLit', help: 'Has an account, not paid.' },
  { kind: 'keepalive', title: 'Well done', help: 'Already studied today.' },
];

const KNOWN = new Set(['first_name', 'streak_days', 'link', 'weekday', 'only_monday', 'only_friday', 'only_sunday', 'only_weekend', 'only_month_end', 'only_month_start', 'module', 'percent', 'sections_left', 'last_module', 'score', 'days_away', 'best_streak', 'part_of_day']);
const unknownPlaceholders = (t: string) => Array.from(new Set(Array.from(t.matchAll(/\{(\w+)\}/g)).map((m) => m[1]).filter((k) => !KNOWN.has(k))));

const SAMPLE: Record<string, string> = {
  weekday: 'Friday',
  first_name: 'Chanda', streak_days: '5', link: 'finlit-zm.org', module: 'Mobile Money in Practice', percent: '60',
  sections_left: '2 sections', last_module: 'Saving Basics', score: '85', days_away: '4', best_streak: '9', part_of_day: 'evening',
};
const fillSample = (t: string) => t.replace(/\{(\w+)\}/g, (_m, k: string) => (k.startsWith('only_') ? '' : SAMPLE[k] ?? ''));

/** Soft warning only: a message can be saved anyway. */
function hints(_kind: Kind, text: string) {
  return stripForButtons(text).length > 400 ? ['Long message. Shorter ones get more taps.'] : [];
}

const KIND_NAMES: Record<string, Kind> = {
  learning: 'learning', daily: 'learning', comeback: 'comeback', lapsed: 'lapsed', streak: 'streak',
  subscribe: 'subscribe', unlock: 'subscribe', keepalive: 'keepalive', 'well done': 'keepalive', welldone: 'keepalive',
};

/** Two ways to import: a CSV with the columns kind,text,enabled, or plain text with "## learning" headings and --- between messages. */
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
    downloadText('finlit-whatsapp-messages.csv', toCsv(['kind', 'text', 'enabled'], variants.filter((v) => !v.id.startsWith('new-')).map((v) => [v.kind, v.text, v.enabled ? '1' : '0'])));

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
        const rows = variants.filter((v) => v.kind === sec.kind);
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
              return (
                <div key={v.id} className={`bg-card rounded-xl p-4 shadow-soft space-y-3 ${selected.has(v.id) ? 'ring-2 ring-primary' : ''}`}>
                  {!v.id.startsWith('new-') && (
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                      <input type="checkbox" checked={selected.has(v.id)} onChange={() => toggle(v.id)} />
                      Select
                    </label>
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
