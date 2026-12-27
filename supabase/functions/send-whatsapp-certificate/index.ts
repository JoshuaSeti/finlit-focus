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
    const tokenHeader = authHeader.replace(/^Bearer\s+/i, '');
    const userClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: `Bearer ${tokenHeader}` } } }
    );
    const { data: { user: caller } } = await userClient.auth.getUser(tokenHeader);
    if (!caller || caller.id !== userId) {
      return new Response(JSON.stringify({ ok: false, reason: 'forbidden', message: 'Forbidden' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

       // 1. Look up learner's WhatsApp number and 24-hour inbound timestamp
    const { data: contact } = await db
      .from('whatsapp_contacts')
      .select('phone, last_inbound_at')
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

    // Check WhatsApp's 24-hour customer care window
    const lastInbound = contact.last_inbound_at ? new Date(contact.last_inbound_at).getTime() : 0;
    const windowOpen = lastInbound > 0 && (Date.now() - lastInbound) < 24 * 3600 * 1000;

    if (!windowOpen) {
      return new Response(JSON.stringify({
        ok: false,
        reason: 'window_expired',
        phone: cleanPhone,
        message: "WhatsApp's 24-hour window has expired. Message Fin on WhatsApp first to receive your certificate.",
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }


    // 2. Check if this certificate was ALREADY successfully delivered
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

       const scoreText =
      typeof score === 'number' && Number.isFinite(score)
        ? ` with a score of ${score}%`
        : '';
    const caption =
      `🎓 *Congratulations ${learnerName}!* You have successfully completed *${moduleSlug.toUpperCase()}*${scoreText}!\n\n` +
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
  if (metaErrorCode === 131047 || metaData?.error?.message?.includes('24 hours')) {
    reasonCode = 'window_expired';
    humanMessage = 'WhatsApp 24-hour window expired. Text Fin on WhatsApp first to receive your certificate.';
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
      error: isOk ? null : JSON.stringify(metaData),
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
