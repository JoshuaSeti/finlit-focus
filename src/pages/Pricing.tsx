import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import Paywall from '@/components/learning/Paywall';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { CheckCircle2, Sparkles, BookOpen, Award, MessageCircle } from 'lucide-react';

export default function Pricing() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1 max-w-4xl mx-auto px-4 py-12 md:py-16 w-full">
        <div className="text-center space-y-3 mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            Full Access Pass
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
            Unlock Every FinLit Lesson & Study Buddy
          </h1>
          <p className="text-muted-foreground text-sm md:text-base max-w-lg mx-auto">
            A single K20 mobile money payment gives you 30 days of full access to all lessons, skill simulations, certificates, and Fin AI on WhatsApp.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 items-start">
          {/* Features card */}
          <div className="p-6 md:p-8 rounded-2xl border border-border/80 bg-card space-y-6">
            <h2 className="font-bold text-lg text-foreground">What you get with K20:</h2>
            <ul className="space-y-3.5 text-sm">
              <li className="flex items-start gap-3 text-foreground">
                <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <span><strong>All 30+ interactive lessons</strong> tailored to Zambian personal and business finance.</span>
              </li>
              <li className="flex items-start gap-3 text-foreground">
                <MessageCircle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <span><strong>Unlimited Fin AI guidance</strong> anytime on WhatsApp to ask real-world money questions based on the Zambian economic landscape.</span>
              </li>
              <li className="flex items-start gap-3 text-foreground">
                <Award className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <span><strong>Verified shareable certificates</strong> delivered straight to your WhatsApp and profile.</span>
              </li>
              <li className="flex items-start gap-3 text-foreground">
                <BookOpen className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <span><strong>Learn practical financial skills</strong> with realistic Kwacha scenarios.</span>
              </li>
            </ul>
            <p className="text-xs text-muted-foreground pt-2 border-t border-border/60">
              Payments are processed securely via Airtel, MTN, or Zamtel mobile money.
            </p>
          </div>

          {/* Lipila mobile money unlock box */}
          <div className="p-6 md:p-8 rounded-2xl border border-primary/30 bg-primary/[0.02] shadow-sm">
            <Paywall
              signedIn={!!user}
              title="Pay K20 with Mobile Money"
              note="Enter your mobile money number below. You will receive an instant approval prompt on your phone."
              onUnlocked={() => navigate('/modules')}
            />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
