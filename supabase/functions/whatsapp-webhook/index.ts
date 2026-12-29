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

const SITE = 'https://finlit-zm.org';
const MENU = `FinLit is a non-profit teaching young Zambians about money, with short lessons and me, Fin, your study buddy. The first lesson is free; full access is K20 a month.

📚 Lessons: ${SITE}/modules
🎯 Find your level: ${SITE}/diagnostic
✍🏽 Sign out card: ${SITE}/twin
🖊️ Sign out wall: ${SITE}/signouts
👯 My matches and requests: ${SITE}/twin/connect

Ask me any money question, or send:
MENU for this list
START or STOP for reminders
TALK TO A PERSON for our team
Contact: info@finlit-zm.org`;

async function say(db: any, phone: string, body: string) {
  const waId = await sendText(phone, body);
  await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'auto_reply', body });
}

const sendWhatsAppMediaMessage = (to: string, link: string, caption?: string) =>
  waPost({
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'image',
    image: { link, caption },
  });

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
  "Noted—same time tomorrow. Lessons are always at finlit-zm.org whenever you're ready.",
  "Deal. Catch you tomorrow.",
  "Love it. Go enjoy the rest of your day.",
  "Got it. I'll keep the reminders coming.",
];

const LAUGH_REPLIES = [
  "Don't just laugh at me—go knock out 3 minutes 👀 finlit-zm.org",
  "Haha glad that landed 😅 Catch you in the lessons: finlit-zm.org",
  "Okay okay, you're off the hook for now. Same time tomorrow!",
  "See, at least we keep it entertaining 😂 Ready whenever you are: finlit-zm.org",
];

const isLaughReply = (t: string) =>
  /^(ha(ha)+|he(he)+|lol|lmao|rofl|dead|😂+|🤣+|😅+|👀+|💀+)\W*$/i.test(t.trim());

const isFriendlyReply = (t: string) =>
  /^(yes|yep|yeah|yh|ya|cool|ok|okay|sure|y|done|ready|in|thanks|thank you|bet|facts|true|nice|sharp)\W*$/i.test(t.trim()) ||
  /^[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D\s]+$/u.test(t.trim());

const HOLDING_MESSAGES = [
  "Got your question! Checking FinLit for you now—give me just a moment. No need to text again! ⏳",
  "On it! Pulling up the right FinLit guide for you now—I'll reply right here in a few seconds! 📚",
  "Checking on this for you as we speak! Hang tight, I'll send your answer shortly. 🔍",
];

async function handleFinQuery(db: any, phone: string, question: string) {
  const { data: linked } = await db.from('whatsapp_contacts').select('user_id').eq('phone', phone).maybeSingle();
  if (!linked?.user_id) {
    await say(db, phone, `Hi! 👋 I'm Fin from FinLit.

You're only seeing this introduction because this WhatsApp number isn't linked to a FinLit account yet, so I can't answer your questions here.

🔗 Link your number: ${SITE}/account
Sign in or create a free account, add this number under WhatsApp, then send me your question again.

${MENU}`);
    return;
  }
  const { data: consent } = await db.from('whatsapp_contacts').select('privacy_accepted_at').eq('phone', phone).maybeSingle();
  if (!consent?.privacy_accepted_at) {
    await sendInteractiveButtons(phone, 'Before we chat: we save your messages to answer you and improve FinLit. Read more: https://finlit-zm.org/privacy',
      [{ id: 'PRIVACY_YES', title: 'I agree' }, { id: 'TALK_HUMAN', title: 'Talk to a person' }]);
    return;
  }
  const { data: contact } = await db
    .from('whatsapp_contacts')
    .select('user_id')
    .eq('phone', phone)
    .maybeSingle();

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
      btns.push({ id: 'TALK_HUMAN', title: 'Talk to a person' });
      await sendWithButtonFallback(db, phone, 'fin_limit', res.reply, btns);
      return;
    }

    let body = res.reply;
    const lesson = res.sources?.find((s: any) => s.slug);
    if (res.ok && lesson && !body.includes(`${SITE}/modules/${lesson.slug}`)) body += `\n\n📚 Read the lesson: ${SITE}/modules/${lesson.slug}`;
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
      [res.checkIn ? { id: 'CHECKIN', title: 'Check on me ✅' } : { id: 'BTN_ASK_MORE', title: 'Ask Another 💬' }, { id: 'BTN_LESSONS', title: 'Go to Lessons 📚' }, { id: 'TALK_HUMAN', title: 'Talk to a person' }]
    );
  } finally {
    finished = true;
    clearTimeout(ackTimer);
  }
}

const oneOf = (list: string[]) => list[Math.floor(Math.random() * list.length)];
const START_REPLIES = ["Let's go. 💪", 'Good choice. Your lesson is one tap away.', 'Nice. Here it is.', 'Right on time. Open your lesson below.', "Three minutes. You've got this."];
const UNLOCK_REPLIES = ['Great. Unlocking takes about a minute with mobile money.', 'Here you go. K20 a month opens every lesson.', 'Good call. Tap below to unlock FinLit.'];
const LATER_REPLIES = ["No stress. I'll check in tomorrow. 👋", 'All good. Tomorrow then.', "Okay. Rest up, and we'll try again tomorrow."];
const TOMORROW_REPLIES = ['See you tomorrow. 💪', 'Tomorrow it is. 🙌', 'Nice work. Same time tomorrow.'];

async function alertTeam(who: string, phone: string) {
  const to = Deno.env.get('ADMIN_ALERT_PHONE') ?? '260965098112';
  try {
    await sendCtaUrlButton(to, `${who} (+${phone}) wants to speak to a FinLit team member.`, 'Open admin', 'https://finlit-zm.org/admin');
  } catch (e) {
    // Outside your own 24-hour window only an approved template gets through.
    const template = Deno.env.get('WHATSAPP_ALERT_TEMPLATE');
    if (!template) return console.error('team alert not delivered', e);
    await waPost({ messaging_product: 'whatsapp', to, type: 'template', template: { name: template, language: { code: 'en' } } })
      .catch((err: unknown) => console.error('team alert template failed', err));
  }
}

// Requests that arrived while the 24-hour window was closed were never announced, so say so when the person is back.
async function tellPending(db: any, m: any, before: { last_inbound_at: string | null } | null) {
  const phone = String(m.from ?? '').replace(/\D/g, '');
  const fed = m.interactive?.button_reply?.id === 'STAY_ACTIVE' || m.button?.payload === 'STAY_ACTIVE';
  const away = !!before?.last_inbound_at && Date.now() - Date.parse(before.last_inbound_at) > 86_000_000;
  if (!fed && !away) return;
  const { data: c } = await db.from('whatsapp_contacts').select('user_id, opted_out_at, human_since').eq('phone', phone).maybeSingle();
  if (!c?.user_id || c.opted_out_at || c.human_since) return;
  const { data: me } = await db.from('twin_profiles').select('link_id').eq('user_id', c.user_id).maybeSingle();
  if (!me) return;
  const [{ data: got }, { data: sent }, { data: blocks }] = await Promise.all([
    db.from('twin_connects').select('from_user').eq('to_link', me.link_id),
    db.from('twin_connects').select('to_link').eq('from_user', c.user_id),
    db.from('twin_blocks').select('blocker, blocked').or(`blocker.eq.${c.user_id},blocked.eq.${c.user_id}`),
  ]);
  if (!got?.length) return;
  const { data: senders } = await db.from('twin_profiles').select('user_id, link_id').in('user_id', got.map((g: any) => g.from_user));
  const answered = new Set((sent ?? []).map((r: any) => r.to_link));
  const blocked = new Set((blocks ?? []).flatMap((b: any) => [b.blocker, b.blocked]));
  const n = (senders ?? []).filter((x: any) => !answered.has(x.link_id) && !blocked.has(x.user_id)).length;
  if (n) await say(db, phone, `👋 You have ${n} ${n === 1 ? 'request' : 'requests'} waiting. See ${n === 1 ? 'it' : 'them'} here: ${SITE}/twin/connect`);
}

// Asked once, right after Fin's first reply to a linked number that has no study reminder yet.
async function offerReminders(db: any, m: any) {
  const phone = String(m.from ?? '').replace(/\D/g, '');
  const tapped = m.interactive?.button_reply?.id ?? m.button?.payload;
  if (m.type === 'reaction' || ['REMIND_DAILY', 'NOT_NOW', 'STOP_REMINDERS', 'TALK_HUMAN'].includes(tapped)) return;
  const { data: c } = await db.from('whatsapp_contacts')
    .select('user_id, remind_learning, asked_learning_at, opted_out_at, human_since').eq('phone', phone).maybeSingle();
  if (!c?.user_id || c.remind_learning || c.asked_learning_at || c.opted_out_at || c.human_since) return;
  const body = 'Can I remind you every day to study? 📚';
  const waId = await sendInteractiveButtons(phone, body, [{ id: 'REMIND_DAILY', title: 'Yes, remind me' }, { id: 'NOT_NOW', title: 'Not now' }]);
  await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'ask_learning', body });
  await db.from('whatsapp_contacts').update({ asked_learning_at: new Date().toISOString() }).eq('phone', phone);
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

  const rawMsg = payload || text;
  const claimMatch = rawMsg.match(/\[Claim:\s*([A-Za-z0-9-_]+)\]/i);

  if (claimMatch) {
    const credId = claimMatch[1];
    const now = new Date().toISOString();

    await db.from('whatsapp_contacts').upsert(
      { phone, ...(name ? { name } : {}), last_inbound_at: now, updated_at: now },
      { onConflict: 'phone', ignoreDuplicates: false }
    );

    const { data: contact } = await db.from('whatsapp_contacts').select('user_id').eq('phone', phone).maybeSingle();

    if (contact?.user_id) {
      const certPath = `claimed/${contact.user_id}/${credId}.png`;
      const { data: { publicUrl } } = db.storage.from('certificates').getPublicUrl(certPath);

      const caption = `🎓 *Ahhhhh, I missed you!* Here is your official FinLit Certificate:\nhttps://finlit-zm.org/verify/${credId}\n\nKeep your learning streak going at finlit-zm.org/modules! 🇿🇲`;
      const waId = await sendWhatsAppMediaMessage(phone, publicUrl, caption);

      await db.from('whatsapp_outbound').insert({
        phone,
        user_id: contact.user_id,
        kind: 'certificate',
        body: caption,
        wa_message_id: waId ?? null,
        status: 'sent',
      });
      return;
    }
    await say(db, phone, `To get your certificate here, first connect this number at ${SITE}/account, then send this message again.\n\nYou can also view it at ${SITE}/verify/${credId}`);
    return;
  }

  const now = new Date().toISOString();

  await db.from('whatsapp_contacts').upsert(
    { phone, ...(name ? { name } : {}), last_inbound_at: now, updated_at: now, paused_at: null },
    { onConflict: 'phone', ignoreDuplicates: false }
  );

  // One-tap sign-up from the twin page: link the number, record consent and switch updates on.
  const twinCode = text.match(/\((TW-[A-F0-9]{10})\)/i)?.[1]?.toUpperCase();
  if (twinCode) {
    const { data: row, error: lookupError } = await db.from('twin_wa_codes').select('user_id').eq('code', twinCode).gt('expires_at', now).maybeSingle();
    let saveError = lookupError?.message ?? '';
    if (row) {
      await db.from('whatsapp_contacts').update({ user_id: null }).eq('user_id', row.user_id).neq('phone', phone);
      const { error } = await db.from('whatsapp_contacts').update({ user_id: row.user_id, confirmed_at: now,
        opted_out_at: null, paused_at: null, privacy_accepted_at: now, updated_at: now }).eq('phone', phone);
      if (!error) {
        await db.from('twin_wa_codes').delete().eq('code', twinCode);
        const { data: ref } = await db.rpc('referral_summary', { p_user: row.user_id });
        const gift = ref?.code && Date.now() < Date.parse('2027-01-06T00:00:00+02:00') ? `\n\n🎁 Get 5 friends on FinLit before the end of 5 January and your first month is free. Your code is ${ref.code}. Share this link: https://finlit-zm.org/twin?r=${ref.code}` : '';
        const hi = `You're in! 🎉 I'll message you about your matches and lessons: https://finlit-zm.org/twin/connect${gift}\n\nSend STOP any time.`;
        const waId = await sendText(phone, hi);
        await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'twin_welcome', body: hi });
        const { data: card } = await db.storage.from('twin-cards').createSignedUrl(`${row.user_id}/card.png`, 3600);
        if (card?.signedUrl) {
          const { data: me } = await db.from('twin_profiles').select('name, link_id, code').eq('user_id', row.user_id).maybeSingle();
          const link = me ? `https://finlit-zm.org/twin?ref=${me.name.toLowerCase().replace(/[^a-z0-9]/g, '')}&f=${me.link_id}${me.code ? `&a=${me.code}` : ''}${ref?.code ? `&r=${ref.code}` : ''}` : 'https://finlit-zm.org/twin';
          await sendWhatsAppMediaMessage(phone, card.signedUrl, `Your ’26 sign out ✍🏽 Forward it to your friends: ${link}`)
            .catch((e: unknown) => console.error('twin card send failed', e));
        }
        return;
      }
      saveError = error.message;
    }
    if (saveError) {
      console.error('twin link failed', twinCode, saveError);
      await say(db, phone, `Your link is fine, but I couldn't save the connection. That's on our side. Please try again later, or send TALK TO A PERSON.`);
      return;
    }
    const { data: c } = await db.from('whatsapp_contacts').select('user_id').eq('phone', phone).maybeSingle();
    await say(db, phone, c?.user_id
      ? `You're already connected ✅ See your matches and requests: ${SITE}/twin/connect\n\nSend MENU to see what I can do.`
      : `That connect link has expired or didn't work. Open ${SITE}/twin/connect, sign in, tap Open WhatsApp again and press send.`);
    return;
  }

  // Link this number to the account that created the code (sent from the same number, not expired).
  const ref = text.match(/\[Ref:\s*(FL-[A-Z0-9]{8})\]/i)?.[1]?.toUpperCase();
  if (ref) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ref));
    const hash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    const { data: token } = await db.from('whatsapp_link_tokens').select('user_id')
      .eq('token_hash', hash).eq('expected_phone', phone).gt('expires_at', now).maybeSingle();
    if (token) {
      await db.from('whatsapp_contacts').update({ user_id: null }).eq('user_id', token.user_id).neq('phone', phone);
      const { error } = await db.from('whatsapp_contacts').update({ user_id: token.user_id, updated_at: now }).eq('phone', phone);
      if (!error) await db.from('whatsapp_link_tokens').delete().eq('token_hash', hash);
    } else {
      await say(db, phone, `That connect code didn't work. It may have expired, or it was made for a different number. Get a new one at ${SITE}/account and send it from the number you entered there.`);
      return;
    }
  }
  if (m.type === 'reaction' && !/^(👍|👎)/u.test(m.reaction?.emoji ?? '')) return;

  // Human handoff: while a team member is chatting, Fin stays quiet (STOP still works).
  const isStop = payload === 'STOP_REMINDERS' || /^(stop|unsubscribe|cancel|end|quit)\W*$/i.test(text);
  if (!isStop) {
    const { data: h } = await db.from('whatsapp_contacts').select('human_since').eq('phone', phone).maybeSingle();
    if (h?.human_since) {
      const back = /^(fin|menu)\W*$/i.test(text);
      if (!back && Date.now() - Date.parse(h.human_since) < 86_400_000) return;
      await db.from('whatsapp_contacts').update({ human_since: null }).eq('phone', phone);
    }
    if (/^(menu|help|about|about finlit|hi|hi fin|hello|hey|hie|fin)\W*$/i.test(text) || /\b(what('s| is)|tell me (more )?about|know (more )?about) finlit\b/i.test(text)) {
      const { data: who } = await db.from('whatsapp_contacts').select('user_id').eq('phone', phone).maybeSingle();
      await say(db, phone, who?.user_id ? `Hi! 👋 I'm Fin.\n\n${MENU}` : `Hi! 👋 I'm Fin.\n\nThis number isn't linked to a FinLit account yet, so I can't answer money questions here. Link it at ${SITE}/account\n\n${MENU}`);
      return;
    }
    if (payload === 'TALK_HUMAN' || /\b(real person|human|team member|(talk|speak|chat) (to|with) (a person|someone|the team|finlit))\b/i.test(text)) {
      await db.from('whatsapp_contacts').update({ human_since: now }).eq('phone', phone);
      const reply = "Got it. I've asked a FinLit team member to join this chat. I'll stay quiet while you talk. Send FIN any time to come back to me. You can also email info@finlit-zm.org.";
      const waId = await sendText(phone, reply);
      await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'handoff', body: reply });
      await alertTeam(name ?? 'Someone', phone);
      return;
    }
    // A thumbs up or down rates Fin's latest answer to this learner.
    if (/^(👍|👎)/u.test(text)) {
      const { data: c } = await db.from('whatsapp_contacts').select('user_id').eq('phone', phone).maybeSingle();
      const { data: last } = c?.user_id ? await db.from('fin_messages').select('id').eq('user_id', c.user_id).eq('channel', 'whatsapp')
        .eq('role', 'assistant').order('created_at', { ascending: false }).limit(1).maybeSingle() : { data: null };
      if (last) {
        await db.from('fin_messages').update({ rating: text.startsWith('👍') ? 1 : -1 }).eq('id', last.id);
        await sendText(phone, 'Thanks, that helps me improve.');
        return;
      }
    }
    if (/^(my code|refer|invite)\W*$/i.test(text)) {
      const { data: c } = await db.from('whatsapp_contacts').select('user_id').eq('phone', phone).maybeSingle();
      if (c?.user_id) {
        const { data: ref } = await db.rpc('referral_summary', { p_user: c.user_id });
        if (ref?.code) {
          await sendText(phone, `Your code is ${ref.code} (${Math.min(ref.count, 5)} of 5 friends). Share: https://finlit-zm.org/twin?r=${ref.code}`);
          return;
        }
      }
    }
    // "TIME 18" or "time 6pm" moves the daily reminder.
    const time = text.match(/^time\s+(\d{1,2})(?::00)?\s*(am|pm)?\W*$/i);
    if (time) {
      let h = Number(time[1]);
      if (time[2]) h = (h % 12) + (time[2].toLowerCase() === 'pm' ? 12 : 0);
      if (h <= 23) {
        const { error } = await db.from('whatsapp_contacts').update({ send_hour: h }).eq('phone', phone);
        await sendText(phone, error ? "I couldn't change that just now. Please try again." : `Done ⏰ I'll send your daily reminder at ${String(h).padStart(2, '0')}:00.`);
        return;
      }
    }
    if (payload === 'CHECKIN') {
    await db.from('fin_checkins').upsert({ phone, due_at: new Date(Date.now() + 20 * 3_600_000).toISOString() });
    await say(db, phone, "Deal 🤝 I'll check on you tomorrow. Send STOP if you change your mind about messages.");
    return;
  }

  if (payload === 'PRIVACY_YES' || /^i agree\W*$/i.test(text)) {
      await db.from('whatsapp_contacts').update({ privacy_accepted_at: now }).eq('phone', phone);
      await sendText(phone, 'Thank you. Now send me your question. 💸');
      return;
    }
    if (payload === 'STAY_ACTIVE') {
      await sendText(phone, "Yum, thank you! 😋 I'm full for another 24 hours.");
      return;
    }
  }

  if (payload === 'START_NOW' || payload === 'UNLOCK_NOW') {
    const unlock = payload === 'UNLOCK_NOW';
    const body = oneOf(unlock ? UNLOCK_REPLIES : START_REPLIES);
    const url = unlock ? 'https://finlit-zm.org/pricing' : 'https://finlit-zm.org/modules';
    try {
      const waId = await sendCtaUrlButton(phone, body, unlock ? 'Unlock FinLit' : 'Open my lesson', url);
      await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'auto_reply', body });
    } catch {
      const waId = await sendText(phone, `${body}\n\n${url}`);
      await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'auto_reply', body: `${body}\n\n${url}` });
    }
    return;
  }

  let patch: Record<string, unknown> | null = null;
  let reply: string | null = null;

  if (payload === 'LATER') {
    reply = oneOf(LATER_REPLIES);
  } else if (payload === 'SEE_TOMORROW') {
    reply = oneOf(TOMORROW_REPLIES);
  } else if (payload === 'BTN_UPGRADE') {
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
  } else if (m.type === 'text' && /(connected my whatsapp|confirming my whatsapp|linked my whatsapp|starting my finlit diagnostic|diagnostic)/i.test(text)) {
    const { data: contact } = await db
      .from('whatsapp_contacts')
      .select('user_id')
      .eq('phone', phone)
      .maybeSingle();

    if (contact?.user_id) {
      const { data: placement } = await db
        .from('placement_results')
        .select('id')
        .eq('user_id', contact.user_id)
        .eq('server_scored', true)
        .limit(1)
        .maybeSingle();

      const hasPlaced = !!placement?.id;
      const buttonTitle = hasPlaced ? 'Go to Lessons 📚' : 'Resume Test 🎯';
      const targetUrl = hasPlaced
        ? 'https://finlit-zm.org/modules'
        : 'https://finlit-zm.org/diagnostic?resume=1';

          const welcome = hasPlaced
        ? "Heyyy! 👋 Your WhatsApp is connected and active on FinLit!\n\nWhenever you finish a lesson, I'll send your certificate right here. Jump into your lessons anytime!\n\n⏰ *Want daily study reminders?* Reply *START* anytime to switch them on!"
        : "Heyyy! 👋 Your WhatsApp is connected and active on FinLit!\n\nWhenever you finish a lesson, I'll send your certificate right here. Let's finish your quick 3-minute diagnostic test!\n\n⏰ *Want daily study reminders?* Reply *START* anytime to switch them on!";

      try {
        const waId = await sendCtaUrlButton(phone, welcome, buttonTitle, targetUrl);
        await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'auto_reply', body: welcome });
      } catch {
        const fallback = `${welcome}\n\n👉 ${buttonTitle}: ${targetUrl}`;
        const waId = await sendText(phone, fallback);
        await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'auto_reply', body: fallback });
      }
      return;
    } else {
      reply = "Hi! 👋 This number isn't linked to a FinLit account yet. Open FinLit at https://finlit-zm.org/account to connect it in 1 tap.";
    }
  } else if (m.type === 'text' && /(saw .* vibe card|send me the link to test|test if our vibes match)/i.test(text)) {
    const inviterMatch = text.match(/saw\s+([A-Za-z0-9_-]+)(?:'s)?\s+vibe card/i);
    const rawInviter = inviterMatch ? inviterMatch[1].trim() : '';
    const inviterDisplay = rawInviter ? rawInviter.charAt(0).toUpperCase() + rawInviter.slice(1) : 'your friend';

    const testUrl = `https://finlit-zm.org/twin?ref=${encodeURIComponent(rawInviter.toLowerCase())}&ready=1`;
    const replyBody = `Hi! 👋 Welcome to FinLit.\n\nReady to see if your vibe matches with ${inviterDisplay}? 🇿🇲\n\nTake our quick 60-second test to unlock your vibe word. Tap below to start:`;

    try {
      const waId = await sendCtaUrlButton(phone, replyBody, 'Take Vibe Test 🎯', testUrl);
      await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'auto_reply', body: replyBody });
    } catch {
      const fallback = `${replyBody}\n\n👉 Start Test: ${testUrl}`;
      const waId = await sendText(phone, fallback);
      await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'auto_reply', body: fallback });
    }
    return;
  } else if (m.type === 'text' && /(completed the zambia vibe match|vibe match as|my vibe word is|frequency card|vibe card|send my official 9:16 card)/i.test(text)) {
    const wordMatch = text.match(/Vibe Word is\s*"([^"]+)"/i) || text.match(/Vibe Word:\s*([A-Za-z0-9\s'-]+)/i);
    const word = wordMatch ? wordMatch[1].trim() : 'Sonder';
    const nameMatch = text.match(/as\s*"([^"]+)"/i) || text.match(/as\s+([A-Za-z0-9_-]+)/i);
    const nick = nameMatch ? nameMatch[1].trim() : 'Twin Explorer';
    const cardUrlMatch = text.match(/\[Card:\s*(https:\/\/[^\]]+)\]/i);
    const cardUrl = cardUrlMatch ? cardUrlMatch[1].trim() : null;

    const baseNick = nick.toLowerCase().replace(/[^a-z0-9]/g, '') || 'friend';
    // Only accept our own /twin links from the message text.
    const link = text.match(/\[Link:\s*(https:\/\/finlit-zm\.org\/twin\?[A-Za-z0-9=&_-]+)\]/)?.[1]
      ?? `https://finlit-zm.org/twin?ref=${baseNick}`;
    const shareCaption = `My vibe word is "${word}" 🇿🇲\nAre you my twin? ${link}`;

    const deliveryCaption = cardUrl
      ? `⚡ *${word}.*\n\nHere is your Vibe Card, ${nick}! Post it to your Status and see which friends match you.`
      : `⚡ *${word}.*\n\nNice one, ${nick}! Save your card on the page, then post it to your Status.`;

    // 2. Send 9:16 card image
    if (cardUrl) {
      try {
        const waId = await sendWhatsAppMediaMessage(phone, cardUrl, deliveryCaption);
        await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'frequency_card', body: deliveryCaption });
      } catch {
        const fallback = `${deliveryCaption}\n\n👉 Download Card: ${cardUrl}`;
        const waId = await sendText(phone, fallback);
        await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'frequency_card', body: fallback });
      }
    } else {
      const waId = await sendText(phone, deliveryCaption);
      await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'frequency_card', body: deliveryCaption });
    }

    // 3. Post to Status CTA button
    const statusShareUrl = `https://wa.me/?text=${encodeURIComponent(shareCaption)}`;
    try {
      await sendCtaUrlButton(phone, 'Tap below to share your card with caption to your WhatsApp Status:', 'Post to Status 📱', statusShareUrl);
    } catch {
      await sendText(phone, `Share to Status: ${statusShareUrl}`);
    }

    // 4. Viral Nurture Bridge -> Free Lesson & Diagnostic
         const diagnosticUrl = 'https://finlit-zm.org/diagnostic';
    const nurtureMsg = `Did you know your vibe word (*${word}*) is just the start? Your money choices say more. 🇿🇲\n\nYour first practical lesson is open on FinLit whenever you want to test your instincts. Tap below to see where you place:\n\n_First lesson is open to everyone, no payment needed._`;
    try {
      const waId = await sendCtaUrlButton(phone, nurtureMsg, 'Open First Lesson 📚', diagnosticUrl);
      await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'auto_reply', body: nurtureMsg });
    } catch {
      const fallback = `${nurtureMsg}\n\n👉 Open Lesson: ${diagnosticUrl}`;
      const waId = await sendText(phone, fallback);
      await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'auto_reply', body: fallback });
    }

    return;

   } else if (m.type === 'text' && /^start\W*$/i.test(text)) {
    patch = { opted_out_at: null, confirmed_at: now, paused_at: null, remind_learning: true };
    await db.from('whatsapp_contacts').update({ ...patch, updated_at: now }).eq('phone', phone);

    // Check if the learner has already completed their diagnostic placement
    const { data: contact } = await db
      .from('whatsapp_contacts')
      .select('user_id')
      .eq('phone', phone)
      .maybeSingle();

    let hasPlaced = false;
    if (contact?.user_id) {
      const { data: placement } = await db
        .from('placement_results')
        .select('id')
        .eq('user_id', contact.user_id)
        .eq('server_scored', true)
        .limit(1)
        .maybeSingle();
      hasPlaced = !!placement?.id;
    }

    const startReply = hasPlaced
      ? "You're all set! ⏰ Your daily FinLit learning reminders are active.\n\nI'll check in with you each day around your usual study time to help protect your streak. Send STOP anytime to pause."
      : "You're all set! ⏰ Your daily FinLit learning reminders are active.\n\nBefore we begin, let's finish your quick 3-minute diagnostic test to unlock your tailored path and free starter lesson! 👇\n\nSend STOP anytime to pause.";

    const buttonTitle = hasPlaced ? 'Go to Lessons 📚' : 'Start Diagnostic 🎯';
    const targetUrl = hasPlaced
      ? 'https://finlit-zm.org/modules'
      : 'https://finlit-zm.org/diagnostic?resume=1';

    try {
      const waId = await sendCtaUrlButton(phone, startReply, buttonTitle, targetUrl);
      await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'auto_reply', body: startReply });
    } catch {
      const fallback = `${startReply}\n\n👉 ${buttonTitle}: ${targetUrl}`;
      const waId = await sendText(phone, fallback);
      await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'auto_reply', body: fallback });
    }
    return;

  } else if (m.type === 'text' && (isLaughReply(text) || isFriendlyReply(text))) {
    const { data: c } = await db
      .from('whatsapp_contacts')
      .select('paused_at, remind_learning')
      .eq('phone', phone)
      .maybeSingle();
    if (c?.paused_at) {
      reply = "Your reminders were paused after a day without a reply. Send START and we'll switch them back on.";
    } else if (c?.remind_learning) {
      reply = `${oneOf(isLaughReply(text) ? LAUGH_REPLIES : FRIENDLY_REPLIES)}\n\nSend MENU to see what I can do.`;
    } else {
      await handleFinQuery(db, phone, text);
      return;
    }
  } else if (m.type === 'text' && text) {
    await handleFinQuery(db, phone, text);
    return;
  } else {
    reply = "I can only read text messages on WhatsApp right now. Type your question, or send MENU to see what I can do.";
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
            const { data: before } = await db.from('whatsapp_contacts').select('last_inbound_at')
              .eq('phone', String(item.m?.from ?? '').replace(/\D/g, '')).maybeSingle();
            await handleInbound(db, item.m, item.name);
            await offerReminders(db, item.m).catch((e: unknown) => console.error('reminder offer failed', e));
            await tellPending(db, item.m, before).catch((e: unknown) => console.error('pending notice failed', e));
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
