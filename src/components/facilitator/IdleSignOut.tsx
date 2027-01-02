import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';

// Borrowed phones and school computers: sign facilitators out when left alone, on any page.
export function IdleSignOut() {
  const { isFacilitator, signOut } = useAuth();
  useEffect(() => {
    if (!isFacilitator) return;
    let last = Date.now();
    const touch = () => { last = Date.now(); };
    // Lessons run in a frame, so its taps don't reach this window; focus on the frame counts as activity.
    const events = ['pointerdown', 'keydown', 'scroll', 'blur', 'focus'];
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const timer = window.setInterval(() => {
      if (document.activeElement?.tagName === 'IFRAME') touch();
      if (Date.now() - last > 10 * 60 * 1000) signOut();
    }, 15000);
    return () => { window.clearInterval(timer); events.forEach((e) => window.removeEventListener(e, touch)); };
  }, [isFacilitator, signOut]);
  return null;
}
