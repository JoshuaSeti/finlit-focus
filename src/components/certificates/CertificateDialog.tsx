import React, { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { generateCredentialId, getLinkedInCertUrl } from '@/lib/credentials';
import { Linkedin, Link2 } from 'lucide-react';
import { Download, Share2, CheckCircle2, ArrowRight, FileText, Loader2 } from 'lucide-react';

interface CertificateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  learnerName: string;
  score?: number;
  onContinue?: () => void;
}

export const CertificateDialog: React.FC<CertificateDialogProps> = ({
  open,
  onOpenChange,
  slug,
  learnerName,
  score,
  onContinue,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const cleanSlug = slug.replace(/^module-/, 'module-');
  const credentialId = generateCredentialId(cleanSlug, learnerName);
  const verifyUrl = `https://finlit-zm.org/verify/${credentialId}`;
  const [copiedLink, setCopiedLink] = useState(false);
  const templatePath = `/certificates/templates/${cleanSlug}.png`;
  const dateStr = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  useEffect(() => {
    if (!open) {
      setImageLoaded(false);
      setDownloadUrl(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = templatePath;

    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = img.naturalWidth || 1920;
      const H = img.naturalHeight || 1080;
      canvas.width = W;
      canvas.height = H;

      // 1. Draw base template
      ctx.drawImage(img, 0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // 2. Draw Learner Name (POS: yPct 0.34, fontPct 0.056)
      let fs = Math.round(W * 0.056);
      ctx.font = `800 ${fs}px "DM Sans", Arial, sans-serif`;
      while (ctx.measureText(learnerName.toUpperCase()).width > W * 0.72 && fs > 24) {
        fs -= 4;
        ctx.font = `800 ${fs}px "DM Sans", Arial, sans-serif`;
      }
      ctx.fillStyle = '#14532D'; // Deep Emerald
      ctx.fillText(learnerName.toUpperCase(), W / 2, H * 0.34);

           // 3. Date & Score Line (increased size, dedicated typography, centered between name and description)
      const metaFs = Math.round(W * 0.017); // ~34px on 2000px canvas (was ~23px)
      ctx.font = `600 ${metaFs}px "DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif`;
      ctx.fillStyle = '#334155'; // Clean slate for crisp legibility
      ctx.textAlign = 'center';
      const displayScore = score ?? 85;
      const metaLine = `FinLit Score: ${displayScore}%   ·   ${dateStr}`;
      ctx.fillText(metaLine, W / 2, H * 0.435);

      // 4. Verification line shifted down below the signature block
      const credFs = Math.round(W * 0.010); // ~20px crisp micro-type
      ctx.font = `500 ${credFs}px ui-monospace, "SF Mono", Menlo, monospace`;
      ctx.fillStyle = '#64748B'; // Muted slate
      ctx.textAlign = 'center';
      // Shifted from H * 0.94 down to H * 0.978 to clear the signature block completely
      ctx.fillText(`CREDENTIAL ID: ${credentialId}   ·   VERIFY AT FINLIT-ZM.ORG/VERIFY/${credentialId}`, W / 2, H * 0.978);
    
      try {
        const dataUrl = canvas.toDataURL('image/png');
        setDownloadUrl(dataUrl);
      } catch (err) {
        console.error('Canvas export error:', err);
      }
      setImageLoaded(true);
    };

    img.onerror = () => {
      console.warn(`Template not found at ${templatePath}, falling back to default.`);
    };
  }, [open, templatePath, learnerName, dateStr, score]);

  // PDF Export using dynamically loaded jsPDF
  const handleDownloadPdf = async () => {
    const canvas = canvasRef.current;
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
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const url = downloadUrl || canvas.toDataURL('image/png');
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
    const canvas = canvasRef.current;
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
      `🎓 I just earned my official FinLit Zambia Certificate for ${cleanSlug.toUpperCase()}${scoreText}!\n\nEarn your own for free at https://finlit-zm.org 🇿🇲`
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
            {score !== undefined ? `Verified Competency Score: ${score}% · FinLit Zambia` : 'Verified financial competency · FinLit Zambia'}
          </DialogDescription>
        </DialogHeader>
        </DialogHeader>

        {/* Live Certificate Canvas Preview */}
        <div className="w-full rounded-2xl overflow-hidden border border-border bg-black/5 shadow-inner">
          <canvas
            ref={canvasRef}
            className="w-full h-auto block"
            style={{ maxHeight: '52vh', objectFit: 'contain' }}
          />
        </div>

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
   

        {onContinue && (
          <Button
            variant="ghost"
            onClick={onContinue}
            className="w-full rounded-full gap-2 text-muted-foreground hover:text-foreground pt-1"
          >
            <span>Continue to Lessons</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
};
