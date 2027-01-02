import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Link } from 'react-router-dom';
import { BookOpen, Bell, FolderOpen, ClipboardCheck, CalendarDays, UserPlus, NotebookPen } from 'lucide-react';
import { db, useClub } from './useClub';

const more = [
  ['/facilitator/club/plan', 'Term planner', CalendarDays],
  ['/facilitator/club/members', 'New members', UserPlus],
  ['/facilitator/club/handover', 'Handover notes', NotebookPen],
  ['/facilitator/lessons', 'Lessons', BookOpen],
  ['/facilitator/resources', 'Resources', FolderOpen],
  ['/facilitator/notifications', 'Announcements', Bell],
] as const;

export default function FacilitatorDashboard() {
  const club = useClub();
  const { user } = useAuth();
  const [name, setName] = useState('');
  useEffect(() => {
    if (user) db.from('profiles').select('full_name').eq('user_id', user.id).maybeSingle()
      .then(({ data }: any) => setName(data?.full_name || user.user_metadata?.full_name || ''));
  }, [user]);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <section className="rounded-3xl bg-primary p-6 text-primary-foreground">
        <p className="text-sm opacity-80">{name ? `Welcome, ${name}` : 'Welcome'}</p>
        <h1 className="text-3xl font-bold">{club || 'FinLit Club'}</h1>
        <Link to="/facilitator/club/sessions" className="mt-5 inline-flex items-center gap-2 rounded-full bg-card px-5 py-3 font-semibold text-foreground">
          <ClipboardCheck size={18} />Report a session
        </Link>
      </section>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {more.map(([to, label, Icon]) => (
          <Link key={to} to={to} className="rounded-3xl bg-card p-5 shadow-soft hover-lift">
            <Icon className="mb-6 h-6 w-6 text-primary" strokeWidth={1.75} />
            <span className="font-semibold">{label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
