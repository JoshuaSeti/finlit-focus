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

    // Look up learner's WhatsApp number
    const { data: contact } = await db
      .from('whatsapp_contacts')
      .select('phone')
      .eq('user_id', userId)
      .maybeSingle();

    if (!contact?.phone) {
      return new Response(JSON.stringify({ ok: false, reason: 'No linked WhatsApp number' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = Deno.env.get('WHATSAPP_ACCESS_TOKEN');
    const phoneId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID');
    const verifyUrl = `https://finlit-zm.org/verify/${credentialId}`;

    const caption = 
      `🎓 *Congratulations ${learnerName}!* You have successfully completed *${moduleSlug.toUpperCase()}* with a score of ${score ?? 100}%!\n\n` +
      `Here is your official FinLit Certificate. You or anyone else can verify this credential anytime at:\n${verifyUrl}\n\n` +
      `Honestly speaking, your certificate looks really cool. Please keep up your streak at finlit-zm.org/modules! 🇿🇲`;

    // Send Image message via Meta Cloud API
    const res = await fetch(`https://graph.facebook.com/${Deno.env.get('WHATSAPP_API_VERSION') ?? 'v21.0'}/${phoneId}/messages
`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: contact.phone,
        type: 'image',
        image: {
          link: imageUrl,
          caption: caption,
        },
      }),
    });

    const metaData = await res.json();

    await db.from('whatsapp_outbound').insert({
      phone: contact.phone,
      user_id: userId,
      kind: 'certificate',
      body: caption,
      wa_message_id: metaData?.messages?.[0]?.id ?? null,
      error: res.ok ? null : JSON.stringify(metaData),
    });

    return new Response(JSON.stringify({ ok: res.ok }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
