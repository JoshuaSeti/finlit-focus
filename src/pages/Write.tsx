import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

const db = supabase as any;
const EMPTY = { author: '', title: '', body: '' };
const STATUS: Record<string, string> = { pending: 'Waiting for review', published: 'Published 🎉', returned: 'Sent back' };

export default function Write() {
  const { user, isLoading } = useAuth();
  const [f, setF] = useState(EMPTY);
  const [mine, setMine] = useState<any[]>([]);
  const [note, setNote] = useState('');
  const load = () => db.from('blog_submissions').select('*').eq('user_id', user!.id).order('created_at', { ascending: false }).then(({ data }: any) => setMine(data || []));
  useEffect(() => { if (user) load(); }, [user?.id]);
  if (isLoading) return null;
  if (!user) return <Navigate to="/login?next=/write" replace />;

  const send = async () => {
    if (!f.author.trim() || f.title.trim().length < 4 || f.body.trim().length < 100) return setNote('Add your name, a title and at least 100 characters.');
    const { error } = await db.from('blog_submissions').insert({ author: f.author.trim(), title: f.title.trim(), body: f.body.trim() });
    if (error) return setNote('That didn’t send. Your writing is still here, so try again.');
    setF(EMPTY); setNote('Sent. We’ll review it before it goes on the blog.'); load();
  };

  return (
    <Layout>
      <div className="font-apple mx-auto max-w-2xl space-y-3 px-4 py-10">
        <h1 className="text-3xl font-semibold">Write for the FinLit blog</h1>
        <Input placeholder="Your name" maxLength={60} value={f.author} onChange={(e) => setF({ ...f, author: e.target.value })} />
        <Input placeholder="Title" maxLength={120} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <Textarea rows={12} maxLength={20000} placeholder="Your article. Leave a blank line between paragraphs." value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
        {note && <p role="status" className="text-sm text-muted-foreground">{note}</p>}
        <Button onClick={send}>Send for review</Button>
        {mine.map((s) => (
          <div key={s.id} className="rounded-3xl border border-border bg-card p-4 text-sm">
            <p className="font-semibold">{s.title}</p>
            <p className="text-muted-foreground">{STATUS[s.status]}{s.note ? `: ${s.note}` : ''}</p>
          </div>
        ))}
      </div>
    </Layout>
  );
}
