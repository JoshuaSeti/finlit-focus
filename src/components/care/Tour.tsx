import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { isAppPath } from '@/components/layout/appArea';

const STEPS = [
  { href: '/modules', title: 'Learn', text: 'Your lessons live here. Tap Learn.' },
  { href: '/community', title: 'Community', text: 'Share a win or ask a question. Tap Community.' },
  { href: '', title: 'Me', text: 'Your profile and progress. Tap Me.' },
  { href: '/twin/connect', title: 'People', text: 'Find people to connect with. Tap People.' },
];

export function Tour() {
  const { user, isFacilitator, isAdmin } = useAuth();
  const { pathname } = useLocation();
  const still = useReducedMotion();
  const navigate = useNavigate();
  const [step, setStep] = useState<number | null>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const key = `finlit-tour:${user?.id}`;
  const allowed = !!user && !isFacilitator && !isAdmin;

  const end = () => { try { localStorage.setItem(key, '1'); } catch { /* storage off */ } setStep(null); };
  const next = () => (step! + 1 < STEPS.length ? setStep(step! + 1) : end());

  useEffect(() => {
    if (!allowed) return setStep(null);
    try { if (!localStorage.getItem(key) && pathname === '/modules') setStep(0); } catch { /* storage off */ }
  }, [allowed, key, pathname]);

  // Follow the highlighted tab, and move on when the person taps it.
  useEffect(() => {
    if (step === null || !user) return;
    const href = STEPS[step].href || `/u/${user.id}`;
    const find = () => Array.from(document.querySelectorAll<HTMLElement>(`nav[aria-label="App"] a[href="${href}"]`)).find((el) => el.getClientRects().length);
    const place = () => setRect(find()?.getBoundingClientRect() ?? null);
    const tap = (e: Event) => { if (find()?.contains(e.target as Node)) next(); };
    place();
    const timer = window.setInterval(place, 300);
    document.addEventListener('click', tap);
    return () => { window.clearInterval(timer); document.removeEventListener('click', tap); };
  }, [step, user?.id]);

  if (!allowed) return null;
  if (step === null) {
    if (!isAppPath(pathname) || pathname !== '/account') return null;
    return <Button className="fixed bottom-28 right-4 z-40 rounded-full" onClick={() => { navigate('/modules'); setStep(0); }}>Show me around</Button>;
  }
  // Sit the card beside the highlighted tab: above it on phones, below it on computers.
  const width = Math.min(320, window.innerWidth - 32);
  const centre = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
  const left = Math.max(16, Math.min(centre - width / 2, window.innerWidth - width - 16));
  const above = !!rect && rect.top > window.innerHeight / 2;
  const top = !rect ? window.innerHeight / 3 : above ? rect.top - 18 : rect.bottom + 18;
  const spring = still ? { duration: 0 } : ({ type: 'spring', stiffness: 260, damping: 28 } as const);

  return (
    <>
      {rect && (
        <motion.div aria-hidden className="pointer-events-none fixed z-[60] rounded-full"
          initial={{ opacity: 0, top: rect.top - 30, left: rect.left - 30, width: rect.width + 60, height: rect.height + 60 }}
          animate={{ opacity: 1, top: rect.top - 4, left: rect.left - 4, width: rect.width + 8, height: rect.height + 8 }}
          transition={spring}
          style={{ boxShadow: '0 0 0 1.5px rgba(255,255,255,0.9), 0 0 24px 6px rgba(255,255,255,0.45), 0 0 0 9999px rgba(0,0,0,0.45)' }} />
      )}
      <motion.div role="dialog" aria-label="Walkthrough" className="fixed z-[70]" style={{ width }}
        initial={{ opacity: 0, left, top }} animate={{ opacity: 1, left, top }} transition={spring}>
        <div className={above ? '-translate-y-full' : ''}>
          <motion.div key={step} className="liquid-glass relative rounded-[28px] p-5"
            initial={still ? false : { scale: 0.92, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} transition={spring}>
            {rect && <span aria-hidden className={`absolute h-3 w-3 rotate-45 bg-card ${above ? '-bottom-1.5' : '-top-1.5'}`} style={{ left: centre - left - 6 }} />}
            <p className="text-xl font-semibold tracking-tight">{STEPS[step].title}</p>
            <p className="mt-1 text-[15px] text-muted-foreground">{STEPS[step].text}</p>
            <div className="my-4 flex justify-center gap-1.5" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
              {STEPS.map((st, i) => (
                <motion.span key={st.title} className={`h-1.5 rounded-full ${i === step ? 'bg-foreground' : 'bg-foreground/20'}`} animate={{ width: i === step ? 18 : 6 }} transition={spring} />
              ))}
            </div>
            <motion.button whileTap={still ? undefined : { scale: 0.97 }} onClick={next} className="h-11 w-full rounded-full bg-primary font-semibold text-primary-foreground">
              {step + 1 === STEPS.length ? 'Done' : 'Next'}
            </motion.button>
            <button onClick={end} className="mt-2 w-full py-1 text-sm text-muted-foreground">Skip</button>
          </motion.div>
        </div>
      </motion.div>
    </>
  );
}
