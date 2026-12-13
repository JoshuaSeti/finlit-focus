import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

export interface CertificateCanvasHandle {
  getCanvas: () => HTMLCanvasElement | null;
  getDataUrl: () => string | null;
  isLoaded: () => boolean;
}

interface CertificateCanvasProps {
  moduleSlug: string;
  learnerName: string;
  credentialId: string;
  score?: number;
  issueDate?: string | Date;
  onLoaded?: () => void;
  className?: string;
}

export const CertificateCanvas = forwardRef<CertificateCanvasHandle, CertificateCanvasProps>(({
  moduleSlug,
  learnerName,
  credentialId,
  score = 85,
  issueDate,
  onLoaded,
  className,
}, ref) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const cleanSlug = moduleSlug.replace(/^module-/, 'module-');
  const templatePath = `/certificates/templates/${cleanSlug}.png`;

  const dateObj = issueDate ? new Date(issueDate) : new Date();
  const dateStr = dateObj.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  useImperativeHandle(ref, () => ({
    getCanvas: () => canvasRef.current,
    getDataUrl: () => {
      if (dataUrl) return dataUrl;
      const canvas = canvasRef.current;
      if (!canvas) return null;
      try {
        const url = canvas.toDataURL('image/png');
        setDataUrl(url);
        return url;
      } catch {
        return null;
      }
    },
    isLoaded: () => loaded,
  }));

  useEffect(() => {
    setLoaded(false);
    setLoadError(false);
    setDataUrl(null);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = templatePath;

    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = 2000;
      const H = 1414;
      canvas.width = W;
      canvas.height = H;

      // 1. Template
      ctx.drawImage(img, 0, 0, W, H);

               // 2. Learner Name (Clean Apple SF Pro Bold, matching reference certificate)
      const rawName = learnerName.trim() || 'FinLit Scholar';
      const cleanName = rawName.toUpperCase();
      
      // Proportional scaling: base ~92px on a 2000px canvas
      let nameFontSize = Math.round(W * 0.046); 
      if (cleanName.length > 20) nameFontSize = Math.round(W * 0.038); // ~76px
      if (cleanName.length > 28) nameFontSize = Math.round(W * 0.032); // ~64px
      if (cleanName.length > 36) nameFontSize = Math.round(W * 0.026); // ~52px

      // Refined Bold (700) Apple SF Pro stack
      ctx.font = `700 ${nameFontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", Arial, sans-serif`;
      
      // Auto-fit safety: ensure it never exceeds 72% of canvas width (~1440px)
      const maxWidth = W * 0.72;
      const measured = ctx.measureText(cleanName).width;
      if (measured > maxWidth) {
        nameFontSize = Math.floor(nameFontSize * (maxWidth / measured));
        ctx.font = `700 ${nameFontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", Arial, sans-serif`;
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#14532D';
      ctx.fillText(cleanName, W / 2, H * 0.34);




      // 3. Date & Score Line
      const metaFs = Math.round(W * 0.017); // ~34px
      ctx.font = `600 ${metaFs}px "DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif`;
      ctx.fillStyle = '#334155';
      ctx.textAlign = 'center';
      const metaLine = `FinLit Score: ${score}%   ·   ${dateStr}`;
      ctx.fillText(metaLine, W / 2, H * 0.435);

      // 4. Verification Line
      const credFs = Math.round(W * 0.010); // ~20px
      ctx.font = `500 ${credFs}px ui-monospace, "SF Mono", Menlo, monospace`;
      ctx.fillStyle = '#64748B';
      ctx.textAlign = 'center';
      ctx.fillText(`CREDENTIAL ID: ${credentialId}   ·   VERIFY AT FINLIT-ZM.ORG/VERIFY/${credentialId}`, W / 2, H * 0.978);

      setLoaded(true);
      onLoaded?.();
    };

    img.onerror = () => {
      setLoadError(true);
      console.warn(`Template not found at ${templatePath}`);
    };
  }, [templatePath, learnerName, dateStr, score, credentialId]);

  return (
    <div className={`relative w-full aspect-[2000/1414] rounded-2xl overflow-hidden border border-border/70 bg-black/5 shadow-inner ${className || ''}`}>
      {/* Apple-style Frosted Loading State */}
      {!loaded && !loadError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-card/60 backdrop-blur-sm z-10 transition-opacity duration-300">
          <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center animate-pulse">
            <Loader2 className="w-6 h-6 text-emerald-600 animate-spin" />
          </div>
          <p className="text-xs font-medium text-muted-foreground tracking-wide">
            Rendering your verified credential...
          </p>
        </div>
      )}

      {loadError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4 bg-card/80 text-muted-foreground text-xs">
          Unable to load certificate template.
        </div>
      )}

      <canvas
        ref={canvasRef}
        className={`w-full h-full block object-contain transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
});

CertificateCanvas.displayName = 'CertificateCanvas';
