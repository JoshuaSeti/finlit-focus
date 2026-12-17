// Receives WhatsApp events from Meta (WhatsApp Cloud API webhooks).
//  - GET  : Meta's one-time check when you click "Verify and save" in the Meta dashboard.
//  - POST : incoming messages and delivery updates, signed by Meta with your App Secret.
// Everything is saved in whatsapp_events. Replies like STOP, START and the confirmation buttons update whatsapp_contacts.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { findStore } from '../_shared/fin-store.ts';

const enc = new TextEncoder();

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

// Sends a free-form text. This works because the person has just written to us (24-hour window).
async function sendText(to: string, body: string): Promise<string | undefined> {
  const id = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID');
  const token = Deno.env.get('WHATSAPP_ACCESS_TOKEN');
  if (!id || !token) return undefined;
  const res = await fetch(`https://graph.facebook.com/${Deno.env.get('WHATSAPP_API_VERSION') ?? 'v25.0'}/${id}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body, preview_url: false } }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error?.message ?? `WhatsApp API ${res.status}`);
  return data?.messages?.[0]?.id;
}

// Sends WhatsApp Quick Reply Buttons (up to 3 buttons)
async function sendInteractiveButtons(
  to: string,
  bodyText: string,
  buttons: Array<{ id: string; title: string }>
): Promise<string | undefined> {
  const id = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID');
  const token = Deno.env.get('WHATSAPP_ACCESS_TOKEN');
  if (!id || !token) return undefined;

  const payload = {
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
  };

  const res = await fetch(
    `https://graph.facebook.com/${Deno.env.get('WHATSAPP_API_VERSION') ?? 'v21.0'}/${id}/messages`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  );

  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error?.message ?? `WhatsApp API ${res.status}`);
  return data?.messages?.[0]?.id;
}

// Sends a native WhatsApp Call-to-Action button that directly opens a URL on tap
async function sendCtaUrlButton(
  to: string,
  bodyText: string,
  buttonTitle: string,
  url: string,
  footerText?: string
): Promise<string | undefined> {
  const id = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID');
  const token = Deno.env.get('WHATSAPP_ACCESS_TOKEN');
  if (!id || !token) return undefined;

  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'interactive',
    interactive: {
      type: 'cta_url',
      body: { text: bodyText },
      ...(footerText ? { footer: { text: footerText } } : {}),
      action: {
        name: 'cta_url',
        parameters: {
          display_text: buttonTitle.slice(0, 20),
          url,
        },
      },
    },
  };

  const apiVersion = Deno.env.get('WHATSAPP_API_VERSION') ?? 'v21.0';
  const res = await fetch(`https://graph.facebook.com/${apiVersion}/${id}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error?.message ?? `WhatsApp API ${res.status}`);
  return data?.messages?.[0]?.id;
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

// Active Gemini API Free-Tier text models (ordered best/fastest -> open-weight -> dynamic aliases)
const CURATED_FREE_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3-flash-preview',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash-lite',
  'gemma-4-31b-it',
  'gemma-4-26b-a4b-it',
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
];

// In-memory cooldown map across warm Edge Function invocations: model -> timestamp (ms) until skip ends
const modelCooldownUntil = new Map<string, number>();
let discoveredCache: { fetchedAt: number; models: string[] } | null = null;

const NON_TEXT_OR_PAID_PATTERN =
  /(pro|carbon|neon|argon|omni|image|banana|tts|live|transcribe|embedding|veo|lyria|robotics|computer-use|aqa|bison|gecko)/i;

async function discoverExtraFreeModels(apiKey: string): Promise<string[]> {
  if (discoveredCache && Date.now() - discoveredCache.fetchedAt < 60 * 60 * 1000) {
    return discoveredCache.models;
  }
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}&pageSize=100`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return [];
    const data = await res.json();
    const models = (data?.models ?? [])
      .filter((m: any) =>
        Array.isArray(m?.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes('generateContent')
      )
      .map((m: any) => String(m.name ?? '').replace(/^models\//, ''))
      .filter((id: string) =>
        (id.startsWith('gemini-') || id.startsWith('gemma-')) &&
        !NON_TEXT_OR_PAID_PATTERN.test(id) &&
        !CURATED_FREE_MODELS.includes(id)
      );

    discoveredCache = { fetchedAt: Date.now(), models };
    return models;
  } catch {
    return [];
  }
}

async function callGeminiModel(
  model: string,
  prompt: string,
  apiKey: string,
  timeoutMs: number,
  enableSearch = true
): Promise<{ text: string | null; fatal?: boolean }> {
  const payload: Record<string, unknown> = {
    contents: [{ parts: [{ text: prompt }] }],
  };

  // Live Google Search Grounding for real-time exchange rates, fuel, & BoZ rates
  if (enableSearch) {
    payload.tools = [{ googleSearch: {} }];
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs),
    }
  );

  const resData = await response.json().catch(() => null);

  // If a model doesn't support search tools, retry once cleanly without tools
  if (!response.ok && enableSearch && response.status === 400) {
    return callGeminiModel(model, prompt, apiKey, timeoutMs, false);
  }

  if (response.ok) {
    const parts = resData?.candidates?.[0]?.content?.parts ?? [];
    const text = parts
      .filter((p: any) => typeof p?.text === 'string' && !p?.thought)
      .map((p: any) => p.text)
      .join('')
      .trim();

    if (text) return { text };
    console.warn(`Model ${model} returned empty/blocked response:`, resData?.candidates?.[0]?.finishReason);
    return { text: null };
  }

  const errMsg = String(resData?.error?.message ?? '');
  const isInvalidKey =
    (response.status === 400 || response.status === 403) &&
    /api key/i.test(errMsg);

  if (isInvalidKey) {
    console.error('Gemini API key error:', errMsg);
    return { text: null, fatal: true };
  }

  // Apply cooldowns so subsequent requests skip throttled models
  if (response.status === 429) {
    modelCooldownUntil.set(model, Date.now() + 60_000);
  } else if (response.status === 404 || response.status === 403) {
    modelCooldownUntil.set(model, Date.now() + 15 * 60_000);
  } else if (response.status >= 500) {
    modelCooldownUntil.set(model, Date.now() + 30_000);
  }

  console.warn(`Model ${model} failed (${response.status}):`, JSON.stringify(errMsg || resData));
  return { text: null };
}

async function generateFinAnswerWithFallback(prompt: string, apiKey: string): Promise<string | null> {
  const now = Date.now();
  const deadline = now + 25_000; // Overall 25s budget across all attempts to protect webhook stability

  // Try non-cooled-down curated models first, then any cooled-down ones as a last-resort pass
  const readyModels = CURATED_FREE_MODELS.filter((m) => (modelCooldownUntil.get(m) ?? 0) <= now);
  const coolingModels = CURATED_FREE_MODELS.filter((m) => (modelCooldownUntil.get(m) ?? 0) > now);

  for (const model of [...readyModels, ...coolingModels]) {
    const remaining = deadline - Date.now();
    if (remaining <= 500) break;

    try {
      const { text, fatal } = await callGeminiModel(model, prompt, apiKey, Math.min(7000, remaining));
      if (text) return text;
      if (fatal) return null;
    } catch (err) {
      console.warn(`Model ${model} request threw:`, err);
    }
  }

  // Emergency discovery pass: fetch any newly released free Gemini/Gemma models from Google
  if (Date.now() < deadline - 2000) {
    const extraModels = await discoverExtraFreeModels(apiKey);
    for (const model of extraModels) {
      const remaining = deadline - Date.now();
      if (remaining <= 500) break;

      try {
        const { text, fatal } = await callGeminiModel(model, prompt, apiKey, Math.min(7000, remaining));
        if (text) return text;
        if (fatal) return null;
      } catch (err) {
        console.warn(`Discovered model ${model} request threw:`, err);
      }
    }
  }

  return null;
}

async function handleFinQuery(db: any, phone: string, question: string, name: string | null) {
  // 1. Check if learner has active paid access
  let isPaid = false;
  let used = 0;
  const paidDailyLimit = Number(Deno.env.get('FIN_PAID_DAILY_LIMIT')) || 15;
  let paidQuestionsToday = 0;
  let contact: any = null; // <-- declared in function scope

  try {
    const { data } = await db
      .from('whatsapp_contacts')
      .select('fin_prompts_used, user_id')
      .eq('phone', phone)
      .maybeSingle();

    contact = data;
    used = contact?.fin_prompts_used ?? 0;


    if (contact?.user_id) {
      const { data: access } = await db
        .from('lesson_access')
        .select('id')
        .eq('user_id', contact.user_id)
        .gt('expires_at', new Date().toISOString())
        .maybeSingle();
      isPaid = Boolean(access);
    }

    // For paid learners, count questions answered today (resets at 00:00 Lusaka time / UTC+2)
    if (isPaid) {
      const lusakaMidnight = new Date(Date.now() + 2 * 3600 * 1000).toISOString().slice(0, 10);
      const startOfDayUtc = new Date(`${lusakaMidnight}T00:00:00+02:00`).toISOString();

      const { count } = await db
        .from('whatsapp_outbound')
        .select('id', { count: 'exact', head: true })
        .eq('phone', phone)
        .eq('kind', 'fin_reply')
        .gte('created_at', startOfDayUtc);

      paidQuestionsToday = count ?? 0;
    }
  } catch (err) {
    console.error('Error fetching contact access status:', err);
  }
  // 1b. If number is not linked to an active FinLit learner account,
  // guide them to the diagnostic without burning any free tries.
  if (!contact?.user_id) {
    const unlinkedMessage =
      `Heyyy! 👋 I'm Fin, your FinLit study buddy on WhatsApp.\n\n` +
      `I don't see an account linked to this number on record yet, so I can't assist you here just yet.\n\n` +
      `Tap below to create your account, take our quick placement test, and link your number:`;

    try {
      const waId = await sendCtaUrlButton(
        phone,
        unlinkedMessage,
        'Get Started 📝',
        'https://finlit-zm.org/diagnostic'
      );
      await db.from('whatsapp_outbound').insert({
        phone,
        wa_message_id: waId ?? null,
        kind: 'auto_reply',
        body: unlinkedMessage,
      });
    } catch {
      const fallback = `${unlinkedMessage}\n\n👉 https://finlit-zm.org/diagnostic`;
      const waId = await sendText(phone, fallback);
      await db.from('whatsapp_outbound').insert({
        phone,
        wa_message_id: waId ?? null,
        kind: 'auto_reply',
        body: fallback,
      });
    }
    return;
  }

  // 2a. Enforce 2-question lifetime limit for unpaid learners
  if (!isPaid && used >= 2) {
    const limitMessage =
      `Hi ${name ? name : 'there'}! You've used your 2 free questions with Fin.\n\n` +
      `To ask Fin unlimited financial questions and unlock all lesson modules and certificates, unlock full access on FinLit for K20/month.\n\n` +
      `Visit: https://finlit-zm.org/pricing`;

    try {
      const waId = await sendInteractiveButtons(phone, limitMessage, [
        { id: 'BTN_UPGRADE', title: 'Unlock Access 🚀' },
        { id: 'BTN_LESSONS', title: 'My Lessons 📚' },
      ]);
      await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'fin_limit', body: limitMessage });
    } catch {
      const waId = await sendText(phone, limitMessage);
      await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'fin_limit', body: limitMessage });
    }
    return;
  }

  // 2b. Enforce daily fair-use limit for paid learners (default 15/day)
  if (isPaid && paidQuestionsToday >= paidDailyLimit) {
    const paidLimitMessage =
      `Hi ${name ? name : 'there'}! You've used your ${paidDailyLimit} Fin questions for today.\n\n` +
      `Your questions reset at midnight Lusaka time so all learners enjoy fast answers. In the meantime, you can keep learning on FinLit anytime!`;

    try {
      const waId = await sendInteractiveButtons(phone, paidLimitMessage, [
        { id: 'BTN_LESSONS', title: 'My Lessons 📚' },
      ]);
      await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'fin_limit', body: paidLimitMessage });
    } catch {
      const waId = await sendText(phone, paidLimitMessage);
      await db.from('whatsapp_outbound').insert({ phone, wa_message_id: waId ?? null, kind: 'fin_limit', body: paidLimitMessage });
    }
    return;
  }
  // 2c. Send an immediate holding acknowledgment to reassure the learner
  const HOLDING_MESSAGES = [
    "Got your question! Looking into this for you right now—give me just a moment and I’ll send you the details. No need to text again! ⏳",
    "On it! Pulling up the right FinLit guide for you now. Hold tight for just a few seconds, I'll reply right here! 📚",
    "Good question! Let me check on this for you. I'm on it—no need to message again, I'll be right back! ✍️",
    "I'm working on your answer right now. Sit tight for just a moment and I'll send it through shortly! ⏱️",
    "Checking on this for you as we speak! It will take just a few moments—hang tight, I'll reply directly here. 🔍",
  ];

  try {
    // Avoid spamming duplicate holding notes if the learner texts twice within 15 seconds
    const fifteenSecsAgo = new Date(Date.now() - 15 * 1000).toISOString();
    const { data: recentAck } = await db
      .from('whatsapp_outbound')
      .select('id')
      .eq('phone', phone)
      .eq('kind', 'holding_ack')
      .gte('created_at', fifteenSecsAgo)
      .maybeSingle();

    if (!recentAck) {
      const holdingNote = HOLDING_MESSAGES[Math.floor(Math.random() * HOLDING_MESSAGES.length)];
      const ackId = await sendText(phone, holdingNote);
      await db.from('whatsapp_outbound').insert({
        phone,
        wa_message_id: ackId ?? null,
        kind: 'holding_ack',
        body: holdingNote,
      });
    }
  } catch (ackErr) {
    console.warn('Could not send holding acknowledgment, proceeding to Fin answer:', ackErr);
  }

  // 3. Query Google Gemini: Lesson Store first, then Live Search Grounding
  const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
  let finAnswer = "I'm having trouble connecting to Fin right now. Please try again in a moment!";
  let gotValidAnswer = false;

  if (geminiApiKey) {
    const prompt =
      `You are Fin, a friendly, encouraging financial literacy study buddy for Zambians on FinLit (finlit-zm.org).\n` +
      `Speak in clear, natural Zambian English. Greet normally (e.g. "Hi ${name ?? 'there'}" or "Hello"). Do not force vernacular greetings.\n` +
      `You have access to FinLit lesson modules, Zambian reference guides, and live market rates (USD/ZMW, ZAR/ZMW, fuel prices, BoZ rates, ZRA PAYE).\n` +
      `Always state Kwacha amounts clearly and explain everyday local context (mobile money, chilimba, side hustles, Ba Ponono).\n` +
      `Keep answers concise for WhatsApp (under 120 words), direct, and easy to read on a mobile screen.\n` +
      `Remind the learner that this is educational information, not formal financial advice.\n\n` +
      `Learner asked: "${question}"`;

    // Try Gemini Interactions API with File Search Store (same store as web)
    try {
      const storeName = Deno.env.get('FILE_SEARCH_STORE_NAME') ?? await findStore(geminiApiKey);
      if (storeName) {
        const storeRes = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': geminiApiKey,
            'Api-Revision': '2026-05-20',
          },
          body: JSON.stringify({
            model: 'gemini-3.5-flash',
            input: prompt,
            tools: [{ type: 'file_search', file_search_store_names: [storeName] }],
          }),
          signal: AbortSignal.timeout(9000),
        });

        if (storeRes.ok) {
          const storeData = await storeRes.json();
          let storeText = '';
          for (const step of storeData?.steps ?? []) {
            if (step?.type !== 'model_output') continue;
            for (const block of step.content ?? []) {
              if (block?.type === 'text') storeText += block.text ?? '';
            }
          }
          if (storeText.trim()) {
            finAnswer = storeText.trim();
            gotValidAnswer = true;
          }
        }
      }
    } catch (storeErr) {
      console.warn('File store query skipped or timed out, using search-grounded model:', storeErr);
    }

    // Fall back to live Google Search grounding if store had no direct match or timed out
    if (!gotValidAnswer) {
      const generated = await generateFinAnswerWithFallback(prompt, geminiApiKey);
      if (generated) {
        finAnswer = generated;
        gotValidAnswer = true;
      }
    }
  }


  // 4. Track prompt count for unpaid learners ONLY on successful replies
  if (!isPaid && gotValidAnswer) {
    const nextCount = used + 1;
    try {
      await db.from('whatsapp_contacts').update({ fin_prompts_used: nextCount }).eq('phone', phone);
    } catch (e) {
      console.error('Failed to update fin_prompts_used:', e);
    }

    if (nextCount === 1) {
      finAnswer += `\n\n💡 (1 of 2 free questions used. Unlock full access on finlit-zm.org for unlimited 24/7 help.)`;
    } else if (nextCount === 2) {
      finAnswer += `\n\n💡 (You have used both free questions with Fin. Unlock full access on finlit-zm.org to keep asking questions!)`;
    }
  }

  // 5. Send message (tries interactive buttons first, falls back to plain text)
  let waMessageId: string | undefined;
  try {
    waMessageId = await sendInteractiveButtons(phone, finAnswer, [
      { id: 'BTN_ASK_MORE', title: 'Ask Another 💬' },
      { id: 'BTN_LESSONS', title: 'Go to Lessons 📚' },
    ]);
  } catch (btnError) {
    console.warn('Interactive button send failed, falling back to plain text:', btnError);
    waMessageId = await sendText(phone, finAnswer);
  }

  // 6. Record outbound message (log failed replies as 'fin_error' so they don't count toward paid daily limit)
  try {
    await db.from('whatsapp_outbound').insert({
      phone,
      wa_message_id: waMessageId ?? null,
      kind: gotValidAnswer ? 'fin_reply' : 'fin_error',
      body: finAnswer,
    });
  } catch (logError) {
    console.error('Failed to log outbound Fin reply:', logError);
  }
}

// What a new message from someone means for their reminder settings.
async function handleInbound(db: any, m: any, name: string | null) {
  const phone = String(m.from ?? '').replace(/\D/g, '');
  if (!phone) return;
  const text = (m.type === 'text' ? m.text?.body : m.type === 'button' ? m.button?.text : m.interactive?.button_reply?.title ?? '').trim();
  const payload: string | null = m.type === 'button' ? m.button?.payload ?? null : m.interactive?.button_reply?.id ?? null;
  const now = new Date().toISOString();

  await db.from('whatsapp_contacts').upsert({ phone, name, last_inbound_at: now, updated_at: now }, { onConflict: 'phone', ignoreDuplicates: false });

  let patch: Record<string, unknown> | null = null;
  let reply: string | null = null;

  // 1. Handle interactive button replies
  if (payload === 'BTN_UPGRADE') {
    reply = "You can unlock full access directly here: https://finlit-zm.org/pricing\n\nOnce unlocked, Fin gives you unlimited guidance anytime!";
  } else if (payload === 'BTN_LESSONS') {
    reply = "Here is your learning path: https://finlit-zm.org/modules\n\nKeep your streak going!";
  } else if (payload === 'BTN_ASK_MORE') {
    reply = "What would you like to ask about? Send your question right here!";
  } else if (payload === 'CONFIRM_OPTIN') {
    patch = { confirmed_at: now, opted_out_at: null };
    reply = "Thanks, you're confirmed. Your FinLit reminders will come here. Send STOP any time to end them.";
  } else if (payload === 'STOP_REMINDERS') {
    patch = { opted_out_at: now, remind_learning: false, remind_subscribe: false };
    reply = "Done, reminders stopped. Send START whenever you want them back.";
  } else if (payload === 'KEEP_REMINDERS') {
    reply = 'See you tomorrow.';
  } else if (payload === 'DECLINE_OPTIN') {
    patch = { opted_out_at: now, remind_learning: false, remind_subscribe: false };
    reply = "No problem, we won't send you reminders.";
  } else if (payload === 'REMIND_DAILY') {
    patch = { remind_learning: true, confirmed_at: now, opted_out_at: null, asked_learning_at: now };
    reply = "Done. We'll message you each day around the time you usually learn. Send STOP any time to end it.";
  } else if (payload === 'NOT_NOW') {
    patch = { remind_learning: false, asked_learning_at: now };
    reply = 'No problem. You can switch daily reminders on any time in your FinLit account.';
  } else if (m.type === 'text' && /^(stop|unsubscribe|cancel|end|quit)\W*$/i.test(text)) {
    patch = { opted_out_at: now, remind_learning: false, remind_subscribe: false };
    reply = "Done, no more FinLit reminders from us. If you want them back, just send START.";
  } else if (m.type === 'text' && /^start\b/i.test(text)) {
    const match = text.match(/^start\s+([a-f0-9]{6,12})/i);
    let linkedUserId: string | null = null;
    if (match?.[1]) {
      const code = match[1].toLowerCase();
      const { data: prof } = await db.from('profiles').select('user_id').ilike('user_id', `${code}%`).maybeSingle();
      if (prof?.user_id) linkedUserId = prof.user_id;
    }

    patch = {
      opted_out_at: null,
      confirmed_at: now,
      paused_at: null,
      remind_learning: true,
      ...(linkedUserId ? { user_id: linkedUserId } : {}),
    };

    reply = "You're in. We'll message you around the time you usually study, so your streak stays safe.\n\nYour lessons: finlit-zm.org\n\nSend STOP any time to pause.";
  } else if (m.type === 'text' && isFriendlyReply(text)) {
    const { data: c } = await db.from('whatsapp_contacts').select('paused_at').eq('phone', phone).maybeSingle();
    reply = c?.paused_at
      ? "Your reminders were paused after a day without a reply. Send START and we'll switch them back on."
      : FRIENDLY_REPLIES[Math.floor(Math.random() * FRIENDLY_REPLIES.length)];
  } else if (m.type === 'text' && /starting my FinLit diagnostic/i.test(text)) {
    // 1. Handshake from the placement diagnostic -> returns learner to finish test
    patch = { confirmed_at: now, opted_out_at: null, remind_learning: true };

    const welcome =
      `Mwaiseni! 👋 I'm Fin, your FinLit study buddy on WhatsApp.\n\n` +
      `Your number is linked! Whenever you complete a module, I'll send your certificate right here. You can also ask me any money question anytime.\n\n` +
      `Tap the button below to continue your placement test and unlock your roadmap!`;

    try {
      const waId = await sendCtaUrlButton(
        phone,
        welcome,
        'Continue Test 📝',
        'https://finlit-zm.org/diagnostic'
      );
      await db.from('whatsapp_outbound').insert({
        phone,
        wa_message_id: waId ?? null,
        kind: 'auto_reply',
        body: welcome,
      });
    } catch (btnErr) {
      const fallbackText = `${welcome}\n\n👉 Continue here: https://finlit-zm.org/diagnostic`;
      const waId = await sendText(phone, fallbackText);
      await db.from('whatsapp_outbound').insert({
        phone,
        wa_message_id: waId ?? null,
        kind: 'auto_reply',
        body: fallbackText,
      });
    }

    if (patch) await db.from('whatsapp_contacts').update({ ...patch, updated_at: now }).eq('phone', phone);
    return;
  } else if (m.type === 'text' && /updated my WhatsApp number on my FinLit account/i.test(text)) {
    // 2. Handshake from Account settings -> confirms new phone & sends to lessons
    patch = { confirmed_at: now, opted_out_at: null, remind_learning: true };

    const welcome =
      `Mwaiseni! 👋 I'm Fin, your FinLit study buddy on WhatsApp.\n\n` +
      `Your new number is now verified and active! Whenever you complete a lesson module, I'll send your official certificate right here.\n\n` +
      `Feel free to ask me any money or business question whenever you want to learn!`;

    try {
      const waId = await sendCtaUrlButton(
        phone,
        welcome,
        'Go to FinLit 📚',
        'https://finlit-zm.org/modules'
      );
      await db.from('whatsapp_outbound').insert({
        phone,
        wa_message_id: waId ?? null,
        kind: 'auto_reply',
        body: welcome,
      });
    } catch (btnErr) {
      const fallbackText = `${welcome}\n\n👉 Continue: https://finlit-zm.org/modules`;
      const waId = await sendText(phone, fallbackText);
      await db.from('whatsapp_outbound').insert({
        phone,
        wa_message_id: waId ?? null,
        kind: 'auto_reply',
        body: fallbackText,
      });
    }

    if (patch) await db.from('whatsapp_contacts').update({ ...patch, updated_at: now }).eq('phone', phone);
    return;

  }

  if (patch) await db.from('whatsapp_contacts').update({ ...patch, updated_at: now }).eq('phone', phone);
  if (reply) {
    try {
      const id = await sendText(phone, reply);
      await db.from('whatsapp_outbound').insert({ phone, wa_message_id: id ?? null, kind: 'auto_reply', body: reply });
    } catch (e) {
      console.error('could not send auto reply', e);
    }
  }
}

// A 👍, an emoji, or a short "yes / done / ready / in" is how learners answer the reminders. Reply like a person, and vary it.
const FRIENDLY_REPLIES = [
  "Good, I'll message you tomorrow too. Your lessons are here whenever you want them: finlit-zm.org",
  "That's what I like to see. Same time tomorrow. finlit-zm.org",
  "Noted. I'll keep the reminders coming.",
  "Perfect. See you tomorrow.",
  "Love it. Go enjoy your day, the lessons will wait: finlit-zm.org",
  "Deal. Same time tomorrow.",
  "Great. Lesson whenever you're ready: finlit-zm.org",
  "Thank you. Talk tomorrow.",
];
const isFriendlyReply = (t: string) =>
  /^(yes|yep|yeah|yh|ya|cool|ok|okay|sure|y|done|ready|in|thanks|thank you)\W*$/i.test(t.trim()) ||
  /^[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D\s]+$/u.test(t.trim());

Deno.serve(async (req) => {
  if (req.method === 'GET') {
    const q = new URL(req.url).searchParams;
    const expected = Deno.env.get('WHATSAPP_VERIFY_TOKEN');
    if (q.get('hub.mode') === 'subscribe' && expected && same(q.get('hub.verify_token') ?? '', expected)) {
      return new Response(q.get('hub.challenge') ?? '', { status: 200, headers: { 'Content-Type': 'text/plain' } });
    }
    console.error('webhook verification failed: wrong or missing verify token');
    return new Response('Forbidden', { status: 403 });
  }
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const raw = await req.text();
  if (!(await validSignature(raw, req.headers.get('x-hub-signature-256')))) {
    console.error('rejected a request: bad or missing signature (check WHATSAPP_APP_SECRET)');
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
      // Meta resends events it thinks failed: only rows that are new come back, so each message is handled once.
      const { data: fresh, error } = await db.from('whatsapp_events')
        .upsert(rows, { onConflict: 'kind,wa_message_id,status', ignoreDuplicates: true })
        .select('kind, wa_message_id');
      if (error) {
        console.error('could not save whatsapp events', error);
        return new Response('error', { status: 500 });
      }
      for (const r of fresh ?? []) {
        const item = r.kind === 'message' ? inbound.get(r.wa_message_id) : undefined;
        if (item) {
          try { await handleInbound(db, item.m, item.name); } catch (e) { console.error('handleInbound failed', e); }
        }
      }
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (e) {
    console.error('whatsapp-webhook error', e);
    return new Response('error', { status: 500 });
  }
});
