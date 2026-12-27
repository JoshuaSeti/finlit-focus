export type Point = { x: number; y: number };
const STEP = 5;

/** Keeps evenly spaced points that trail the finger slightly, which steadies the hand. */
export function addPoint(stroke: Point[], x: number, y: number) {
  const last = stroke[stroke.length - 1];
  if (!last) return void stroke.push({ x, y });
  const sx = last.x + (x - last.x) * 0.5, sy = last.y + (y - last.y) * 0.5;
  const n = Math.floor(Math.hypot(sx - last.x, sy - last.y) / STEP);
  for (let i = 1; i <= n; i++) stroke.push({ x: last.x + ((sx - last.x) * i) / n, y: last.y + ((sy - last.y) * i) / n });
}

// Averages each point with its neighbours to take out the wobble. Ends stay where they were drawn.
function relax(points: Point[], passes = 6): Point[] {
  let p = points;
  for (let n = 0; n < passes; n++) {
    p = p.map((c, i) => (i === 0 || i === p.length - 1 ? c
      : { x: (p[i - 1].x + 2 * c.x + p[i + 1].x) / 4, y: (p[i - 1].y + 2 * c.y + p[i + 1].y) / 4 }));
  }
  return p;
}

// A Catmull-Rom curve through the points, sampled finely.
function curve(p: Point[]): Point[] {
  const out: Point[] = [p[0]];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], d = p[i + 2] ?? c;
    for (let t = 0.2; t <= 1.001; t += 0.2) {
      const at = (k: 'x' | 'y') => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push({ x: at('x'), y: at('y') });
    }
  }
  return out;
}

export function paint(ctx: CanvasRenderingContext2D, strokes: Point[][], color: string) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineCap = 'round';
  for (const stroke of strokes) {
    if (stroke.length < 2) {
      ctx.beginPath();
      if (stroke[0]) ctx.arc(stroke[0].x, stroke[0].y, 6, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    const p = curve(relax(stroke));
    for (let i = 1; i < p.length; i++) {
      // Thin at both ends, full in the middle, like a pen.
      const taper = Math.min(1, (Math.min(i, p.length - i) + 3) / 30);
      ctx.beginPath();
      ctx.lineWidth = 11 * (0.3 + 0.7 * taper);
      ctx.moveTo(p[i - 1].x, p[i - 1].y);
      ctx.lineTo(p[i].x, p[i].y);
      ctx.stroke();
    }
  }
}
