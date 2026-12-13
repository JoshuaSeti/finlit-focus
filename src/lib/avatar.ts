import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function resolveAvatarProfileId(url?: string | null, profileId?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith('avatar:')) {
    const id = url.slice('avatar:'.length).trim();
    return UUID_RE.test(id) ? id : null;
  }
  if (profileId && UUID_RE.test(profileId)) return profileId;
  return null;
}

export function useLearnerAvatarUrl(profileId?: string | null, url?: string | null): string | null {
  const targetId = resolveAvatarProfileId(url, profileId);
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!targetId) {
      setSrc(null);
      return;
    }
    let active = true;
    let objectUrl: string | null = null;

    async function loadAvatar() {
      try {
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
        const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData?.session?.access_token;

        const res = await fetch(`${supabaseUrl}/functions/v1/learner-avatar`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseKey,
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ profileId: targetId }),
        });

        if (!active || !res.ok) {
          if (active) setSrc(null);
          return;
        }

        const blob = await res.blob();
        if (!active || !blob || blob.size === 0 || !blob.type.startsWith('image/')) {
          if (active) setSrc(null);
          return;
        }

        objectUrl = URL.createObjectURL(blob);
        if (active) setSrc(objectUrl);
      } catch {
        if (active) setSrc(null);
      }
    }

    loadAvatar();

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [targetId, url]);

  return src;
}
