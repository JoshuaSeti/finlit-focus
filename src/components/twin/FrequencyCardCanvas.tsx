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
      // 1. Deep Midnight Charcoal / Obsidian Background
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, '#090B0A');
      bgGrad.addColorStop(0.5, '#0E1311');
      bgGrad.addColorStop(1, '#060807');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // 2. Ambient Emerald Glow (Subtle Apple-style mesh)
      const glow = ctx.createRadialGradient(W * 0.5, H * 0.35, 80, W * 0.5, H * 0.35, 620);
      glow.addColorStop(0, 'rgba(16, 185, 129, 0.12)');
      glow.addColorStop(0.6, 'rgba(16, 185, 129, 0.03)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      // 3. Crisp Frosted Card Container (Inset Border)
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 2;
      ctx.strokeRect(64, 64, W - 128, H - 128);
      ctx.restore();

      // 4. FinLit Logo (Top Left Corner)
      const logoImg = new Image();
      logoImg.crossOrigin = 'anonymous';
      await new Promise<void>((resolve) => {
        logoImg.onload = () => resolve();
        logoImg.onerror = () => resolve();
        logoImg.src = finlitLogo;
      });

      if (logoImg.complete && logoImg.naturalWidth > 0) {
        ctx.drawImage(logoImg, 100, 100, 160, (160 * logoImg.naturalHeight) / logoImg.naturalWidth);
      }

      // Top Right Category Header
      ctx.font = '600 24px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.textAlign = 'right';
      ctx.fillText('THE FREQUENCY PROJECT', W - 100, 130);

      ctx.font = '500 20px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = '#10B981';
      ctx.fillText('FINLIT ZAMBIA', W - 100, 162);

      // 5. Learner Name & City Pill
      ctx.textAlign = 'left';
      ctx.font = '700 38px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(nickname.toUpperCase(), 100, 360);

      ctx.font = '500 24px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText(`${city} • ${ageBracket}`, 100, 400);

      // Thin divider
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(100, 440);
      ctx.lineTo(W - 100, 440);
      ctx.stroke();

      // 6. The Big Word (Apple Typography)
      ctx.font = '800 84px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(word.word.toUpperCase(), 100, 560);

      // Phonetic & Part of speech
      ctx.font = '400 28px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = '#10B981';
      ctx.fillText(`${word.phonetic}   •   ${word.partOfSpeech}`, 100, 610);

      // Poetic Definition (Multi-line wrap)
      ctx.font = '400 32px -apple-system, BlinkMacSystemFont, "SF Pro Text", serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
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

      const defEndY = wrapText(`"${word.definition}"`, 100, 680, W - 200, 48);

      // 7. Frequency Traits Box
      const traitBoxY = defEndY + 70;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.beginPath();
      ctx.roundRect(100, traitBoxY, W - 200, 240, 24);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fillText('FREQUENCY DNA', 132, traitBoxY + 48);

      ctx.font = '400 26px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fillText(`• Sound: ${soundSnippet}`, 132, traitBoxY + 98);
      ctx.fillText(`• Trait: ${word.traits[0]}`, 132, traitBoxY + 146);
      ctx.fillText(`• Reflex: ${word.traits[1] ?? 'Protects capital'}`, 132, traitBoxY + 194);

      // 8. QR Code Footer Card
      const qrBoxY = H - 380;
      ctx.fillStyle = 'rgba(16, 185, 129, 0.06)';
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.2)';
      ctx.beginPath();
      ctx.roundRect(100, qrBoxY, W - 200, 240, 28);
      ctx.fill();
      ctx.stroke();

      // Generate QR Code
      const shareUrl = `https://finlit-zm.org/twin?ref=${encodeURIComponent(nickname.toLowerCase())}`;
      try {
        const qrData = await QRCode.toDataURL(shareUrl, {
          margin: 1,
          width: 170,
          color: { dark: '#10B981', light: '#00000000' }
        });
        const qrImg = new Image();
        qrImg.src = qrData;
        await new Promise<void>((r) => { qrImg.onload = () => r(); });
        ctx.drawImage(qrImg, 136, qrBoxY + 35, 170, 170);
      } catch (err) {
        console.error('QR code generation error:', err);
      }

      ctx.textAlign = 'left';
      ctx.font = '700 30px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('See if you match this word.', 340, qrBoxY + 85);

      ctx.font = '400 22px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.fillText('Scan or tap link to test your frequency', 340, qrBoxY + 125);

      ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.fillStyle = '#10B981';
      ctx.fillText(`finlit-zm.org/twin?ref=${nickname.toLowerCase()}`, 340, qrBoxY + 175);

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
