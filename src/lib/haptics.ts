/**
 * Tactile aggressive haptic feedback utility
 * Calibrated with deep pulse trains for Android / Chrome PWA vibration motors
 */
export const haptics = {
  // Firm, forceful mechanical kick on taps
  tap: () => {
    try {
      navigator.vibrate?.([45]);
    } catch {
      /* ignore */
    }
  },

  // Heavy, affirmative double-thump on correct / aligned decisions
  success: () => {
    try {
      navigator.vibrate?.([90, 45, 120]);
    } catch {
      /* ignore */
    }
  },

  // Aggressive stuttering buzz for dangerous/risky choices
  warning: () => {
    try {
      navigator.vibrate?.([140, 50, 180, 50, 220]);
    } catch {
      /* ignore */
    }
  },

  // Extremely aggressive score reveal:
  // Rapid rising jackhammer pulses accelerating into a continuous 950ms deep motor rumble
  longScoreReveal: () => {
    try {
      navigator.vibrate?.([90, 40, 120, 40, 160, 35, 220, 30, 950]);
    } catch {
      /* ignore */
    }
  },

  // Heavy slam when claiming the certificate
  certClaim: () => {
    try {
      navigator.vibrate?.([140, 50, 240]);
    } catch {
      /* ignore */
    }
  },
};
