// Admin portal email tool. Only admins / super admins can call it.
// Actions: send (default), preview, senders, history, usage, templates, template_save, template_delete.
// Each recipient gets their own copy (nobody sees other addresses).
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';

const MAX_RECIPIENTS = 200; // safety cap per send
const MAX_HTML = 300000;
const MAX_BRANDED = 10000;

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Direct REST call to Bird's email API (bypasses Deno SDK Request-constructor bug)
async function sendBirdEmail(key: string, payload: {
  from: { email: string; name?: string };
  to: string[];
  subject: string;
  html: string;
}) {
  const region = key.match(/^b[km]_([a-z0-9]+)_/)?.[1] ?? 'us1';
  const res = await fetch(`https://${region}.platform.bird.com/v1/email/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    const detail = data?.error?.message || data?.message || `HTTP ${res.status}`;
    throw new Error(detail);
  }
  return res.json().catch(() => ({}));
}

// ---------- Branded layout (FinLit green, white card, logo header) ----------
const LOGO = Deno.env.get('EMAIL_LOGO_URL') ?? 'https://www.finlit-zm.org/icon-512.png';
const SITE = 'https://www.finlit-zm.org';
const GREEN = '#3ADF4A';
const DARK = '#121714';
const TEXT = '#1B221F';
const PAGE_BG = '#F4F8F5';

function renderBranded(subject: string, message: string, buttonText?: string | null, buttonUrl?: string | null) {
  const paragraphs = esc(message)
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 16px">${p.replace(/\n/g, '<br>')}</p>`)
    .join('');
  const button =
    buttonText && buttonUrl
      ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 16px"><tr>
           <td style="background:${GREEN};border-radius:8px">
             <a href="${esc(buttonUrl)}" style="display:inline-block;padding:12px 24px;font-weight:bold;color:${DARK};text-decoration:none">${esc(buttonText)}</a>
           </td></tr></table>`
      : '';
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:${PAGE_BG}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAGE_BG};padding:24px 12px"><tr><td align="center">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;font-family:Arial,Helvetica,sans-serif">
    <tr><td style="background:${GREEN};padding:18px 28px">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr>
        <td style="padding-right:12px"><img src="${esc(LOGO)}" width="40" height="40" alt="" style="display:block;border-radius:8px"></td>
        <td style="font-size:20px;font-weight:bold;color:${DARK}">FinLit Zambia</td>
      </tr></table>
    </td></tr>
    <tr><td style="padding:28px;color:${TEXT};font-size:15px;line-height:1.6">
      <h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;color:${DARK}">${esc(subject)}</h1>
      ${paragraphs}
      ${button}
    </td></tr>
    <tr><td style="padding:18px 28px;background:#F4F8F5;color:#6b7570;font-size:12px;line-height:1.5">
      Sent by FinLit Zambia &middot; <a href="${SITE}" style="color:#6b7570">finlit-zm.org</a>
    </td></tr>
  </table>
</td></tr></table></body></html>`;
}

// Uploaded / pasted HTML is sent as written, minus scripts and inline event handlers.
const sanitizeHtml = (h: string) =>
  h
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<script[\s\S]*?>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');

// ---------- Allowed sender addresses ----------
const allowedSenders = (): string[] => {
  const list = (Deno.env.get('BIRD_SENDER_ADDRESSES') ?? '').split(/[\s,;]+/).map((e) => e.trim()).filter(Boolean);
  if (list.length) return [...new Set(list)];
  return [Deno.env.get('BIRD_FROM_EMAIL') ?? 'onboarding@messagebird.dev'];
};

// ---------- Input shapes ----------
const Fields = z.object({
  format: z.enum(['branded', 'html']).default('branded'),
  subject: z.string().trim().min(1).max(200),
  message: z.string().trim().min(1).max(MAX_HTML),
  buttonText: z.string().trim().max(60).optional().nullable(),
  buttonUrl: z.string().trim().max(1000).optional().nullable(),
  vars: z.record(z.string().max(2000)).optional().nullable(),
});
type FieldsT = z.infer<typeof Fields>;

const SendBody = Fields.extend({
  audience: z.enum(['custom', 'facilitators', 'learners']),
  emails: z.string().max(20000).optional(),
  from: z.string().trim().email().max(255).optional(),
  dryRun: z.boolean().optional(),
  test: z.boolean().optional(),
});

const TemplateBody = Fields.extend({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(100),
});

function checkContent(f: FieldsT): string | null {
  if (f.format === 'branded' && f.message.length > MAX_BRANDED) return 'The message is too long.';
  const hasText = !!f.buttonText, hasUrl = !!f.buttonUrl;
  if (f.format === 'branded' && hasText !== hasUrl) return 'A button needs both its text and its link.';
  if (f.format === 'branded' && hasUrl && !/^https?:\/\/\S+$/i.test(f.buttonUrl!)) {
    return 'The button link must start with http:// or https://';
  }
  return null;
}

const MERGE = /\{\{\s*(\w+)\s*\}\}/g;
const fillText = (t: string, v: Record<string, string>) => t.replace(MERGE, (_m, k: string) => v[k] ?? '');
const fillHtml = (t: string, v: Record<string, string>) => t.replace(MERGE, (_m, k: string) => esc(v[k] ?? ''));

function buildEmail(f: FieldsT, firstName: string) {
  const v: Record<string, string> = { ...(f.vars ?? {}) };
  v.first_name = (v.first_name ?? '').trim() || firstName;
  const subject = fillText(f.subject, v);
  const html =
    f.format === 'html'
      ? fillHtml(sanitizeHtml(f.message), v)
      : renderBranded(subject, fillText(f.message, v), f.buttonText ? fillText(f.buttonText, v) : null,
          f.buttonUrl ? fillText(f.buttonUrl, v) : null);
  return { subject, html };
}

const firstNameOf = (fullName?: string | null) => (fullName ?? '').trim().split(/\s+/)[0] || 'there';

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
    const callerId = claimsData.claims.sub as string;
    const callerEmail = ((claimsData.claims as Record<string, unknown>).email as string | undefined) ?? null;

    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: callerRole } = await db.from('user_roles').select('role')
      .eq('user_id', callerId).in('role', ['admin', 'super_admin']).maybeSingle();
    if (!callerRole) return json({ error: 'Forbidden: admin access required' }, 403);

    const raw = await req.json().catch(() => null);
    const action = typeof raw?.action === 'string' ? raw.action : 'send';

    if (action === 'senders') return json({ ok: true, senders: allowedSenders() });

    if (action === 'history') {
      const { data: rows, error } = await db.from('admin_email_log')
        .select('id, created_at, sent_by_email, audience, subject, message, recipients, sent_count, failed')
        .order('created_at', { ascending: false }).limit(50);
      if (error) return json({ error: 'Could not load the history. Has the admin_email_log table been created?' });
      return json({ ok: true, history: rows ?? [] });
    }

    if (action === 'usage') {
      const start = new Date();
      start.setUTCDate(1);
      start.setUTCHours(0, 0, 0, 0);
      const since = start.toISOString();
      const { data: logRows } = await db.from('admin_email_log').select('sent_count').gte('created_at', since);
      const fromAdmin = (logRows ?? []).reduce((n, r) => n + (r.sent_count ?? 0), 0);
      const { count: contactCount } = await db.from('contact_submissions')
        .select('id', { count: 'exact', head: true }).gte('created_at', since);
      const limit = Number(Deno.env.get('EMAIL_MONTHLY_LIMIT') ?? 1000);
      return json({ ok: true, used: fromAdmin + 2 * (contactCount ?? 0), limit });
    }

    if (action === 'templates') {
      const { data, error } = await db.from('admin_email_templates')
        .select('id, name, format, subject, message, button_text, button_url').order('name');
      if (error) return json({ error: 'Could not load templates. Has the admin_email_templates table been created?' });
      return json({ ok: true, templates: data ?? [] });
    }

    if (action === 'template_delete') {
      const id = z.string().uuid().safeParse(raw?.id);
      if (!id.success) return json({ error: 'Template not found.' });
      const { error } = await db.from('admin_email_templates').delete().eq('id', id.data);
      if (error) return json({ error: 'Could not delete the template.' });
      return json({ ok: true });
    }

    if (action === 'template_save') {
      const t = TemplateBody.safeParse(raw);
      if (!t.success) return json({ error: 'A template needs a name, a subject and a message.' });
      const problem = checkContent(t.data);
      if (problem) return json({ error: problem });
      const row = {
        name: t.data.name, format: t.data.format, subject: t.data.subject, message: t.data.message,
        button_text: t.data.buttonText || null, button_url: t.data.buttonUrl || null,
      };
      const result = t.data.id
        ? await db.from('admin_email_templates').update({ ...row, updated_at: new Date().toISOString() })
            .eq('id', t.data.id).select('id').maybeSingle()
        : await db.from('admin_email_templates').insert({ ...row, created_by_email: callerEmail })
            .select('id').maybeSingle();
      if (result.error) return json({ error: 'Could not save the template.' });
      return json({ ok: true, id: result.data?.id ?? t.data.id });
    }

    if (action === 'preview') {
      const f = Fields.safeParse(raw);
      if (!f.success) return json({ error: 'Add a subject and a message to see a preview.' });
      const problem = checkContent(f.data);
      if (problem) return json({ error: problem });
      return json({ ok: true, html: buildEmail(f.data, 'there').html });
    }

    // ---------- Send ----------
    const parsed = SendBody.safeParse(raw);
    if (!parsed.success) return json({ error: 'Please fill in the subject and message.' });
    const { audience, emails, dryRun, test } = parsed.data;
    const problem = checkContent(parsed.data);
    if (problem) return json({ error: problem });

    const senders = allowedSenders();
    const fromEmail = parsed.data.from ?? senders[0];
    if (!senders.includes(fromEmail)) return json({ error: 'That sender address is not allowed. Please pick one from the list.' });

    const { data: profileRows } = await db.from('profiles').select('user_id, email, full_name').limit(5000);
    const nameByEmail = new Map<string, string>();
    (profileRows ?? []).forEach((p) => p.email && nameByEmail.set(p.email.toLowerCase(), firstNameOf(p.full_name)));

    let list: string[] = [];
    if (test) {
      if (!callerEmail) return json({ error: 'Could not work out your email address for the test.' });
      list = [callerEmail];
    } else if (audience === 'custom') {
      const emailCheck = z.string().email();
      list = (emails ?? '').split(/[\s,;]+/).map((e) => e.trim()).filter(Boolean);
      const bad = list.filter((e) => !emailCheck.safeParse(e).success);
      if (bad.length) return json({ error: `These don't look like email addresses: ${bad.slice(0, 5).join(', ')}` });
    } else {
      const { data: roles } = await db.from('user_roles').select('user_id, role');
      const profiles = profileRows;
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

    const from = { email: fromEmail, name: 'FinLit Zambia' };
    const subjectPrefix = test ? '[Test] ' : '';
    const loggedSubject = fillText(parsed.data.subject, { ...(parsed.data.vars ?? {}), first_name: '' }).trim();

    let sent = 0;
    const failed: string[] = [];
    for (let i = 0; i < list.length; i += 10) {
      const batch = list.slice(i, i + 10);
      const results = await Promise.allSettled(batch.map((to) => {
        const mail = buildEmail(parsed.data, nameByEmail.get(to) ?? 'there');
        return sendBirdEmail(apiKey, {
          from,
          to: [to],
          subject: subjectPrefix + mail.subject,
          html: mail.html,
        });
      }));
      results.forEach((r, idx) => {
        if (r.status === 'fulfilled') sent++;
        else {
          failed.push(batch[idx]);
          console.error('admin email failed', batch[idx], r.reason);
        }
      });
    }

    if (!test) {
      const { error: logError } = await db.from('admin_email_log').insert({
        sent_by: callerId, sent_by_email: callerEmail,
        audience, subject: loggedSubject || parsed.data.subject, message: parsed.data.message, recipients: list, sent_count: sent, failed,
      });
      if (logError) console.error('could not save email log', logError);
    }

    return json({ ok: true, sent, failed });
  } catch (e) {
    console.error('admin-send-email error', e);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
});
