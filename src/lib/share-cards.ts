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
      href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&family=Lilita+One&family=Cormorant+Garamond:ital,wght@0,500;0,700;1,500&display=swap' });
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

/** A dictionary entry, set left. Text below y=990 starts at x=180 to clear the coin. */
export async function drawTwinCard(c: { name: string; word: string; pronunciation: string; definition: string;
  axes: { save: number; risk: number; share: number }; emojis: [string, string][]; url: string }) {
  const { canvas, ctx } = await start('/cards/twin.png');
  const ink = '#173D12', soft = '#5E7257';
  ctx.textAlign = 'left';
  const text = (value: string, x: number, y: number, font: string, color: string, max = 1000 - x) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, max);
  };
  text(`${c.name}’s word`, 100, 470, `italic 500 48px ${SERIF}`, soft);
  text(c.word, 96, 590, `700 170px ${SERIF}`, ink, 900);
  text(c.pronunciation, 100, 705, `italic 500 44px ${SERIF}`, soft);
  ctx.fillStyle = ink;
  ctx.fillRect(100, 752, 880, 2);

  ctx.font = `500 56px ${SERIF}`;
  const lines = [''];
  for (const word of c.definition.split(' ')) {
    const next = `${lines[lines.length - 1]} ${word}`.trim();
    if (ctx.measureText(next).width > 800 && lines[lines.length - 1]) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  lines.slice(0, 2).forEach((l, i) => text(l, 100, 815 + i * 60, `500 56px ${SERIF}`, '#111111'));

  const emojiFont = '"Apple Color Emoji", "Noto Color Emoji", "Segoe UI Emoji", sans-serif';
  c.emojis.forEach(([emoji, label], i) => {
    const x = 100 + i * 230;
    text(emoji, x, 940, `108px ${emojiFont}`, '#000', 200);
    text(label, x, 1020, `700 30px ${SANS}`, ink, 200);
  });
  ctx.fillStyle = '#D6E3D0';
  ctx.fillRect(180, 1075, 800, 2);
  [['saver', c.axes.save], ['risk', c.axes.risk], ['giver', c.axes.share]].forEach(([label, value], n) => {
    const x = 180 + n * 290;
    text(`${value}%`, x, 1150, `700 96px ${SERIF}`, ink, 260);
    text(String(label), x, 1222, `italic 500 40px ${SERIF}`, soft, 260);
  });
  // A dictionary cross-reference: it invites without pitching.
  text('see also:  yours?', 180, 1345, `italic 500 60px ${SERIF}`, ink, 800);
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
