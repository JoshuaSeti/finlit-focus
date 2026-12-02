// Forwards mail that arrives in a FinLit Bird mailbox (info@, joseph@, ...) to a Gmail address.
// Bird calls this function (a signed webhook) every time a message lands in a mailbox.
// Set it up once in Bird: Platform tools > Webhooks > add this function's URL with the event
// `email_mailbox.message_received`, then save the signing secret as BIRD_WEBHOOK_SECRET.

// Mailbox address -> where to forward it. Override with an INBOUND_FORWARD_MAP secret (JSON) if this changes.
const DEFAULT_MAP: Record<string, string[]> = {
  'info@finlit-zm.org': ['chabingajoseph7@gmail.com'],
  'joseph@finlit-zm.org': ['chabingajoseph7@gmail.com'],
  'partnerships@finlit-zm.org': ['chabingajoseph7@gmail.com'],
  'seti@finlit-zm.org': ['joshua.seti08@gmail.com'],
  'tech@finlit-zm.org': ['joshua.seti08@gmail.com'],
};

function forwardMap(): Record<string, string[]> {
  try {
    const raw = Deno.env.get('INBOUND_FORWARD_MAP');
    return raw ? JSON.parse(raw) : DEFAULT_MAP;
  } catch {
    console.error('INBOUND_FORWARD_MAP is not valid JSON; using the built-in list');
    return DEFAULT_MAP;
  }
}

class BirdError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

// Talks to Bird's REST API. The API key's prefix (bk_eu1_..., bk_us1_...) tells us which region to call.
async function bird(path: string, init: RequestInit = {}) {
  const key = Deno.env.get('BIRD_API_KEY');
  if (!key) throw new BirdError(500, 'BIRD_API_KEY is missing');
  const region = key.match(/^b[km]_([a-z0-9]+)_/)?.[1] ?? 'us1';
  const res = await fetch(`https://${region}.platform.bird.com${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    console.error('bird api error', res.status, path, JSON.stringify(body));
    throw new BirdError(res.status, body?.message ?? 'Bird returned an error');
  }
  return body;
}

// Standard Webhooks signature check: HMAC-SHA256 over "{id}.{timestamp}.{raw body}".
async function verifySignature(raw: string, headers: Headers): Promise<boolean> {
  const secret = Deno.env.get('BIRD_WEBHOOK_SECRET');
  const id = headers.get('webhook-id');
  const ts = headers.get('webhook-timestamp');
  const sigHeader = headers.get('webhook-signature');
  if (!secret || !id || !ts || !sigHeader) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;

  const keyBytes = Uint8Array.from(atob(secret.replace(/^whsec_/, '')), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${id}.${ts}.${raw}`)));
  const expected = btoa(String.fromCharCode(...mac));

  return sigHeader.split(' ').some((part) => {
    const sig = part.replace(/^v1,/, '');
    if (sig.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
    return diff === 0;
  });
}

// "Jane Doe <jane@x.com>", {address: ...} or "jane@x.com"  ->  "jane@x.com"
function addressOf(v: unknown): string {
  if (!v) return '';
  if (typeof v === 'string') return (v.match(/<([^>]+)>/)?.[1] ?? v).trim().toLowerCase();
  const o = v as Record<string, unknown>;
  return String(o.address ?? o.email ?? '').trim().toLowerCase();
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const raw = await req.text();
  if (!(await verifySignature(raw, req.headers))) {
    // 400 makes Bird retry, which is what we want while the secret is being set up.
    return new Response('Invalid signature', { status: 400 });
  }

  try {
    const event = JSON.parse(raw);
    if (event?.type !== 'email_mailbox.message_received') return new Response('ignored', { status: 200 });

    const data = event.data ?? {};
    const messageId: string | undefined = data.message_id ?? data.inbound_message_id;
    if (!messageId) {
      console.error('message_received event without a message id', raw.slice(0, 500));
      return new Response('no message id', { status: 200 });
    }

    // Look up which mailbox and conversation the message belongs to.
    const msg = await bird(`/v1/email/inbound-messages/${messageId}`);
    const threadId: string | undefined = msg?.thread_id ?? data.thread_id;
    const mailboxId: string | undefined = msg?.mailbox_id ?? data.mailbox_id;
    if (!threadId || !mailboxId) {
      console.error('could not find thread or mailbox for', messageId);
      return new Response('no thread', { status: 200 });
    }
    const sender = addressOf(msg?.from ?? data.from);

    const mailbox = await bird(`/v1/email/mailboxes/${mailboxId}`);
    const address = String(mailbox?.address ?? '').toLowerCase();

    // Don't send people's own replies back to them.
    const targets = (forwardMap()[address] ?? []).filter((t) => t.toLowerCase() !== sender);
    if (targets.length === 0) return new Response('nothing to forward', { status: 200 });

    await bird(`/v1/email/threads/${threadId}/messages/${messageId}/forward`, {
      method: 'POST',
      headers: { 'Idempotency-Key': req.headers.get('webhook-id') ?? messageId },
      body: JSON.stringify({
        to: targets,
        note: `Received at ${address}${sender ? `, from ${sender}` : ''}.`,
        category: 'transactional',
      }),
    });
    return new Response('forwarded', { status: 200 });
  } catch (e) {
    console.error('inbound-forward error', e);
    // A non-2xx makes Bird retry the delivery later; the idempotency key prevents double forwards.
    return new Response('error', { status: 500 });
  }
});
