import React, { useRef, useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { generateCredentialId, getLinkedInCertUrl } from '@/lib/credentials';
import { CertificateCanvas, CertificateCanvasHandle } from './CertificateCanvas';
import { Linkedin, Link2, Download, Share2, CheckCircle2, ArrowRight, FileText, Loader2, AlertCircle, RefreshCw, Compass } from 'lucide-react';

interface CertificateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  learnerName: string;
  score?: number;
  issueDate?: string;
  existingCredentialId?: string;
  nextModule?: { slug: string; title: string } | null;
  onContinue?: () => void;
}

export const CertificateDialog: React.FC<CertificateDialogProps> = ({
  open,
  onOpenChange,
  slug,
  learnerName,
  score,
  issueDate,
  existingCredentialId,
  nextModule,
  onContinue,
}) => {

  const navigate = useNavigate();
  const canvasHandleRef = useRef<CertificateCanvasHandle | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const cleanSlug = slug.startsWith('module-') ? slug : `module-${slug}`;
  const [credentialId, setCredentialId] = useState<string>('');
  const [claimLoading, setClaimLoading] = useState<boolean>(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const verifyUrl = credentialId ? `https://finlit-zm.org/verify/${credentialId}` : '';

  const [waSending, setWaSending] = useState(false);
  const [waSent, setWaSent] = useState(false);
  const [waError, setWaError] = useState<boolean>(false);
  const [waPhone, setWaPhone] = useState<string | null>(null);
  const [waFailReason, setWaFailReason] = useState<string | null>(null);
  const [waFailMessage, setWaFailMessage] = useState<string | null>(null);

    useEffect(() => {
    if (!open) return;
    let active = true;

    if (existingCredentialId) {
      setClaimError(null);
      setCredentialId(existingCredentialId);
      setClaimLoading(false);
      return;
    }

    async function registerCertificate() {
      setClaimLoading(true);
      setClaimError(null);
      setImageLoaded(false);

      const { data, error } = await supabase.rpc('claim_module_certificate' as never, {
        p_slug: cleanSlug,
        p_name: learnerName || null,
      } as never);

      if (!active) return;

      const res = data as { ok?: boolean; credential_id?: string; error?: string } | null;
      if (error || !res?.ok || !res?.credential_id) {
        const detail = error?.message || res?.error || 'missing_credential_id';
        const reason =
          res?.error === 'lesson_not_completed'
            ? 'Finish the practice activity for this lesson first to register your certificate.'
            : `Could not register your certificate (${detail}).`;
        setClaimError(reason);
        setCredentialId('');
      } else {
        setCredentialId(res.credential_id);
      }
      setClaimLoading(false);
    }

    registerCertificate();
    return () => {
      active = false;
    };
  }, [open, cleanSlug, learnerName, existingCredentialId]);



  const sendToWhatsApp = async () => {
    if (waSent || waSending) return;
    const canvas = canvasHandleRef.current?.getCanvas();
    if (!canvas) return;

    setWaSending(true);
    setWaError(false);
    setWaFailReason(null);
    setWaFailMessage(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) return;

          // 1. Save certificate image to storage
      const path = `claimed/${user.id}/${credentialId}.png`;
      const { error: uploadError } = await supabase.storage
        .from('certificates')
        .upload(path, blob, { upsert: true, contentType: 'image/png' });

      if (uploadError) {
        console.error('Certificate upload error:', uploadError);
        setWaError(true);
        setWaFailReason('upload_failed');
        setWaFailMessage('Could not upload certificate image. Please try again.');
        return;
      }

      const { data: { publicUrl } } = supabase.storage.from('certificates').getPublicUrl(path);

      // 2. Invoke WhatsApp send edge function
      const { data: fnData, error: fnErr } = await supabase.functions.invoke('send-whatsapp-certificate', {
        body: {
          userId: user.id,
          credentialId,
          moduleSlug: cleanSlug,
          learnerName,
          score,
          imageUrl: publicUrl,
        },
      });

      if (fnErr || fnData?.ok === false) {
        setWaError(true);
        setWaFailReason(fnData?.reason || 'failed');
        setWaFailMessage(fnData?.message || 'Delivery failed. Please try again.');
      } else {
        setWaSent(true);
        setWaPhone(fnData?.phone || null);
        setWaError(false);
      }
    } catch (err) {
      console.error('WhatsApp certificate dispatch error:', err);
      setWaError(true);
      setWaFailReason('error');
      setWaFailMessage('Service temporarily unavailable.');
    } finally {
      setWaSending(false);
    }
  };




  // Automatically sends to their WhatsApp when the certificate renders
    useEffect(() => {
    if (open && credentialId && imageLoaded && !waSent && !waSending) {
      sendToWhatsApp();
    }
  }, [open, credentialId, imageLoaded, waSent, waSending]);


  // PDF Export using dynamically loaded jsPDF
   const handleDownloadPdf = async () => {
    const canvas = canvasHandleRef.current?.getCanvas();
    if (!canvas) return;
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
      doc.save(`FinLit_Certificate_${cleanSlug}_${learnerName.replace(/\s+/g, '_')}.pdf`);
    } catch (err) {
      console.error('PDF export error, falling back to PNG:', err);
      handleDownloadImage();
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Fallback-safe PNG Image Download
  const handleDownloadImage = () => {
    const handle = canvasHandleRef.current;
    const url = handle?.getDataUrl() || handle?.getCanvas()?.toDataURL('image/png');
    if (!url) return;
    try {
      const a = document.createElement('a');
      a.href = url;
      a.download = `FinLit_Certificate_${cleanSlug}_${learnerName.replace(/\s+/g, '_')}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      console.error('Image download failed:', err);
    }
  };

  const handleShare = async () => {
    const canvas = canvasHandleRef.current?.getCanvas();
    if (!canvas) return;

    if (navigator.share && navigator.canShare) {
      canvas.toBlob(async (blob) => {
        if (blob) {
          const file = new File([blob], 'FinLit_Certificate.png', { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            try {
              await navigator.share({
                title: 'My FinLit Certificate',
                              text:
                  typeof score === 'number' && Number.isFinite(score)
                    ? `🎓 I just earned my official FinLit certificate for ${cleanSlug} with a ${score}% score!`
                    : `🎓 I just earned my official FinLit certificate for ${cleanSlug}!`,
              files: [file],
              });
              return;
            } catch {}
          }
        }
        shareWhatsApp();
      }, 'image/png');
    } else {
      shareWhatsApp();
    }
  };

  const shareWhatsApp = () => {
    const scoreText = score ? ` with a score of ${score}%` : '';
    const msg = encodeURIComponent(
      `🎓 I just earned my official FinLit Certificate for ${cleanSlug.toUpperCase()}${scoreText}!\n\nEarn your own for free at https://finlit-zm.org 🇿🇲`
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
          <DialogContent className="max-w-2xl bg-card border-border rounded-3xl p-6 space-y-4">
             <DialogHeader className="text-center">
          <DialogTitle className="text-xl font-bold flex items-center justify-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-primary" />
            <span>Official Certificate Earned</span>
          </DialogTitle>
                   <DialogDescription className="text-xs text-muted-foreground">
            {typeof score === 'number' && Number.isFinite(score)
              ? `Verified Competency Score: ${score}% · FinLit`
              : 'Verified financial competency · FinLit'}
          </DialogDescription>
        </DialogHeader>

               {/* Shared Certificate Canvas */}
        {claimLoading ? (
  <div className="py-12 flex flex-col items-center gap-2 text-muted-foreground">
    <Loader2 className="w-6 h-6 animate-spin text-primary" />
    <p className="text-xs font-medium">Registering certificate in the FinLit registry...</p>
  </div>
) : claimError ? (
  <div className="p-4 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-start gap-2">
    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
    <span>{claimError}</span>
  </div>
) : credentialId ? (
  <CertificateCanvas
    ref={canvasHandleRef}
    moduleSlug={slug}
    learnerName={learnerName}
    credentialId={credentialId}
    score={score}
    issueDate={issueDate}
    onLoaded={() => setImageLoaded(true)}
  />
) : null}



            {/* Action Buttons: PDF, Image (PNG), LinkedIn, Link, Share */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2">
          {/* PDF Document Download */}
          <Button
            onClick={handleDownloadPdf}
            disabled={!imageLoaded || downloadingPdf}
            className="rounded-full gap-2 font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm"
          >
            {downloadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
            <span>PDF</span>
          </Button>

          {/* Direct PNG Image Download */}
          <Button
            variant="outline"
            onClick={handleDownloadImage}
            disabled={!imageLoaded}
            className="rounded-full gap-2 font-medium border-border/80 hover:bg-muted text-foreground"
          >
            <Download className="w-4 h-4 text-primary" />
            <span>Image</span>
          </Button>

                 {/* LinkedIn Credential */}
          <Button
            variant="outline"
            disabled={!credentialId}
            onClick={() => {
              const moduleName = `FinLit: ${cleanSlug.replace(/^module-/, 'Module ').toUpperCase()}`;
              window.open(getLinkedInCertUrl({ moduleTitle: moduleName, credentialId }), '_blank');
            }}
            className="rounded-full gap-2 font-medium border-border/70 hover:bg-muted"
          >
            <Linkedin className="w-4 h-4 text-[#0A66C2]" />
            <span>LinkedIn</span>
          </Button>

          {/* Verification Link */}
          <Button
            variant="outline"
            disabled={!verifyUrl}
            onClick={() => {
              navigator.clipboard.writeText(verifyUrl);
              setCopiedLink(true);
              setTimeout(() => setCopiedLink(false), 2000);
            }}
            className="rounded-full gap-2 font-medium border-border/70 hover:bg-muted"
          >
            <Link2 className="w-4 h-4 text-primary" />
            <span>{copiedLink ? 'Copied' : 'Link'}</span>
          </Button>

          {/* Native Web Share */}
          <Button
            variant="outline"
            onClick={handleShare}
            disabled={!imageLoaded}
            className="col-span-2 sm:col-span-1 rounded-full gap-2 font-medium border-border/70 hover:bg-muted"
          >
            <Share2 className="w-4 h-4" />
            <span>Share</span>
          </Button>
               </div>

        {/* Unambiguous WhatsApp Delivery Status */}
        <div className="pt-2">
          {waSent ? (
            <div className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Certificate sent to {waPhone ? `+${waPhone}` : 'your WhatsApp'}!</span>
            </div>
          ) : waSending ? (
            <div className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-muted/50 border border-border/60 text-muted-foreground text-xs font-medium">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span>Sending official copy to your WhatsApp...</span>
            </div>
         ) : waError ? (
  <div className="p-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 space-y-2.5 text-center">
    <div className="flex items-start justify-center gap-2 text-xs text-amber-700 dark:text-amber-300 font-medium">
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
      <span>
        {waFailReason === 'window_expired'
          ? "WhatsApp requires you to text Fin first because it's been over 24 hours since your last chat."
          : waFailMessage}
      </span>
    </div>

    {waFailReason === 'window_expired' ? (
      <Button
        size="sm"
        onClick={() => {
          const prefill = encodeURIComponent(
            `Hi Fin! 👋 I just finished ${cleanSlug.toUpperCase()} and I'm claiming my certificate. [Claim: ${credentialId}]`
          );
                                    window.open(`https://wa.me/260958213083?text=${prefill}`, '_blank');
        }}
        className="w-full rounded-full font-semibold text-xs bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-sm"
      >
        Message Fin on WhatsApp to Receive Certificate ›
      </Button>
    ) : waFailReason === 'no_number' ? (
      <div className="flex flex-col sm:flex-row gap-2 w-full">
        <Button
          size="sm"
          variant="outline"
          onClick={sendToWhatsApp}
          className="flex-1 rounded-full font-semibold text-xs border-border/70"
        >
          I've Linked It (Retry)
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => (window.location.href = '/account')}
          className="flex-1 rounded-full font-semibold text-xs text-muted-foreground"
        >
          Go to Account Settings ›
        </Button>
      </div>
    ) : (
      <Button
        size="sm"
        variant="outline"
        onClick={sendToWhatsApp}
        className="rounded-full font-semibold text-xs border-border/70"
      >
        Retry WhatsApp Send
      </Button>
    )}
  </div>
) : null}
        </div>

               {/* Primary Action Button: Return to All Lessons */}
        <div className="pt-2">
          <Button
            onClick={() => {
              onOpenChange(false);
              if (onContinue) {
                onContinue();
              } else {
                navigate('/modules');
              }
            }}
            size="lg"
            className="w-full rounded-2xl min-h-[3.25rem] h-12 sm:h-14 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm shadow-md shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          >
            <span>Return to All Lessons</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>


 
      </DialogContent>
    </Dialog>
  );
};
