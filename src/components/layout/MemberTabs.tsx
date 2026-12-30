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
      <nav aria-label="App" className="liquid-glass fixed inset-x-5 mx-auto max-w-sm bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 flex rounded-full p-1 md:hidden">
        {memberNav(user.id).map(([to, label, Icon]) => (
          <Link key={to} to={to} aria-current={isActive(to, pathname) ? 'page' : undefined} className={`flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 text-[11px] font-medium transition-colors ${isActive(to, pathname) ? 'bg-foreground/[0.07] text-primary' : 'text-muted-foreground'}`}>
            <Icon className="h-[22px] w-[22px]" strokeWidth={1.75} />{label}
          </Link>
        ))}
      </nav>
    </>
  );
}
