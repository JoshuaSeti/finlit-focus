import { BookOpen, MessagesSquare, User, Users } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

export function MemberTabs() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (!user || /^\/(admin|facilitator|learn|sim|sandbox|login|reset-password)/.test(pathname) || pathname === '/twin') return null;
  const tabs = [['/community', 'Community', MessagesSquare], ['/modules', 'Learn', BookOpen], ['/twin/connect', 'People', Users], [`/u/${user.id}`, 'Me', User]] as const;
  return (
    <>
      <div aria-hidden className="h-20" />
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-card pb-[env(safe-area-inset-bottom)]">
        {tabs.map(([to, label, Icon]) => (
          <Link key={to} to={to} aria-current={pathname === to ? 'page' : undefined} className={`flex flex-1 flex-col items-center gap-1 py-2 text-xs font-semibold ${pathname === to ? 'text-foreground' : 'text-muted-foreground'}`}>
            <Icon className="h-5 w-5" />{label}
          </Link>
        ))}
      </nav>
    </>
  );
}
