import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

/** Asks once for gender and age when the profile lacks them. */
export function AboutYou({ userId }: { userId: string }) {
  const [show, setShow] = useState(false);
  const [gender, setGender] = useState('');
  const [age, setAge] = useState('');
  useEffect(() => {
    supabase.from('profiles').select('gender, age').eq('user_id', userId).maybeSingle()
      .then(({ data }) => setShow(Boolean(data && (!data.gender || !data.age))));
  }, [userId]);
  if (!show) return null;
  const save = async () => {
    const { error } = await supabase.from('profiles').update({ gender, age: Number(age) }).eq('user_id', userId);
    if (!error) setShow(false);
  };
  return (
    <section className="mx-auto mt-6 flex max-w-2xl flex-wrap items-center gap-2 rounded-3xl border border-border/80 bg-card p-4 text-sm">
      <span className="mr-auto font-semibold">About you</span>
      {['female', 'male'].map((g) => <Button key={g} size="sm" variant={gender === g ? 'default' : 'outline'} onClick={() => setGender(g)}>{g === 'male' ? 'Male' : 'Female'}</Button>)}
      <input aria-label="Age" placeholder="Age" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value.replace(/\D/g, '').slice(0, 2))} className="h-9 w-16 rounded-full border border-border bg-background px-3" />
      <Button size="sm" disabled={!gender || +age < 10} onClick={save}>Save</Button>
    </section>
  );
}
