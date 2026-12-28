// Card layouts on a 1080x1920 canvas, centred on x=540. Coordinates follow the design templates.
import QRCode from 'qrcode';

const SANS = 'Inter, system-ui, sans-serif';
const CHUNKY = '"Lilita One", Inter, sans-serif';
const SERIF = '"Cormorant Garamond", Georgia, serif';

const image = (src: string) => new Promise<HTMLImageElement | null>((resolve) => {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  img.src = src;
});

async function start(background: string) {
  if (!document.getElementById('card-fonts')) {
    const link = Object.assign(document.createElement('link'), { id: 'card-fonts', rel: 'stylesheet',
      href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&family=DM+Sans:wght@400;700&family=Libre+Franklin:wght@900&family=Lilita+One&family=Caveat:wght@700&family=Cormorant+Garamond:ital,wght@0,500;0,700;1,500&display=swap' });
    await new Promise((done) => { link.onload = link.onerror = done; document.head.appendChild(link); });
  }
  await Promise.all([`700 96px Inter`, `400 36px Inter`, `700 170px "Cormorant Garamond"`, `italic 500 44px "Cormorant Garamond"`, `500 56px "Cormorant Garamond"`]
    .map((f) => document.fonts.load(f).catch(() => [])));
  const canvas = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 });
  const ctx = canvas.getContext('2d')!;
  const bg = await image(background);
  if (!bg) throw new Error('Card background missing');
  ctx.drawImage(bg, 0, 0, 1080, 1920);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  return { canvas, ctx };
}

/** One line, shrunk until it fits. */
function line(ctx: CanvasRenderingContext2D, text: string, y: number, size: number, color: string,
  { weight = 400, font = SANS, max = 936, x = 540 } = {}) {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${font}`; } while (ctx.measureText(text).width > max && --s > 20);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/** Centred wrapped text inside a box; shrinks to fit the line limit. */
function block(ctx: CanvasRenderingContext2D, text: string, top: number, bottom: number, size: number, maxLines: number, font: string) {
  let s = size, lines: string[] = [];
  do {
    ctx.font = `500 ${s}px ${font}`;
    lines = [''];
    for (const word of text.split(' ')) {
      const next = `${lines[lines.length - 1]} ${word}`.trim();
      if (ctx.measureText(next).width > 720 && lines[lines.length - 1]) lines.push(word);
      else lines[lines.length - 1] = next;
    }
  } while (lines.length > maxLines && --s > 33);
  ctx.fillStyle = '#111111';
  const mid = (top + bottom) / 2 - ((lines.length - 1) * s * 1.1) / 2;
  lines.forEach((l, i) => ctx.fillText(l, 540, mid + i * s * 1.1));
}

async function qr(ctx: CanvasRenderingContext2D, url: string, x: number, y: number, size: number) {
  const img = await image(await QRCode.toDataURL(url, { margin: 1, width: size }));
  if (img) ctx.drawImage(img, x, y, size, size);
}

/** Fonts people can choose for their name. */
export const NAME_FONTS: Record<string, { label: string; weight: number; family: string }> = {
  bold: { label: 'Bold', weight: 900, family: '"Libre Franklin", sans-serif' },
  classic: { label: 'Classic', weight: 700, family: '"Cormorant Garamond", serif' },
  script: { label: 'Script', weight: 700, family: 'Caveat, cursive' },
  bubble: { label: 'Bubble', weight: 400, family: '"Lilita One", sans-serif' },
  clean: { label: 'Clean', weight: 700, family: '"DM Sans", sans-serif' },
};

/** The blank middle of the template, where people sign. */
export const SIGN_AREA = { x: 120, y: 930, w: 840, h: 560 };

/** The 2026 sign-out card: name, word, meaning and signature on the template. */
export async function drawTwinCard(c: { name: string; word: string; pronunciation: string; definition: string; emoji?: string; signature?: string; nameColor?: string; nameFont?: string }) {
  const { canvas, ctx } = await start('/cards/twin.png');
  const grey = '#535551', DM = '"DM Sans", Inter, sans-serif';
  await Promise.all([`700 74px ${DM}`, '900 200px "Libre Franklin"'].map((f) => document.fonts.load(f).catch(() => [])));
  const face = NAME_FONTS[c.nameFont || 'bold'] ?? NAME_FONTS.bold;
  await document.fonts.load(`${face.weight} 200px ${face.family}`).catch(() => []);
  line(ctx, c.name.toUpperCase(), 452, 200, c.nameColor || grey, { weight: face.weight, font: face.family, max: 775 });

  ctx.textAlign = 'left';
  line(ctx, [c.word, c.emoji].filter(Boolean).join(' '), 697, 74, grey, { weight: 700, font: DM, max: 750, x: 167 });
  line(ctx, c.pronunciation, 761, 34, grey, { weight: 700, font: DM, max: 750, x: 167 });
  ctx.font = `400 31px ${DM}`;
  const lines = [''];
  for (const word of c.definition.split(' ')) {
    const next = `${lines[lines.length - 1]} ${word}`.trim();
    if (ctx.measureText(next).width > 750 && lines[lines.length - 1]) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  ctx.fillStyle = grey;
  lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, 167, 822 + i * 36));

  // Signed across the middle, over the lettering, like signing a shirt.
  const signature = c.signature ? await image(c.signature) : null;
  if (signature) ctx.drawImage(signature, SIGN_AREA.x, SIGN_AREA.y, SIGN_AREA.w, SIGN_AREA.h);
  return canvas.toDataURL('image/png');
}

export async function drawProfileCard(c: { name: string; town?: string; bio?: string; photo?: string; streak: number; lessons: number; mood: string; url: string }) {
  const { canvas, ctx } = await start('/cards/profile.png');
  const [first, ...rest] = c.name.trim().split(/\s+/);
  line(ctx, first.toUpperCase(), 355, 180, '#ADFF85', { weight: 700 });
  if (rest.length) line(ctx, rest.join(' ').toUpperCase(), 860, 180, '#ADFF85', { weight: 700 });
  const photo = c.photo ? await image(c.photo) : null;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(370, 440, 340, 340, 48);
  ctx.fillStyle = '#F3F5F2';
  ctx.fill();
  ctx.clip();
  if (photo) {
    const side = Math.min(photo.width, photo.height);
    ctx.drawImage(photo, (photo.width - side) / 2, (photo.height - side) / 2, side, side, 370, 440, 340, 340);
  } else line(ctx, first[0]?.toUpperCase() || 'F', 610, 150, '#5BB34A', { weight: 700 });
  ctx.restore();
  line(ctx, ['FinLit Learner', c.town].filter(Boolean).join(' · '), 1070, 36, '#5BB34A', { weight: 500 });
  if (c.bio) line(ctx, c.bio, 1136, 39, '#222222');
  [[`${c.streak} days`, 'Streak'], [String(c.lessons), 'Lessons'], [c.mood, 'Mood']].forEach(([value, label], i) => {
    const x = 228 + i * 312;
    line(ctx, value, 1262, 63, '#2A8A00', { weight: 700, max: 290, x });
    line(ctx, label, 1320, 33, '#5BB34A', { weight: 500, x });
  });
  line(ctx, 'Add me on FinLit', 1443, 42, '#5BB34A', { weight: 700 });
  await qr(ctx, c.url, 410, 1490, 260);
  return canvas.toDataURL('image/png');
}
