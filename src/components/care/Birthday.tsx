import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

const db = supabase as any;

function message(dob: string) {
  const [, m, d] = dob.split('-').map(Number);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(today.getFullYear(), m - 1, d);
  if (next < today) next = new Date(today.getFullYear() + 1, m - 1, d);
  const days = Math.round((next.getTime() - today.getTime()) / 86400000);
  if (days === 0) return '🎉 Happy birthday! We’re so glad you’re here.';
  if (days <= 30) return `🎈 ${days} ${days === 1 ? 'day' : 'days'} to your birthday. We’re counting with you.`;
  if (today.getMonth() === m - 1) return '🌟 It’s your birth month. Enjoy every bit of it.';
  return null;
}

export function Birthday() {
  const { user } = useAuth();
  const [dob, setDob] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    setDob(undefined);
    if (!user) return;
    db.rpc('refresh_my_age').then(() => {});
    db.from('birthdays').select('dob').eq('user_id', user.id).maybeSingle()
      .then(({ data, error }: any) => { if (!error) setDob(data?.dob ?? null); });
  }, [user?.id]);

  const text = user && dob ? message(dob) : null;
  return text ? <p className="container mx-auto my-3 rounded-3xl bg-primary/10 p-4 text-sm font-medium">{text}</p> : null;
}
