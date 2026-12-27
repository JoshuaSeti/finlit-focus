import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import QRCode from 'qrcode'; // npm i qrcode && npm i -D @types/qrcode

export interface CertificateCanvasHandle {
  getCanvas: () => HTMLCanvasElement | null;
  getDataUrl: () => string | null;
  isLoaded: () => boolean;
}

interface CertificateCanvasProps {
  moduleSlug: string;
  learnerName: string;
  credentialId: string;
  score?: number | null;
  issueDate?: string | Date;
  onLoaded?: () => void;
  className?: string;
}

// <draw-start>
/* ────────────────────────────────────────────────────────────────────────────
 * Design tokens
 * Every coordinate below is measured against the 2000 × 1414 template.
 * Tune values here, not inside the drawing code.
 * ──────────────────────────────────────────────────────────────────────────── */
const W = 2000;
const H = 1414;

const SYSTEM_STACK = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", Arial, sans-serif';

/**
 * Recipient-name typeface. Change `NAME_FONT` to switch — nothing else needs touching
 * (but the family must be loaded by your app, see `ensureFonts` / the font <link> in index.html).
 * Each preset carries its own weight and tracking, because optimal tracking differs per typeface.
 * Every stack ends in the system fonts, so a missing web font degrades gracefully.
 */
const NAME_FONTS = {
  inter: { stack: `"Inter", "Inter Display", ${SYSTEM_STACK}`, weight: 700, tracking: -0.015 }, // closest to SF Pro
  manrope: { stack: `"Manrope", ${SYSTEM_STACK}`, weight: 700, tracking: -0.01 },
  jakarta: { stack: `"Plus Jakarta Sans", ${SYSTEM_STACK}`, weight: 700, tracking: -0.01 },
  figtree: { stack: `"Figtree", ${SYSTEM_STACK}`, weight: 600, tracking: -0.01 },
  nunito: { stack: `"Nunito", ${SYSTEM_STACK}`, weight: 800, tracking: 0 }, // rounded, like SF Pro Rounded
  newsreader: { stack: `"Newsreader", Georgia, "Times New Roman", serif`, weight: 700, tracking: 0.02 }, // serif, like New York
  system: { stack: SYSTEM_STACK, weight: 700, tracking: -0.015 }, // previous behaviour: SF Pro on Apple, Arial elsewhere
} as const;
const NAME_FONT = NAME_FONTS.figtree;

/**
 * 'upper' → JOSEPH PETER CHABINGA   (formal, what the certificate used so far)
 * 'title' → Joseph Peter Chabinga   (Apple-style: friendlier, easier to read, true to how the person writes their name)
 */
type NameCase = 'upper' | 'title';
const NAME_CASE: NameCase = 'upper' as NameCase;

const FONT = {
  text: '"DM Sans", -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Arial, sans-serif',
  mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
};

// Apple-style label hierarchy: primary → secondary → tertiary → quaternary
const INK = {
  primary: '#14532D',
  secondary: '#475569',
  tertiary: '#64748B',
  quaternary: '#8B97A8',
  chipFill: 'rgba(20, 83, 45, 0.07)',
  chipStroke: 'rgba(20, 83, 45, 0.14)',
  divider: 'rgba(71, 85, 105, 0.30)',
};

const L = {
  // Recipient name (the hero). The module title below is ~123px; the name matches or beats it.
  nameCenterY: 470, // optically centred between "This certifies that" and the chip
  nameMaxSize: 136, // short names get to be big (all caps)
  nameMaxSizeTitle: 150, // title case has ascenders + lowercase, so the same visual weight needs less size
  nameMinSize: 40,
  nameMaxWidth: 1500, // x ≈ 180 → 1820; the right side is clear, the left crosses the swirl (see halo)
  nameHalo: 0, // 0 = no white knockout; the swirl runs naturally behind the letters

  // Verification QR (drawn per learner; replaces the static QR baked into the template)
  qrX: 28,
  qrY: 28,
  qrModule: 7, // px per module → 231px for a 33-module code, with a 28px (4-module) quiet zone
  qrEraseSize: 240, // white-out of the template's own QR (it occupies x/y 12 → 218)

  // Score + date capsule
  chipCenterY: 618,
  chipHeight: 70,
  chipPadX: 44,
  chipTextSize: 33,

  // Verification footer — flanks the signature block, aligned to its baselines
  sigLineLeft: 778,
  sigLineRight: 1222,
  sigBaselineTop: 1337, // baseline of "Joseph Peter Chabinga"
  sigBaselineBottom: 1371, // baseline of "Executive Director, FinLit Zambia"
  footerGap: 42,
  footerLeftMinX: 480, // clear of the green shape bottom-left
  footerRightMaxX: 1640, // clear of the circle bottom-right
  footerLabelSize: 15,
  footerValueMaxSize: 20,
  footerValueMinSize: 14,
};

const VERIFY_HOST = 'finlit-zm.org/verify';
const QR_COLOR = { finder: '#298A00', data: '#3A9A28' }; // finder green from the template; data a touch deeper for reliable scanning

/* ────────────────────────────────────────────────────────────────────────────
 * Text helpers
 * ──────────────────────────────────────────────────────────────────────────── */
type LSContext = CanvasRenderingContext2D & { letterSpacing?: string };

const hasNativeTracking = (ctx: LSContext) => 'letterSpacing' in ctx;

/** Width of `text` with `trackPx` between glyphs (no trailing space, so centring is exact). */
function trackedWidth(ctx: LSContext, text: string, trackPx: number): number {
  if (!trackPx) return ctx.measureText(text).width;
  if (hasNativeTracking(ctx)) {
    ctx.letterSpacing = `${trackPx}px`;
    const w = ctx.measureText(text).width - trackPx;
    ctx.letterSpacing = '0px';
    return w;
  }
  let w = 0;
  for (const ch of text) w += ctx.measureText(ch).width + trackPx;
  return w - trackPx;
}

/**
 * Draws left-aligned text at `x` with tracking. Falls back to per-glyph drawing where unsupported.
 * `haloPx` > 0 first strokes the glyphs in white, knocking out any artwork behind the letters.
 */
function drawTracked(
  ctx: LSContext,
  text: string,
  x: number,
  baselineY: number,
  trackPx: number,
  haloPx = 0,
) {
  const paint = (t: string, px: number) => {
    if (haloPx) {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineWidth = haloPx * 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeText(t, px, baselineY);
      ctx.restore();
    }
    ctx.fillText(t, px, baselineY);
  };

  if (!trackPx || hasNativeTracking(ctx)) {
    if (trackPx) ctx.letterSpacing = `${trackPx}px`;
    paint(text, x);
    if (trackPx) ctx.letterSpacing = '0px';
    return;
  }
  // Fallback: draw glyph by glyph (all halos first so a halo never clips the neighbouring letter)
  if (haloPx) {
    let hx = x;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineWidth = haloPx * 2;
    ctx.strokeStyle = '#FFFFFF';
    for (const ch of text) {
      ctx.strokeText(ch, hx, baselineY);
      hx += ctx.measureText(ch).width + trackPx;
    }
    ctx.restore();
  }
  let cx = x;
  for (const ch of text) {
    ctx.fillText(ch, cx, baselineY);
    cx += ctx.measureText(ch).width + trackPx;
  }
}

/** Cap height of the current font — lets us centre capitals on a line optically, not by em-box. */
const capHeight = (ctx: CanvasRenderingContext2D) => ctx.measureText('H').actualBoundingBoxAscent;

function pillPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(x + r, y + h);
  ctx.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5);
  ctx.closePath();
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

/**
 * Replaces the template's static QR with one that opens this learner's verification page.
 * Same visual language as the template (round dots, rounded finder squares), drawn from the QR matrix.
 */
function drawVerificationQR(ctx: CanvasRenderingContext2D, credentialId: string) {
  const url = `https://${VERIFY_HOST}/${encodeURIComponent(credentialId)}`;
  const { modules } = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const n = modules.size;
  const m = L.qrModule;
  const x0 = L.qrX;
  const y0 = L.qrY;

  // Erase the template's own QR
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, L.qrEraseSize, L.qrEraseSize);

  const inFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

  // Data modules as round dots
  ctx.fillStyle = QR_COLOR.data;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (inFinder(r, c) || !modules.get(r, c)) continue;
      ctx.beginPath();
      ctx.arc(x0 + (c + 0.5) * m, y0 + (r + 0.5) * m, m * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Finder patterns: rounded ring + rounded core
  const finder = (fx: number, fy: number) => {
    ctx.fillStyle = QR_COLOR.finder;
    roundRectPath(ctx, fx, fy, 7 * m, 7 * m, 2.2 * m);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    roundRectPath(ctx, fx + m, fy + m, 5 * m, 5 * m, 1.4 * m);
    ctx.fill();
    ctx.fillStyle = QR_COLOR.finder;
    roundRectPath(ctx, fx + 2 * m, fy + 2 * m, 3 * m, 3 * m, 1 * m);
    ctx.fill();
  };
  finder(x0, y0);
  finder(x0 + (n - 7) * m, y0);
  finder(x0, y0 + (n - 7) * m);

  // Quiet caption: tells people the code does something
  const ls = L.footerLabelSize;
  const track = 0.16 * ls;
  ctx.font = `600 ${ls}px ${FONT.text}`;
  ctx.fillStyle = INK.quaternary;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const caption = 'SCAN TO VERIFY';
  const cw = trackedWidth(ctx as LSContext, caption, track);
  drawTracked(ctx as LSContext, caption, x0 + (n * m - cw) / 2, y0 + n * m + 32, track);
  ctx.restore();
}

/**
 * Formats the recipient name. Deliberate capitalisation (McDonald, DeShawn, Mwansa-Kapambwe) is respected;
 * only all-lowercase or all-uppercase input gets normalised to Title Case.
 */
function formatName(raw: string, mode: NameCase): string {
  const name = raw.replace(/\s+/g, ' ').trim() || 'FinLit Scholar';
  if (mode === 'upper') return name.toUpperCase();
  const isMixed = name !== name.toLowerCase() && name !== name.toUpperCase();
  if (isMixed) return name;
  return name.toLowerCase().replace(/(^|[\s\-'’.])(\p{L})/gu, (_m, sep: string, ch: string) => sep + ch.toUpperCase());
}

export interface CertificateTextData {
  learnerName: string;
  credentialId: string;
  score?: number | null;
  dateStr: string;
}

/* ────────────────────────────────────────────────────────────────────────────
 * Draws everything that is personal to the learner on top of the template.
 * ──────────────────────────────────────────────────────────────────────────── */
export function drawCertificateText(context: CanvasRenderingContext2D, data: CertificateTextData) {
  const ctx = context as LSContext;
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  /* 0 ── Verification QR (top-left) ─────────────────────────────────────── */
  drawVerificationQR(ctx, data.credentialId);

  /* 1 ── Recipient: as large as the free space allows ───────────────────── */
  const isTitle = NAME_CASE === 'title';
  const name = formatName(data.learnerName, NAME_CASE);
  // Mixed-case text wants slightly tighter tracking than capitals (Apple's tracking tables do the same)
  const nameTracking = isTitle ? Math.min(NAME_FONT.tracking, 0) - 0.005 : NAME_FONT.tracking;
  let nameSize = isTitle ? L.nameMaxSizeTitle : L.nameMaxSize;
  let nameWidth = 0;
  for (;;) {
    ctx.font = `${NAME_FONT.weight} ${nameSize}px ${NAME_FONT.stack}`;
    nameWidth = trackedWidth(ctx, name, nameTracking * nameSize);
    if (nameWidth <= L.nameMaxWidth || nameSize <= L.nameMinSize) break;
    nameSize -= 2;
  }
  ctx.fillStyle = INK.primary;
  drawTracked(
    ctx,
    name,
    (W - nameWidth) / 2,
    // Title case has descenders (p, g, j…) that hang below the baseline, so lift it a touch to stay optically centred
    L.nameCenterY + capHeight(ctx) / 2 - (isTitle ? nameSize * 0.06 : 0),
    nameTracking * nameSize,
    L.nameHalo,
  );

  /* 2 ── Score + date: one quiet capsule, value emphasised, labels receded ─ */
  const cs = L.chipTextSize;
  const hasScore = typeof data.score === 'number' && Number.isFinite(data.score);
  const label = 'FinLit Score';
  const value = hasScore ? `${data.score}%` : '';

  ctx.font = `500 ${cs}px ${FONT.text}`;
  const wLabel = hasScore ? ctx.measureText(label).width : 0;
  const wDate = ctx.measureText(data.dateStr).width;
  const chipCap = capHeight(ctx);
  ctx.font = `700 ${cs}px ${FONT.text}`;
  const wValue = hasScore ? ctx.measureText(value).width : 0;

  const gap = 14;
  const divGap = 30;
  const divW = 2;
  const content = hasScore
    ? wLabel + gap + wValue + divGap + divW + divGap + wDate
    : wDate;
  const chipW = content + L.chipPadX * 2;
  const chipX = (W - chipW) / 2;
  const chipY = L.chipCenterY - L.chipHeight / 2;

  pillPath(ctx, chipX, chipY, chipW, L.chipHeight);
  ctx.fillStyle = INK.chipFill;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = INK.chipStroke;
  ctx.stroke();

  const chipBaseline = L.chipCenterY + chipCap / 2;
  let x = chipX + L.chipPadX;

  if (hasScore) {
    ctx.font = `500 ${cs}px ${FONT.text}`;
    ctx.fillStyle = INK.secondary;
    ctx.fillText(label, x, chipBaseline);
    x += wLabel + gap;

    ctx.font = `700 ${cs}px ${FONT.text}`;
    ctx.fillStyle = INK.primary;
    ctx.fillText(value, x, chipBaseline);
    x += wValue + divGap;

    ctx.fillStyle = INK.divider;
    ctx.fillRect(x, L.chipCenterY - 15, divW, 30);
    x += divW + divGap;
  }

  ctx.font = `500 ${cs}px ${FONT.text}`;
  ctx.fillStyle = INK.secondary;
  ctx.fillText(data.dateStr, x, chipBaseline);

  /* 3 ── Verification: tertiary info, flanking the signature block ─────────
   *   [ CREDENTIAL ID ]  ───── signature ─────  [ VERIFY AT ]
   *   [  FL-2026-…    ]  Joseph Peter Chabinga  [ finlit-zm.org/verify/… ]
   * Rows share baselines with the signatory text, so it reads as one system. */
  const url = `${VERIFY_HOST}/${data.credentialId}`;
  const leftEdge = L.sigLineLeft - L.footerGap; // left column is right-aligned to this
  const rightEdge = L.sigLineRight + L.footerGap; // right column is left-aligned to this
  const leftRoom = leftEdge - L.footerLeftMinX;
  const rightRoom = L.footerRightMaxX - rightEdge;

  // One shared value size for both columns so they stay visually matched.
  let vs = L.footerValueMaxSize;
  while (vs > L.footerValueMinSize) {
    ctx.font = `500 ${vs}px ${FONT.mono}`;
    const a = trackedWidth(ctx, data.credentialId, 0.02 * vs);
    ctx.font = `500 ${vs}px ${FONT.text}`;
    const b = trackedWidth(ctx, url, 0);
    if (a <= leftRoom && b <= rightRoom) break;
    vs -= 0.5;
  }

  const ls = L.footerLabelSize;
  const labelTrack = 0.16 * ls; // small caps want generous positive tracking
  ctx.font = `600 ${ls}px ${FONT.text}`;
  ctx.fillStyle = INK.quaternary;
  const wCred = trackedWidth(ctx, 'CREDENTIAL ID', labelTrack);
  drawTracked(ctx, 'CREDENTIAL ID', leftEdge - wCred, L.sigBaselineTop, labelTrack);
  drawTracked(ctx, 'VERIFY AT', rightEdge, L.sigBaselineTop, labelTrack);

  // Mono for the ID: 0 vs O and 1 vs I stay unambiguous if someone types it in by hand.
  ctx.font = `500 ${vs}px ${FONT.mono}`;
  ctx.fillStyle = INK.tertiary;
  const idTrack = 0.02 * vs;
  const wId = trackedWidth(ctx, data.credentialId, idTrack);
  drawTracked(ctx, data.credentialId, leftEdge - wId, L.sigBaselineBottom, idTrack);

  ctx.font = `500 ${vs}px ${FONT.text}`;
  drawTracked(ctx, url, rightEdge, L.sigBaselineBottom, 0);

  ctx.restore();
}
// <draw-end>

/** Make sure web fonts are ready before measuring, otherwise the first render uses fallback metrics. */
async function ensureFonts() {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.all([
      document.fonts.load('500 33px "DM Sans"'),
      document.fonts.load('600 15px "DM Sans"'),
      document.fonts.load('700 33px "DM Sans"'),
      document.fonts.load(`${NAME_FONT.weight} 120px ${NAME_FONT.stack}`),
    ]);
  } catch {
    /* fall back to the system stack */
  }
}

export const CertificateCanvas = forwardRef<CertificateCanvasHandle, CertificateCanvasProps>(({
  moduleSlug,
  learnerName,
  credentialId,
  score = null,
  issueDate,
  onLoaded,
  className,
}, ref) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);

   const cleanSlug = moduleSlug.startsWith('module-') ? moduleSlug : `module-${moduleSlug}`;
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
    let cancelled = false;
    setLoaded(false);
    setLoadError(false);
    setDataUrl(null);

    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = async () => {
      await ensureFonts();
      if (cancelled) return;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = W;
      canvas.height = H;

      ctx.drawImage(img, 0, 0, W, H); // template
      drawCertificateText(ctx, { learnerName, credentialId, score, dateStr });

      setLoaded(true);
      onLoaded?.();
    };

    img.onerror = () => {
      if (cancelled) return;
      setLoadError(true);
      console.warn(`Template not found at ${templatePath}`);
    };

    img.src = templatePath;
    return () => {
      cancelled = true;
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
            Cooking your Certificate...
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
        role="img"
        aria-label={`Certificate for ${learnerName}.${typeof score === 'number' && Number.isFinite(score) ? ` FinLit score ${score}%,` : ''} issued ${dateStr}. Credential ID ${credentialId}.`}
        className={`w-full h-full block object-contain transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
});

CertificateCanvas.displayName = 'CertificateCanvas';
