import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { 
  Plus, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  Sparkles, 
  Upload, 
  Download, 
  CheckSquare, 
  Square,
  X
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { csvToObjects, toCsv, downloadText } from '@/lib/csv';

interface Greeting {
  id: string;
  headline_prefix: string;
  subtitle: string;
  time_of_day: 'morning' | 'afternoon' | 'evening' | 'any';
  gender: 'female' | 'male' | 'all';
  tone: 'friendly' | 'professional' | 'both';
  is_active: boolean;
}

type ParsedGreeting = Omit<Greeting, 'id'>;

function parseGreetingsImport(raw: string): { items: ParsedGreeting[]; problems: string[] } {
  const items: ParsedGreeting[] = [];
  const problems: string[] = [];
  const text = raw.replace(/\r\n/g, '\n').trim();
  if (!text) return { items, problems };

  const firstLine = text.split('\n')[0].toLowerCase();
  
  // CSV Format
  if (firstLine.includes(',') && (firstLine.includes('headline') || firstLine.includes('prefix') || firstLine.includes('subtitle'))) {
    const rows = csvToObjects(text);
    rows.forEach((r, i) => {
      const headline = (r.headline_prefix || r.headline || r.prefix || '').trim();
      const subtitle = (r.subtitle || r.message || r.text || '').trim();
      if (!headline || !subtitle) {
        problems.push(`Row ${i + 1}: Missing headline or subtitle.`);
        return;
      }

      const time = (r.time_of_day || r.time || 'any').toLowerCase().trim();
      const gender = (r.gender || 'all').toLowerCase().trim();
      const tone = (r.tone || 'both').toLowerCase().trim();
      const isActive = !/^(0|false|no|off|inactive)$/i.test((r.is_active || r.active || '1').trim());

      items.push({
        headline_prefix: headline,
        subtitle,
        time_of_day: ['morning', 'afternoon', 'evening', 'any'].includes(time) ? (time as any) : 'any',
        gender: ['female', 'male', 'all'].includes(gender) ? (gender as any) : 'all',
        tone: ['friendly', 'professional', 'both'].includes(tone) ? (tone as any) : 'both',
        is_active: isActive,
      });
    });
  } else {
    // Plain text format separated by ---
    const blocks = text.split(/\n\s*-{3,}\s*\n/).map((b) => b.trim()).filter(Boolean);
    blocks.forEach((block, idx) => {
      const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) {
        problems.push(`Block ${idx + 1}: Needs a headline prefix on line 1 and subtitle on line 2.`);
        return;
      }
      const headline = lines[0];
      const subtitle = lines.slice(1).join(' ');
      items.push({
        headline_prefix: headline,
        subtitle,
        time_of_day: 'any',
        gender: 'all',
        tone: 'both',
        is_active: true,
      });
    });
  }

  return { items, problems };
}

export default function AdminGreetings() {
  const [greetings, setGreetings] = useState<Greeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [filterTone, setFilterTone] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Import State
  const [importText, setImportText] = useState('');
  const [importBusy, setImportBusy] = useState(false);
  const parsed = useMemo(() => parseGreetingsImport(importText), [importText]);

  const { toast } = useToast();

  const [form, setForm] = useState({
    headline_prefix: '',
    subtitle: '',
    time_of_day: 'any',
    gender: 'all',
    tone: 'friendly',
  });

  const loadGreetings = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('learner_greetings' as any)
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setGreetings(data as Greeting[]);
    setLoading(false);
  };

  useEffect(() => {
    loadGreetings();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.headline_prefix.trim() || !form.subtitle.trim()) return;

    const { error } = await supabase.from('learner_greetings' as any).insert([form]);
    if (error) {
      toast({ title: 'Error adding greeting', description: error.message, variant: 'destructive' });
      return;
    }

    toast({ title: 'Greeting added!' });
    setForm({ headline_prefix: '', subtitle: '', time_of_day: 'any', gender: 'all', tone: 'friendly' });
    setShowForm(false);
    loadGreetings();
  };

  const toggleActive = async (id: string, current: boolean) => {
    await supabase.from('learner_greetings' as any).update({ is_active: !current }).eq('id', id);
    setGreetings((prev) => prev.map((g) => (g.id === id ? { ...g, is_active: !current } : g)));
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this greeting?')) return;
    await supabase.from('learner_greetings' as any).delete().eq('id', id);
    setGreetings((prev) => prev.filter((g) => g.id !== id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    toast({ title: 'Greeting removed' });
  };

  // Run Bulk Import
  const handleRunImport = async () => {
    if (!parsed.items.length) return;
    setImportBusy(true);

    try {
      let inserted = 0;
      for (let i = 0; i < parsed.items.length; i += 50) {
        const chunk = parsed.items.slice(i, i + 50);
        const { error } = await supabase.from('learner_greetings' as any).insert(chunk);
        if (error) throw error;
        inserted += chunk.length;
      }

      toast({
        title: 'Import Successful',
        description: `Successfully imported ${inserted} greeting${inserted === 1 ? '' : 's'}.`,
      });
      setImportText('');
      setShowImport(false);
      await loadGreetings();
    } catch (err: any) {
      toast({
        title: 'Import Failed',
        description: err.message || 'Could not insert greetings.',
        variant: 'destructive',
      });
    } finally {
      setImportBusy(false);
    }
  };

  // Export to CSV
  const handleExport = () => {
    const headers = ['headline_prefix', 'subtitle', 'time_of_day', 'gender', 'tone', 'is_active'];
    const rows = greetings.map((g) => [
      g.headline_prefix,
      g.subtitle,
      g.time_of_day,
      g.gender,
      g.tone,
      g.is_active ? '1' : '0',
    ]);
    downloadText('finlit-greetings.csv', toCsv(headers, rows));
  };

  // Bulk Selection Handlers
  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((g) => g.id)));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    if (!confirm(`Delete ${ids.length} greeting${ids.length === 1 ? '' : 's'}? This cannot be undone.`)) return;

    const { error } = await supabase.from('learner_greetings' as any).delete().in('id', ids);
    if (error) {
      toast({ title: 'Failed to delete', description: error.message, variant: 'destructive' });
      return;
    }

    toast({ title: `Deleted ${ids.length} greetings` });
    setGreetings((prev) => prev.filter((g) => !selectedIds.has(g.id)));
    setSelectedIds(new Set());
  };

  const handleBulkToggleActive = async (setActive: boolean) => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;

    const { error } = await supabase
      .from('learner_greetings' as any)
      .update({ is_active: setActive })
      .in('id', ids);

    if (error) {
      toast({ title: 'Failed to update', description: error.message, variant: 'destructive' });
      return;
    }

    toast({ title: `Updated ${ids.length} greetings to ${setActive ? 'Active' : 'Inactive'}` });
    setGreetings((prev) =>
      prev.map((g) => (selectedIds.has(g.id) ? { ...g, is_active: setActive } : g))
    );
  };

  const filtered = greetings.filter((g) => {
    if (filterTone === 'all') return true;
    return g.tone === filterTone || g.tone === 'both';
  });

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" />
            <span>Learner Greetings</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage the headline and subtitle greetings shown at the top of the FinLit Path.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowImport(!showImport)}
            className="rounded-full gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{showImport ? 'Close Import' : 'Import Many'}</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            className="rounded-full gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </Button>
          <Button
            size="sm"
            onClick={() => setShowForm(!showForm)}
            className="rounded-full gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showForm ? 'Cancel' : 'Add One'}</span>
          </Button>
        </div>
      </div>

      {/* Bulk Import Drawer */}
      {showImport && (
        <div className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-sm animate-in fade-in-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Upload className="w-5 h-5 text-primary" />
              <h3 className="font-semibold text-base">Bulk Import Greetings</h3>
            </div>
            <button
              onClick={() => setShowImport(false)}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">
            Paste a CSV with headers <code className="bg-muted px-1 py-0.5 rounded text-[11px]">headline_prefix,subtitle,time_of_day,gender,tone</code> or paste plain text where line 1 is the headline and line 2 is the subtitle, separated by <code className="bg-muted px-1 py-0.5 rounded text-[11px]">---</code>.
          </p>

          <input
            type="file"
            accept=".csv,.txt,text/csv,text/plain"
            className="text-xs file:mr-2 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:bg-primary file:text-primary-foreground hover:file:opacity-90"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) setImportText(await file.text());
              e.target.value = '';
            }}
          />

          <Textarea
            rows={8}
            placeholder={`headline_prefix,subtitle,time_of_day,gender,tone\n"Good morning, Ba Ponono","Ready to make moves today? Let's check your path.",morning,all,friendly\n"Mwaiseni mukwai","A quick 5-minute session keeps your financial instincts sharp.",any,all,both`}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            className="font-mono text-xs"
          />

          {importText.trim() && (
            <div className="text-xs flex items-center justify-between">
              <span className="text-muted-foreground">
                Found <strong>{parsed.items.length}</strong> greeting{parsed.items.length === 1 ? '' : 's'} to import.
              </span>
              {parsed.problems.length > 0 && (
                <span className="text-amber-600 font-medium">
                  {parsed.problems.length} notice{parsed.problems.length === 1 ? '' : 's'} (check formatting)
                </span>
              )}
            </div>
          )}

          <div className="flex gap-2 justify-end pt-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setShowImport(false);
                setImportText('');
              }}
              disabled={importBusy}
              className="rounded-full"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleRunImport}
              disabled={importBusy || parsed.items.length === 0}
              className="rounded-full"
            >
              {importBusy ? 'Importing...' : `Import ${parsed.items.length || ''} Greetings`}
            </Button>
          </div>
        </div>
      )}

      {/* Single Add Form */}
      {showForm && (
        <form onSubmit={handleCreate} className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-sm animate-in fade-in-50">
          <h3 className="font-semibold text-base">New Greeting</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">Headline Prefix</label>
              <Input
                placeholder="e.g. Good morning, Ba Ponono"
                value={form.headline_prefix}
                onChange={(e) => setForm({ ...form, headline_prefix: e.target.value })}
                required
              />
              <span className="text-[11px] text-muted-foreground">Learner name is appended automatically.</span>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">Time of Day</label>
              <select
                className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.time_of_day}
                onChange={(e) => setForm({ ...form, time_of_day: e.target.value })}
              >
                <option value="any">Any time of day</option>
                <option value="morning">Morning (before 12:00)</option>
                <option value="afternoon">Afternoon (12:00 - 17:00)</option>
                <option value="evening">Evening (after 17:00)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">Gender Target</label>
              <select
                className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
              >
                <option value="all">All / Neutral</option>
                <option value="female">Female only</option>
                <option value="male">Male only</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">Tone</label>
              <select
                className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.tone}
                onChange={(e) => setForm({ ...form, tone: e.target.value })}
              >
                <option value="friendly">Friendly</option>
                <option value="professional">Professional</option>
                <option value="both">Both</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">Subtitle</label>
            <Textarea
              placeholder="e.g. Ready to make moves today? Pick up right where you left off."
              rows={2}
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="submit" className="rounded-full">Save Greeting</Button>
          </div>
        </form>
      )}

      {/* Filter Tabs & Select All */}
      <div className="flex items-center justify-between border-b border-border pb-2">
        <div className="flex gap-2">
          {['all', 'friendly', 'professional'].map((t) => (
            <button
              key={t}
              onClick={() => setFilterTone(t)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-full capitalize transition-colors ${
                filterTone === t ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {filtered.length > 0 && (
          <button
            onClick={toggleSelectAll}
            className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5 font-medium"
          >
            {selectedIds.size === filtered.length ? (
              <CheckSquare className="w-4 h-4 text-primary" />
            ) : (
              <Square className="w-4 h-4" />
            )}
            <span>Select All ({filtered.length})</span>
          </button>
        )}
      </div>

      {/* Floating Sticky Bulk Actions Bar */}
      {selectedIds.size > 0 && (
        <div className="sticky top-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-primary text-primary-foreground px-4 py-3 shadow-xl animate-in slide-in-from-top-2">
          <span className="text-xs sm:text-sm font-semibold">
            {selectedIds.size} greeting{selectedIds.size === 1 ? '' : 's'} selected
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => handleBulkToggleActive(true)}
              className="rounded-full text-xs h-8"
            >
              Make Active
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => handleBulkToggleActive(false)}
              className="rounded-full text-xs h-8"
            >
              Make Inactive
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={handleBulkDelete}
              className="rounded-full text-xs h-8 gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Selected</span>
            </Button>
          </div>
        </div>
      )}

      {/* Greetings List */}
      {loading ? (
        <div className="py-12 text-center text-sm text-muted-foreground">Loading greetings...</div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center text-sm text-muted-foreground">No greetings found.</div>
      ) : (
        <div className="grid gap-3">
          {filtered.map((g) => {
            const isSelected = selectedIds.has(g.id);
            return (
              <div
                key={g.id}
                className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-4 ${
                  isSelected
                    ? 'bg-primary/5 border-primary shadow-sm'
                    : g.is_active
                    ? 'bg-card border-border'
                    : 'bg-muted/30 border-dashed border-border/60 opacity-60'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggleSelectOne(g.id)}
                    className="mt-0.5 text-muted-foreground hover:text-foreground transition-colors shrink-0"
                  >
                    {isSelected ? (
                      <CheckSquare className="w-4 h-4 text-primary" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-bold text-foreground text-sm">
                        {g.headline_prefix}, <span className="text-primary">[Learner]</span>!
                      </h4>
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                        {g.time_of_day} · {g.gender} · {g.tone}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">{g.subtitle}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => toggleActive(g.id, g.is_active)}
                    className="rounded-full h-8 px-2 text-xs"
                  >
                    {g.is_active ? (
                      <span className="flex items-center gap-1 text-emerald-600">
                        <CheckCircle2 className="w-4 h-4" /> Active
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <XCircle className="w-4 h-4" /> Inactive
                      </span>
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDelete(g.id)}
                    className="rounded-full h-8 w-8 p-0 text-destructive hover:text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
