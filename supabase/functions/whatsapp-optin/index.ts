// Learner WhatsApp reminder settings (called from the Account page by a signed-in learner).
// Actions: status, save, disable.
// "save" stores the number and choices, then sends a confirmation message. Reminders only start after
// the person taps "Yes, confirm" in WhatsApp (double opt-in), so nobody can sign up someone else's number.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';

// Free mode (default): the learner confirms by sending START to our number, which opens WhatsApp's free 24-hour window.
// Set WHATSAPP_ALLOW_TEMPLATES=true to also send the (paid) confirmation template.
const ALLOW_TEMPLATES = Deno.env.get('WHATSAPP_ALLOW_TEMPLATES') === 'true';
const BUSINESS_NUMBER = (Deno.env.get('WHATSAPP_BUSINESS_NUMBER') ?? '').replace(/\D/g, '');

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

async function sendTemplate(to: string, name: string, params: Record<string, string>, quickReplyPayloads: string[] = []): Promise<string | undefined> {
  const id = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID');
  const token = Deno.env.get('WHATSAPP_ACCESS_TOKEN');
  if (!id || !token) throw new Error('WhatsApp sending is not set up yet.');
  const components: unknown[] = [];
  // Named variables: each value carries the variable's name, e.g. first_name.
  if (Object.keys(params).length) components.push({ type: 'body', parameters: Object.entries(params).map(([parameter_name, text]) => ({ type: 'text', parameter_name, text })) });
  quickReplyPayloads.forEach((payload, index) =>
    components.push({ type: 'button', sub_type: 'quick_reply', index: String(index), parameters: [{ type: 'payload', payload }] }));
  const res = await fetch(`https://graph.facebook.com/${Deno.env.get('WHATSAPP_API_VERSION') ?? 'v25.0'}/${id}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp', to: `+${to.replace(/\D/g, '')}`, type: 'template',
      template: { name, language: { code: Deno.env.get('WHATSAPP_TEMPLATE_LANGUAGE') ?? 'en' }, ...(components.length ? { components } : {}) },
    }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error?.message ?? `WhatsApp API ${res.status}`);
  return data?.messages?.[0]?.id;
}

// "+260 97 123 4567", "0971234567" or "260971234567"  ->  "260971234567"
function normalizePhone(input: string): string | null {
  let d = input.replace(/[^\d]/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 10 && d.startsWith('0')) d = '260' + d.slice(1); // Zambian local format
  return /^\d{9,15}$/.test(d) ? d : null;
}

const Save = z.object({
  action: z.literal('save'),
  phone: z.string().min(5).max(30),
  remind_learning: z.boolean(),
  remind_subscribe: z.boolean(),
});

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
    const userId = claimsData.claims.sub as string;

    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const raw = await req.json().catch(() => null);
    const action = raw?.action;

    const { data: access } = await db.from('lesson_access').select('user_id').eq('user_id', userId).maybeSingle();
    const paid = !!access;
    const { data: contact } = await db.from('whatsapp_contacts').select('*').eq('user_id', userId).maybeSingle();

    if (action === 'status') {
      const { data: gs } = await db.from('whatsapp_settings').select('value').eq('key', 'grace_days_per_week').maybeSingle();
      return json({
        ok: true, paid, businessNumber: BUSINESS_NUMBER || null,
        graceDays: Math.max(0, Math.min(3, Number(gs?.value ?? 1))),
        contact: contact && {
          phone: contact.phone, confirmed: !!contact.confirmed_at && !contact.opted_out_at && !contact.paused_at,
          paused: !!contact.paused_at, opted_out: !!contact.opted_out_at,
          remind_learning: contact.remind_learning, remind_subscribe: contact.remind_subscribe,
        },
      });
    }

    if (action === 'disable') {
      if (contact) {
        await db.from('whatsapp_contacts')
          .update({ remind_learning: false, remind_subscribe: false, updated_at: new Date().toISOString() })
          .eq('phone', contact.phone)
          .eq('user_id', userId);
      }
      return json({ ok: true });
    }

    if (action === 'save') {
      const p = Save.safeParse(raw);
      if (!p.success) return json({ error: 'Please enter your WhatsApp number.' });
      const phone = normalizePhone(p.data.phone);
      if (!phone) return json({ error: "That doesn't look like a phone number. Include the country code, for example +260 97 123 4567." });
      const remindSubscribe = p.data.remind_subscribe && !paid;
      if (!p.data.remind_learning && !remindSubscribe) return json({ error: 'Choose at least one reminder, or press Turn off.' });

      const { data: owner } = await db
        .from('whatsapp_contacts')
        .select('user_id, opted_out_at')
        .eq('phone', phone)
        .maybeSingle();
      if (owner && owner.user_id !== userId) {
        if (owner.user_id) {
          return json({ error: 'That number is already linked to another account.' }, 409);
        }
        if (owner.opted_out_at) {
          return json({ error: 'That number has opted out of WhatsApp reminders. Send START from WhatsApp to re-enable.' }, 409);
        }
        return json({ error: 'That number already has a WhatsApp contact record. Send START from WhatsApp to connect it.' }, 409);
      }

      const { data: prof } = await db.from('profiles').select('full_name').eq('user_id', userId).maybeSingle();
      const firstName = (prof?.full_name ?? '').trim().split(/\s+/)[0] || 'there';
      const now = new Date().toISOString();
      const sameNumber = contact?.phone === phone;
      const alreadyConfirmed = sameNumber && !!contact?.confirmed_at && !contact?.opted_out_at && !contact?.paused_at;

      const fields = {
        user_id: userId, name: firstName, remind_learning: p.data.remind_learning, remind_subscribe: remindSubscribe, updated_at: now,
        ...(alreadyConfirmed ? {} : { confirmed_at: null, opted_out_at: null }),
        ...(sameNumber ? {} : { paused_at: null }),
      };
      let saveError: { code?: string } | null = null;
      if (sameNumber) {
        const res = await db
          .from('whatsapp_contacts')
          .update(fields)
          .eq('phone', phone)
          .eq('user_id', userId);
        saveError = res.error;
      } else {
        if (contact) {
          // They changed number: remove their own previous row before inserting the new unrecorded number.
          await db.from('whatsapp_contacts').delete().eq('phone', contact.phone).eq('user_id', userId);
        }
        const res = await db.from('whatsapp_contacts').insert({ phone, ...fields });
        saveError = res.error;
      }
      if (saveError) {
        if (saveError.code === '23505') {
          return json({ error: 'That number is already registered for WhatsApp reminders.' }, 409);
        }
        return json({ error: 'Could not save your settings. Please try again.' });
      }

      if (alreadyConfirmed) return json({ ok: true, needsConfirmation: false });
      if (!ALLOW_TEMPLATES) return json({ ok: true, needsConfirmation: true, viaStart: true, businessNumber: BUSINESS_NUMBER || null });

      // Limit confirmation messages so the form can't be used to pester a number.
      const since = new Date(Date.now() - 24 * 3600_000).toISOString();
      const { count } = await db.from('whatsapp_outbound').select('id', { count: 'exact', head: true })
        .eq('user_id', userId).eq('kind', 'optin_confirm').gte('created_at', since);
      if ((count ?? 0) >= 3) return json({ error: 'We already sent you confirmation messages today. Please check your WhatsApp.' });

      try {
        const id = await sendTemplate(phone, 'finlit_confirm_optin', { first_name: firstName }, ['CONFIRM_OPTIN', 'DECLINE_OPTIN']);
        await db.from('whatsapp_outbound').insert({ phone, wa_message_id: id ?? null, kind: 'optin_confirm', template: 'finlit_confirm_optin', user_id: userId });
      } catch (e) {
        console.error('could not send confirmation', e);
        await db.from('whatsapp_outbound').insert({ phone, kind: 'optin_confirm', template: 'finlit_confirm_optin', user_id: userId, error: String((e as Error).message) });
        return json({ error: "We saved your choices but couldn't send the WhatsApp confirmation. Please try again later." });
      }
      return json({ ok: true, needsConfirmation: true });
    }

    return json({ error: 'Unknown action.' });
  } catch (e) {
    console.error('whatsapp-optin error', e);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
});
