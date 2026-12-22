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

      // 3. Apple Frosted Inner Border Chassis
      ctx.save();
      roundRectPath(ctx, 48, 48, W - 96, H - 96, 44);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // 4. Header: Brand + 2026 Frequency Project
      try {
        const logoImg = new Image();
        logoImg.crossOrigin = 'anonymous';
        logoImg.src = finlitLogo;
        await new Promise((resolve) => {
          logoImg.onload = resolve;
          logoImg.onerror = resolve;
        });
        if (logoImg.width > 0) {
          ctx.drawImage(logoImg, 100, 100, 130, 42);
        }
      } catch {
        // Fallback text
        ctx.font = '700 28px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('FINLIT', 100, 130);
      }

      ctx.textAlign = 'right';
      ctx.font = '600 18px -apple-system, BlinkMacSystemFont, "SF Pro Text", monospace';
      ctx.fillStyle = '#10B981';
      ctx.fillText('2026 FREQUENCY PROJECT', W - 100, 124);
      ctx.font = '500 14px -apple-system, BlinkMacSystemFont, "SF Pro Text", monospace';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillText('ZAMBIA NATIONWIDE EDITION', W - 100, 148);

      // 5. Learner Identification & City
      ctx.textAlign = 'left';
      ctx.font = '600 20px -apple-system, BlinkMacSystemFont, "SF Pro Text", monospace';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText(`DECODED FOR: ${nickname.toUpperCase()} • ${city.toUpperCase()}`, 100, 240);

      // 6. The Big Word Hero Display
      ctx.font = '900 112px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(word.word.toUpperCase(), 100, 380);

      // Phonetic & Part of speech
      ctx.font = '500 26px -apple-system, BlinkMacSystemFont, "SF Pro Text", monospace';
      ctx.fillStyle = '#10B981';
      ctx.fillText(`${word.phonetic}   •   ${word.partOfSpeech}`, 104, 430);

      // Poetic Definition (Multi-line wrap)
      ctx.font = '400 32px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      const defWords = `"${word.definition}"`.split(' ');
      let defLine = '';
      let defY = 510;
      for (const w of defWords) {
        const testLine = defLine + w + ' ';
        if (ctx.measureText(testLine).width > W - 200 && defLine !== '') {
          ctx.fillText(defLine.trim(), 104, defY);
          defLine = w + ' ';
          defY += 48;
        } else {
          defLine = testLine;
        }
      }
      ctx.fillText(defLine.trim(), 104, defY);

      // 7. Trait Pills
      let pillX = 104;
      const pillY = defY + 54;
      ctx.font = '600 18px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      for (const trait of word.traits) {
        const textWidth = ctx.measureText(trait).width;
        const pillWidth = textWidth + 32;
        ctx.save();
        roundRectPath(ctx, pillX, pillY, pillWidth, 42, 21);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.fillText(trait, pillX + 16, pillY + 27);
        ctx.restore();
        pillX += pillWidth + 14;
      }

      // 8. Frequency DNA Matrix Box (Equalizer + Vibe)
      const matrixY = pillY + 110;
      ctx.save();
      roundRectPath(ctx, 100, matrixY, W - 200, 260, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      ctx.font = '700 16px -apple-system, BlinkMacSystemFont, "SF Pro Text", monospace';
      ctx.fillStyle = '#10B981';
      ctx.fillText('[ FREQUENCY DNA MATRIX ]', 134, matrixY + 48);

      // Simulated Graphic Equalizer Bars
      const eqX = 134;
      const eqY = matrixY + 100;
      const barHeights = [45, 75, 110, 60, 95, 130, 85, 50, 105, 140, 70, 90, 115, 65, 120];
      for (let i = 0; i < barHeights.length; i++) {
        const bx = eqX + i * 18;
        const bh = barHeights[i];
        ctx.save();
        roundRectPath(ctx, bx, eqY + (140 - bh), 10, bh, 5);
        ctx.fillStyle = i % 3 === 0 ? '#10B981' : 'rgba(255, 255, 255, 0.45)';
        ctx.fill();
        ctx.restore();
      }

      // Top Vibe Right Column
      ctx.textAlign = 'left';
      ctx.font = '600 16px -apple-system, BlinkMacSystemFont, "SF Pro Text", monospace';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillText('NATIONWIDE RESONANCE', 440, matrixY + 98);

      ctx.font = '800 32px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('Top 4.2% Index', 440, matrixY + 138);

      ctx.font = '500 18px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.fillText(`Acoustic Profile: ${soundSnippet}`, 440, matrixY + 180);

      // 9. Curved QR Code Block
      const qrBoxY = matrixY + 320;
      ctx.save();
      roundRectPath(ctx, 100, qrBoxY, W - 200, 240, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      // Generate curved QR code
      const shareUrl = `https://finlit-zm.org/twin?ref=${encodeURIComponent(nickname.toLowerCase())}`;
      const qrData = await QRCode.create(shareUrl, { errorCorrectionLevel: 'M' });
      const qrModules = qrData.modules;
      const modCount = qrModules.size;
      const qrRenderSize = 170;
      const mSize = qrRenderSize / modCount;
      const qrStartX = 140;
      const qrStartY = qrBoxY + 35;

      ctx.fillStyle = '#FFFFFF';
      for (let r = 0; r < modCount; r++) {
        for (let c = 0; c < modCount; c++) {
          if (qrModules.get(r, c)) {
            const isFinder =
              (r < 7 && c < 7) ||
              (r < 7 && c >= modCount - 7) ||
              (r >= modCount - 7 && c < 7);

            if (isFinder) {
              ctx.save();
              roundRectPath(ctx, qrStartX + c * mSize, qrStartY + r * mSize, mSize, mSize, 2);
              ctx.fill();
              ctx.restore();
            } else {
              ctx.beginPath();
              ctx.arc(
                qrStartX + (c + 0.5) * mSize,
                qrStartY + (r + 0.5) * mSize,
                mSize * 0.42,
                0,
                Math.PI * 2
              );
              ctx.fill();
            }
          }
        }
      }

      ctx.textAlign = 'left';
      ctx.font = '800 28px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('Find your twin frequency.', 370, qrBoxY + 95);

      ctx.font = '500 18px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.fillText('Scan or tap link to take the frequency test', 370, qrBoxY + 138);

      ctx.font = '700 21px -apple-system, BlinkMacSystemFont, "SF Pro Text", monospace';
      ctx.fillStyle = '#10B981';
      ctx.fillText(`finlit-zm.org/twin?ref=${nickname.toLowerCase()}`, 370, qrBoxY + 190);

      if (onGenerated) {
        onGenerated(canvas.toDataURL('image/png'));
      }
    };

    draw();
  }, [nickname, city, ageBracket, word, soundSnippet, onGenerated]);

  // Rendered offscreen rather than hidden so Safari/WebKit renders reliably
  return (
    <canvas
      ref={canvasRef}
      className="fixed -left-[9999px] -top-[9999px] opacity-0 pointer-events-none"
      style={{ width: 1080, height: 1920 }}
    />
  );
});

FrequencyCardCanvas.displayName = 'FrequencyCardCanvas';
