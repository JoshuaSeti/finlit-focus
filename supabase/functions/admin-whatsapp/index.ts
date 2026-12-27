// Admin portal WhatsApp: conversations, replies and reminder numbers. Only admins / super admins can call it.
// Actions: conversations, thread, send_text, send_template, stats.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const WINDOW_MS = 24 * 3600_000; // WhatsApp only allows free-form replies for 24 hours after the person's last message

// Templates an admin may send by hand (all take the person's first name as {{first_name}}).
const ADMIN_TEMPLATES: Record<string, { label: string; buttons?: string[] }> = {
  finlit_subscribe_reminder: { label: 'Reminder to unlock FinLit', buttons: ['KEEP_REMINDERS', 'STOP_REMINDERS'] },
  finlit_learning_reminder: { label: 'Reminder to start learning', buttons: ['KEEP_REMINDERS', 'STOP_REMINDERS'] },
  finlit_ask_daily_reminder: { label: 'Ask: want a daily reminder?', buttons: ['REMIND_DAILY', 'NOT_NOW'] },
};

async function waSend(payload: Record<string, unknown>): Promise<string | undefined> {
  const id = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID');
  const token = Deno.env.get('WHATSAPP_ACCESS_TOKEN');
  if (!id || !token) throw new Error('WhatsApp sending is not set up yet (access token or phone number ID missing).');
  const res = await fetch(`https://graph.facebook.com/${Deno.env.get('WHATSAPP_API_VERSION') ?? 'v25.0'}/${id}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', ...payload }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error?.message ?? `WhatsApp API ${res.status}`);
  return data?.messages?.[0]?.id;
}

const Phone = z.string().regex(/^\d{9,15}$/);
const rank: Record<string, number> = { sent: 1, delivered: 2, read: 3, failed: 4 };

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
    const callerId = claimsData.claims.sub as string;

    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: role } = await db.from('user_roles').select('role').eq('user_id', callerId).in('role', ['admin', 'super_admin']).maybeSingle();
    if (!role) return json({ error: 'Forbidden: admin access required' }, 403);

    const raw = await req.json().catch(() => null);
    const action = raw?.action;

    // ---- Conversation list ----
    if (action === 'conversations') {
      const [{ data: inb }, { data: outb }, { data: contacts }] = await Promise.all([
        db.from('whatsapp_events').select('wa_id,name,body,happened_at').eq('kind', 'message').order('happened_at', { ascending: false }).limit(1000),
        db.from('whatsapp_outbound').select('phone,body,template,kind,created_at,error').order('created_at', { ascending: false }).limit(500),
        db.from('whatsapp_contacts').select('phone,name,last_inbound_at,opted_out_at,confirmed_at,remind_learning,remind_subscribe').limit(5000),
      ]);
      const byPhone = new Map<string, { phone: string; name: string | null; lastText: string; lastAt: string; lastDirection: 'in' | 'out' }>();
      const touch = (phone: string, name: string | null, text: string, at: string, dir: 'in' | 'out') => {
        const cur = byPhone.get(phone);
        if (!cur) byPhone.set(phone, { phone, name, lastText: text, lastAt: at, lastDirection: dir });
        else {
          if (!cur.name && name) cur.name = name;
          if (at > cur.lastAt) { cur.lastText = text; cur.lastAt = at; cur.lastDirection = dir; }
        }
      };
      (inb ?? []).forEach((r) => r.wa_id && touch(r.wa_id, r.name, r.body ?? '', r.happened_at ?? '', 'in'));
      (outb ?? []).forEach((r) => touch(r.phone, null, r.body ?? (r.template ? `[template: ${r.template}]` : ''), r.created_at, 'out'));
      const cMap = new Map((contacts ?? []).map((c) => [c.phone, c]));
      const list = [...byPhone.values()]
        .map((c) => {
          const k = cMap.get(c.phone);
          const last = k?.last_inbound_at ? new Date(k.last_inbound_at).getTime() : 0;
          return { ...c, name: c.name || k?.name || null, windowOpen: Date.now() - last < WINDOW_MS, optedOut: !!k?.opted_out_at };
        })
        .sort((a, b) => (a.lastAt < b.lastAt ? 1 : -1))
        .slice(0, 100);
      return json({ ok: true, conversations: list });
    }

    // ---- One conversation ----
    if (action === 'thread') {
      const phone = Phone.safeParse(raw?.phone);
      if (!phone.success) return json({ error: 'Conversation not found.' });
      const [{ data: inb }, { data: outb }, { data: contact }] = await Promise.all([
        db.from('whatsapp_events').select('wa_message_id,body,msg_type,happened_at,name').eq('kind', 'message').eq('wa_id', phone.data).order('happened_at', { ascending: false }).limit(200),
        db.from('whatsapp_outbound').select('wa_message_id,body,template,kind,created_at,error').eq('phone', phone.data).order('created_at', { ascending: false }).limit(200),
        db.from('whatsapp_contacts').select('*').eq('phone', phone.data).maybeSingle(),
      ]);
      const ids = (outb ?? []).map((o) => o.wa_message_id).filter(Boolean) as string[];
      const statusOf = new Map<string, string>();
      if (ids.length) {
        const { data: sts } = await db.from('whatsapp_events').select('wa_message_id,status').eq('kind', 'status').in('wa_message_id', ids);
        (sts ?? []).forEach((s) => { if ((rank[s.status] ?? 0) > (rank[statusOf.get(s.wa_message_id) ?? ''] ?? 0)) statusOf.set(s.wa_message_id, s.status); });
      }
      const messages = [
        ...(inb ?? []).map((m) => ({ id: m.wa_message_id, dir: 'in' as const, text: m.body ?? '', at: m.happened_at as string, status: null as string | null })),
        ...(outb ?? []).map((m) => ({
          id: m.wa_message_id ?? `${m.created_at}`, dir: 'out' as const,
          text: m.body ?? (m.template ? `[Template message: ${m.template}]` : ''), at: m.created_at,
          status: m.error ? 'failed' : (m.wa_message_id ? statusOf.get(m.wa_message_id) ?? 'sent' : 'sent'),
        })),
      ].sort((a, b) => (a.at > b.at ? 1 : -1));
      const last = contact?.last_inbound_at ? new Date(contact.last_inbound_at).getTime() : 0;
      return json({
        ok: true, messages, windowOpen: Date.now() - last < WINDOW_MS, optedOut: !!contact?.opted_out_at,
        name: contact?.name ?? inb?.[0]?.name ?? null,
        templates: Object.entries(ADMIN_TEMPLATES).map(([name, t]) => ({ name, label: t.label })),
      });
    }

    // ---- Free-form reply (only inside the 24-hour window) ----
    if (action === 'send_text') {
      const phone = Phone.safeParse(raw?.phone);
      const text = z.string().trim().min(1).max(4000).safeParse(raw?.text);
      if (!phone.success || !text.success) return json({ error: 'Write a message first.' });
      const { data: contact } = await db
        .from('whatsapp_contacts')
        .select('phone,last_inbound_at,opted_out_at')
        .eq('phone', phone.data)
        .maybeSingle();
      if (!contact) return json({ error: 'No WhatsApp contact record found for this number.' }, 404);
      if (contact.opted_out_at) return json({ error: 'This person replied STOP, so you cannot message them.' }, 403);
      const last = contact.last_inbound_at ? new Date(contact.last_inbound_at).getTime() : 0;
      if (Date.now() - last >= WINDOW_MS) return json({ error: 'More than 24 hours have passed since they last wrote. WhatsApp only allows a template message now.' });
      try {
        const id = await waSend({ to: contact.phone, type: 'text', text: { body: text.data, preview_url: true } });
        await db.from('whatsapp_outbound').insert({ phone: contact.phone, wa_message_id: id ?? null, kind: 'admin_text', body: text.data, sent_by: callerId });
        // A team reply pauses Fin until the chat goes quiet.
        if (!raw?.nudge) await db.from('whatsapp_contacts').update({ human_since: new Date().toISOString() }).eq('phone', contact.phone).is('human_since', null);
        return json({ ok: true });
      } catch (e) {
        await db.from('whatsapp_outbound').insert({ phone: contact.phone, kind: 'admin_text', body: text.data, sent_by: callerId, error: (e as Error).message });
        return json({ error: (e as Error).message });
      }
    }

    // ---- Template message (works outside the 24-hour window) ----
    if (action === 'send_template') {
      if (Deno.env.get('WHATSAPP_ALLOW_TEMPLATES') !== 'true') {
        return json({ error: 'Template messages are switched off because they cost money. Wait for them to message you, or set WHATSAPP_ALLOW_TEMPLATES to true.' });
      }
      const phone = Phone.safeParse(raw?.phone);
      const tpl = typeof raw?.template === 'string' ? raw.template : '';
      if (!phone.success || !ADMIN_TEMPLATES[tpl]) return json({ error: 'Choose a template.' });
      const { data: contact } = await db
        .from('whatsapp_contacts')
        .select('phone,name,confirmed_at,opted_out_at')
        .eq('phone', phone.data)
        .maybeSingle();
      if (!contact) return json({ error: 'No WhatsApp contact record found for this number.' }, 404);
      if (contact.opted_out_at) return json({ error: 'This person replied STOP, so you cannot message them.' }, 403);
      if (!contact.confirmed_at) return json({ error: 'This person has not confirmed WhatsApp reminders yet.' }, 403);
      const first = (contact.name ?? '').trim().split(/\s+/)[0] || 'there';
      const components: unknown[] = [{ type: 'body', parameters: [{ type: 'text', parameter_name: 'first_name', text: first }] }];
      (ADMIN_TEMPLATES[tpl].buttons ?? []).forEach((payload, index) =>
        components.push({ type: 'button', sub_type: 'quick_reply', index: String(index), parameters: [{ type: 'payload', payload }] }));
      try {
        const id = await waSend({ to: `+${String(contact.phone).replace(/\D/g, '')}`, type: 'template', template: { name: tpl, language: { code: Deno.env.get('WHATSAPP_TEMPLATE_LANGUAGE') ?? 'en' }, components } });
        await db.from('whatsapp_outbound').insert({ phone: contact.phone, wa_message_id: id ?? null, kind: 'admin_template', template: tpl, sent_by: callerId });
        return json({ ok: true });
      } catch (e) {
        await db.from('whatsapp_outbound').insert({ phone: contact.phone, kind: 'admin_template', template: tpl, sent_by: callerId, error: (e as Error).message });
        return json({ error: (e as Error).message });
      }
    }

    // ---- Reminder wordings and rules ----
    if (action === 'messages_list') {
      const [{ data: rows }, { data: setting }, { data: statRows }] = await Promise.all([
        db.from('whatsapp_message_variants').select('id,kind,text,enabled').order('kind').order('created_at'),
        db.from('whatsapp_settings').select('value').eq('key', 'grace_days_per_week').maybeSingle(),
        db.from('whatsapp_variant_stats').select('variant_id,sent_count,positive_replies,action_taps,stop_count,reply_rate_pct,action_rate_pct,stop_rate_pct'),
      ]);
      const stats = Object.fromEntries((statRows ?? []).map((s) => [s.variant_id, s]));
      return json({ ok: true, variants: rows ?? [], stats, graceDays: Math.max(0, Math.min(3, Number(setting?.value ?? 1))) });
    }

    if (action === 'message_save') {
      const v = z.object({
        id: z.string().uuid().optional(),
        kind: z.enum(['learning', 'streak', 'subscribe', 'keepalive', 'comeback', 'lapsed', 'footer']),
        // WhatsApp allows 4096 characters in one message; leave room for the link and the reply line that get added.
        text: z.string().transform((t) => t.replace(/\r\n/g, '\n').trim()).pipe(z.string().min(3).max(3000)),
        enabled: z.boolean(),
      }).safeParse(raw);
      if (!v.success) return json({ error: 'Write the message (3 to 3,000 characters).' });
      const row = { kind: v.data.kind, text: v.data.text, enabled: v.data.enabled, updated_at: new Date().toISOString() };
      const result = v.data.id
        ? await db.from('whatsapp_message_variants').update(row).eq('id', v.data.id).select('id').maybeSingle()
        : await db.from('whatsapp_message_variants').insert(row).select('id').maybeSingle();
      if (result.error) return json({ error: 'Could not save that message.' });
      return json({ ok: true, id: result.data?.id ?? v.data.id });
    }

    if (action === 'message_delete') {
      const id = z.string().uuid().safeParse(raw?.id);
      if (!id.success) return json({ error: 'Message not found.' });
      const { error } = await db.from('whatsapp_message_variants').delete().eq('id', id.data);
      if (error) return json({ error: 'Could not delete that message.' });
      return json({ ok: true });
    }
    if (action === 'messages_import') {
      const items = raw?.items;
      if (!Array.isArray(items) || !items.length) {
        return json({ error: 'No messages provided to import.' });
      }

      const validKinds = new Set(['learning', 'streak', 'subscribe', 'keepalive', 'comeback', 'lapsed', 'footer']);
      
      // Fetch existing texts to prevent duplicates
      const { data: existing } = await db
        .from('whatsapp_message_variants')
        .select('kind,text');
      const seen = new Set((existing ?? []).map((e) => `${e.kind}:::${e.text.trim()}`));

      const toInsert: { kind: string; text: string; enabled: boolean; updated_at: string }[] = [];
      const rejected: { row: number; reason: string }[] = [];
      let duplicates = 0;

      items.forEach((item: any, idx: number) => {
        const rowNum = idx + 1;
        const kind = String(item?.kind || '').toLowerCase().trim();
        const text = String(item?.text || '').replace(/\r\n/g, '\n').trim();
        const enabled = item?.enabled !== false;

        if (!validKinds.has(kind)) {
          rejected.push({ row: rowNum, reason: `Invalid category "${kind}".` });
          return;
        }

        if (text.length < 3 || text.length > 3000) {
          rejected.push({ row: rowNum, reason: 'Message must be between 3 and 3,000 characters.' });
          return;
        }

        const key = `${kind}:::${text}`;
        if (seen.has(key)) {
          duplicates++;
          return;
        }

        seen.add(key);
        toInsert.push({
          kind,
          text,
          enabled,
          updated_at: new Date().toISOString()
        });
      });

      if (toInsert.length > 0) {
        const { error: insertErr } = await db
          .from('whatsapp_message_variants')
          .insert(toInsert);

        if (insertErr) {
          return json({ error: `Failed saving imported messages: ${insertErr.message}` });
        }
      }

      return json({
        ok: true,
        added: toInsert.length,
        duplicates,
        rejected
      });
    }

    if (action === 'messages_bulk') {
      const ids = raw?.ids;
      const op = raw?.op;
      const moveKind = raw?.kind;

      if (!Array.isArray(ids) || !ids.length) {
        return json({ error: 'No message IDs selected.' });
      }

      if (op === 'delete') {
        const { error } = await db
          .from('whatsapp_message_variants')
          .delete()
          .in('id', ids);
        if (error) return json({ error: 'Could not delete selected messages.' });
        return json({ ok: true });
      }

      if (op === 'enable' || op === 'disable') {
        const { error } = await db
          .from('whatsapp_message_variants')
          .update({ enabled: op === 'enable', updated_at: new Date().toISOString() })
          .in('id', ids);
        if (error) return json({ error: 'Could not update selected messages.' });
        return json({ ok: true });
      }

      if (op === 'move') {
        const validKinds = new Set(['learning', 'streak', 'subscribe', 'keepalive', 'comeback', 'lapsed', 'footer']);
        if (!validKinds.has(moveKind)) {
          return json({ error: `Invalid category "${moveKind}".` });
        }
        const { error } = await db
          .from('whatsapp_message_variants')
          .update({ kind: moveKind, updated_at: new Date().toISOString() })
          .in('id', ids);
        if (error) return json({ error: 'Could not move selected messages.' });
        return json({ ok: true });
      }

      return json({ error: 'Invalid bulk operation.' });
    }

    if (action === 'settings_save') {
      const g = z.number().int().min(0).max(3).safeParse(raw?.graceDays);
      if (!g.success) return json({ error: 'Grace days must be between 0 and 3.' });
      const { error } = await db.from('whatsapp_settings').upsert({ key: 'grace_days_per_week', value: String(g.data), updated_at: new Date().toISOString() });
      if (error) return json({ error: 'Could not save the setting.' });
      return json({ ok: true });
    }

    // ---- Numbers for the top of the page ----
    if (action === 'stats') {
      const { data: contacts } = await db.from('whatsapp_contacts').select('confirmed_at,opted_out_at,paused_at,remind_learning,remind_subscribe').limit(10000);
      const since = new Date(Date.now() - 24 * 3600_000).toISOString();
      const { data: sent } = await db.from('whatsapp_outbound').select('kind,error').gte('created_at', since).limit(5000);
      const c = contacts ?? [];
      const active = c.filter((x) => x.confirmed_at && !x.opted_out_at && !x.paused_at);
      const byKind: Record<string, number> = {};
      let failed = 0;
      (sent ?? []).forEach((s) => { if (s.error) failed++; else byKind[s.kind] = (byKind[s.kind] ?? 0) + 1; });
      return json({
        ok: true,
        confirmed: active.length,
        learning: active.filter((x) => x.remind_learning).length,
        subscribe: active.filter((x) => x.remind_subscribe).length,
        waitingConfirmation: c.filter((x) => !x.confirmed_at && !x.opted_out_at && (x.remind_learning || x.remind_subscribe)).length,
        optedOut: c.filter((x) => x.opted_out_at).length,
        paused: c.filter((x) => x.paused_at && !x.opted_out_at).length,
        sentLast24h: byKind, failedLast24h: failed,
      });
    }

    return json({ error: 'Unknown action.' });
  } catch (e) {
    console.error('admin-whatsapp error', e);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
});
