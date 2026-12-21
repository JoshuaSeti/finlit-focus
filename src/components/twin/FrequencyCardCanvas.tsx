import React, { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import QRCode from 'qrcode';
import finlitLogo from '@/assets/finlit-logo.png';
import type { FrequencyWord } from '@/data/frequencyWords';

export interface FrequencyCardHandle {
  getDataUrl: () => string | null;
  downloadImage: (filename?: string) => void;
}

interface Props {
  nickname: string;
  city: string;
  ageBracket: string;
  word: FrequencyWord;
  soundSnippet: string;
  onGenerated?: (dataUrl: string) => void;
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export const FrequencyCardCanvas = forwardRef<FrequencyCardHandle, Props>(({
  nickname,
  city,
  ageBracket,
  word,
  soundSnippet,
  onGenerated,
}, ref) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useImperativeHandle(ref, () => ({
    getDataUrl: () => canvasRef.current ? canvasRef.current.toDataURL('image/png') : null,
    downloadImage: (filename = `finlit-frequency-${word.word.toLowerCase()}.png`) => {
      if (!canvasRef.current) return;
      const a = document.createElement('a');
      a.href = canvasRef.current.toDataURL('image/png');
      a.download = filename;
      a.click();
    }
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1920;
    canvas.width = W;
    canvas.height = H;

    const draw = async () => {
      // 1. Deep Obsidian Wrapped Canvas
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, '#070908');
      bgGrad.addColorStop(0.45, '#0B110E');
      bgGrad.addColorStop(1, '#050706');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // 2. Dual Radial Ambient Glow (Emerald + Nordic Teal)
      const topGlow = ctx.createRadialGradient(W * 0.5, H * 0.28, 60, W * 0.5, H * 0.28, 680);
      topGlow.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
      topGlow.addColorStop(0.5, 'rgba(16, 185, 129, 0.04)');
      topGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, W, H);

      const bottomGlow = ctx.createRadialGradient(W * 0.8, H * 0.85, 40, W * 0.8, H * 0.85, 500);
      bottomGlow.addColorStop(0, 'rgba(20, 184, 166, 0.08)');
      bottomGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bottomGlow;
      ctx.fillRect(0, 0, W, H);

      // 3. Apple Frosted Outer Perimeter Border
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
      ctx.lineWidth = 2;
      roundRectPath(ctx, 56, 56, W - 112, H - 112, 32);
      ctx.stroke();
      ctx.restore();

      // 4. Header: FinLit Logo + Wrapped Season Badge
      const logoImg = new Image();
      logoImg.crossOrigin = 'anonymous';
      await new Promise<void>((resolve) => {
        logoImg.onload = () => resolve();
        logoImg.onerror = () => resolve();
        logoImg.src = finlitLogo;
      });

      if (logoImg.complete && logoImg.naturalWidth > 0) {
        ctx.drawImage(logoImg, 96, 96, 150, (150 * logoImg.naturalHeight) / logoImg.naturalWidth);
      }

      ctx.font = '700 20px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.textAlign = 'right';
      ctx.fillText('2026 FREQUENCY PROJECT', W - 96, 125);

      ctx.font = '600 18px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = '#10B981';
      ctx.fillText('ZAMBIA EDITION', W - 96, 154);

      // 5. Learner Identification & Region Pill
      ctx.textAlign = 'left';
      ctx.font = '800 36px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(nickname.toUpperCase(), 96, 310);

      ctx.font = '500 22px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText(`${city.toUpperCase()}  •  ${ageBracket}  •  NATIONWIDE MATCH ACTIVE`, 96, 348);

      // Divider Line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(96, 384);
      ctx.lineTo(W - 96, 384);
      ctx.stroke();

      // 6. Primary Editorial Word
      ctx.font = '900 92px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(word.word.toUpperCase(), 96, 510);

      // Phonetic & Grammatical Class
      ctx.font = '500 28px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = '#10B981';
      ctx.fillText(`${word.phonetic}   •   ${word.partOfSpeech}`, 96, 560);

      // Wrapped Definition
      ctx.font = '400 30px -apple-system, BlinkMacSystemFont, "SF Pro Text", Georgia, serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      const wrapText = (text: string, x: number, y: number, maxWidth: number, lineHeight: number) => {
        const words = text.split(' ');
        let line = '';
        let curY = y;
        for (let n = 0; n < words.length; n++) {
          const testLine = line + words[n] + ' ';
          const metrics = ctx.measureText(testLine);
          if (metrics.width > maxWidth && n > 0) {
            ctx.fillText(line, x, curY);
            line = words[n] + ' ';
            curY += lineHeight;
          } else {
            line = testLine;
          }
        }
        ctx.fillText(line, x, curY);
        return curY;
      };

      const defEndY = wrapText(`"${word.definition}"`, 96, 625, W - 192, 46);

      // 7. Spotify Wrapped Style Equalizer Bars & DNA Matrix
      const dnaBoxY = defEndY + 60;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      roundRectPath(ctx, 96, dnaBoxY, W - 192, 280, 24);
      ctx.fill();
      ctx.stroke();

      // Micro Soundwave bars (Top right of DNA box)
      const barHeights = [28, 48, 18, 36, 54, 24, 40, 16, 44, 30];
      const barStartX = W - 240;
      barHeights.forEach((h, i) => {
        ctx.fillStyle = i % 2 === 0 ? '#10B981' : 'rgba(255, 255, 255, 0.4)';
        roundRectPath(ctx, barStartX + i * 11, dnaBoxY + 54 - h / 2, 5, h, 2);
        ctx.fill();
      });

      ctx.font = '700 20px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fillText('FREQUENCY DNA MATRIX', 132, dnaBoxY + 50);

      ctx.font = '400 24px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fillText(`• Soundcheck Rotation: ${soundSnippet}`, 132, dnaBoxY + 104);
      ctx.fillText(`• Defining Instinct: ${word.traits[0]}`, 132, dnaBoxY + 154);
      ctx.fillText(`• Capital Instinct: ${word.traits[1] ?? 'Protects capital under pressure'}`, 132, dnaBoxY + 204);

      // Rarity Pill
      ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
      roundRectPath(ctx, 132, dnaBoxY + 224, 380, 36, 8);
      ctx.fill();
      ctx.font = '700 16px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = '#10B981';
      ctx.fillText('TOP 4.2% NATIONWIDE RESONANCE', 148, dnaBoxY + 248);

      // 8. Curved Certificate-Style QR Code Footer Card
      const qrBoxY = H - 420;
      ctx.fillStyle = 'rgba(16, 185, 129, 0.05)';
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.22)';
      roundRectPath(ctx, 96, qrBoxY, W - 192, 280, 32);
      ctx.fill();
      ctx.stroke();

      // Render Curved QR Code exactly like CertificateCanvas.tsx
      const shareUrl = `https://finlit-zm.org/twin?ref=${encodeURIComponent(nickname.toLowerCase())}`;
      try {
        const qr = QRCode.create(shareUrl, { errorCorrectionLevel: 'M' });
        const n = qr.modules.size;
        const m = 5.6; // Module pixel size
        const x0 = 136;
        const y0 = qrBoxY + (280 - n * m) / 2;

        const inFinder = (r: number, c: number) =>
          (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

        // A. Data modules as circular dots
        ctx.fillStyle = '#10B981';
        for (let r = 0; r < n; r++) {
          for (let c = 0; c < n; c++) {
            if (inFinder(r, c) || !qr.modules.get(r, c)) continue;
            ctx.beginPath();
            ctx.arc(x0 + (c + 0.5) * m, y0 + (r + 0.5) * m, m * 0.42, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // B. Curved Finder Patterns (rounded ring + rounded core)
        const drawFinder = (fx: number, fy: number) => {
          ctx.fillStyle = '#10B981';
          roundRectPath(ctx, fx, fy, 7 * m, 7 * m, 2.2 * m);
          ctx.fill();
          ctx.fillStyle = '#070908'; // punch-out matching dark background
          roundRectPath(ctx, fx + m, fy + m, 5 * m, 5 * m, 1.4 * m);
          ctx.fill();
          ctx.fillStyle = '#10B981';
          roundRectPath(ctx, fx + 2 * m, fy + 2 * m, 3 * m, 3 * m, 1 * m);
          ctx.fill();
        };

        drawFinder(x0, y0);
        drawFinder(x0 + (n - 7) * m, y0);
        drawFinder(x0, y0 + (n - 7) * m);
      } catch (err) {
        console.error('Curved QR code generation error:', err);
      }

      // QR Code Labels
      ctx.textAlign = 'left';
      ctx.font = '800 28px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('Find your twin frequency.', 370, qrBoxY + 95);

      ctx.font = '400 21px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.fillText('Scan or tap link to take the frequency test', 370, qrBoxY + 138);

      ctx.font = '700 21px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = '#10B981';
      ctx.fillText(`finlit-zm.org/twin?ref=${nickname.toLowerCase()}`, 370, qrBoxY + 190);

      if (onGenerated) {
        onGenerated(canvas.toDataURL('image/png'));
      }
    };

    draw();
  }, [nickname, city, ageBracket, word, soundSnippet, onGenerated]);

  return (
    <canvas
      ref={canvasRef}
      className="hidden"
      style={{ width: 1080, height: 1920 }}
    />
  );
});

FrequencyCardCanvas.displayName = 'FrequencyCardCanvas';
