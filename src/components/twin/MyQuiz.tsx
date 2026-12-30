import { useEffect, useState } from 'react';
import { MyVibe } from './MyVibe';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

export function MyQuiz({ profileId }: { profileId: string }) {
  const { user } = useAuth();
  const own = user?.id === profileId;
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    if (own) (supabase as any).from('twin_profiles').select('code').eq('user_id', profileId).maybeSingle().then(({ data }: any) => setCode(data?.code ?? null));
  }, [own, profileId]);
  return own ? <div className="mx-auto max-w-md px-4 pb-8"><MyVibe userId={profileId} code={code} /></div> : null;
}
