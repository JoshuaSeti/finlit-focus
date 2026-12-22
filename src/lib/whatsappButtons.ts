/**
 * WhatsApp interactive button helpers for reminder messages.
 */

/** Returns the interactive CTA button labels shown beneath WhatsApp templates by kind. */
export function buttonLabels(kind: string): string[] {
  switch (kind) {
    case 'learning':
    case 'comeback':
    case 'lapsed':
      return ['Open my lesson 📚'];
    case 'streak':
      return ['Keep my streak 🔥'];
    case 'subscribe':
      return ['Unlock FinLit 🚀'];
    case 'keepalive':
      return ['👍'];
    default:
      return ['Open FinLit'];
  }
}

/** Strips any bracketed button markup so length calculations and text previews measure only the body. */
export function stripForButtons(text: string): string {
  if (!text) return '';
  return text
    .replace(/\[\[(.+?)\]\]\([^)]*\)/g, '')
    .replace(/\[Button:\s*[^\]]+\]/gi, '')
    .trim();
}
