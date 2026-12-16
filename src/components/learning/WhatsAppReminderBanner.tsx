import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, BellRing, ArrowRight, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export function WhatsAppReminderPopup() {
  const { user } = useAuth();
  const [status, setStatus] = useState<{ confirmed: boolean; paused: boolean } | null>(null);
   const [businessNumber, setBusinessNumber] = useState<string>('260958213083');
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      const ts = localStorage.getItem('finlit-wa-popup-dismissed');
      return ts ? Date.now() - Number(ts) < 3 * 86400_000 : false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!user || dismissed) return;

    let timer: ReturnType<typeof setTimeout>;

    supabase.functions.invoke('whatsapp-optin', { body: { action: 'status' } })
      .then(({ data }) => {
        if (data?.businessNumber) setBusinessNumber(data.businessNumber);
        if (data?.contact) {
          setStatus({
            confirmed: !!data.contact.confirmed,
            paused: !!data.contact.paused,
          });
        } else {
          setStatus({ confirmed: false, paused: false });
        }

        // Only pop up if reminders are unconfirmed OR paused due to an inactive day
        const shouldPrompt = !data?.contact || !data.contact.confirmed || data.contact.paused;
        if (shouldPrompt) {
          // Subtle 3.5-second delay before sliding in
          timer = setTimeout(() => {
            setVisible(true);
          }, 3500);
        }
      })
      .catch(() => undefined);

    return () => clearTimeout(timer);
  }, [user, dismissed]);

  const handleDismiss = () => {
    try {
      localStorage.setItem('finlit-wa-popup-dismissed', String(Date.now()));
    } catch { /* ignore */ }
    setVisible(false);
    setDismissed(true);
  };

  if (!visible || !status) return null;

  const isPaused = status.paused;
  const userCode = user?.id ? user.id.slice(0, 8) : '';
  const messageText = encodeURIComponent(userCode ? `START ${userCode}` : 'START');
  const waUrl = `https://wa.me/${businessNumber.replace(/\D/g, '')}?text=${messageText}`;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 32, scale: 0.94 }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
            transition: { type: 'spring', damping: 28, stiffness: 320, mass: 0.8 },
          }}
          exit={{
            opacity: 0,
            y: 20,
            scale: 0.95,
            transition: { duration: 0.2, ease: 'easeOut' },
          }}
          className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50 w-[calc(100vw-2.5rem)] sm:w-[380px] max-w-full"
        >
          <div className="relative overflow-hidden rounded-3xl border border-white/15 dark:border-white/10 bg-card/85 dark:bg-card/90 backdrop-blur-2xl p-5 shadow-2xl shadow-black/20 ring-1 ring-black/5">
            {/* Minimalist Close Icon */}
            <button
              onClick={handleDismiss}
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground p-1 rounded-full transition-colors active:scale-90"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-start gap-3.5 pr-6">
              {/* Apple-styled Glass Badge */}
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-500/25 flex items-center justify-center shrink-0 shadow-inner">
                {isPaused ? (
                  <BellRing className="w-5 h-5 text-amber-500" />
                ) : (
                  <MessageCircle className="w-5 h-5 text-emerald-500" />
                )}
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  {isPaused ? 'Streak Alert' : 'Daily Nudge'}
                </span>
                <h3 className="text-base font-bold text-foreground leading-snug">
                  {isPaused ? 'Reminders are paused' : 'Never lose your streak'}
                </h3>
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed mt-2.5">
              {isPaused
                ? 'You missed yesterday’s lesson. Send START to restart your daily nudges and protect your coin streak.'
                : 'WhatsApp is our only reminder channel. Send START once so we have permission to nudge you each day around your study hour.'}
            </p>

            {/* Apple-styled tactile action pill */}
            <div className="mt-4 pt-3 border-t border-border/40 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleDismiss}
                className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors px-2 py-1.5"
              >
                Not now
              </button>

              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleDismiss}
                className="group relative inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-md shadow-emerald-950/20 active:scale-[0.97] transition-all"
              >
                <span>{isPaused ? 'Restart on WhatsApp' : 'Open WhatsApp'}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </a>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
