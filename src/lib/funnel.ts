import { supabase } from '@/integrations/supabase/client';

/** Records one campaign step per browser. Never blocks or breaks the page. */
export function track(step: 'opened' | 'finished' | 'account') {
  try {
    let id = localStorage.getItem('finlit-visitor');
    if (!id) localStorage.setItem('finlit-visitor', (id = crypto.randomUUID()));
    (supabase as any).rpc('track_step', { p_visitor: id, p_step: step }).then(() => {});
  } catch { /* storage blocked: skip */ }
}
