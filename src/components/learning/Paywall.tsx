import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, MessageSquare, User, Copy, Check, Clock, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

interface PaywallProps {
  signedIn: boolean;
  onUnlocked?: () => void;
  title?: string;
  note?: string;
}

const Paywall = ({ signedIn, title = 'Unlock every lesson', note }: PaywallProps) => {
  const { user } = useAuth();
  const [payerName, setPayerName] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopyNumber = () => {
    navigator.clipboard.writeText('0965098112');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendProofWhatsApp = async () => {
    const email = user?.email || 'My FinLit account';
    const sender = payerName.trim() || 'Not specified';

    // 1. Log request in database for admin queue
    if (user?.id) {
      try {
        await (supabase.from('manual_payment_requests' as any) as any).insert({
          user_id: user.id,
          payer_name: sender,
          amount: 20,
        });
      } catch (err) {
        console.error('Failed to record payment request:', err);
      }
    }

    // 2. Open WhatsApp with prefilled message to Joseph Chabinga
    const message = `Hi Joseph! 👋 I've just sent K20 via Mobile Money for my FinLit subscription.\n\n• FinLit Account: ${email}\n• Name on Mobile Money: ${sender}\n• Sent to: Joseph Chabinga (0965098112)\n\nKindly activate my account!`;
    const waUrl = `https://wa.me/260965098112?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-sm rounded-3xl border border-border/60 bg-card/70 dark:bg-card/40 backdrop-blur-2xl p-6 text-center space-y-5 shadow-[0_8px_32px_rgba(0,0,0,0.04)]">
        
        {/* Apple-style frosted icon badge */}
        <div className="mx-auto w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center shadow-inner">
          <Lock className="w-5 h-5 text-primary" />
        </div>

        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">{title}</h2>
          {note && <p className="text-xs text-muted-foreground leading-relaxed">{note}</p>}
        </div>

        {/* Pricing tag */}
        <div className="py-2 border-y border-border/50 space-y-1">
          <div className="flex items-baseline justify-center gap-1.5">
            <span className="text-3xl font-extrabold tracking-tight text-foreground">K20</span>
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">/ 30 days</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Full access to all 30+ lessons, Protégé practice, and verified certificates.
          </p>
        </div>

        {/* Account Details Box */}
        <div className="rounded-2xl bg-muted/40 border border-border/50 p-4 text-left space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Send K20 via MoMo</span>
            <button
              type="button"
              onClick={handleCopyNumber}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-background border border-border/70 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {copied ? <Check className="w-3 h-3 text-primary" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Number:</span>
              <span className="font-mono font-semibold text-foreground text-sm tracking-wide">0965098112</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Registered Name:</span>
              <span className="font-medium text-foreground">Joseph Chabinga</span>
            </div>
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-muted-foreground">Networks:</span>
              <span className="text-muted-foreground">Airtel · MTN · Zamtel</span>
            </div>
          </div>

          {/* Polite Reassurance & Turnaround Note */}
          <div className="pt-2 border-t border-border/40 flex items-start gap-2 text-[11px] text-muted-foreground leading-relaxed">
            <Clock className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
            <span>
              We're currently setting up instant automated payments — apologies for the slight inconvenience! Your account will be approved within <strong>1 hour</strong>.
            </span>
          </div>
        </div>

        {!signedIn ? (
          <Button asChild className="w-full rounded-xl shadow-sm">
            <Link to="/login">Sign in to unlock</Link>
          </Button>
        ) : (
          <div className="space-y-3.5 text-left pt-1">
            <div className="space-y-1">
              <label htmlFor="payer-name" className="block text-xs font-medium text-foreground">
                What name will show up on your transfer?
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="payer-name"
                  placeholder="e.g. Chileshe Mulenga"
                  className="pl-9 rounded-xl bg-background/60 border-border/60 text-sm focus-visible:ring-1"
                  value={payerName}
                  onChange={(e) => setPayerName(e.target.value)}
                />
              </div>
              <p className="text-[11px] text-muted-foreground">
                Enter your name or your sponsor's name so we can match your payment quickly.
              </p>
            </div>

            <Button
              className="w-full rounded-xl gap-2 font-medium shadow-sm transition-all"
              onClick={handleSendProofWhatsApp}
            >
              <MessageSquare className="w-4 h-4" />
              Notify on WhatsApp for Approval
            </Button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
              <ShieldCheck className="w-3.5 h-3.5 text-primary" />
              <span>30 days stacked automatically upon approval</span>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default Paywall;
