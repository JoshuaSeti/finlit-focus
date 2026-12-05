import { useEffect, useState } from 'react';
import { MessageCircle, BellRing, ArrowRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export function WhatsAppReminderBanner() {
  const { user } = useAuth();
  const [status, setStatus] = useState<{ confirmed: boolean; paused: boolean } | null>(null);
  const [businessNumber, setBusinessNumber] = useState<string>('260965098112');
  const [dismissed, setDismissed] = useState(() => {
    try {
      const ts = localStorage.getItem('finlit-wa-banner-dismissed');
      return ts ? Date.now() - Number(ts) < 3 * 86400_000 : false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!user) return;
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
      })
      .catch(() => undefined);
  }, [user]);

  // If dismissed, still loading, or already active & confirmed, keep lessons page clean
  if (dismissed || !status || (status.confirmed && !status.paused)) {
    return null;
  }

  const handleDismiss = () => {
    try {
      localStorage.setItem('finlit-wa-banner-dismissed', String(Date.now()));
    } catch { /* ignore */ }
    setDismissed(true);
  };

  // Pre-fill message with user ID prefix for 100% instant backend account matching
  const userCode = user?.id ? user.id.slice(0, 8) : '';
  const messageText = encodeURIComponent(userCode ? `START ${userCode}` : 'START');
  const waUrl = `https://wa.me/${businessNumber.replace(/\D/g, '')}?text=${messageText}`;

  const isPaused = status.paused;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-4 sm:p-5 shadow-soft mb-6">
      <button
        onClick={handleDismiss}
        className="absolute top-3 right-3 text-muted-foreground hover:text-foreground p-1 rounded-md transition-colors"
        aria-label="Dismiss banner"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pr-6">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
            {isPaused ? <BellRing className="w-5 h-5 text-amber-500" /> : <MessageCircle className="w-5 h-5 text-primary" />}
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-semibold text-foreground">
              {isPaused ? 'Your daily WhatsApp reminders are paused' : 'Keep your learning streak going on WhatsApp 🪙'}
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 max-w-xl">
              {isPaused
                ? 'You missed a day, so daily reminders were paused. Tap below to send START and restart your streak!'
                : 'WhatsApp is the only way we can remind you. Send us a quick message so WhatsApp gives us permission to remind you each day around your usual study time.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
          <Button asChild size="sm" className="w-full sm:w-auto bg-[#25D366] hover:bg-[#20ba5a] text-black font-semibold shadow-sm">
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 justify-center">
              <span>{isPaused ? 'Restart on WhatsApp' : 'Open WhatsApp & Send START'}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDismiss} className="text-xs text-muted-foreground hover:text-foreground">
            Later
          </Button>
        </div>
      </div>
    </div>
  );
}
