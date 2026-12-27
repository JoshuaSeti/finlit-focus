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
      href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&family=Lilita+One&family=Cormorant+Garamond:wght@500&display=swap' });
    await new Promise((done) => { link.onload = link.onerror = done; document.head.appendChild(link); });
  }
  await Promise.all([`700 96px Inter`, `400 36px Inter`, `150px "Lilita One"`, `500 51px "Cormorant Garamond"`]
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

export async function drawTwinCard(c: { name: string; word: string; pronunciation: string; definition: string; traits: string[]; url: string }) {
  const { canvas, ctx } = await start('/cards/twin.png');
  line(ctx, `${c.name}’s Vibe`, 475, 96, '#6B7D66', { weight: 700 });
  line(ctx, c.word.toLowerCase(), 625, 150, '#ADFF85', { font: CHUNKY });
  line(ctx, c.pronunciation, 725, 39, '#111111');
  block(ctx, c.definition, 790, 990, 51, 3, SERIF);
  line(ctx, c.traits.join(' · '), 1070, 36, '#5BB34A', { weight: 500, max: 720 });
  line(ctx, 'Find your twin', 1160, 42, '#2A8A00', { weight: 700 });
  await qr(ctx, c.url, 430, 1200, 220);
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
