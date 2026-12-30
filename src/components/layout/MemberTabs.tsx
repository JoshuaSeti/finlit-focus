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
      <div aria-hidden className="h-24 md:hidden" />
      <nav aria-label="App" className="liquid-glass fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 flex gap-1 rounded-full p-1.5 md:hidden">
        {memberNav(user.id).map(([to, label, Icon]) => (
          <Link key={to} to={to} aria-current={isActive(to, pathname) ? 'page' : undefined} className={`flex flex-1 flex-col items-center gap-0.5 rounded-full border py-1.5 text-xs font-semibold ${isActive(to, pathname) ? 'liquid-glass-pill-green text-foreground' : 'border-transparent text-muted-foreground'}`}>
            <Icon className="h-5 w-5" />{label}
          </Link>
        ))}
      </nav>
    </>
  );
}
