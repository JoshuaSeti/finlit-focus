import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';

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
    getDataUrl: () => dataUrl,
    isLoaded: () => loaded,
  }));

  useEffect(() => {
    setLoaded(false);
    setDataUrl(null);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = templatePath;

    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = img.naturalWidth || 2000;
      const H = img.naturalHeight || 1414;
      canvas.width = W;
      canvas.height = H;

      // 1. Draw base template PNG
      ctx.drawImage(img, 0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // 2. Draw Learner Name (Deep Emerald, POS: yPct 0.34, fontPct 0.056)
      let fs = Math.round(W * 0.056);
      ctx.font = `800 ${fs}px "DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif`;
      const cleanName = (learnerName || 'FINLIT SCHOLAR').toUpperCase();
      while (ctx.measureText(cleanName).width > W * 0.72 && fs > 24) {
        fs -= 4;
        ctx.font = `800 ${fs}px "DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif`;
      }
      ctx.fillStyle = '#14532D'; // Deep Emerald
      ctx.fillText(cleanName, W / 2, H * 0.34);

      // 3. Date & Score Line (increased size, crisp slate)
      const metaFs = Math.round(W * 0.017); // ~34px on 2000px canvas
      ctx.font = `600 ${metaFs}px "DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif`;
      ctx.fillStyle = '#334155';
      ctx.textAlign = 'center';
      const metaLine = `FinLit Score: ${score}%   ·   ${dateStr}`;
      ctx.fillText(metaLine, W / 2, H * 0.435);

      // 4. Verification line below the signature block
      const credFs = Math.round(W * 0.010); // ~20px micro-type
      ctx.font = `500 ${credFs}px ui-monospace, "SF Mono", Menlo, monospace`;
      ctx.fillStyle = '#64748B';
      ctx.textAlign = 'center';
      ctx.fillText(`CREDENTIAL ID: ${credentialId}   ·   VERIFY AT FINLIT-ZM.ORG/VERIFY/${credentialId}`, W / 2, H * 0.978);

      try {
        const exportedUrl = canvas.toDataURL('image/png');
        setDataUrl(exportedUrl);
      } catch (err) {
        console.error('Canvas export error:', err);
      }

      setLoaded(true);
      onLoaded?.();
    };

    img.onerror = () => {
      console.warn(`Template not found at ${templatePath}`);
    };
  }, [templatePath, learnerName, dateStr, score, credentialId]);

  return (
    <div className={`w-full rounded-2xl overflow-hidden border border-border/70 bg-black/5 shadow-inner ${className || ''}`}>
      <canvas
        ref={canvasRef}
        className="w-full h-auto block"
        style={{ maxHeight: '52vh', objectFit: 'contain' }}
      />
    </div>
  );
});

CertificateCanvas.displayName = 'CertificateCanvas';
