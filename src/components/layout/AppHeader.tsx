import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Settings } from 'lucide-react';
import finlitLogo from '@/assets/finlit-logo.png';
import { useAuth } from '@/hooks/useAuth';
import { isActive, memberNav } from './memberNav';

export function AppHeader() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  return (
    <header className="liquid-glass fixed left-0 right-0 z-50 border-x-0 border-t-0" style={{ top: 'var(--announcement-h, 0px)' }}>
      <div className="container mx-auto flex h-20 items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/modules" className="flex items-center">
          <img src={finlitLogo} alt="FinLit lessons" className="h-16 w-auto" />
        </Link>
        {user && (
          <nav aria-label="App" className="hidden items-center gap-8 md:flex">
            {memberNav(user.id).map(([to, label]) => (
              <Link key={to} to={to} aria-current={isActive(to, pathname) ? 'page' : undefined} className={`text-sm font-semibold ${isActive(to, pathname) ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}>{label}</Link>
            ))}
          </nav>
        )}
        <div className="flex items-center gap-4 text-sm font-semibold">
          <Link to="/" className="flex items-center gap-1 text-muted-foreground hover:text-foreground"><ArrowLeft size={16} />Website</Link>
          {user
            ? <Link to="/account" aria-label="Account settings" className="text-muted-foreground hover:text-foreground"><Settings size={20} /></Link>
            : <Link to="/login" className="text-primary">Sign in</Link>}
        </div>
      </div>
    </header>
  );
}
