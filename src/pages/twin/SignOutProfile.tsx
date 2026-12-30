import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ConnectChannels } from '@/components/ConnectChannels';
import { AboutYou } from '@/components/AboutYou';
import { Layout } from '@/components/layout/Layout';
import { SignatureTile } from '@/components/twin/SignatureWall';
import { pickedAnswers } from '@/components/twin/picks';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

const db = supabase as any;
const main = 'h-14 w-full rounded-full text-base';

export default function SignOutProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const [person, setPerson] = useState<any>(undefined);
  const [state, setState] = useState('');

  useEffect(() => { db.rpc('wall_profile', { p_wall: id }).then(({ data }: any) => setPerson(data?.[0] || null)); }, [id, user?.id]);

  const connect = async () => {
    const { data, error } = await db.rpc('wall_request', { p_link: person.link_id });
    if (error || data !== 'ok') return setState(data === 'limit' ? 'You’ve sent 20 requests today. Try again tomorrow.' : 'That didn’t work. Please try again.');
    supabase.functions.invoke('twin-notify', { body: { to: person.link_id } });
    setState('sent');
  };

  const report = async () => {
    await db.rpc('twin_act', { p_link: person.link_id, p_action: 'report' });
    setPerson(null);
  };

  return (
    <Layout>
      <div className="font-apple [&_*]:![font-family:inherit] mx-auto max-w-md space-y-8 px-4 py-10 text-center">
        <Link to="/signouts" className="block text-left text-sm font-semibold text-foreground underline underline-offset-4">Back to the wall</Link>
        {person === undefined ? <p className="text-muted-foreground">Loading…</p> : !person ? <p className="text-muted-foreground">This sign out is no longer on the wall.</p> : <>
          <h1 className="text-4xl font-semibold tracking-tight text-foreground">{person.name}</h1>
          <SignatureTile s={person} large />
          {!person.mine && <ConnectChannels profileId={id!} />}
          {person.mine && user && <Button asChild variant="outline" className={main}><Link to={`/u/${user.id}`}>Add my channels</Link></Button>}
          {person.link_id ? <Button className={main} disabled={state === 'sent'} onClick={connect}>{state === 'sent' ? 'Request sent' : 'Connect'}</Button>
            : person.mine ? null
            : !user ? <Button asChild className={main}><Link to={`/login?next=/signouts/${id}`}>Create an account</Link></Button>
            : <><AboutYou userId={user.id} /><p className="text-sm text-muted-foreground">Know {person.name}? Swap invite links to connect.</p></>}
          {state && state !== 'sent' && <p role="status" className="text-sm">{state}</p>}
          <ul className="divide-y divide-border rounded-[1.75rem] bg-card text-left">
            {pickedAnswers(person.code).map((p) => (
              <li key={p.key} className="px-5 py-4">
                <p className="text-sm text-muted-foreground">{p.ask}</p>
                <p className="text-base font-medium text-foreground">{p.label}</p>
              </li>
            ))}
          </ul>
          {person.link_id && <button type="button" className="text-xs text-muted-foreground underline" onClick={report}>Report</button>}
        </>}
      </div>
    </Layout>
  );
}
