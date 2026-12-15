/**
 * Tiny synthesized sounds for the Fin chat (no audio files to download).
 * They only play after the learner has interacted with the page, and can be muted from the chat header.
 */

const KEY = 'finlit:fin-sound';
let ctx: AudioContext | null = null;

export function isSoundOn(): boolean {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}

export function setSoundOn(on: boolean) {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* ignore */ }
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || (window as any).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Call from a tap or click so the browser allows audio later on. */
export function primeSound() {
  if (isSoundOn()) getCtx();
}

function tone(c: AudioContext, freq: number, start: number, dur: number, peak: number, glideTo?: number) {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, start);
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, start + dur);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

/** A short, soft upward "pop" when you send. */
export function playSend() {
  if (!isSoundOn()) return;
  const c = getCtx();
  if (!c) return;
  const t = c.currentTime;
  tone(c, 520, t, 0.11, 0.07, 860);
}

/** A gentle two-note chime when Fin's message arrives. */
export function playReceive() {
  if (!isSoundOn()) return;
  const c = getCtx();
  if (!c) return;
  const t = c.currentTime;
  tone(c, 784, t, 0.18, 0.06);
  tone(c, 1175, t + 0.085, 0.26, 0.05);
}
