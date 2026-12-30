import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

const db = supabase as any;
const handle = (v: string) => encodeURIComponent(v.replace(/^@/, '').trim());
const CHANNELS: [string, string, string, (v: string) => string | null][] = [
  ['whatsapp', 'WhatsApp', '097 1234567', (v) => { const n = v.replace(/\D/g, '').replace(/^0/, '260'); return n.length >= 10 ? `https://wa.me/${n}` : null; }],
  ['instagram', 'Instagram', 'username', (v) => `https://instagram.com/${handle(v)}`],
  ['tiktok', 'TikTok', 'username', (v) => `https://tiktok.com/@${handle(v)}`],
  ['linkedin', 'LinkedIn', 'username from your profile link', (v) => `https://linkedin.com/in/${handle(v)}`],
  ['facebook', 'Facebook', 'username', (v) => `https://facebook.com/${handle(v)}`],
  ['x', 'X', 'username', (v) => `https://x.com/${handle(v)}`],
  ['website', 'Website or business', 'https://', (v) => (/^https:\/\/\S+\.\S+$/.test(v.trim()) ? v.trim() : null)],
];

export function ConnectChannels({ profileId }: { profileId: string }) {
  const { user } = useAuth();
  const own = user?.id === profileId;
  const [values, setValues] = useState<Record<string, string>>({});
  const [adult, setAdult] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!user) return;
    if (own) {
      db.from('profiles').select('age').eq('user_id', user.id).maybeSingle().then(({ data }: any) => setAdult(data?.age >= 18));
      db.from('profile_channels').select('channels').eq('user_id', user.id).maybeSingle().then(({ data }: any) => setValues(data?.channels || {}));
    } else db.rpc('get_channels', { p_id: profileId }).then(({ data }: any) => setValues(data || {}));
  }, [user?.id, profileId, own]);

  const links = CHANNELS.flatMap(([key, label, , url]) => {
    const href = values[key] ? url(values[key]) : null;
    return href ? [{ key, label, href }] : [];
  });
  if (!user || (own ? !adult : !links.length)) return null;

  const save = async () => {
    const bad = CHANNELS.find(([key, , , url]) => values[key]?.trim() && !url(values[key]));
    if (bad) return setNote(`Check your ${bad[1]} entry.`);
    const { error } = await db.from('profile_channels').upsert({ user_id: user.id, channels: values });
    setNote(error ? 'That didn’t save. Please try again.' : 'Saved.');
  };

  return (
    <section className="mx-auto w-full max-w-md space-y-3 px-4 py-6 text-center">
      <h2 className="text-xl font-semibold text-foreground">Want to connect or speak?</h2>
      {!own ? (
        <div className="flex flex-wrap justify-center gap-2">
          {links.map((l) => <Button key={l.key} asChild variant="outline" className="rounded-full"><a href={l.href} target="_blank" rel="noopener noreferrer nofollow ugc">{l.label}</a></Button>)}
        </div>
      ) : <>
        <p className="text-sm text-muted-foreground">Fill in any or all. Signed-in members aged 18 or over can see these. Leave a box empty to hide it.</p>
        {CHANNELS.map(([key, label, hint]) => (
          <label key={key} className="block text-left text-sm font-medium">{label}
            <Input value={values[key] || ''} placeholder={hint} maxLength={120} onChange={(e) => { setValues({ ...values, [key]: e.target.value }); setNote(''); }} />
          </label>
        ))}
        <Button className="h-12 w-full rounded-full" onClick={save}>Save my channels</Button>
        {note && <p role="status" className="text-sm">{note}</p>}
      </>}
    </section>
  );
}
