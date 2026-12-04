// Contact form: saves the message, emails the visitor a "we received it" note,
// and emails the FinLit team a copy. Email problems never block the form from saving.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { createClient } from 'npm:@supabase/supabase-js@2';

const admin = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

// Direct REST call to Bird's email API (bypasses Deno SDK Request-constructor bug)
async function sendBirdEmail(key: string, payload: {
  from: { email: string; name?: string };
  to: string[];
  subject: string;
  html: string;
  text?: string;
}) {
  const region = key.match(/^b[km]_([a-z0-9]+)_/)?.[1] ?? 'us1';
  const res = await fetch(`https://${region}.platform.bird.com/v1/email/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    // These are replies and notifications about the person's own message, not promotions:
    // "transactional" keeps them out of Promotions, and tracking links/pixels are off.
    body: JSON.stringify({ ...payload, category: 'transactional', track_opens: false, track_clicks: false }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    const detail = data?.error?.message || data?.message || `HTTP ${res.status}`;
    throw new Error(detail);
  }
  return res.json().catch(() => ({}));
}

const Body = z.object({
  school_name: z.string().trim().min(1).max(200),
  contact_name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(30).optional().nullable(),
  message: z.string().trim().min(1).max(5000),
});

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const LOGO = Deno.env.get('EMAIL_LOGO_URL') ?? 'https://www.finlit-zm.org/icon-512.png';
function renderBranded(subject: string, message: string) {
  const paragraphs = esc(message)
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 16px">${p.replace(/\n/g, '<br>')}</p>`)
    .join('');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#F4F8F5">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F8F5;padding:24px 12px"><tr><td align="center">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;font-family:Arial,Helvetica,sans-serif">
    <tr><td style="background:#3ADF4A;padding:18px 28px">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr>
        <td style="padding-right:12px"><img src="${esc(LOGO)}" width="40" height="40" alt="" style="display:block;border-radius:8px"></td>
        <td style="font-size:20px;font-weight:bold;color:#121714">FinLit Zambia</td>
      </tr></table>
    </td></tr>
    <tr><td style="padding:28px;color:#1B221F;font-size:15px;line-height:1.6">
      <h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;color:#121714">${esc(subject)}</h1>
      ${paragraphs}
    </td></tr>
    <tr><td style="padding:18px 28px;background:#F4F8F5;color:#6b7570;font-size:12px;line-height:1.5">
      Sent by FinLit Zambia &middot; <a href="https://www.finlit-zm.org" style="color:#6b7570">finlit-zm.org</a>
    </td></tr>
  </table>
</td></tr></table></body></html>`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: 'Please check the form and try again.' }, 400);
    const f = parsed.data;
    const db = admin();

    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await db.from('contact_submissions').select('id', { count: 'exact', head: true })
      .ilike('email', f.email).gte('created_at', since);
    if ((count ?? 0) >= 3) return json({ error: 'Too many messages. Please try again later.' }, 429);

    const { error: insertError } = await db.from('contact_submissions').insert({
      school_name: f.school_name, contact_name: f.contact_name, email: f.email,
      phone: f.phone || null, message: f.message,
    });
    if (insertError) return json({ error: 'Could not save your message.' }, 500);

    const apiKey = Deno.env.get('BIRD_API_KEY');
    if (apiKey) {
      const from = {
        email: Deno.env.get('BIRD_FROM_EMAIL') ?? 'onboarding@messagebird.dev',
        name: 'FinLit Zambia',
      };
      const team = Deno.env.get('CONTACT_NOTIFY_EMAIL') ?? 'info@finlit-zm.org';

      const jobs = [
        sendBirdEmail(apiKey, {
          from, to: [f.email],
          subject: 'We received your message',
          text: `Hi ${f.contact_name},\n\nThank you for contacting FinLit Zambia. We have received your message and will get back to you within 2-3 business days.\n\nFinLit Zambia\nhttps://www.finlit-zm.org`,
          html: renderBranded(
            'We received your message',
            `Hi ${f.contact_name},

Thank you for contacting FinLit Zambia. We have received your message and will get back to you within 2-3 business days.`,
          ),
        }),
        sendBirdEmail(apiKey, {
          from, to: [team],
          subject: `New contact message from ${f.school_name}`,
          text: `School/Organization: ${f.school_name}\nContact person: ${f.contact_name}\nEmail: ${f.email}\nPhone: ${f.phone || 'not given'}\n\n${f.message}`,
          html: renderBranded(
            'New contact message',
            `School/Organization: ${f.school_name}
Contact person: ${f.contact_name}
Email: ${f.email}
Phone: ${f.phone || 'not given'}

${f.message}`,
          ),
        }),
      ];
      const results = await Promise.allSettled(jobs);
      results.forEach((r, i) => {
        if (r.status === 'rejected') console.error(`contact email ${i} failed`, r.reason);
      });
    } else {
      console.error('BIRD_API_KEY is not set; skipping contact emails');
    }

    return json({ ok: true });
  } catch (e) {
    console.error('contact-submit error', e);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
});
