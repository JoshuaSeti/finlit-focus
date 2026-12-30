import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { isAppPath } from './appArea';
import { isActive, memberNav } from './memberNav';

// Phone navigation for the app area only. Desktop uses the links in AppHeader.
export function MemberTabs() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (!user || !isAppPath(pathname)) return null;
  return (
    <>
      <div aria-hidden className="h-20 md:hidden" />
      <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
        {memberNav(user.id).map(([to, label, Icon]) => (
          <Link key={to} to={to} aria-current={isActive(to, pathname) ? 'page' : undefined} className={`flex flex-1 flex-col items-center gap-1 py-2 text-xs font-semibold ${isActive(to, pathname) ? 'text-foreground' : 'text-muted-foreground'}`}>
            <Icon className="h-5 w-5" />{label}
          </Link>
        ))}
      </nav>
    </>
  );
}
