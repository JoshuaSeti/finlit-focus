// Contact form: saves the message, emails the visitor a "we received it" note,
// and emails the FinLit team a copy. Email problems never block the form from saving.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { BirdClient } from 'npm:@messagebird/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';

const admin = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

// Same limits the database already enforces on contact_submissions.
const Body = z.object({
  school_name: z.string().trim().min(1).max(200),
  contact_name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(30).optional().nullable(),
  message: z.string().trim().min(1).max(5000),
});

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: 'Please check the form and try again.' }, 400);
    const f = parsed.data;
    const db = admin();

    // Simple spam guard: max 3 messages per email address per hour.
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await db.from('contact_submissions').select('id', { count: 'exact', head: true })
      .ilike('email', f.email).gte('created_at', since);
    if ((count ?? 0) >= 3) return json({ error: 'Too many messages. Please try again later.' }, 429);

    const { error: insertError } = await db.from('contact_submissions').insert({
      school_name: f.school_name, contact_name: f.contact_name, email: f.email,
      phone: f.phone || null, message: f.message,
    });
    if (insertError) return json({ error: 'Could not save your message.' }, 500);

    // Emails are best-effort: if Bird is down or not set up, the message is still saved.
    const apiKey = Deno.env.get('BIRD_API_KEY');
    if (apiKey) {
      const bird = new BirdClient({ apiKey });
      const from = {
        email: Deno.env.get('BIRD_FROM_EMAIL') ?? 'onboarding@messagebird.dev',
        name: 'FinLit Zambia',
      };
      const team = Deno.env.get('CONTACT_NOTIFY_EMAIL') ?? 'info@finlit-zm.org';

      const jobs = [
        bird.email.send({
          from, to: [f.email],
          subject: 'We received your message',
          html: `<p>Hi ${esc(f.contact_name)},</p>
                 <p>Thank you for contacting FinLit Zambia. We have received your message and will get back to you within 2-3 business days.</p>
                 <p>FinLit Zambia</p>`,
        }),
        bird.email.send({
          from, to: [team],
          subject: `New contact message from ${f.school_name}`,
          html: `<p><strong>School/Organization:</strong> ${esc(f.school_name)}</p>
                 <p><strong>Contact person:</strong> ${esc(f.contact_name)}</p>
                 <p><strong>Email:</strong> ${esc(f.email)}</p>
                 <p><strong>Phone:</strong> ${esc(f.phone || 'not given')}</p>
                 <p><strong>Message:</strong></p>
                 <p>${esc(f.message).replace(/\n/g, '<br>')}</p>`,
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
