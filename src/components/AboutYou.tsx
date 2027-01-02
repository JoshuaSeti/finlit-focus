import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

const db = supabase as any;

/** One short step: gender and birthday. Age comes from the birthday. */
export function AboutYou({ userId }: { userId: string }) {
  const [show, setShow] = useState(false);
  const [gender, setGender] = useState('');
  const [dob, setDob] = useState('');
  const [hasDob, setHasDob] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    setShow(false);
    Promise.all([
      db.from('profiles').select('gender').eq('user_id', userId).maybeSingle(),
      db.from('birthdays').select('dob').eq('user_id', userId).maybeSingle(),
    ]).then(([p, b]: any[]) => {
      if (p.error || b.error || !p.data) return;
      setGender(p.data.gender || '');
      setHasDob(!!b.data);
      setShow(!p.data.gender || !b.data);
    });
  }, [userId]);
  if (!show) return null;

  const save = async () => {
    if (!hasDob) {
      const { error } = await db.from('birthdays').insert({ user_id: userId, dob });
      if (error) return setNote(error.message.includes('age_mismatch') ? 'That doesn’t match the age on your account. Contact FinLit to fix it.' : 'That didn’t save. Check the date and try again.');
      setHasDob(true);
      await db.rpc('refresh_my_age');
    }
    const { error } = await db.from('profiles').update({ gender }).eq('user_id', userId);
    if (error) return setNote('That didn’t save. Please try again.');
    window.location.reload();
  };

  return (
    <section className="container mx-auto my-3 space-y-3 rounded-3xl bg-card p-4 text-sm shadow-soft">
      <p className="font-semibold">Tell us about you, so we can get to know you and celebrate with you.</p>
      <div className="flex flex-wrap items-center gap-2">
        {['female', 'male'].map((g) => <Button key={g} size="sm" className="rounded-full" variant={gender === g ? 'default' : 'outline'} onClick={() => setGender(g)}>{g === 'male' ? 'Male' : 'Female'}</Button>)}
        {!hasDob && <label className="flex items-center gap-2">Birthday<input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="h-9 rounded-full border border-input bg-background px-3" /></label>}
        <Button size="sm" className="rounded-full" disabled={!gender || (!hasDob && !dob)} onClick={save}>Save</Button>
        <Button size="sm" variant="ghost" onClick={() => setShow(false)}>Later</Button>
      </div>
      {!hasDob && <p className="text-xs text-muted-foreground">Only you and FinLit see your birthday. You can’t change it later, so check it.</p>}
      {note && <p role="status">{note}</p>}
    </section>
  );
}
