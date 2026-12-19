import { supabase } from '@/integrations/supabase/client';

export type Streak = { current: number; longest: number };
const listeners = new Set<(s: Streak) => void>();
export const onStreak = (f: (s: Streak) => void) => {
  listeners.add(f);
  return () => { listeners.delete(f); };
};

export function getCachedStreak(): Streak | null {
  try {
    const raw = localStorage.getItem('finlit-streak-cache');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Marks today (Lusaka time) as active and remembers the learner's usual study hour. */
export async function touchStreak(): Promise<Streak | null> {
  const { data: u } = await supabase.auth.getSession();
  if (!u.session) return null;
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Africa/Lusaka' }).format(new Date())
  );

  const { data, error } = await supabase.rpc('streak_touch' as any, { p_hour: hour });
  if (error || !data) return getCachedStreak();
  const s = data as Streak;
  try {
    localStorage.setItem('finlit-study-hour', String(hour));
    localStorage.setItem('finlit-streak-cache', JSON.stringify(s));
  } catch {}
  listeners.forEach((f) => f(s));
  return s;
}
