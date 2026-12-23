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
    downloadImage: (filename = `finlit-vibe-${word?.word?.toLowerCase() || 'match'}.png`) => {
      if (!canvasRef.current) return;
      const a = document.createElement('a');
      a.href = canvasRef.current.toDataURL('image/png');
      a.download = filename;
      a.click();
    }
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !word?.word) return;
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
      bgGrad.addColorStop(0.42, '#0B110E');
      bgGrad.addColorStop(1, '#050706');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // 2. Dual Radial Ambient Glow (Emerald + Nordic Teal)
      const topGlow = ctx.createRadialGradient(W * 0.5, H * 0.24, 80, W * 0.5, H * 0.24, 720);
      topGlow.addColorStop(0, 'rgba(16, 185, 129, 0.18)');
      topGlow.addColorStop(0.5, 'rgba(16, 185, 129, 0.04)');
      topGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, W, H);

      const bottomGlow = ctx.createRadialGradient(W * 0.82, H * 0.82, 60, W * 0.82, H * 0.82, 620);
      bottomGlow.addColorStop(0, 'rgba(20, 184, 166, 0.10)');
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

      // 4. Header: Brand + 2026 Vibe Twin Project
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
        ctx.font = '700 28px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('FINLIT', 100, 130);
      }

      ctx.textAlign = 'right';
      ctx.font = '700 18px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = '#10B981';
      ctx.fillText('2026 VIBE TWIN PROJECT', W - 100, 124);
      ctx.font = '500 14px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillText('ZAMBIA NATIONWIDE EDITION', W - 100, 148);

      // 5. Learner Identification & City
      ctx.textAlign = 'left';
      ctx.font = '600 20px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText(`DECODED FOR: ${(nickname || 'LEARNER').toUpperCase()} • ${(city || 'LUSAKA').toUpperCase()}`, 100, 240);

      // 6. The Big Word Hero Display
      ctx.font = '900 110px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(word.word.toUpperCase(), 100, 370);

      // Phonetic & Part of speech
      ctx.font = '500 26px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = '#10B981';
      ctx.fillText(`${word.phonetic}   •   ${word.partOfSpeech}`, 104, 422);

      // Poetic Definition (Multi-line wrap)
      ctx.font = '400 32px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      const defWords = `"${word.definition}"`.split(' ');
      let defLine = '';
      let defY = 498;
      for (const w of defWords) {
        const testLine = defLine + w + ' ';
        if (ctx.measureText(testLine).width > W - 200 && defLine !== '') {
          ctx.fillText(defLine.trim(), 104, defY);
          defLine = w + ' ';
          defY += 46;
        } else {
          defLine = testLine;
        }
      }
      ctx.fillText(defLine.trim(), 104, defY);

      // 7. Trait Pills
      let pillX = 104;
      const pillY = defY + 48;
      ctx.font = '600 18px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      for (const trait of (word.traits || [])) {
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
      const matrixY = pillY + 100;
      ctx.save();
      roundRectPath(ctx, 100, matrixY, W - 200, 240, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      ctx.font = '700 16px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = '#10B981';
      ctx.fillText('[ FREQUENCY DNA MATRIX ]', 134, matrixY + 44);

      // Simulated Graphic Equalizer Bars
      const eqX = 134;
      const eqY = matrixY + 86;
      const barHeights = [45, 75, 110, 60, 95, 130, 85, 50, 105, 140, 70, 90, 115, 65, 120];
      for (let i = 0; i < barHeights.length; i++) {
        const bx = eqX + i * 18;
        const bh = barHeights[i];
        ctx.save();
        roundRectPath(ctx, bx, eqY + (130 - bh), 10, bh, 5);
        ctx.fillStyle = i % 3 === 0 ? '#10B981' : 'rgba(255, 255, 255, 0.45)';
        ctx.fill();
        ctx.restore();
      }

      // Top Vibe Right Column
      ctx.textAlign = 'left';
      ctx.font = '600 15px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillText('NATIONWIDE RESONANCE', 440, matrixY + 92);

      ctx.font = '800 32px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('Top 4.2% Index', 440, matrixY + 130);

      ctx.font = '500 17px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.fillText(`Acoustic Calibration: ${soundSnippet || 'Soul / Acoustic'}`, 440, matrixY + 168);

      // 9. Money & Decision Reflex Card (Bridges into FinLit Lessons)
      const moneyBoxY = matrixY + 280;
      ctx.save();
      roundRectPath(ctx, 100, moneyBoxY, W - 200, 240, 28);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.04)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      ctx.font = '700 16px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = '#10B981';
      ctx.fillText('[ STREET-SMART MONEY REFLEX ]', 134, moneyBoxY + 44);

      ctx.font = '800 28px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('Calculative Autonomy • Low Peer Impressionability', 134, moneyBoxY + 90);

      ctx.font = '400 20px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.fillText('Your vibe reflex prioritizes personal sovereignty over social validation.', 134, moneyBoxY + 132);
      ctx.fillText('First practical real-world lesson unlocked 100% free on FinLit.', 134, moneyBoxY + 162);

      ctx.font = '700 14px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = '#10B981';
      ctx.fillText('FREE STARTER PASS: GRANTED', 134, moneyBoxY + 204);

      // 10. Curved QR Code Block
      const qrBoxY = moneyBoxY + 280;
      ctx.save();
      roundRectPath(ctx, 100, qrBoxY, W - 200, 230, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      // Generate curved QR code
      const shareUrl = `https://finlit-zm.org/twin?ref=${encodeURIComponent((nickname || 'learner').toLowerCase())}`;
      const qrData = await QRCode.create(shareUrl, { errorCorrectionLevel: 'M' });
      const qrModules = qrData.modules;
      const modCount = qrModules.size;
      const qrRenderSize = 160;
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
      ctx.fillText('Find your vibe twin.', 350, qrBoxY + 86);

      ctx.font = '500 18px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.fillText('Scan or visit link to test your frequency resonance', 350, qrBoxY + 124);

      ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = '#10B981';
      ctx.fillText(`finlit-zm.org/twin?ref=${(nickname || 'learner').toLowerCase()}`, 350, qrBoxY + 172);

      // 11. Footer Watermark
      ctx.textAlign = 'center';
      ctx.font = '500 15px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillText('FinLit • Learn it. Earn it. Lead it. • finlit-zm.org', W / 2, H - 90);

      if (onGenerated) {
        onGenerated(canvas.toDataURL('image/png'));
      }
    };

    draw();
  }, [nickname, city, ageBracket, word, soundSnippet, onGenerated]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed -left-[9999px] -top-[9999px] opacity-0 pointer-events-none"
      style={{ width: 1080, height: 1920 }}
    />
  );
});

FrequencyCardCanvas.displayName = 'FrequencyCardCanvas';
