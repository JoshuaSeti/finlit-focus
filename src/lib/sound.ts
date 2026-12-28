/**
 * Synthesized tactile micro-sounds using Web Audio API
 * Generates crisp mechanical pops, selection pings, and celebration chords
 * with zero external audio files.
 */

let ctx: AudioContext | null = null;

export const isMuted = () => { try { return localStorage.getItem('finlit-muted') === '1'; } catch { return false; } };
export const setMuted = (muted: boolean) => { try { localStorage.setItem('finlit-muted', muted ? '1' : '0'); } catch { /* not remembered */ } };

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted()) return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      ctx = new AudioCtx();
    }
  }
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export const sounds = {
  // Crisp mechanical tactile pop (for button taps, option picks, board moves)
  tap: () => {
    try {
      const audio = getAudioContext();
      if (!audio) return;

      const osc = audio.createOscillator();
      const gain = audio.createGain();

      osc.type = 'sine';
      // Pitch drop creates a tactile "pop/thump" sensation
      osc.frequency.setValueAtTime(420, audio.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, audio.currentTime + 0.04);

      gain.gain.setValueAtTime(0.18, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.04);

      osc.connect(gain);
      gain.connect(audio.destination);

      osc.start();
      osc.stop(audio.currentTime + 0.045);
    } catch {
      /* ignore audio errors */
    }
  },

  // Resonant affirmative ping (for completing a question or positive confirmation)
  confirm: () => {
    try {
      const audio = getAudioContext();
      if (!audio) return;

      const osc = audio.createOscillator();
      const gain = audio.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, audio.currentTime); // D5
      osc.frequency.setValueAtTime(880, audio.currentTime + 0.06); // A5

      gain.gain.setValueAtTime(0.12, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.22);

      osc.connect(gain);
      gain.connect(audio.destination);

      osc.start();
      osc.stop(audio.currentTime + 0.24);
    } catch {
      /* ignore */
    }
  },

  // Rich celebratory major arpeggio chord (for 404 victory & placement completion)
  victory: () => {
    try {
      const audio = getAudioContext();
      if (!audio) return;

      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        const startTime = audio.currentTime + idx * 0.07;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.15, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.6);

        osc.connect(gain);
        gain.connect(audio.destination);

        osc.start(startTime);
        osc.stop(startTime + 0.65);
      });
    } catch {
      /* ignore */
    }
  },

  // Subtle neutral interval for ties / draws
  draw: () => {
    try {
      const audio = getAudioContext();
      if (!audio) return;

      const osc = audio.createOscillator();
      const gain = audio.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, audio.currentTime);
      osc.frequency.setValueAtTime(280, audio.currentTime + 0.08);

      gain.gain.setValueAtTime(0.12, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.25);

      osc.connect(gain);
      gain.connect(audio.destination);

      osc.start();
      osc.stop(audio.currentTime + 0.26);
    } catch {
      /* ignore */
    }
  },
};
