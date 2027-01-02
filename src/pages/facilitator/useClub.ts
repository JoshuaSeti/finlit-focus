import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

// These tables are newer than the generated types.
export const db = supabase as any;

export function useClub() {
  const { user } = useAuth();
  const [club, setClub] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    if (user) db.from('club_leaders').select('club').eq('user_id', user.id).maybeSingle()
      .then(({ data }: any) => setClub(data?.club ?? null));
  }, [user]);
  return club;
}
