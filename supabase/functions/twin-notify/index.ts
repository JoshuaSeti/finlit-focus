// Tells someone on WhatsApp that they have a connection request (or that theirs was accepted).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders, json } from '../_shared/admin-auth.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: { user } } = await db.auth.getUser((req.headers.get('Authorization') ?? '').replace('Bearer ', ''));
  if (!user) return json({ error: 'Please sign in.' }, 401);
  const { to } = await req.json().catch(() => ({}));

  const { data: request } = await db.from('twin_connects').select('notified_at').eq('from_user', user.id).eq('to_link', to).maybeSingle();
  if (!request || request.notified_at) return json({ sent: false });
  const [{ data: me }, { data: them }] = await Promise.all([
    db.from('twin_profiles').select('name,link_id').eq('user_id', user.id).maybeSingle(),
    db.from('twin_profiles').select('user_id').eq('link_id', to).maybeSingle(),
  ]);
  if (!me || !them) return json({ sent: false });
  const { data: back } = await db.from('twin_connects').select('from_user').eq('from_user', them.user_id).eq('to_link', me.link_id).maybeSingle();
  const { data: c } = await db.from('whatsapp_contacts').select('phone,last_inbound_at,opted_out_at').eq('user_id', them.user_id).maybeSingle();
  // Free messages only reach people who wrote to us in the last 24 hours.
  if (!c || c.opted_out_at || !c.last_inbound_at || Date.now() - Date.parse(c.last_inbound_at) > 86_000_000) return json({ sent: false });

  const body = back ? `${me.name} accepted your request. You're connected! 🎉` : `${me.name} wants to connect with you on FinLit. 👋`;
  const res = await fetch(`https://graph.facebook.com/${Deno.env.get('WHATSAPP_API_VERSION') ?? 'v25.0'}/${Deno.env.get('WHATSAPP_PHONE_NUMBER_ID')}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${Deno.env.get('WHATSAPP_ACCESS_TOKEN')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to: c.phone, type: 'interactive', interactive: {
      type: 'cta_url', body: { text: body },
      action: { name: 'cta_url', parameters: { display_text: back ? 'See your twin' : 'View request', url: `https://finlit-zm.org/${back ? 'twin/connect' : 'modules'}` } },
    } }),
  });
  if (res.ok) {
    await db.from('twin_connects').update({ notified_at: new Date().toISOString() }).eq('from_user', user.id).eq('to_link', to);
    await db.from('whatsapp_outbound').insert({ phone: c.phone, kind: 'twin_request', body });
  }
  return json({ sent: res.ok });
});
