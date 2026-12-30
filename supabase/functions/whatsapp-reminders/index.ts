// Hourly (Lusaka time): sends WhatsApp reminders to people who confirmed they want them.
//  - Learning reminder: at the hour they usually study, if they haven't studied today (streak wording if they have a streak).
//  - Subscribe reminder: once a day to people with an account who haven't paid, for up to MAX_SUBSCRIBE_NUDGES days.
//  - One-time question: "want a daily reminder to learn?" for people who only chose subscribe reminders.
// At most ONE message per person per day. Only the scheduled job (holding the job token) may run it.
// This runs entirely in the backend (cron + edge function): it never calls Lovable or any AI.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { compose, fingerprint, personalVars, type Variants, type ProgressRow } from '../_shared/whatsapp-personal.ts';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-job-token' };

const MAX_SUBSCRIBE_NUDGES = Number(Deno.env.get('WHATSAPP_MAX_SUBSCRIBE_NUDGES') ?? 7); // stop nagging after a week
const SUBSCRIBE_HOUR = Number(Deno.env.get('WHATSAPP_SUBSCRIBE_HOUR') ?? 17);             // Lusaka hour for subscribe reminders
const DAILY_LIMIT = Number(Deno.env.get('WHATSAPP_DAILY_LIMIT') ?? 250);                  // Meta's cap on people you may start a chat with per 24h
const RESERVE = 20;                                                                       // kept free for confirmation messages
const DORMANT_DAYS = 14;                                                                  // no study or reply for this long = pause learning reminders
const MAX_PER_RUN = 300;
// Free mode (default): reminders are interactive/plain messages sent only while WhatsApp's free 24-hour window is open,
// i.e. the person wrote to us in the last day. Set WHATSAPP_ALLOW_TEMPLATES=true to also send paid template messages to everyone else.
const ALLOW_TEMPLATES = Deno.env.get('WHATSAPP_ALLOW_TEMPLATES') === 'true';
const LINK = 'finlit-zm.org';
const DAY = 86400_000;

function lusakaNow() {
  const d = new Date(Date.now() + 2 * 3600_000); // Africa/Lusaka is UTC+2 all year
  return { date: d.toISOString().slice(0, 10), hour: d.getUTCHours() };
}

class GraphError extends Error {
  constructor(message: string, public code?: number) { super(message); }
}

const GRAPH = () => `https://graph.facebook.com/${Deno.env.get('WHATSAPP_API_VERSION') ?? 'v25.0'}`;

async function graph(payload: Record<string, unknown>): Promise<string | undefined> {
  const id = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID');
  const token = Deno.env.get('WHATSAPP_ACCESS_TOKEN');
  if (!id || !token) throw new Error('WhatsApp sending is not set up yet.');
  const res = await fetch(`${GRAPH()}/${id}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', ...payload }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new GraphError(data?.error?.message ?? `WhatsApp API ${res.status}`, data?.error?.code);
  return data?.messages?.[0]?.id;
}

// Quick-reply buttons come first in our templates, so their positions are 0, 1.
const sendTemplate = (to: string, name: string, params: Record<string, string>, quickReplyPayloads: string[] = []) => {
  const components: unknown[] = [];
  if (Object.keys(params).length) components.push({ type: 'body', parameters: Object.entries(params).map(([parameter_name, text]) => ({ type: 'text', parameter_name, text })) });
  quickReplyPayloads.forEach((payload, index) =>
    components.push({ type: 'button', sub_type: 'quick_reply', index: String(index), parameters: [{ type: 'payload', payload }] }));
  return graph({ to: `+${to.replace(/\D/g, '')}`, type: 'template', template: { name, language: { code: Deno.env.get('WHATSAPP_TEMPLATE_LANGUAGE') ?? 'en' }, ...(components.length ? { components } : {}) } });
};

const sendText = (to: string, body: string) => graph({ to, type: 'text', text: { body, preview_url: true } });

const sendInteractiveButtons = (to: string, bodyText: string, buttons: Array<{ id: string; title: string }>) =>
  graph({
    recipient_type: 'individual',
    to,
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text: bodyText.slice(0, 1024) },
      action: {
        buttons: buttons.slice(0, 3).map((b) => ({
          type: 'reply',
          reply: { id: b.id, title: b.title.slice(0, 20) },
        })),
      },
    },
  });

async function sendFreeWindowMessage(to: string, body: string, buttons: Array<{ id: string; title: string }>): Promise<string | undefined> {
  if (!buttons.length) return await sendText(to, body);
  try {
    return await sendInteractiveButtons(to, body, buttons);
  } catch (e) {
    // If Meta closed the 24h window (131047), rethrow so missedDay() runs instead of masking it.
    if ((e as GraphError).code === 131047) throw e;
    console.warn('Interactive button send failed, falling back to plain text:', e);
    return await sendText(to, body);
  }
}

/** Matches the rendered message back to its source row in whatsapp_message_variants without altering compose(). */
function matchVariantId(
  rows: Array<{ id: string; kind: string; text: string }>,
  variantKind: string | null,
  rendered: string | null
): string | null {
  if (!variantKind || !rendered) return null;
  let bestId: string | null = null;
  let bestScore = -1;
  for (const r of rows) {
    if (r.kind !== variantKind) continue;
    const chunks = r.text.split(/\{[^}]+\}/g).filter((c) => c.trim().length > 0);
    if (!chunks.length) continue;
    let cursor = 0;
    let matchedChars = 0;
    let allFound = true;
    for (const chunk of chunks) {
      const idx = rendered.indexOf(chunk, cursor);
      if (idx === -1) { allFound = false; break; }
      cursor = idx + chunk.length;
      matchedChars += chunk.length;
    }
    if (allFound && matchedChars > bestScore) {
      bestScore = matchedChars;
      bestId = r.id;
    }
  }
  return bestId;
}

const REMINDER_BUTTONS = ['KEEP_REMINDERS', 'STOP_REMINDERS'];
const FREE_LEARNING_BUTTONS = [
  { id: 'START_NOW', title: 'Start lesson' },
  { id: 'LATER', title: 'Later' },
  { id: 'STOP_REMINDERS', title: 'Stop reminders' },
];
const FREE_SUBSCRIBE_BUTTONS = [
  { id: 'UNLOCK_NOW', title: 'Unlock FinLit' },
  { id: 'LATER', title: 'Later' },
  { id: 'STOP_REMINDERS', title: 'Stop reminders' },
];
const FREE_KEEPALIVE_BUTTONS = [
  { id: 'SEE_TOMORROW', title: 'See you tomorrow 👍' },
];

// Every 5 minutes: hand chats back to Fin, and warn people about an hour before their 24-hour window closes.
async function windowJob(db: any) {
  const now = Date.now();
  const iso = (ms: number) => new Date(ms).toISOString();
  const say = async (phone: string, kind: string, body: string, buttons: Array<{ id: string; title: string }> = []) => {
    try {
      const id = await sendFreeWindowMessage(phone, body, buttons);
      await db.from('whatsapp_outbound').insert({ phone, wa_message_id: id ?? null, kind, body });
    } catch (e) {
      console.error(kind, (e as Error).message);
    }
  };

  // Check-ins people asked for, sent only while their 24-hour window is open.
  const { data: due } = await db.from('fin_checkins').select('phone').lte('due_at', iso(now));
  for (const d of due ?? []) {
    const { data: c } = await db.from('whatsapp_contacts').select('opted_out_at, human_since, last_inbound_at').eq('phone', d.phone).maybeSingle();
    if (c?.human_since) continue;
    await db.from('fin_checkins').delete().eq('phone', d.phone);
    if (c && !c.opted_out_at && now - Date.parse(c.last_inbound_at ?? '') < DAY - 5 * 60_000) {
      await say(d.phone, 'checkin', 'Checking in 👋 Did you manage the step we talked about yesterday? Tell me how it went, even if it did not work out.');
    }
  }

  const { data: chats } = await db.from('whatsapp_contacts').select('phone,human_since,last_inbound_at').not('human_since', 'is', null);
  for (const c of chats ?? []) {
    const { data: reply } = await db.from('whatsapp_outbound').select('created_at').eq('phone', c.phone).not('sent_by', 'is', null)
      .is('error', null).gte('created_at', c.human_since).order('created_at', { ascending: false }).limit(1).maybeSingle();
    // 30 quiet minutes after the team has replied; 12 hours if nobody has replied yet.
    const done = reply
      ? now - Math.max(Date.parse(reply.created_at), Date.parse(c.last_inbound_at ?? c.human_since)) > 30 * 60_000
      : now - Date.parse(c.human_since) > DAY / 2;
    if (!done) continue;
    await db.from('whatsapp_contacts').update({ human_since: null }).eq('phone', c.phone);
    await say(c.phone, 'handback', reply ? "I'm back!! (As Fin the AI💸)" : "Sorry, the team hasn't got to you yet. I'm back (as Fin the AI💸) if I can help meanwhile.");
  }

  const { data: closing } = await db.from('whatsapp_contacts').select('phone,last_inbound_at,window_warned_at')
    .is('opted_out_at', null).is('human_since', null)
    .lte('last_inbound_at', iso(now - 23 * 3600_000)).gt('last_inbound_at', iso(now - 23.8 * 3600_000));
  for (const c of closing ?? []) {
    if (c.window_warned_at && c.window_warned_at > c.last_inbound_at) continue;
    await db.from('whatsapp_contacts').update({ window_warned_at: iso(now) }).eq('phone', c.phone);
    await say(c.phone, 'window_warning', "Fin's getting hungry 🍽️ Feed me within the hour so I can keep bringing your lessons and reminders. No food, and I go quiet.",
      [{ id: 'STAY_ACTIVE', title: 'Feed Fin 🍲' }, { id: 'STOP_REMINDERS', title: 'Stop messages' }]);
  }
  await tellMatches(db, say);
  // Account notices: delivered to people inside their 24-hour window; older than 3 days are left alone.
  const { data: notices } = await db.from('user_notices').select('id,user_id,body').is('sent_at', null)
    .gte('created_at', iso(now - 3 * DAY)).order('created_at').limit(100);
  for (const n of notices ?? []) {
    const { data: c } = await db.from('whatsapp_contacts').select('phone,last_inbound_at').eq('user_id', n.user_id)
      .is('opted_out_at', null).is('human_since', null).maybeSingle();
    if (!c?.last_inbound_at || now - Date.parse(c.last_inbound_at) > 23 * 3600_000) continue;
    await db.from('user_notices').update({ sent_at: iso(now) }).eq('id', n.id);
    await say(c.phone, 'notice', n.body);
  }
  const { data: won } = await db.from('referral_codes').select('user_id').not('rewarded_at', 'is', null).is('notified_at', null).limit(50);
  for (const w of won ?? []) {
    const { data: c } = await db.from('whatsapp_contacts').select('phone,last_inbound_at').eq('user_id', w.user_id).is('opted_out_at', null).maybeSingle();
    if (!c?.last_inbound_at || Date.now() - Date.parse(c.last_inbound_at) > 23 * 3600_000) continue;
    await db.from('referral_codes').update({ notified_at: new Date().toISOString() }).eq('user_id', w.user_id);
    await say(c.phone, 'referral_reward', '🎉 5 friends joined! Your free month is now active. Enjoy: https://finlit-zm.org/modules');
  }
  return { ok: true };
}

// Tells people about new matches, in daytime only. Outside the 24-hour window an approved template is needed.
async function tellMatches(db: any, say: (phone: string, kind: string, body: string) => Promise<void>) {
  const { hour } = lusakaNow();
  if (hour < 8 || hour >= 20) return;
  const template = Deno.env.get('WHATSAPP_MATCH_TEMPLATE');
  const { data: fresh } = await db.from('twin_matches').select('user_id').is('notified_at', null).limit(500);
  const counts = new Map<string, number>();
  for (const m of fresh ?? []) counts.set(m.user_id, (counts.get(m.user_id) ?? 0) + 1);
  for (const [userId, n] of counts) {
    const { data: c } = await db.from('whatsapp_contacts').select('phone,last_inbound_at')
      .eq('user_id', userId).is('opted_out_at', null).is('human_since', null).maybeSingle();
    if (!c) continue;
    if (c.last_inbound_at && Date.now() - Date.parse(c.last_inbound_at) < 23 * 3600_000) {
      await say(c.phone, 'twin_match', `👯 You have ${n} new money ${n === 1 ? 'twin' : 'twins'}! See who and connect: https://finlit-zm.org/twin/connect`);
    } else if (template) {
      const res = await fetch(`https://graph.facebook.com/${Deno.env.get('WHATSAPP_API_VERSION') ?? 'v25.0'}/${Deno.env.get('WHATSAPP_PHONE_NUMBER_ID')}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${Deno.env.get('WHATSAPP_ACCESS_TOKEN')}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ messaging_product: 'whatsapp', to: c.phone, type: 'template', template: { name: template, language: { code: 'en' } } }),
      });
      if (!res.ok) continue;
    } else continue; // waits until they next message Fin
    await db.from('twin_matches').update({ notified_at: new Date().toISOString() }).eq('user_id', userId).is('notified_at', null);
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const token = req.headers.get('x-job-token') ?? '';
  const { data: ok } = token ? await db.rpc('check_job_token', { p_name: 'whatsapp-reminders', p_token: token }) : { data: false };
  if (!ok) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: cors });

  const job = await req.json().catch(() => ({}));
  if (job.task === 'window') return new Response(JSON.stringify(await windowJob(db)), { headers: cors });

  const { date, hour } = lusakaNow();
  // No quiet hours: each person is messaged at their own study hour (the subscribe nudge has a fixed daytime hour).

  const { data: contacts } = await db.from('whatsapp_contacts').select('*')
    .not('confirmed_at', 'is', null).is('opted_out_at', null).is('paused_at', null).is('human_since', null).not('user_id', 'is', null);
  if (!contacts?.length) return new Response(JSON.stringify({ sent: 0 }), { headers: cors });

  const ids = contacts.map((c) => c.user_id);
  const since = new Date(Date.now() - DAY).toISOString();
  const [{ data: access }, { data: streaks }, { data: recent }] = await Promise.all([
    db.from('lesson_access').select('user_id').in('user_id', ids),
    db.from('learner_streaks').select('user_id,current_streak,longest_streak,last_active_date,usual_hour').in('user_id', ids),
    db.from('whatsapp_outbound').select('phone').not('template', 'is', null).is('error', null).gte('created_at', since),
  ]);
  const [{ data: variantRows }, { data: settingRows }, { data: progressRows }, { data: moduleRows }] = await Promise.all([
    db.from('whatsapp_message_variants').select('id,kind,text').eq('enabled', true).order('created_at').order('id'),
    db.from('whatsapp_settings').select('key,value'),
    db.from('module_progress').select('user_id,module_slug,progress,sections_done,sections_total,quiz_correct,quiz_total,completed_at')
      .in('user_id', ids).order('updated_at', { ascending: false }).limit(5000),
    db.from('learning_modules').select('slug,title'),
  ]);
  const titleOf = new Map<string, string>((moduleRows ?? []).map((m: any) => [m.slug, m.title]));
  const progressOf = new Map<string, ProgressRow[]>();
  for (const r of (progressRows ?? []) as any[]) {
    if (!progressOf.has(r.user_id)) progressOf.set(r.user_id, []);
    progressOf.get(r.user_id)!.push(r);
  }
  const { data: sentRows } = await db.from('whatsapp_outbound').select('phone,body').is('error', null).not('body', 'is', null)
    .gte('created_at', new Date(Date.now() - 14 * 86400_000).toISOString()).limit(20000);
  const recentOf = new Map<string, Set<string>>();
  for (const r of (sentRows ?? []) as any[]) {
    if (!recentOf.has(r.phone)) recentOf.set(r.phone, new Set());
    recentOf.get(r.phone)!.add(fingerprint(r.body));
  }
  const variants: Variants = {};
  (variantRows ?? []).forEach((v) => (variants[v.kind] ??= []).push(v.text));
  const graceAllowed = Math.max(0, Math.min(3, Number((settingRows ?? []).find((r) => r.key === 'grace_days_per_week')?.value ?? 1)));
  const dayNumber = Math.floor((Date.now() + 2 * 3600_000) / DAY);
  const paid = new Set((access ?? []).map((a) => a.user_id));
  const streakOf = new Map((streaks ?? []).map((s) => [s.user_id, s]));
  const templateRecipients = new Set((recent ?? []).map((r) => r.phone));

  let sent = 0;
  let skippedForLimit = 0;
  let skippedClosed = 0;

  async function missedDay(c: any) {
    const recent: string[] = (c.grace_dates ?? []).filter((d: string) => Date.parse(d) > Date.now() - 7 * DAY);
    const now = new Date().toISOString();
    if (recent.length < graceAllowed && !recent.includes(date)) {
      await db.from('whatsapp_contacts').update({ grace_dates: [...recent, date], updated_at: now }).eq('phone', c.phone);
    } else {
      await db.from('whatsapp_contacts').update({ paused_at: now, updated_at: now }).eq('phone', c.phone);
    }
    skippedClosed++;
  }

  for (const c of contacts) {
    if (sent >= MAX_PER_RUN) break;
    const s = streakOf.get(c.user_id);
    const studiedToday = s?.last_active_date === date;
    const studyHour = c.send_hour ?? s?.usual_hour ?? 18; // a chosen time beats the learned one
    const first = c.name || 'there';
    const pv = personalVars(progressOf.get(c.user_id) ?? [], titleOf, s as any, studyHour, date);

    const ts = (v: string | null | undefined) => (v ? Date.parse(v) : 0);
    const lastActivity = Math.max(ts(c.confirmed_at), ts(c.last_inbound_at), ts(s?.last_active_date));
    const dormant = Date.now() - lastActivity > DORMANT_DAYS * DAY;

    let plan: {
      kind: string;
      variantKind: string | null;
      template: string;
      params: Record<string, string>;
      buttons: string[];
      freeButtons: Array<{ id: string; title: string }>;
      text: string | null;
      patch: Record<string, unknown>;
    } | null = null;

    if (
      c.remind_learning &&
      !dormant &&
      hour === studyHour &&
      !studiedToday &&
      c.last_learning_sent_date !== date &&
      c.last_subscribe_sent_date !== date
    ) {
      const streak = s?.current_streak ?? 0;
      const awayDays = Number(pv.days_away || 0);
      const learningKind = awayDays >= 7 && variants.lapsed?.length ? 'lapsed' : awayDays >= 3 && variants.comeback?.length ? 'comeback' : 'learning';
      const vKind = streak > 0 ? 'streak' : learningKind;
      plan = streak > 0
        ? {
            kind: 'streak_reminder',
            variantKind: vKind,
            template: 'finlit_streak_reminder',
            params: { first_name: first, streak_days: String(streak) },
            buttons: REMINDER_BUTTONS,
            freeButtons: FREE_LEARNING_BUTTONS,
            text: compose(variants, vKind, c.phone, dayNumber, { ...pv, first_name: first, streak_days: String(streak) }, LINK, recentOf.get(c.phone)),
            patch: { last_learning_sent_date: date },
          }
        : {
            kind: 'learning_reminder',
            variantKind: vKind,
            template: 'finlit_learning_reminder',
            params: { first_name: first },
            buttons: REMINDER_BUTTONS,
            freeButtons: FREE_LEARNING_BUTTONS,
            text: compose(variants, vKind, c.phone, dayNumber, { ...pv, first_name: first }, LINK, recentOf.get(c.phone)),
            patch: { last_learning_sent_date: date },
          };
    } else if (
      c.remind_learning &&
      !dormant &&
      hour === studyHour &&
      studiedToday &&
      c.last_learning_sent_date !== date &&
      c.last_subscribe_sent_date !== date
    ) {
      const streak = s?.current_streak ?? 0;
      plan = {
        kind: 'keepalive',
        variantKind: 'keepalive',
        template: '',
        params: {},
        buttons: [],
        freeButtons: FREE_KEEPALIVE_BUTTONS,
        text: compose(variants, 'keepalive', c.phone, dayNumber, { ...pv, first_name: first, streak_days: streak >= 2 ? String(streak) : '' }, LINK, recentOf.get(c.phone)),
        patch: { last_learning_sent_date: date },
      };
    } else if (hour === SUBSCRIBE_HOUR && c.last_subscribe_sent_date !== date && c.last_learning_sent_date !== date) {
      const isPaid = paid.has(c.user_id);
      if (c.remind_subscribe && !isPaid && (c.subscribe_nudges_sent ?? 0) < MAX_SUBSCRIBE_NUDGES) {
        plan = {
          kind: 'subscribe_reminder',
          variantKind: 'subscribe',
          template: 'finlit_subscribe_reminder',
          params: { first_name: first },
          buttons: REMINDER_BUTTONS,
          freeButtons: FREE_SUBSCRIBE_BUTTONS,
          text: compose(variants, 'subscribe', c.phone, dayNumber, { ...pv, first_name: first }, LINK, recentOf.get(c.phone)),
          patch: { last_subscribe_sent_date: date, subscribe_nudges_sent: (c.subscribe_nudges_sent ?? 0) + 1 },
        };
      } else if (ALLOW_TEMPLATES && !c.remind_learning && !c.asked_learning_at && c.confirmed_at && c.confirmed_at.slice(0, 10) < date) {
        plan = {
          kind: 'ask_learning',
          variantKind: null,
          template: 'finlit_ask_daily_reminder',
          params: { first_name: first },
          buttons: ['REMIND_DAILY', 'NOT_NOW'],
          freeButtons: [],
          text: null,
          patch: { asked_learning_at: new Date().toISOString(), last_subscribe_sent_date: date },
        };
      }
    }
    if (!plan) continue;

    // Late or very early slots come with an easy way to move them.
    if (plan.text && (studyHour < 7 || studyHour > 21)) {
      plan.text += `\n\n🌙 I send this at your usual study time. A daytime slot may suit you better: reply TIME 18 for 6pm.`;
    }

    const windowOpen = !!c.last_inbound_at && Date.now() - Date.parse(c.last_inbound_at) < 24 * 3600_000 - 120_000;
    const useText = windowOpen && !!plan.text;
    if (!useText && plan.kind === 'keepalive') continue;
    if (!useText && !ALLOW_TEMPLATES) {
      await missedDay(c);
      continue;
    }

    if (!useText && !templateRecipients.has(c.phone) && templateRecipients.size >= DAILY_LIMIT - RESERVE) {
      skippedForLimit++;
      continue;
    }

    const matchedVariantId = useText ? matchVariantId((variantRows ?? []) as any[], plan.variantKind, plan.text) : null;

    try {
      const msgId = useText
        ? await sendFreeWindowMessage(c.phone, plan.text!, plan.freeButtons)
        : await sendTemplate(c.phone, plan.template, plan.params, plan.buttons);
      await db.from('whatsapp_outbound').insert({
        phone: c.phone,
        wa_message_id: msgId ?? null,
        kind: plan.kind,
        user_id: c.user_id,
        variant_id: matchedVariantId,
        template: useText ? null : plan.template,
        body: useText ? plan.text : null,
      });
      await db.from('whatsapp_contacts').update({ ...plan.patch, updated_at: new Date().toISOString() }).eq('phone', c.phone);
      if (!useText) templateRecipients.add(c.phone);
      sent++;
    } catch (e) {
      if ((e as GraphError).code === 131047 && !ALLOW_TEMPLATES) { await missedDay(c); continue; }
      console.error('reminder failed', {
        kind: plan.kind,
        code: (e as GraphError).code ?? null,
        name: e instanceof Error ? e.name : 'Error',
      });
      await db.from('whatsapp_outbound').insert({
        phone: c.phone,
        kind: plan.kind,
        variant_id: matchedVariantId,
        template: useText ? null : plan.template,
        user_id: c.user_id,
        error: String((e as Error).message),
      });
    }
  }
  if (skippedForLimit) console.error(`daily WhatsApp limit reached: ${skippedForLimit} reminders skipped this hour`);
  return new Response(JSON.stringify({ sent, skippedForLimit, skippedClosed }), { headers: { ...cors, 'Content-Type': 'application/json' } });
});
