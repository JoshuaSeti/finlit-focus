import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Header } from './Header';
import { Footer } from './Footer';
import { AnnouncementBar } from './AnnouncementBar';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  // Counts an active hour for signed-in learners, on any page. Does nothing for visitors.
  useEffect(() => { (supabase as any).rpc('ping_activity').then(() => {}); }, []);
  return (
    <div className="min-h-screen flex flex-col">
      <AnnouncementBar />
      <Header />
      <main
        className="flex-1"
        style={{ paddingTop: 'calc(5rem + var(--announcement-h, 0px))' }}
      >
        {children}
      </main>
      <Footer />
    </div>
  );
}
