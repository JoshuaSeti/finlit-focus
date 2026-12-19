import { createClient } from 'npm:@supabase/supabase-js@2';
import { askFin } from '../_shared/fin-core.ts';

declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void } | undefined;

const enc = new TextEncoder();
const WA_VERSION = Deno.env.get('WHATSAPP_API_VERSION') ?? 'v25.0';

const same = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

async function sha256Hex(value: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(value));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function validSignature(raw: string, header: string | null): Promise<boolean> {
  const secret = Deno.env.get('WHATSAPP_APP_SECRET');
  if (!secret || !header?.startsWith('sha256=')) return false;
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(raw)));
  const hex = [...mac].map((b) => b.toString(16).padStart(2, '0')).join('');
  return same(hex, header.slice('sha256='.length));
}

async function waPost(payload: Record<string, unknown>): Promise<string | undefined> {
  const id = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID');
  const token = Deno.env.get('WHATSAPP_ACCESS_TOKEN');
  if (!id || !token) return undefined;
  const res = await fetch(`https://graph.facebook.com/${WA_VERSION}/${id}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error?.message ?? `WhatsApp API ${res.status}`);
  return data?.messages?.[0]?.id;
}

const sendText = (to: string, body: string) =>
  waPost({ messaging_product: 'whatsapp', to, type: 'text', text: { body, preview_url: false } });

const sendInteractiveButtons = (to: string, bodyText: string, buttons: Array<{ id: string; title: string }>) =>
  waPost({
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text: bodyText },
      action: {
        buttons: buttons.slice(0, 3).map((b) => ({
          type: 'reply',
          reply: { id: b.id, title: b.title.slice(0, 20) },
        })),
      },
    },
  });

const sendCtaUrlButton = (to: string, bodyText: string, buttonTitle: string, url: string) =>
  waPost({
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'interactive',
    interactive: {
      type: 'cta_url',
      body: { text: bodyText },
      action: { name: 'cta_url', parameters: { display_text: buttonTitle.slice(0, 20), url } },
    },
  });

async function sendWithButtonFallback(
  db: any,
  phone: string,
  kind: string,
  bodyText: string,
  buttons: Array<{ id: string; title: string }>
) {
  let waId: string | undefined;
  try {
    waId = await sendInteractiveButtons(phone, bodyText, buttons);
  } catch (err) {
    console.warn('Button send failed, falling back to plain text:', err);
    waId = await sendText(phone, bodyText);
  }
  await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind, body: bodyText });
}

function bodyOf(m: any): string {
  switch (m?.type) {
    case 'text': return m.text?.body ?? '';
    case 'button': return m.button?.text ?? '';
    case 'interactive': return m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title ?? '[interactive reply]';
    case 'image': case 'video': case 'document': return m[m.type]?.caption ?? `[${m.type}]`;
    case 'reaction': return m.reaction?.emoji ?? '[reaction]';
    default: return `[${m?.type ?? 'unknown'}]`;
  }
}

const at = (ts: unknown) => new Date(Number(ts) * 1000).toISOString();

const FRIENDLY_REPLIES = [
  "Good, I'll message you tomorrow too. Your lessons are here whenever you want them: finlit-zm.org",
  "That's what I like to see. Same time tomorrow. finlit-zm.org",
  "Noted. I'll keep the reminders coming.",
  "Perfect. See you tomorrow.",
  "Love it. Go enjoy your day, the lessons will wait: finlit-zm.org",
  "Deal. Same time tomorrow.",
];

const isFriendlyReply = (t: string) =>
  /^(yes|yep|yeah|yh|ya|cool|ok|okay|sure|y|done|ready|in|thanks|thank you)\W*$/i.test(t.trim()) ||
  /^[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D\s]+$/u.test(t.trim());

const HOLDING_MESSAGES = [
  "Got your question! Checking FinLit for you now—give me just a moment. No need to text again! ⏳",
  "On it! Pulling up the right FinLit guide for you now—I'll reply right here in a few seconds! 📚",
  "Checking on this for you as we speak! Hang tight, I'll send your answer shortly. 🔍",
];

async function handleFinQuery(db: any, phone: string, question: string) {
  const { data: contact } = await db
    .from('whatsapp_contacts')
    .select('user_id')
    .eq('phone', phone)
    .maybeSingle();

  if (!contact?.user_id) {
    const msg =
      `Hi! 👋 I'm Fin, your FinLit study buddy on WhatsApp.\n\n` +
      `This number isn't linked to a FinLit account yet. Open FinLit below to sign in, enter your number, and confirm in 1 tap:`;
    try {
      const waId = await sendCtaUrlButton(phone, msg, 'Get Started 📝', 'https://finlit-zm.org/diagnostic');
      await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'auto_reply', body: msg });
    } catch {
      const fallback = `${msg}\n\n👉 https://finlit-zm.org/diagnostic`;
      const waId = await sendText(phone, fallback);
      await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'auto_reply', body: fallback });
    }
    return;
  }

  // Delayed holding ack: only fires if AI takes > 3.5s (debounced to 15s)
  let finished = false;
  const ackTimer = setTimeout(async () => {
    if (finished) return;
    try {
      const fifteenSecsAgo = new Date(Date.now() - 15_000).toISOString();
      const { data: recentAck } = await db
        .from('whatsapp_outbound')
        .select('id')
        .eq('phone', phone)
        .eq('kind', 'holding_ack')
        .gte('created_at', fifteenSecsAgo)
        .maybeSingle();
      if (!recentAck && !finished) {
        const note = HOLDING_MESSAGES[Math.floor(Math.random() * HOLDING_MESSAGES.length)];
        const ackId = await sendText(phone, note);
        await db.from('whatsapp_outbound').insert({ phone, wa_message_id: ackId ?? null, kind: 'holding_ack', body: note });
      }
    } catch (e) {
      console.warn('Delayed holding ack skipped:', e);
    }
  }, 3500);

  try {
    const res = await askFin({
      db,
      userId: contact.user_id,
      message: question,
      channel: 'whatsapp',
     timeoutBudgetMs: 55_000,
    });
    finished = true;
    clearTimeout(ackTimer);

    if (res.code === 'limit_reached') {
      const btns = res.usage?.tier === 'free'
        ? [{ id: 'BTN_UPGRADE', title: 'Unlock Access 🚀' }, { id: 'BTN_LESSONS', title: 'My Lessons 📚' }]
        : [{ id: 'BTN_LESSONS', title: 'My Lessons 📚' }];
      await sendWithButtonFallback(db, phone, 'fin_limit', res.reply, btns);
      return;
    }

    let body = res.reply;
    if (res.ok && res.usage?.tier === 'free' && res.usage.limit) {
      const used = res.usage.used;
      body += used < res.usage.limit
        ? `\n\n💡 (${used} of ${res.usage.limit} free questions used. Unlock unlimited access on https://finlit-zm.org/pricing.)`
        : `\n\n💡 (You've used all ${res.usage.limit} free questions. Unlock full access on https://finlit-zm.org/pricing!)`;
    }

    await sendWithButtonFallback(
      db,
      phone,
      res.ok ? 'fin_reply' : 'fin_error',
      body,
      [{ id: 'BTN_ASK_MORE', title: 'Ask Another 💬' }, { id: 'BTN_LESSONS', title: 'Go to Lessons 📚' }]
    );
  } finally {
    finished = true;
    clearTimeout(ackTimer);
  }
}

async function handleInbound(db: any, m: any, name: string | null) {
  const phone = String(m.from ?? '').replace(/\D/g, '');
  if (!phone) return;

  const text = (
    m.type === 'text'
      ? m.text?.body
      : m.type === 'button'
      ? m.button?.text
      : m.interactive?.button_reply?.title ?? ''
  ).trim();
  const payload: string | null =
    m.type === 'button' ? m.button?.payload ?? null : m.interactive?.button_reply?.id ?? null;
  const now = new Date().toISOString();

  await db.from('whatsapp_contacts').upsert(
    { phone, ...(name ? { name } : {}), last_inbound_at: now, updated_at: now },
    { onConflict: 'phone', ignoreDuplicates: false }
  );

  let patch: Record<string, unknown> | null = null;
  let reply: string | null = null;

  if (payload === 'BTN_UPGRADE') {
    reply = "Unlock full access directly here: https://finlit-zm.org/pricing\n\nOnce unlocked, Fin gives you daily guidance anytime!";
  } else if (payload === 'BTN_LESSONS') {
    reply = "Here is your learning path: https://finlit-zm.org/modules\n\nKeep your streak going!";
  } else if (payload === 'BTN_ASK_MORE') {
    reply = "What would you like to ask about? Send your question right here!";
  } else if (payload === 'CONFIRM_OPTIN') {
    patch = { confirmed_at: now, opted_out_at: null };
    reply = "Thanks, you're confirmed. Your FinLit reminders will come here. Send STOP any time to end them.";
  } else if (payload === 'STOP_REMINDERS' || payload === 'DECLINE_OPTIN') {
    patch = { opted_out_at: now, remind_learning: false, remind_subscribe: false };
    reply = "Done, reminders stopped. Send START whenever you want them back.";
  } else if (payload === 'KEEP_REMINDERS') {
    reply = 'See you tomorrow.';
  } else if (payload === 'REMIND_DAILY') {
    patch = { remind_learning: true, confirmed_at: now, opted_out_at: null, asked_learning_at: now };
    reply = "Done. We'll message you each day around the time you usually learn. Send STOP any time to end it.";
  } else if (payload === 'NOT_NOW') {
    patch = { remind_learning: false, asked_learning_at: now };
    reply = 'No problem. You can switch daily reminders on any time in your FinLit account.';
  } else if (m.type === 'text' && /^(stop|unsubscribe|cancel|end|quit)\W*$/i.test(text)) {
    patch = { opted_out_at: now, remind_learning: false, remind_subscribe: false };
    reply = "Done, no more FinLit reminders from us. If you want them back, just send START.";
  } else if (m.type === 'text' && /\[Ref:\s*(FL-[A-Z0-9]{6,20})\]/i.test(text)) {
    // Secure 1-tap WhatsApp linking (Diagnostic & Account Settings)
    const code = text.match(/\[Ref:\s*(FL-[A-Z0-9]{6,20})\]/i)![1].toUpperCase();
    const tokenHash = await sha256Hex(code);

    const { data: claimRows, error: claimErr } = await db.rpc('claim_whatsapp_link', {
      p_token_hash: tokenHash,
      p_phone: phone,
    });
    const claim = claimRows?.[0];

    if (claimErr || !claim || claim.status === 'invalid_or_expired') {
      reply = "That confirmation link has expired or was already used. Please go back to FinLit and tap the WhatsApp button again.";
    } else if (claim.status === 'phone_mismatch') {
      reply = `You entered +${claim.expected_phone} on FinLit, but messaged from +${phone}. Please update the number on FinLit and tap the link again.`;
    } else {
      const isDiagnostic = claim.purpose === 'diagnostic';
      const welcome = isDiagnostic
        ? `Hi! 👋 I'm Fin, your FinLit study buddy on WhatsApp.\n\nYour number is linked! Whenever you complete a module, I'll send your certificate right here—and you can ask me any money question anytime.\n\nTap below to continue your placement test:`
        : `Hi! 👋 I'm Fin, your FinLit study buddy on WhatsApp.\n\nYour new number is confirmed and active! Whenever you complete a module, I'll send your certificate right here. Ask me any money question whenever you want to learn!`;

      const btnTitle = isDiagnostic ? 'Continue Test 📝' : 'Go to FinLit 📚';
      const targetUrl = isDiagnostic ? 'https://finlit-zm.org/diagnostic' : 'https://finlit-zm.org/modules';

      try {
        const waId = await sendCtaUrlButton(phone, welcome, btnTitle, targetUrl);
        await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'auto_reply', body: welcome });
      } catch {
        const fallbackText = `${welcome}\n\n👉 ${targetUrl}`;
        const waId = await sendText(phone, fallbackText);
        await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'auto_reply', body: fallbackText });
      }
      return;
    }
   } else if (m.type === 'text' && /^(stop|unsubscribe|cancel|end|quit)\W*$/i.test(text)) {
    patch = { opted_out_at: now, remind_learning: false, remind_subscribe: false };
    reply = "Done, no more FinLit reminders from us. If you want them back, just send START.";
      } else if (m.type === 'text' && /\[Ref:\s*(FL-[A-Z0-9]{6,20})\]/i.test(text)) {
    // Secure 1-tap WhatsApp linking (Diagnostic & Account Settings)
    const code = text.match(/\[Ref:\s*(FL-[A-Z0-9]{6,20})\]/i)![1].toUpperCase();
    const tokenHash = await sha256Hex(code);

    const { data: claimRows, error: claimErr } = await db.rpc('claim_whatsapp_link', {
      p_token_hash: tokenHash,
      p_phone: phone,
    });
    const claim = claimRows?.[0];

    if (claimErr || !claim || claim.status === 'invalid_or_expired') {
      reply = "That confirmation link has expired or was already used. Please go back to FinLit and tap the WhatsApp button again.";
    } else if (claim.status === 'phone_mismatch') {
      reply = `You entered +${claim.expected_phone} on FinLit, but messaged from +${phone}. Please update the number on FinLit and tap the link again.`;
    } else {
      const isDiagnostic = claim.purpose === 'diagnostic';
      const welcome = isDiagnostic
        ? `Hi! 👋 I'm Fin, your FinLit study buddy on WhatsApp.\n\nYour number is linked! Whenever you complete a module, I'll send your certificate right here—and you can ask me any money question anytime.\n\nTap below to continue your placement test:`
        : `Hi! 👋 I'm Fin, your FinLit study buddy on WhatsApp.\n\nYour new number is confirmed and active! Whenever you complete a module, I'll send your certificate right here. Ask me any money question whenever you want to learn!`;

      const btnTitle = isDiagnostic ? 'Continue Test 📝' : 'Go to FinLit 📚';
      const targetUrl = isDiagnostic ? 'https://finlit-zm.org/diagnostic' : 'https://finlit-zm.org/modules';

      try {
        const waId = await sendCtaUrlButton(phone, welcome, btnTitle, targetUrl);
        await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'auto_reply', body: welcome });
      } catch {
        const fallbackText = `${welcome}\n\n👉 ${targetUrl}`;
        const waId = await sendText(phone, fallbackText);
        await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'auto_reply', body: fallbackText });
      }
      return;
    }

  } else if (m.type === 'text' && /^start\W*$/i.test(text)) {
    ...
  } else if (m.type === 'text' && text) {
    await handleFinQuery(db, phone, text);
    return;
  }
 else {
    reply = "I can only read text messages on WhatsApp right now. Type your question and I'll help!";
  }

  if (patch) {
    await db.from('whatsapp_contacts').update({ ...patch, updated_at: now }).eq('phone', phone);
  }
  if (reply) {
    const id = await sendText(phone, reply);
    await db.from('whatsapp_outbound').insert({ phone, wa_message_id: id ?? null, kind: 'auto_reply', body: reply });
  }
}

Deno.serve(async (req) => {
  if (req.method === 'GET') {
    const q = new URL(req.url).searchParams;
    const expected = Deno.env.get('WHATSAPP_VERIFY_TOKEN');
    if (q.get('hub.mode') === 'subscribe' && expected && same(q.get('hub.verify_token') ?? '', expected)) {
      return new Response(q.get('hub.challenge') ?? '', { status: 200, headers: { 'Content-Type': 'text/plain' } });
    }
    return new Response('Forbidden', { status: 403 });
  }
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const raw = await req.text();
  if (!(await validSignature(raw, req.headers.get('x-hub-signature-256')))) {
    return new Response('Invalid signature', { status: 401 });
  }

  try {
    const body = JSON.parse(raw);
    if (body?.object !== 'whatsapp_business_account') return new Response('ignored', { status: 200 });

    const rows: Record<string, unknown>[] = [];
    const inbound = new Map<string, { m: any; name: string | null }>();
    for (const entry of body.entry ?? []) {
      for (const change of entry.changes ?? []) {
        if (change.field !== 'messages') continue;
        const v = change.value ?? {};
        const phoneNumberId = v.metadata?.phone_number_id ?? null;
        const names = new Map<string, string>((v.contacts ?? []).map((c: any) => [c.wa_id, c.profile?.name ?? '']));
        for (const m of v.messages ?? []) {
          const name = names.get(m.from) || null;
          rows.push({
            kind: 'message', wa_message_id: m.id, status: '', wa_id: m.from, name,
            msg_type: m.type, body: bodyOf(m), phone_number_id: phoneNumberId, happened_at: at(m.timestamp), payload: m,
          });
          inbound.set(m.id, { m, name });
        }
        for (const s of v.statuses ?? []) {
          rows.push({
            kind: 'status', wa_message_id: s.id, status: s.status ?? '', wa_id: s.recipient_id, name: null,
            msg_type: null, body: s.errors?.[0]?.title ?? null, phone_number_id: phoneNumberId, happened_at: at(s.timestamp), payload: s,
          });
        }
      }
    }

    if (rows.length) {
      const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
      const { data: fresh, error } = await db
        .from('whatsapp_events')
        .upsert(rows, { onConflict: 'kind,wa_message_id,status', ignoreDuplicates: true })
        .select('kind, wa_message_id');

      if (error) {
        console.error('could not save whatsapp events', error);
        return new Response('error', { status: 500 });
      }

      const processAll = async () => {
        for (const r of fresh ?? []) {
          const item = r.kind === 'message' ? inbound.get(r.wa_message_id) : undefined;
          if (!item) continue;
          try {
            await handleInbound(db, item.m, item.name);
          } catch (e) {
            console.error('handleInbound failed:', e);
            const phone = String(item.m?.from ?? '').replace(/\D/g, '');
            if (phone) {
              await sendText(
                phone,
                "Sorry, I couldn't connect to Fin right now due to a temporary hiccup. Please try again in a moment or visit https://finlit-zm.org/modules."
              ).catch(() => {});
            }
          }
        }
      };

      if (typeof EdgeRuntime !== 'undefined' && EdgeRuntime?.waitUntil) {
        EdgeRuntime.waitUntil(processAll());
      } else {
        await processAll();
      }
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('whatsapp-webhook error', e);
    return new Response('error', { status: 500 });
  }
});
