import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';

const db = supabase as any;

export default function AdminSubmissions() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const load = () => db.from('blog_submissions').select('*').eq('status', 'pending').order('created_at').then(({ data, error }: any) => { setError(error ? 'Could not load articles.' : ''); setRows(data || []); });
  useEffect(() => { load(); }, []);
  const review = async (id: string, publish: boolean) => {
    const { error } = await db.rpc('review_blog', { p_id: id, p_publish: publish, p_note: notes[id] || null });
    if (error) setError('That did not save.'); else load();
  };
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Articles to review</h1>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {rows && !rows.length && <p className="text-muted-foreground">Nothing waiting.</p>}
      {rows?.map((r) => (
        <div key={r.id} className="space-y-3 rounded-3xl border border-border bg-card p-5">
          <p className="font-semibold">{r.title} <span className="font-normal text-muted-foreground">by {r.author}</span></p>
          <p className="max-h-72 overflow-y-auto whitespace-pre-wrap text-sm">{r.body}</p>
          <Input placeholder="Note to the writer (if sending back)" value={notes[r.id] || ''} onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })} />
          <div className="flex gap-2">
            <Button size="sm" onClick={() => review(r.id, true)}>Publish</Button>
            <Button size="sm" variant="outline" onClick={() => review(r.id, false)}>Send back</Button>
          </div>
        </div>
      ))}
    </div>
  );
}
