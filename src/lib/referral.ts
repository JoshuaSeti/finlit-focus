export const OFFER_END = Date.parse('2027-01-06T00:00:00+02:00');

/** This person's invite code. Made on the device so their first shared card already counts. */
export function myCode(): string {
  try {
    let code = localStorage.getItem('finlit-mycode');
    if (!code) {
      code = Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32]).join('');
      localStorage.setItem('finlit-mycode', code);
    }
    return code;
  } catch { return ''; }
}
export const keepCode = (code: string) => { try { localStorage.setItem('finlit-mycode', code); } catch { /* optional */ } };
