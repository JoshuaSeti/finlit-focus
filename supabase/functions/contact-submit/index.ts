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

// Text typed by website visitors is shown as plain paragraphs only (no links, buttons or formatting from their text).
const emailPlain = (message: string) => ({
  headline: null as string | null,
  html: esc(message).replace(/\r/g, '').trim().split(/\n{2,}/).map((p) =>
    `<p style="margin:0 0 18px;font-family:${EMAIL.font};font-size:16px;line-height:1.6;color:${EMAIL.body}">${p.replace(/\n/g, '<br>')}</p>`).join(''),
});

function renderBranded(subject: string, message: string, buttonText?: string | null, buttonUrl?: string | null, plain = true) {
  const { headline, html } = plain ? emailPlain(message) : emailBlocks(message);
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
