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

async function sendBirdEmail(key: string, payload: {
  from: { email: string; name?: string };
  to: string[];
  subject: string;
  html: string;
  text?: string;
  category?: 'marketing' | 'transactional';
  track_opens?: boolean;
  track_clicks?: boolean;
}) {
  const region = key.match(/^b[km]_([a-z0-9]+)_/)?.[1] ?? 'us1';
  const res = await fetch(`https://${region}.platform.bird.com/v1/email/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...payload,
      text: payload.text || htmlToPlainText(payload.html),
    }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    const detail = data?.error?.message || data?.message || `HTTP ${res.status}`;
    throw new Error(detail);
  }
  return res.json().catch(() => ({}));
}


// ---------- Branded Editorial Letterhead (FinLit Minimalist Corporate) ----------
const LOGO = Deno.env.get('EMAIL_LOGO_URL') ?? 'https://www.finlit-zm.org/icon-512.png';
const SITE = 'https://www.finlit-zm.org';
const GREEN = '#3ADF4A';
const DARK = '#121714';
const TEXT = '#222925';
const MUTED = '#6E7873';
const BORDER = '#E5EBE7';

// Strips HTML tags and collapses whitespace to create the plain-text alternative
function htmlToPlainText(html: string): string {
  return html
    .replace(/<head>[\s\S]*?<\/head>/gi, '')
    .replace(/<!--pre-->[\s\S]*?<!--\/pre-->/g, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<a\s+[^>]*href=["']([^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, label: string) => {
      const t = label.replace(/<[^>]+>/g, '').trim();
      return t && t !== href ? `${t} (${href})` : href;
    })
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(li|tr)>/gi, '\n')
    .replace(/<\/(p|h1|h2|h3|table)>/gi, '\n\n')
    .replace(/<\/td>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;|&zwnj;/gi, ' ')
    .replace(/&middot;/gi, '·')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// ---------- FinLit email design: soft green page, white rounded card, Apple-style type, one small logo ----------
// Writing in the message box (plain text with a few simple marks):
//   # Headline            first line only: the big title (otherwise the subject is the title)
//   ## Section heading
//   - bullet               1. numbered step (lines under it belong to that step)
//   > highlighted note     ~ small grey note (reasons, fine print)
//   [[Button text]](https://link)   a green button      **bold**     [link text](https://link)
// A blank line starts a new paragraph.
const EMAIL = {
  font: "-apple-system,BlinkMacSystemFont,'SF Pro Text','SF Pro Display','Segoe UI',Roboto,Helvetica,Arial,sans-serif",
  page: '#EAF5EC', ink: '#1D1D1F', body: '#3A3A3C', muted: '#6E6E73',
  green: '#3ADF4A', greenInk: '#0B2A12', link: '#1B8A38', soft: '#F1FAF3', hair: '#D9EBDD',
};

const emailInline = (escaped: string) =>
  escaped
    .replace(/\*\*(.+?)\*\*/g, `<strong style="font-weight:600;color:${EMAIL.ink}">$1</strong>`)
    .replace(/\[([^\]\[]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g, `<a href="$2" style="color:${EMAIL.link};text-decoration:underline">$1</a>`);

const emailPill = (text: string, url: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 22px"><tr><td align="center" bgcolor="${EMAIL.green}" style="background:${EMAIL.green};border-radius:980px"><a href="${url}" style="display:inline-block;padding:14px 30px;font-family:${EMAIL.font};font-size:16px;font-weight:600;line-height:1;color:${EMAIL.greenInk};text-decoration:none;border-radius:980px">${text}</a></td></tr></table>`;

function emailBlocks(message: string): { headline: string | null; html: string } {
  let headline: string | null = null;
  const out: string[] = [];
  const e = (s: string) => emailInline(esc(s));

  const render = (lines: string[]) => {
    const first = lines[0];
    const button = lines.length === 1 ? first.match(/^\[\[(.+?)\]\]\((https?:\/\/[^\s)]+)\)$/) : null;
    if (button) { out.push(emailPill(esc(button[1]), esc(button[2]))); return; }
    if (/^##\s+/.test(first)) {
      out.push(`<h2 style="margin:30px 0 10px;font-family:${EMAIL.font};font-size:20px;line-height:1.25;font-weight:600;letter-spacing:-0.3px;color:${EMAIL.ink}">${e(first.replace(/^##\s+/, ''))}</h2>`);
      if (lines.length > 1) render(lines.slice(1));
      return;
    }
    if (/^\d+\.\s+/.test(first)) {
      const items: string[][] = [];
      lines.forEach((l) => {
        const m = l.match(/^\d+\.\s+(.*)$/);
        if (m) items.push([m[1]]);
        else items[items.length - 1]?.push(l);
      });
      out.push(`<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:4px 0 14px">${items.map((it, i) =>
        `<tr><td valign="top" width="30" style="width:30px;padding:0 14px 16px 0"><div style="width:28px;height:28px;line-height:28px;border-radius:14px;background:${EMAIL.soft};border:1px solid ${EMAIL.hair};text-align:center;font-family:${EMAIL.font};font-size:14px;font-weight:600;color:${EMAIL.link}">${i + 1}</div></td><td valign="top" style="padding:3px 0 16px;font-family:${EMAIL.font};font-size:16px;line-height:1.55;color:${EMAIL.body}">${e(it.join('\n')).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table>`);
      return;
    }
    if (lines.every((l) => /^[-•]\s+/.test(l))) {
      out.push(`<ul style="margin:0 0 18px;padding-left:22px;font-family:${EMAIL.font};font-size:16px;line-height:1.6;color:${EMAIL.body}">${lines.map((l) => `<li style="margin:0 0 8px">${e(l.replace(/^[-•]\s+/, ''))}</li>`).join('')}</ul>`);
      return;
    }
    if (lines.every((l) => /^>\s?/.test(l))) {
      out.push(`<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:6px 0 22px"><tr><td style="background:${EMAIL.soft};border:1px solid ${EMAIL.hair};border-radius:14px;padding:16px 18px;font-family:${EMAIL.font};font-size:15px;line-height:1.55;color:${EMAIL.body}">${e(lines.map((l) => l.replace(/^>\s?/, '')).join('\n')).replace(/\n/g, '<br>')}</td></tr></table>`);
      return;
    }
    if (/^~\s+/.test(first)) {
      out.push(`<p style="margin:22px 0 0;font-family:${EMAIL.font};font-size:13px;line-height:1.55;color:${EMAIL.muted}">${e(lines.map((l) => l.replace(/^~\s+/, '')).join('\n')).replace(/\n/g, '<br>')}</p>`);
      return;
    }
    out.push(`<p style="margin:0 0 18px;font-family:${EMAIL.font};font-size:16px;line-height:1.6;color:${EMAIL.body}">${e(lines.join('\n')).replace(/\n/g, '<br>')}</p>`);
  };

  message.replace(/\r/g, '').trim().split(/\n{2,}/).forEach((raw, i) => {
    const lines = raw.split('\n').map((l) => l.trimEnd()).filter((l) => l.trim());
    if (!lines.length) return;
    if (i === 0 && lines.length === 1 && /^#\s+/.test(lines[0])) { headline = esc(lines[0].replace(/^#\s+/, '').trim()); return; }
    render(lines);
  });
  return { headline, html: out.join('') };
}

function renderBranded(subject: string, message: string, buttonText?: string | null, buttonUrl?: string | null) {
  const { headline, html } = emailBlocks(message);
  const button = buttonText && buttonUrl ? emailPill(esc(buttonText), esc(buttonUrl)) : '';
  const preheader = esc(
    message.replace(/\[\[(.+?)\]\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/^(#+|>|~|-|\d+\.)\s*/gm, '')
      .replace(/\*\*/g, '').replace(/\s+/g, ' ').trim().slice(0, 110),
  );
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(subject)}</title>
<style>
@media (max-width:600px){.fl-card{padding:28px 22px 24px !important}.fl-h1{font-size:27px !important}}
</style>
</head>
<body style="margin:0;padding:0;background:${EMAIL.page};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:${EMAIL.page}"><!--pre-->${preheader}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;<!--/pre--></div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${EMAIL.page}" style="background:${EMAIL.page}">
<tr><td align="center" style="padding:32px 14px 36px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px">
<tr><td style="padding:0 6px 18px">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:10px"><img src="${esc(LOGO)}" width="34" height="34" alt="FinLit" style="display:block;border-radius:9px"></td>
<td style="font-family:${EMAIL.font};font-size:18px;font-weight:700;letter-spacing:-0.3px;color:${EMAIL.ink}">FinLit</td>
</tr></table>
</td></tr>
<tr><td class="fl-card" style="background:#FFFFFF;border:1px solid ${EMAIL.hair};border-radius:22px;padding:38px 38px 32px">
<h1 class="fl-h1" style="margin:0 0 22px;font-family:${EMAIL.font};font-size:31px;line-height:1.14;font-weight:700;letter-spacing:-0.7px;color:${EMAIL.ink}">${headline ?? esc(subject)}</h1>
${html}${button}
</td></tr>
<tr><td align="center" style="padding:22px 12px 0;font-family:${EMAIL.font};font-size:12px;line-height:1.6;color:${EMAIL.muted}">
<strong style="font-weight:600">FinLit Zambia</strong> &middot; Learn it. Earn it. Lead it.<br>
Lusaka, Zambia &middot; <a href="https://www.finlit-zm.org" style="color:${EMAIL.muted};text-decoration:underline">finlit-zm.org</a><br>
You received this because of your communication with FinLit Zambia. Just reply if you need help.
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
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
  contactId: z.string().uuid().optional(),
  from: z.string().trim().email().max(255).optional(),
  dryRun: z.boolean().optional(),
  test: z.boolean().optional(),
  // 'personal' = a message to specific people about their own account or conversation (transactional).
  // 'announcement' = news or promotions to a group (marketing: Bird adds the unsubscribe link and honors opt-outs).
  kind: z.enum(['personal', 'announcement']).optional(),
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
    const { audience, emails, contactId, dryRun, test } = parsed.data;
    const problem = checkContent(parsed.data);
    if (problem) return json({ error: problem });

    const senders = allowedSenders();
    const fromEmail = parsed.data.from ?? senders[0];
    if (!senders.includes(fromEmail)) return json({ error: 'That sender address is not allowed. Please pick one from the list.' });

    const { data: profileRows } = await db.from('profiles').select('user_id, email, full_name').limit(5000);
    const nameByEmail = new Map<string, string>();
    const knownCommunityEmails = new Map<string, string>();
    (profileRows ?? []).forEach((p) => {
      if (!p.email) return;
      const norm = p.email.trim().toLowerCase();
      nameByEmail.set(norm, firstNameOf(p.full_name));
      knownCommunityEmails.set(norm, norm);
    });

    let list: string[] = [];
    if (test) {
      if (!callerEmail) return json({ error: 'Could not work out your email address for the test.' });
      list = [callerEmail.trim().toLowerCase()];
    } else if (audience === 'custom') {
      const [{ data: contactRows }, { data: appRows }] = await Promise.all([
        db.from('contact_submissions').select('id, email, contact_name').limit(5000),
        db.from('program_applications').select('applicant_email, applicant_name').limit(5000),
      ]);
      (contactRows ?? []).forEach((c) => {
        if (!c.email) return;
        const norm = c.email.trim().toLowerCase();
        knownCommunityEmails.set(norm, norm);
        if (!nameByEmail.has(norm) && c.contact_name) nameByEmail.set(norm, firstNameOf(c.contact_name));
      });
      (appRows ?? []).forEach((a) => {
        if (!a.applicant_email) return;
        const norm = a.applicant_email.trim().toLowerCase();
        knownCommunityEmails.set(norm, norm);
        if (!nameByEmail.has(norm) && a.applicant_name) nameByEmail.set(norm, firstNameOf(a.applicant_name));
      });
         if (contactId) {
        const matchedContact = (contactRows ?? []).find((c) => c.id === contactId);
        if (!matchedContact?.email) return json({ error: 'Contact submission not found.' }, 404);
        list = [matchedContact.email.trim().toLowerCase()];
      } else {
        const emailCheck = z.string().email();
        const requested = (emails ?? '').split(/[\s,;]+/).map((e) => e.trim()).filter(Boolean);
        const bad = requested.filter((e) => !emailCheck.safeParse(e).success);
        if (bad.length) return json({ error: `These don't look like valid email addresses: ${bad.slice(0, 5).join(', ')}` });
        
        // Allow any valid email for admins (cap 200)
        list = requested.map((e) => e.toLowerCase());
      }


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
    const personal = (parsed.data.kind ?? (audience === 'custom' ? 'personal' : 'announcement')) === 'personal';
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
          category: personal ? 'transactional' : 'marketing',
          track_opens: !personal, // no tracking pixel on personal mail
          track_clicks: false,    // rewritten links are a spam / Promotions signal
        });
      }));
      results.forEach((r, idx) => {
        if (r.status === 'fulfilled') sent++;
        else {
          failed.push(batch[idx]);
          const safeReason = (r.reason instanceof Error ? r.reason.message : 'delivery_error')
            .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted]')
            .slice(0, 120);
          console.error('admin email failed', { recipientIndex: i + idx, reason: safeReason });
        }
      });
    }

    if (!test) {
      const { error: logError } = await db.from('admin_email_log').insert({
        sent_by: callerId, sent_by_email: callerEmail,
        audience, subject: loggedSubject || parsed.data.subject, message: parsed.data.message, recipients: list, sent_count: sent, failed,
      });
      if (logError) console.error('could not save email log', { code: logError.code });
    }

    return json({ ok: true, sent, failed });
  } catch (e) {
    console.error('admin-send-email error', { name: e instanceof Error ? e.name : 'Error' });
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
});
