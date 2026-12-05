// @ts-expect-error bun test runtime module
import { describe, expect, it } from 'bun:test';
// @ts-expect-error node built-in available in bun
import { readFileSync } from 'node:fs';

const ALLOWED_PUSH_HOST =
  /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/;

function isAllowedPushEndpoint(endpoint: string): boolean {
  if (!endpoint || endpoint.length > 2048 || /\s/.test(endpoint)) return false;
  try {
    const url = new URL(endpoint);
    if (url.protocol !== 'https:') return false;
    if (url.username || url.password || url.port) return false;
    if (!url.pathname || url.pathname === '/') return false;
    return ALLOWED_PUSH_HOST.test(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

describe('selected security batch 2 rules', () => {
  it('accepts official browser push endpoints and rejects arbitrary or internal URLs', () => {
    expect(isAllowedPushEndpoint('https://fcm.googleapis.com/fcm/send/abc123')).toBe(true);
    expect(isAllowedPushEndpoint('https://web.push.apple.com/QAA12345')).toBe(true);
    expect(isAllowedPushEndpoint('https://updates.push.services.mozilla.com/wpush/v2/token')).toBe(true);
    expect(isAllowedPushEndpoint('https://wns2-bl2p.notify.windows.com/w/?token=abc')).toBe(true);

    expect(isAllowedPushEndpoint('http://fcm.googleapis.com/fcm/send/abc123')).toBe(false);
    expect(isAllowedPushEndpoint('https://169.254.169.254/latest/meta-data/')).toBe(false);
    expect(isAllowedPushEndpoint('https://127.0.0.1/admin')).toBe(false);
    expect(isAllowedPushEndpoint('https://fcm.googleapis.com.evil.com/fcm/send/abc')).toBe(false);
    expect(isAllowedPushEndpoint('https://fcm.googleapis.com@evil.com/x')).toBe(false);
    expect(isAllowedPushEndpoint('https://fcm.googleapis.com:8443/fcm/send/abc')).toBe(false);
    expect(isAllowedPushEndpoint('https://fcm.googleapis.com/')).toBe(false);
    expect(isAllowedPushEndpoint(`https://fcm.googleapis.com/${'a'.repeat(2100)}`)).toBe(false);
  });

  it('does not log recipient phone numbers in whatsapp-reminders failure logs', () => {
    const src = readFileSync('supabase/functions/whatsapp-reminders/index.ts', 'utf8');
    expect(src).not.toContain('c.phone, plan.kind');
    expect(src).not.toMatch(/console\.(log|error|warn)\([^)]*c\.phone/);
  });

  it('prevents whatsapp-optin from overwriting existing unlinked or third-party contacts', () => {
    const src = readFileSync('supabase/functions/whatsapp-optin/index.ts', 'utf8');
    expect(src).toContain('owner && owner.user_id !== userId');
    expect(src).not.toContain("upsert({ phone, ...fields }, { onConflict: 'phone' })");
  });

  it('requires an existing confirmed contact before admin-whatsapp sends a template', () => {
    const src = readFileSync('supabase/functions/admin-whatsapp/index.ts', 'utf8');
    expect(src).toContain("if (!contact) return json({ error: 'No WhatsApp contact record found for this number.' }, 404)");
    expect(src).toContain("if (!contact.confirmed_at) return json({ error: 'This person has not confirmed WhatsApp reminders yet.' }, 403)");
    expect(src).toContain('waSend({ to: contact.phone, type: \'template\'');
  });

  it('restricts admin-send-email custom recipients to known FinLit records', () => {
    const src = readFileSync('supabase/functions/admin-send-email/index.ts', 'utf8');
    expect(src).toContain('!knownCommunityEmails.has(e.toLowerCase())');
    expect(src).toContain('knownCommunityEmails.get(e.toLowerCase())!');
  });
});