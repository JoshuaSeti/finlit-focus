import { Link, Outlet, Navigate, useLocation } from 'react-router-dom';
import { ArrowLeft, LogOut } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import finlitLogo from '@/assets/finlit-logo.png';

export function FacilitatorLayout() {
  const { pathname } = useLocation();
  const { user, isFacilitator, isAdmin, signOut, isLoading } = useAuth();

  if (isLoading) return <div className="flex min-h-screen items-center justify-center text-muted-foreground">Loading…</div>;
  // Admins can also open the portal for testing
  if (!user || (!isFacilitator && !isAdmin)) return <Navigate to="/facilitator/login" replace />;

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="liquid-glass sticky top-0 z-40 border-x-0 border-t-0 print:hidden">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4">
          {pathname === '/facilitator'
            ? <Link to="/" aria-label="Website"><img src={finlitLogo} alt="FinLit" className="h-12 w-auto" /></Link>
            : <Link to="/facilitator" className="flex items-center gap-1 text-sm font-semibold"><ArrowLeft size={16} />Club home</Link>}
          <Button size="sm" variant="outline" className="rounded-full" onClick={() => signOut()}><LogOut size={14} className="mr-2" />Done, sign me out</Button>
        </div>
      </header>
      <main className="p-4 pb-12"><Outlet /></main>
    </div>
  );
}
