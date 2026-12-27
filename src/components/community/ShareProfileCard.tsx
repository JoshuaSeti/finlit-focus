import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useLearnerAvatarUrl } from '@/lib/avatar';
import { drawProfileCard } from '@/lib/share-cards';

export function ShareProfileCard({ profileId }: { profileId: string }) {
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const url = `${window.location.origin}/u/${profileId}`;
  // Photos are private, so they load through the learner-avatar function.
  const photo = useLearnerAvatarUrl(profileId, `avatar:${profileId}`);

  // Two taps: phones only open the share sheet straight from a tap, and drawing takes a moment.
  const make = async () => {
    setBusy(true);
    try {
      const { data: c } = await (supabase as any).rpc('learner_card', { p_profile: profileId });
      const png = await drawProfileCard({ name: c.name, town: c.town, bio: c.bio, photo: photo || undefined,
        streak: c.streak, lessons: c.lessons, mood: c.calm ? String(c.calm) : 'Good', url });
      setFile(new File([await (await fetch(png)).blob()], 'finlit-card.png', { type: 'image/png' }));
    } catch (e) { console.error(e); }
    setBusy(false);
  };

  const share = async () => {
    if (!file) return;
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text: `Add me on FinLit: ${url}` }).catch(() => {});
    } else {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
      a.click();
    }
  };

  return <Button size="sm" className="rounded-full" disabled={busy} onClick={file ? share : make}>
    {busy ? 'Making your card…' : file ? 'Share card' : 'Create my card'}
  </Button>;
}
