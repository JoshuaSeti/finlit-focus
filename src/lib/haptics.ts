/**
 * Duolingo-style tactile haptic feedback utility
 * Works automatically on mobile browsers (Android / PWA Chrome) with user gestures
 */
export const haptics = {
  // Ultra-crisp mechanical click when tapping an option or button
  tap: () => {
    try {
      navigator.vibrate?.([18]);
    } catch {
      /* ignore if unsupported */
    }
  },

  // Dual pulse for a wise, aligned decision
  success: () => {
    try {
      navigator.vibrate?.([30, 45, 60]);
    } catch {
      /* ignore */
    }
  },

  // Warning buzz for risky choice
  warning: () => {
    try {
      navigator.vibrate?.([80, 50, 100]);
    } catch {
      /* ignore */
    }
  },

  // The requested long dramatic vibration as the score reveals on the final screen:
  // Rising suspense pulses that slam into a massive 650ms celebratory buzz
  longScoreReveal: () => {
    try {
      navigator.vibrate?.([40, 45, 40, 45, 60, 40, 80, 35, 650]);
    } catch {
      /* ignore */
    }
  },

  // Strong affirmative pulse when claiming certificate
  certClaim: () => {
    try {
      navigator.vibrate?.([50, 40, 90]);
    } catch {
      /* ignore */
    }
  },
};
