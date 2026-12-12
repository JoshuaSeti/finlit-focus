import { useEffect, useRef, useState } from 'react';
import { FileText, Loader2, RefreshCw, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

// fin_sources isn't in the generated Supabase types yet, so this page talks to it untyped.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = supabase as any;

interface FinSource {
  id: string;
  title: string;
  description: string | null;
  storage_path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number | null;
  enabled: boolean;
  sync_status: 'pending' | 'synced' | 'failed' | 'disabled';
  sync_error: string | null;
  synced_at: string | null;
  created_at: string;
}

const MAX_BYTES = 20 * 1024 * 1024;
const TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain',
  md: 'text/markdown',
};
const mimeFor = (file: File) => TYPES[file.name.split('.').pop()?.toLowerCase() ?? ''] ?? null;
const fmtSize = (n: number | null) => (n == null ? '' : n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

const STATUS: Record<FinSource['sync_status'], { label: string; cls: string }> = {
  pending: { label: 'Syncing…', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-400' },
  synced: { label: 'Fin can read this', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400' },
  failed: { label: 'Sync failed', cls: 'bg-destructive/15 text-destructive' },
  disabled: { label: 'Switched off', cls: 'bg-muted text-muted-foreground' },
};

const AdminFinSources = () => {
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<FinSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [working, setWorking] = useState<string | null>(null);

  const load = async () => {
    const { data, error } = await sb.from('fin_sources').select('*').order('created_at', { ascending: false });
    if (error) toast({ title: 'Could not load sources', description: error.message, variant: 'destructive' });
    setItems((data as FinSource[]) ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  // Ask the server to bring Fin's copy of one document up to date (add, replace, switch off, or remove).
  const syncOne = async (id: string, quiet = false) => {
    const { data, error } = await supabase.functions.invoke('sync-fin-sources', { body: { id } });
    await load();
    const failed = error || data?.ok === false;
    if (failed) {
      toast({ title: 'Fin could not read this document', description: data?.results?.[0]?.error ?? data?.error ?? error?.message ?? 'Please try Re-sync.', variant: 'destructive' });
    } else if (!quiet) {
      toast({ title: 'Fin is up to date' });
    }
    return !failed;
  };

  const resetForm = () => { setAdding(false); setTitle(''); setDescription(''); setFile(null); if (fileRef.current) fileRef.current.value = ''; };

  const add = async () => {
    if (!file || !title.trim()) return;
    const mime = mimeFor(file);
    if (!mime) { toast({ title: 'Unsupported file', description: 'Use a PDF, Word (.docx), .txt or .md file.', variant: 'destructive' }); return; }
    if (file.size > MAX_BYTES) { toast({ title: 'File too large', description: 'Please keep files under 20 MB (split large documents into parts).', variant: 'destructive' }); return; }

    setBusy(true);
    try {
      const id = crypto.randomUUID();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '_');
      const path = `${id}/${safeName}`;
      const up = await supabase.storage.from('fin-sources').upload(path, file, { contentType: mime, upsert: false });
      if (up.error) throw up.error;

      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await sb.from('fin_sources').insert({
        id, title: title.trim(), description: description.trim() || null,
        storage_path: path, file_name: file.name, mime_type: mime, size_bytes: file.size, created_by: user?.id ?? null,
      });
      if (error) { await supabase.storage.from('fin-sources').remove([path]); throw error; }

      resetForm();
      await load();
      toast({ title: 'Uploaded', description: 'Fin is reading it now…' });
      await syncOne(id);
    } catch (e: unknown) {
      toast({ title: 'Upload failed', description: e instanceof Error ? e.message : 'Please try again.', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (s: FinSource, enabled: boolean) => {
    setWorking(s.id);
    await sb.from('fin_sources').update({ enabled, sync_status: 'pending' }).eq('id', s.id);
    await load();
    await syncOne(s.id, true);
    setWorking(null);
  };

  const resync = async (s: FinSource) => {
    setWorking(s.id);
    await sb.from('fin_sources').update({ sync_status: 'pending' }).eq('id', s.id);
    await load();
    await syncOne(s.id);
    setWorking(null);
  };

  const remove = async (s: FinSource) => {
    if (!window.confirm(`Delete "${s.title}"? Fin will stop using it.`)) return;
    setWorking(s.id);
    await sb.from('fin_sources').delete().eq('id', s.id);
    await supabase.storage.from('fin-sources').remove([s.storage_path]);
    // The row is gone, so the sync function sees "deleted" and removes Fin's copy.
    await supabase.functions.invoke('sync-fin-sources', { body: { id: s.id } });
    await load();
    setWorking(null);
    toast({ title: 'Document removed' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Fin Sources</h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Reference documents (tax codes, regulations, policy papers…) that Fin can read and cite for every learner, alongside the lessons.
            Upload PDF, Word (.docx), .txt or .md files up to 20 MB.
          </p>
        </div>
        <Button onClick={() => setAdding(true)}><Upload className="w-4 h-4 mr-2" />Add document</Button>
      </div>

      <div className="rounded-xl border border-border bg-card divide-y divide-border">
        {loading && <div className="p-8 text-center text-sm text-muted-foreground">Loading…</div>}
        {!loading && items.length === 0 && (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No reference documents yet. Add one and Fin will start citing it in its answers.
          </div>
        )}
        {items.map((s) => {
          const st = STATUS[s.sync_status] ?? STATUS.pending;
          const isWorking = working === s.id;
          return (
            <div key={s.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0"><FileText className="w-5 h-5" /></div>
                <div className="space-y-1 min-w-0">
                  <div className="font-semibold text-foreground flex flex-wrap items-center gap-2">
                    {s.title}
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${st.cls}`}>{st.label}</span>
                  </div>
                  <div className="text-xs text-muted-foreground truncate">{s.file_name} · {fmtSize(s.size_bytes)}</div>
                  {s.description && <div className="text-xs text-muted-foreground">{s.description}</div>}
                  {s.sync_status === 'failed' && s.sync_error && <div className="text-xs text-destructive">{s.sync_error}</div>}
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Switch checked={s.enabled} disabled={isWorking} onCheckedChange={(v) => toggle(s, v)} />
                  Fin can use it
                </label>
                <Button variant="outline" size="sm" disabled={isWorking} onClick={() => resync(s)}>
                  {isWorking ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                  <span className="ml-1.5">Re-sync</span>
                </Button>
                <Button variant="ghost" size="icon" disabled={isWorking} onClick={() => remove(s)} aria-label={`Delete ${s.title}`}>
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={adding} onOpenChange={(o) => { if (!o && !busy) resetForm(); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add a reference document</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="fs-title">Title (shown to learners when Fin cites it)</Label>
              <Input id="fs-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Income Tax Act (Zambia)" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fs-desc">Note for admins (optional)</Label>
              <Input id="fs-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. 2024 edition, Chapter 323" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fs-file">File</Label>
              <Input id="fs-file" ref={fileRef} type="file" accept=".pdf,.docx,.txt,.md" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              <p className="text-xs text-muted-foreground">PDF, Word (.docx), .txt or .md · up to 20 MB. Scanned images without selectable text may not be readable.</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" disabled={busy} onClick={resetForm}>Cancel</Button>
            <Button disabled={busy || !file || !title.trim()} onClick={add}>
              {busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Upload &amp; teach Fin
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminFinSources;
