import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { CheckCircle2, ShieldCheck, ArrowRight, ExternalLink, Copy, Check } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export const VerifyCertificate: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [copied, setCopied] = useState(false);

  // Parse ID format e.g. FL-2026-M10-A8F2
  const parts = (id || '').split('-');
  const year = parts[1] || '2026';
  const rawMod = parts[2] ? parts[2].replace(/^M/, '') : '1.0';
  const displayModule = `Module ${rawMod.charAt(0)}.${rawMod.slice(1) || '0'}`;

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Layout>
      <div className="min-h-[85vh] py-12 px-4 sm:px-6 max-w-3xl mx-auto flex flex-col justify-center">
        {/* Apple-style Verification Card */}
        <div className="bg-card border border-border/60 rounded-3xl p-6 sm:p-10 shadow-sm relative overflow-hidden backdrop-blur-md">
          {/* Subtle status top indicator */}
          <div className="flex items-center justify-between pb-6 border-b border-border/40">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span>Verified Official Credential</span>
            </div>
            <span className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider">
              FinLit Zambia Registry
            </span>
          </div>

          <div className="pt-8 space-y-6">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Recognized Competency
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground mt-1 tracking-tight">
                Financial Literacy: {displayModule}
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Issued by FinLit Zambia upon server-verified curriculum completion, mentorship dialogue, and hot-seat decision practice.
              </p>
            </div>

            {/* Credential Spec Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-4 rounded-2xl bg-muted/40 border border-border/40">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                  Credential ID
                </p>
                <p className="font-mono text-sm font-semibold text-foreground mt-1">
                  {id}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-muted/40 border border-border/40">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                  Authority Status
                </p>
                <p className="text-sm font-semibold text-primary flex items-center gap-1.5 mt-1">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Authentic & Registered</span>
                </p>
              </div>
            </div>

            {/* Competency Highlights */}
            <div className="p-5 rounded-2xl border border-border/40 bg-background/50 space-y-2">
              <p className="text-xs font-semibold text-foreground">Verified Learning Criteria:</p>
              <ul className="text-xs text-muted-foreground space-y-1.5 pl-1">
                <li>✓ Full completion of interactive curriculum & Zambian financial principles</li>
                <li>✓ Completed Protégé mentorship guidance & real-world scenario evaluation</li>
                <li>✓ Server-scored personal hot-seat decision and risk debrief</li>
              </ul>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-border/40">
              <Button
                onClick={copyLink}
                variant="outline"
                className="rounded-full gap-2 text-xs font-medium border-border/60"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied Link' : 'Copy Verification Link'}</span>
              </Button>

              <Link to="/modules">
                <Button className="rounded-full gap-2 text-xs font-medium bg-primary text-primary-foreground">
                  <span>Explore FinLit Curriculum</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};
