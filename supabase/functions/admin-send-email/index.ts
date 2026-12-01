// Admin portal: lets an admin email a custom list, all facilitators, or all learners.
// Only admins / super admins can call it. Each person gets their own copy (nobody sees other addresses).
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';
import { BirdClient } from 'npm:@messagebird/sdk';

const MAX_RECIPIENTS = 200; // safety cap per send (Bird's free plan is 1,000 emails/month)

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const HistoryBody = z.object({ action: z.literal('history') });

const Body = z.object({
  audience: z.enum(['custom', 'facilitators', 'learners']),
  emails: z.string().max(20000).optional(),
  subject: z.string().trim().min(1).max(200),
  message: z.string().trim().min(1).max(10000),
  dryRun: z.boolean().optional(),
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

    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: callerRole } = await db.from('user_roles').select('role')
      .eq('user_id', claimsData.claims.sub).in('role', ['admin', 'super_admin']).maybeSingle();
    if (!callerRole) return json({ error: 'Forbidden: admin access required' }, 403);

    const raw = await req.json().catch(() => null);

    // Past sends, newest first (used by the history list on the Send Email page).
    if (HistoryBody.safeParse(raw).success) {
      const { data: rows, error: histError } = await db.from('admin_email_log')
        .select('id, created_at, sent_by_email, audience, subject, message, recipients, sent_count, failed')
        .order('created_at', { ascending: false }).limit(50);
      if (histError) return json({ error: 'Could not load the history. Has the admin_email_log table been created?' });
      return json({ ok: true, history: rows ?? [] });
    }

    const parsed = Body.safeParse(raw);
    if (!parsed.success) return json({ error: 'Please fill in the subject and message.' });
    const { audience, emails, subject, message, dryRun } = parsed.data;

    // Work out who to send to.
    let list: string[] = [];
    if (audience === 'custom') {
      const emailCheck = z.string().email();
      list = (emails ?? '').split(/[\s,;]+/).map((e) => e.trim()).filter(Boolean);
      const bad = list.filter((e) => !emailCheck.safeParse(e).success);
      if (bad.length) return json({ error: `These don't look like email addresses: ${bad.slice(0, 5).join(', ')}` });
    } else {
      const { data: roles } = await db.from('user_roles').select('user_id, role');
      const { data: profiles } = await db.from('profiles').select('user_id, email').limit(5000);
      const hasAnyRole = new Set((roles ?? []).map((r) => r.user_id));
      const facilitators = new Set((roles ?? []).filter((r) => r.role === 'facilitator').map((r) => r.user_id));
      list = (profiles ?? [])
        .filter((p) => (audience === 'facilitators' ? facilitators.has(p.user_id) : !hasAnyRole.has(p.user_id)))
        .map((p) => p.email);
    }
    list = [...new Set(list.map((e) => e.toLowerCase()).filter(Boolean))];

    if (list.length === 0) return json({ error: 'No recipients found for that choice.' });
    if (list.length > MAX_RECIPIENTS) {
      return json({ error: `That is ${list.length} people, and the limit per send is ${MAX_RECIPIENTS}. Please send in smaller groups.` });
    }
    if (dryRun) return json({ ok: true, count: list.length });

    const apiKey = Deno.env.get('BIRD_API_KEY');
    if (!apiKey) return json({ error: 'Email is not set up yet: BIRD_API_KEY is missing.' });

    const bird = new BirdClient({ apiKey });
    const from = { email: Deno.env.get('BIRD_FROM_EMAIL') ?? 'onboarding@messagebird.dev', name: 'FinLit Zambia' };
    const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5">
      <p>${esc(message).replace(/\n/g, '<br>')}</p>
      <p style="color:#666">FinLit Zambia</p></div>`;

    let sent = 0;
    const failed: string[] = [];
    for (let i = 0; i < list.length; i += 10) {
      const batch = list.slice(i, i + 10);
      const results = await Promise.allSettled(batch.map((to) => bird.email.send({ from, to: [to], subject, html })));
      results.forEach((r, idx) => {
        if (r.status === 'fulfilled') sent++;
        else { failed.push(batch[idx]); console.error('admin email failed', batch[idx], r.reason); }
      });
    }
    // Keep a record. If saving the record fails, the emails were still sent, so don't report an error.
    const { error: logError } = await db.from('admin_email_log').insert({
      sent_by: claimsData.claims.sub,
      sent_by_email: (claimsData.claims as Record<string, unknown>).email ?? null,
      audience, subject, message, recipients: list, sent_count: sent, failed,
    });
    if (logError) console.error('could not save email log', logError);

    return json({ ok: true, sent, failed });
  } catch (e) {
    console.error('admin-send-email error', e);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
});
