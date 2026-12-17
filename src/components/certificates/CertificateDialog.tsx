import React, { useRef, useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { generateCredentialId, getLinkedInCertUrl } from '@/lib/credentials';
import { CertificateCanvas, CertificateCanvasHandle } from './CertificateCanvas';
import { Linkedin, Link2, Download, Share2, CheckCircle2, ArrowRight, FileText, Loader2 } from 'lucide-react';

interface CertificateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  learnerName: string;
  score?: number;
  nextModule?: { slug: string; title: string } | null;
  onContinue?: () => void;
}


export const CertificateDialog: React.FC<CertificateDialogProps> = ({
  open,
  onOpenChange,
  slug,
  learnerName,
  score,
  nextModule,
  onContinue,
}) => {
  const canvasHandleRef = useRef<CertificateCanvasHandle | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const cleanSlug = slug.replace(/^module-/, 'module-');
  const credentialId = generateCredentialId(cleanSlug, learnerName);
  const verifyUrl = `https://finlit-zm.org/verify/${credentialId}`;

   const [waSending, setWaSending] = useState(false);
  const [waSent, setWaSent] = useState(false);
  const [waError, setWaError] = useState<string | null>(null);

  const sendToWhatsApp = async () => {
    if (waSent || waSending) return;
    const canvas = canvasHandleRef.current?.getCanvas();
    if (!canvas) return;

    setWaSending(true);
    setWaError(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) return;

      // 1. Save certificate image to storage
      const path = `claimed/${user.id}/${credentialId}.png`;
      await supabase.storage.from('certificates').upload(path, blob, { upsert: true });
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
        setWaError(fnData?.reason || 'Delivery failed');
      } else {
        setWaSent(true);
      }
    } catch (err) {
      console.error('WhatsApp certificate dispatch error:', err);
      setWaError('Delivery failed');
    } finally {
      setWaSending(false);
    }
  };



  // Automatically sends to their WhatsApp when the certificate renders
  useEffect(() => {
    if (open && imageLoaded && !waSent && !waSending) {
      sendToWhatsApp();
    }
  }, [open, imageLoaded]);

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
                text: `🎓 I just earned my official FinLit certificate for ${cleanSlug} with a ${score ?? 85}% score!`,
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
            {score !== undefined ? `Verified Competency Score: ${score}% · FinLit` : 'Verified financial competency · FinLit'}
          </DialogDescription>
        </DialogHeader>

        {/* Shared Certificate Canvas */}
        <CertificateCanvas
          ref={canvasHandleRef}
          moduleSlug={cleanSlug}
          learnerName={learnerName}
          credentialId={credentialId}
          score={score}
          onLoaded={() => setImageLoaded(true)}
        />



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

                {/* WhatsApp Delivery Status Pill / Retry fallback */}
        <div className="flex justify-center pt-1">
          {waSent ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Sent to your WhatsApp!</span>
            </div>
          ) : waSending ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted/60 text-muted-foreground text-xs font-medium">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Sending copy to WhatsApp...</span>
            </div>
          ) : waError ? (
            <Button
              variant="outline"
              size="sm"
              onClick={sendToWhatsApp}
              className="rounded-full gap-1.5 text-xs font-medium border-border/80 hover:bg-muted text-foreground"
            >
              <Share2 className="w-3.5 h-3.5 text-[#25D366]" />
              <span>Retry sending to WhatsApp</span>
            </Button>
          ) : null}
        </div>



            {onContinue && (
          <div className="pt-2">
            <Button
              onClick={onContinue}
              size="lg"
              className="w-full rounded-2xl h-13 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm shadow-md shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
            >
              <span>{nextModule ? `Continue to ${nextModule.title}` : 'Return to FinLit Path'}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        )}

      </DialogContent>
    </Dialog>
  );
};
