import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { 
  CheckCircle2, 
  ShieldCheck, 
  ShieldAlert, 
  ArrowRight, 
  Copy, 
  Check, 
  Download, 
  FileText, 
  Linkedin, 
  Loader2, 
  Search,
  ExternalLink 
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { CertificateCanvas, CertificateCanvasHandle } from '@/components/certificates/CertificateCanvas';
import { getLinkedInCertUrl } from '@/lib/credentials';

interface VerifiedCertRecord {
  is_valid: boolean;
  credential_id: string;
  recipient_name: string;
  module_slug: string;
  clean_slug: string;
  module_title: string;
  issued_at: string;
  score: number | null;
}

type CertificateDatabase = Database & {
  public: {
    Functions: {
      get_verified_certificate: {
        Args: { p_credential_id: string };
        Returns: VerifiedCertRecord;
      };
    };
  };
};

const certificateClient = supabase as unknown as SupabaseClient<CertificateDatabase>;

export const VerifyCertificate: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const cleanId = (id || '').trim();

  const [loading, setLoading] = useState(true);
  const [cert, setCert] = useState<VerifiedCertRecord | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const canvasRef = useRef<CertificateCanvasHandle | null>(null);

  useEffect(() => {
    let active = true;

    async function verify() {
      if (!cleanId) {
        setLoading(false);
        setCert(null);
        return;
      }

      setLoading(true);
      try {
        const { data, error } = await certificateClient.rpc('get_verified_certificate', {
          p_credential_id: cleanId,
        });

        if (active) {
          if (!error && data && data.is_valid) {
            setCert(data);
          } else {
            setCert(null);
          }
        }
      } catch (e) {
        if (active) setCert(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    verify();
    return () => {
      active = false;
    };
  }, [cleanId]);

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadImage = () => {
    const canvas = canvasRef.current?.getCanvas();
    if (!canvas || !cert) return;
    try {
      const url = canvasRef.current?.getDataUrl() || canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `FinLit_Certificate_${cert.clean_slug}_${cert.recipient_name.replace(/\s+/g, '_')}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      console.error('Image export failed:', err);
    }
  };

  const handleDownloadPdf = async () => {
    const canvas = canvasRef.current?.getCanvas();
    if (!canvas || !cert) return;
    setDownloadingPdf(true);

    try {
      const loadJsPdf = async () => {
        if ((window as any).jspdf) return (window as any).jspdf.jsPDF;
        return new Promise<any>((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
          script.onload = () => resolve((window as any).jspdf.jsPDF);
          script.onerror = reject;
          document.head.appendChild(script);
        });
      };

      const jsPDF = await loadJsPdf();
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const imgData = canvas.toDataURL('image/jpeg', 0.96);
      doc.addImage(imgData, 'JPEG', 0, 0, 297, 210);
      doc.save(`FinLit_Certificate_${cert.clean_slug}_${cert.recipient_name.replace(/\s+/g, '_')}.pdf`);
    } catch (err) {
      console.error('PDF export error, falling back to PNG:', err);
      handleDownloadImage();
    } finally {
      setDownloadingPdf(false);
    }
  };

  const formattedDate = cert?.issued_at
    ? new Date(cert.issued_at).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '';
  const hasScore = typeof cert?.score === 'number' && Number.isFinite(cert.score);
  return (
    <Layout>
      <div className="min-h-[85vh] py-12 px-4 sm:px-6 max-w-3xl mx-auto flex flex-col justify-center">
        {loading ? (
          /* Loading State */
          <div className="bg-card border border-border/60 rounded-3xl p-12 text-center shadow-sm space-y-4">
            <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto" />
            <p className="text-sm font-medium text-muted-foreground">
              Verifying credential against FinLit registry...
            </p>
          </div>
        ) : cert ? (
          /* VERIFIED RECORD */
          <div className="bg-card border border-border/60 rounded-3xl p-6 sm:p-10 shadow-sm relative overflow-hidden backdrop-blur-md space-y-6">
            {/* Apple Frosted Glass Top Status Pill */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-border/40">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-background/60 backdrop-blur-md border border-border/50 text-foreground text-[11px] font-medium tracking-wide uppercase shadow-sm">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                <span className="font-semibold text-primary">Verified Official Credential</span>
              </div>
              <span className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider">
                FinLit Registry
              </span>
            </div>

            {/* Recipient & Module Header */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Official Credential Awarded To
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground mt-1 tracking-tight">
                {cert.recipient_name}
              </h1>
              <p className="text-sm text-primary font-medium mt-1">
                {cert.module_title}
              </p>
            </div>

            {/* Live Rendered Visual Certificate Canvas */}
            <CertificateCanvas
              ref={canvasRef}
              moduleSlug={cert.module_slug}
              learnerName={cert.recipient_name}
              credentialId={cert.credential_id}
              score={hasScore ? cert.score : null}
              issueDate={cert.issued_at}
            />

            {/* Action Bar: Download Image (PNG), PDF, Link, LinkedIn */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              <Button
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                className="rounded-full gap-2 text-xs font-semibold bg-primary text-primary-foreground shadow-sm hover:bg-primary/90"
              >
                {downloadingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                <span>Download PDF</span>
              </Button>

              <Button
                onClick={handleDownloadImage}
                variant="outline"
                className="rounded-full gap-2 text-xs font-medium border-border/70 hover:bg-muted/50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save PNG</span>
              </Button>

              <Button
                onClick={copyLink}
                variant="outline"
                className="rounded-full gap-2 text-xs font-medium border-border/70 hover:bg-muted/50"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Link Copied' : 'Copy Link'}</span>
              </Button>

              <a
                href={getLinkedInCertUrl({
                  moduleTitle: `FinLit: ${cert.module_title}`,
                  credentialId: cert.credential_id,
                  issueDate: cert.issued_at,
                })}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button
                  variant="outline"
                  className="w-full rounded-full gap-2 text-xs font-medium border-border/70 hover:bg-muted/50 text-[#0A66C2]"
                >
                  <Linkedin className="w-3.5 h-3.5" />
                  <span>Add to LinkedIn</span>
                </Button>
              </a>
            </div>

            {/* Verified Specification Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-4 rounded-2xl bg-muted/40 border border-border/40">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                  Credential ID
                </p>
                <p className="font-mono text-xs sm:text-sm font-bold text-foreground mt-1 truncate">
                  {cert.credential_id}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-muted/40 border border-border/40">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                  Issue Date
                </p>
                <p className="text-xs sm:text-sm font-semibold text-foreground mt-1">
                  {formattedDate}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-muted/40 border border-border/40">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                  Authority Status
                </p>
                <p className="text-xs sm:text-sm font-semibold text-primary flex items-center gap-1.5 mt-1">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Authentic & Registered</span>
                </p>
              </div>
            </div>

            {/* Competency Highlights */}
            <div className="p-5 rounded-2xl border border-border/40 bg-background/50 space-y-2">
              <p className="text-xs font-semibold text-foreground">Verified Learning Criteria:</p>
              <ul className="text-xs text-muted-foreground space-y-1.5 pl-1">
                <li>✓ Full completion of interactive curriculum & Zambian financial principles</li>
                <li>✓ Completed Simulated mentorship guidance & real-world scenario evaluation</li>
                                              <li>✓ Server-scored personal decision{hasScore ? ` (${cert.score}% score)` : ''}</li>
              </ul>
            </div>
          </div>
        ) : (
          /* UNREGISTERED / NOT FOUND STATE */
          <div className="bg-card border border-border/60 rounded-3xl p-6 sm:p-10 shadow-sm relative overflow-hidden backdrop-blur-md space-y-6 text-center">
            {/* Apple Frosted Glass Warning Pill */}
            <div className="flex items-center justify-center pb-2">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-destructive/10 border border-destructive/20 text-destructive text-[11px] font-medium tracking-wide uppercase shadow-sm">
                <span className="w-2 h-2 rounded-full bg-destructive" />
                <span className="font-semibold">Unregistered Credential</span>
              </div>
            </div>

            <div className="max-w-md mx-auto space-y-2">
              <ShieldAlert className="w-12 h-12 text-destructive mx-auto opacity-80" />
              <h1 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
                No Certificate Record Found
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                The credential ID <span className="font-mono font-semibold text-foreground">{cleanId || '—'}</span> is not recorded in the FinLit registry.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-muted/30 border border-border/40 text-xs text-muted-foreground max-w-md mx-auto text-left space-y-1.5">
              <p className="font-semibold text-foreground">Possible reasons:</p>
              <p>• The credential ID was mistyped or truncated.</p>
              <p>• The certificate has not yet been server-verified and claimed by the learner.</p>
              <p>• The credential was issued outside the official FinLit curriculum.</p>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link to="/modules">
                <Button className="rounded-full gap-2 text-xs font-semibold bg-primary text-primary-foreground">
                  <span>Explore FinLit Curriculum</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
              <Link to="/contact">
                <Button variant="outline" className="rounded-full text-xs font-medium border-border/70">
                  <span>Contact Support</span>
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};
