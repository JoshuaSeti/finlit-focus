import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

type Lesson = { slug: string; title: string; description: string | null };

// Same published lessons as the website.
export default function FacilitatorLessons() {
  const [lessons, setLessons] = useState<Lesson[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    supabase.from('learning_modules').select('slug, title, description').eq('is_published', true).order('sort_order')
      .then(({ data, error }) => { setFailed(!!error); setLessons((data as Lesson[]) || []); });
  }, []);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-3xl font-bold">Lessons</h1>
      {!lessons && <p className="text-muted-foreground">Loading…</p>}
      {failed && <p>Could not load the lessons. Check your connection and refresh.</p>}
      <ul className="space-y-2">
        {lessons?.map((l, i) => (
          <li key={l.slug}>
            <Link to={`/modules/${l.slug}`} className="flex items-center gap-4 rounded-2xl bg-card p-4 shadow-soft">
              <span className="w-6 text-sm text-muted-foreground">{i + 1}</span>
              <span className="flex-1">
                <span className="block font-semibold">{l.title}</span>
                {l.description && <span className="line-clamp-2 text-sm text-muted-foreground">{l.description}</span>}
              </span>
              <Play size={18} className="text-primary" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
