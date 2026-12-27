import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

export default function AdminReports() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const load = (resolve?: string) => (supabase as any).rpc('admin_twin_reports', resolve ? { p_resolve: resolve } : {})
    .then(({ data, error }: any) => { setError(error ? 'Could not load reports.' : ''); setRows(data || []); });
  useEffect(() => { load(); }, []);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Twin reports</h1>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {rows && !rows.length && !error && <p className="text-muted-foreground">No reports.</p>}
      {rows?.map((r) => (
        <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border/80 bg-card p-4 text-sm">
          <div>
            <p className="font-semibold">{r.reported || 'Deleted account'} <span className="font-normal text-muted-foreground">{r.reported_email}</span></p>
            <p className="text-muted-foreground">Reported by {r.reporter || 'a learner'} · {new Date(r.created_at).toLocaleDateString()}</p>
          </div>
          {r.resolved_at ? <span className="rounded-full bg-muted px-3 py-1 text-xs">Reviewed</span>
            : <Button size="sm" onClick={() => load(r.id)}>Mark reviewed</Button>}
        </div>
      ))}
    </div>
  );
}
