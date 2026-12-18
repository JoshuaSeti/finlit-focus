import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return new Response('Unauthorized', { status: 401, headers: corsHeaders });

    const db = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { userId, credentialId, moduleSlug, learnerName, score, imageUrl } = await req.json();

    // 1. Look up learner's WhatsApp number
    const { data: contact } = await db
      .from('whatsapp_contacts')
      .select('phone')
      .eq('user_id', userId)
      .maybeSingle();

    if (!contact?.phone) {
      return new Response(JSON.stringify({
        ok: false,
        reason: 'no_number',
        message: 'No WhatsApp number linked to this account.',
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const cleanPhone = contact.phone.replace(/\D/g, '');

    // 2. Check if this certificate was ALREADY successfully sent
    const { data: existing } = await db
      .from('whatsapp_outbound')
      .select('id, wa_message_id, created_at')
      .eq('user_id', userId)
      .eq('kind', 'certificate')
      .is('error', null)
      .ilike('body', `%${credentialId}%`)
      .maybeSingle();

    if (existing) {
      return new Response(JSON.stringify({
        ok: true,
        alreadySent: true,
        phone: cleanPhone,
        message: `Certificate already delivered to +${cleanPhone}`,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = Deno.env.get('WHATSAPP_ACCESS_TOKEN');
    const phoneId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID');
    const apiVersion = Deno.env.get('WHATSAPP_API_VERSION') ?? 'v21.0';
    const verifyUrl = `https://finlit-zm.org/verify/${credentialId}`;

    const caption = 
      `🎓 *Congratulations ${learnerName}!* You have successfully completed *${moduleSlug.toUpperCase()}* with a score of ${score ?? 100}%!\n\n` +
      `Here is your official FinLit Certificate. You can verify this credential anytime at:\n${verifyUrl}\n\n` +
      `Keep up your learning streak at finlit-zm.org/modules! 🇿🇲`;

    // 3. Send Image message via Meta Cloud API (clean URL, no newlines)
    const res = await fetch(`https://graph.facebook.com/${apiVersion}/${phoneId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: cleanPhone,
        type: 'image',
        image: {
          link: imageUrl,
          caption: caption,
        },
      }),
    });

    const metaData = await res.json();
    const isOk = res.ok && Boolean(metaData?.messages?.[0]?.id);

    // 4. Determine failure reasons
    let reasonCode = 'unknown';
    let humanMessage = 'Message could not be delivered.';
    const metaErrorCode = metaData?.error?.code;

    if (!isOk) {
      if (metaErrorCode === 131047) {
        reasonCode = 'window_expired';
        humanMessage = 'WhatsApp 24-hour window expired. Send Fin a quick message on WhatsApp first to receive media.';
      } else if (metaErrorCode === 131026) {
        reasonCode = 'undeliverable';
        humanMessage = `The number +${cleanPhone} could not be reached on WhatsApp.`;
      } else {
        humanMessage = metaData?.error?.message ?? 'WhatsApp service temporarily unavailable.';
      }
    }

    // 5. Log to whatsapp_outbound
    await db.from('whatsapp_outbound').insert({
      phone: cleanPhone,
      user_id: userId,
      kind: 'certificate',
      body: caption,
      wa_message_id: metaData?.messages?.[0]?.id ?? null,
      status: isOk ? 'sent' : 'failed',
      error: isOk ? null : JSON.stringify(metaData),
      error_code: isOk ? null : metaErrorCode ?? 500,
    });

    return new Response(JSON.stringify({
      ok: isOk,
      phone: cleanPhone,
      reason: isOk ? undefined : reasonCode,
      message: isOk ? `Delivered to +${cleanPhone}` : humanMessage,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, reason: 'error', message: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
