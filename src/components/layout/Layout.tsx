import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { AppHeader } from './AppHeader';
import { isAppPath } from './appArea';
import { supabase } from '@/integrations/supabase/client';
import { Header } from './Header';
import { Footer } from './Footer';
import { AnnouncementBar } from './AnnouncementBar';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const inApp = isAppPath(useLocation().pathname);
  // Remember an invite code from the link, and claim it once the person has an account.
  useEffect(() => {
    try {
      const code = new URLSearchParams(window.location.search).get('r');
      if (code) localStorage.setItem('finlit-ref', code.slice(0, 12));
      const saved = localStorage.getItem('finlit-ref');
      if (saved) supabase.auth.getUser().then(({ data }) => {
        if (data.user) (supabase as any).rpc('claim_referral', { p_code: saved }).then(({ error }: any) => { if (!error) localStorage.removeItem('finlit-ref'); });
      });
    } catch { /* storage blocked */ }
  }, []);
  // Counts an active hour for signed-in learners, on any page. Does nothing for visitors.
  useEffect(() => { (supabase as any).rpc('ping_activity').then(() => {}); }, []);
  return (
    <div className="min-h-screen flex flex-col">
      <AnnouncementBar />
      {inApp ? <AppHeader /> : <Header />}
      <main
        className="flex-1"
        style={{ paddingTop: `calc(${inApp ? '4rem' : '5rem'} + var(--announcement-h, 0px))` }}
      >
        {children}
      </main>
      {!inApp && <Footer />}
    </div>
  );
}
