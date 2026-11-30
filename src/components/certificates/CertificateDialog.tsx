import React, { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Download, Share2, CheckCircle2, ArrowRight } from 'lucide-react';

interface CertificateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  learnerName: string;
  onContinue?: () => void;
}

export const CertificateDialog: React.FC<CertificateDialogProps> = ({
  open,
  onOpenChange,
  slug,
  learnerName,
  onContinue,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const cleanSlug = slug.replace(/^module-/, 'module-');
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

      // 3. Draw Issue Date (POS: yPct 0.435, fontPct 0.016)
      const dateFs = Math.round(W * 0.016);
      ctx.font = `500 ${dateFs}px "DM Mono", monospace`;
      ctx.fillStyle = '#6B7280';
      ctx.fillText(dateStr, W / 2, H * 0.435);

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
  }, [open, templatePath, learnerName, dateStr]);

  const handleDownload = () => {
    if (!downloadUrl) return;
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `FinLit_Certificate_${cleanSlug}_${learnerName.replace(/\s+/g, '_')}.png`;
    a.click();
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
                text: `🎓 Yooooo, I just earned my FinLit Zambia certificate for ${cleanSlug}!`,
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
    const msg = encodeURIComponent(
      `🎓 Yooooo, I just earned my official FinLit Zambia Certificate for ${cleanSlug.toUpperCase()}!\n\nLearn and earn your own free at https://finlit-zm.org 🇿🇲`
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
            Verified financial competency · FinLit
          </DialogDescription>
        </DialogHeader>

        {/* Live Canvas Preview */}
        <div className="w-full rounded-2xl overflow-hidden border border-border bg-black/5 shadow-inner">
          <canvas
            ref={canvasRef}
            className="w-full h-auto block"
            style={{ maxHeight: '55vh', objectFit: 'contain' }}
          />
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <Button
            onClick={handleDownload}
            disabled={!imageLoaded}
            className="rounded-full gap-2 font-medium"
          >
            <Download className="w-4 h-4" />
            <span>Download Image</span>
          </Button>

          <Button
            variant="outline"
            onClick={handleShare}
            disabled={!imageLoaded}
            className="rounded-full gap-2 font-medium"
          >
            <Share2 className="w-4 h-4" />
            <span>Share Certificate</span>
          </Button>
        </div>

        {onContinue && (
          <Button
            variant="ghost"
            onClick={onContinue}
            className="w-full rounded-full gap-2 text-muted-foreground hover:text-foreground"
          >
            <span>Continue to Lessons</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
};
