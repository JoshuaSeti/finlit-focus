// Admin portal inbox: lists, reads and answers the emails people send to info@finlit-zm.org,
// using the Bird mailbox for that address. Only admins / super admins can call it.
// Actions: threads, thread, reply, update.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// The Bird mailboxes shown in the portal. Override with a BIRD_INBOX_ADDRESSES secret (comma-separated).
const MAILBOXES = (Deno.env.get('BIRD_INBOX_ADDRESSES') ??
  'info@finlit-zm.org,joseph@finlit-zm.org,partnerships@finlit-zm.org,seti@finlit-zm.org,tech@finlit-zm.org')
  .split(/[\s,;]+/).map((a) => a.trim().toLowerCase()).filter(Boolean);

class BirdError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

// Talks to Bird's REST API. The API key's prefix (bk_eu1_..., bk_us1_...) tells us which region to call.
async function bird(path: string, init: RequestInit = {}) {
  const key = Deno.env.get('BIRD_API_KEY');
  if (!key) throw new BirdError(500, 'Email is not set up yet: BIRD_API_KEY is missing.');
  const region = key.match(/^b[km]_([a-z0-9]+)_/)?.[1] ?? 'us1';
  const res = await fetch(`https://${region}.platform.bird.com${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    console.error('bird api error', res.status, path, JSON.stringify(body));
    if (res.status === 401 || res.status === 403) {
      throw new BirdError(res.status, "Bird refused the request. The API key needs the Email 'mailbox' permissions switched on.");
    }
    if (res.status === 404) throw new BirdError(404, 'Not found in Bird. Check the inbox address and that the mailbox exists.');
    if (res.status === 410) throw new BirdError(410, 'That conversation is older than the 30-day retention and is no longer available.');
    throw new BirdError(res.status, body?.message ?? 'Bird returned an error.');
  }
  return body;
}

const ThreadId = z.string().regex(/^thr_[A-Za-z0-9]+$/);
const MessageId = z.string().regex(/^(rem|em)_[A-Za-z0-9]+$/);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401);

    const callerClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: claimsData, error: claimsError } = await callerClient.auth.getClaims(authHeader.replace('Bearer ', ''));
    if (claimsError || !claimsData?.claims) return json({ error: 'Unauthorized' }, 401);

    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: callerRole } = await db.from('user_roles').select('role')
      .eq('user_id', claimsData.claims.sub as string).in('role', ['admin', 'super_admin']).maybeSingle();
    if (!callerRole) return json({ error: 'Forbidden: admin access required' }, 403);

    const raw = await req.json().catch(() => null);
    const action = typeof raw?.action === 'string' ? raw.action : '';

    if (action === 'mailboxes') return json({ ok: true, mailboxes: MAILBOXES });

    // ---- Conversation list ----
    if (action === 'threads') {
      const inbox = String(raw?.mailbox ?? '').toLowerCase();
      if (!MAILBOXES.includes(inbox)) return json({ error: 'Unknown mailbox.' });
      const folder = ['inbox', 'sent', 'archive'].includes(raw?.folder) ? raw.folder : 'inbox';
      const q = new URLSearchParams({ mailbox_id: inbox, folder, limit: '40' });
      if (typeof raw?.cursor === 'string' && raw.cursor) q.set('starting_after', raw.cursor);
      const data = await bird(`/v1/email/threads?${q}`);
      const threads = (data?.data ?? []).map((t: any) => ({
        id: t.id,
        subject: t.subject ?? '(no subject)',
        people: (t.participants ?? []).filter((a: string) => a.toLowerCase() !== inbox).map((a: string) => {
          const named = (t.participant_names ?? []).find((n: any) => n.address === a);
          return named?.name ? `${named.name} <${a}>` : a;
        }),
        lastMessageAt: t.last_message_at,
        lastDirection: t.last_direction,
        unread: t.unread_count ?? 0,
        messageCount: t.message_count ?? 0,
      }));
      return json({ ok: true, inbox, threads, nextCursor: data?.next_cursor ?? null });
    }

    // ---- One conversation (marks it read) ----
    if (action === 'thread') {
      const id = ThreadId.safeParse(raw?.threadId);
      if (!id.success) return json({ error: 'Conversation not found.' });
      const data = await bird(`/v1/email/threads/${id.data}/messages?include=extracted_text&limit=50`);
      const messages = (data?.data ?? []).map((m: any) => ({
        id: m.id,
        direction: m.direction,
        from: m.from,
        fromName: m.from_name ?? null,
        to: m.to ?? [],
        subject: m.subject ?? '',
        text: typeof m.extracted_text === 'string' ? m.extracted_text.slice(0, 20000) : (m.preview ?? ''),
        at: m.occurred_at,
        status: m.status ?? null,
        attachments: (m.attachment_manifest ?? []).map((a: any) => a.filename).filter(Boolean),
      })).reverse(); // oldest first
      // Reply target: the newest message we received (or the newest message if we only sent).
      const target = [...messages].reverse().find((m) => m.direction === 'inbound') ?? messages[messages.length - 1] ?? null;
      bird(`/v1/email/threads/${id.data}`, { method: 'PATCH', body: JSON.stringify({ read: true }) }).catch(() => {});
      return json({ ok: true, messages, replyToMessageId: target?.id ?? null, replyToAddress: target?.direction === 'inbound' ? target.from : null });
    }

    // ---- Reply ----
    if (action === 'reply') {
      const t = ThreadId.safeParse(raw?.threadId);
      const m = MessageId.safeParse(raw?.messageId);
      const text = z.string().trim().min(1).max(10000).safeParse(raw?.text);
      if (!t.success || !m.success || !text.success) return json({ error: 'Write a reply first.' });
      const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1B221F">${
        esc(text.data).replace(/\n/g, '<br>')}</div>`;
      const sent = await bird(`/v1/email/threads/${t.data}/messages/${m.data}/reply`, {
        method: 'POST',
        body: JSON.stringify({ text: text.data, html, category: 'transactional' }),
      });
      return json({ ok: true, id: sent?.id ?? null });
    }

    // ---- Mark read/unread, archive, move back to inbox ----
    if (action === 'update') {
      const t = ThreadId.safeParse(raw?.threadId);
      if (!t.success) return json({ error: 'Conversation not found.' });
      const patch: Record<string, unknown> = {};
      if (typeof raw?.read === 'boolean') patch.read = raw.read;
      if (['inbox', 'archive'].includes(raw?.folder)) patch.folder = raw.folder;
      if (!Object.keys(patch).length) return json({ error: 'Nothing to change.' });
      await bird(`/v1/email/threads/${t.data}`, { method: 'PATCH', body: JSON.stringify(patch) });
      return json({ ok: true });
    }

    return json({ error: 'Unknown action.' });
  } catch (e) {
    if (e instanceof BirdError) return json({ error: e.message });
    console.error('admin-inbox error', e);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
});
