import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Send, Eye, Upload, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const audiences = [
  { value: 'custom', label: 'Specific email addresses' },
  { value: 'facilitators', label: 'All facilitators' },
  { value: 'learners', label: 'All learners' },
];

interface SentRecord {
  id: string;
  created_at: string;
  sent_by_email: string | null;
  audience: string;
  subject: string;
  message: string;
  recipients: string[];
  sent_count: number;
  failed: string[];
}

interface Template {
  id: string;
  name: string;
  format: 'branded' | 'html';
  subject: string;
  message: string;
  button_text: string | null;
  button_url: string | null;
}

const audienceLabel = (a: string) => audiences.find((x) => x.value === a)?.label ?? a;
const MAX_HTML_BYTES = 300000;
const prettify = (k: string) => k.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

const AdminSendEmail = () => {
  const { toast } = useToast();
  const [params] = useSearchParams();
  // The visible addresses are authoritative; a stale contact URL must not override them.
  const contactId = params.get('contact');
  const fileInput = useRef<HTMLInputElement>(null);

  const [audience, setAudience] = useState('custom');
  const [emails, setEmails] = useState('');
  const [format, setFormat] = useState<'branded' | 'html'>('branded');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [customHtml, setCustomHtml] = useState('');
  const [buttonText, setButtonText] = useState('');
  const [buttonUrl, setButtonUrl] = useState('');
  const [kind, setKind] = useState<'personal' | 'announcement' | ''>('');
  const [isSending, setIsSending] = useState(false);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [vars, setVars] = useState<Record<string, string>>({});

  const [senders, setSenders] = useState<string[]>([]);
  const [fromEmail, setFromEmail] = useState('');
  const [templates, setTemplates] = useState<Template[]>([]);
  const [templateId, setTemplateId] = useState('');
  const [usage, setUsage] = useState<{ used: number; limit: number } | null>(null);
  const [history, setHistory] = useState<SentRecord[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);

   const invoke = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke('admin-send-email', { body });
    if (error) {
      let serverMsg = '';
      try {
        if ('context' in error && typeof (error as any).context?.json === 'function') {
          const bodyJson = await (error as any).context.json();
          serverMsg = bodyJson?.error || bodyJson?.message;
        }
      } catch {
        // fallback
      }
      throw new Error(serverMsg || error.message || 'Could not reach the email service. Please try again.');
    }
    if (data?.error) throw new Error(data.error);
    return data;
  };


  const loadHistory = async () => {
    try { setHistory((await invoke({ action: 'history' })).history ?? []); } catch { /* shown empty */ }
  };
  const loadUsage = async () => {
    try { setUsage(await invoke({ action: 'usage' })); } catch { /* optional */ }
  };
  const loadTemplates = async () => {
    try { setTemplates((await invoke({ action: 'templates' })).templates ?? []); } catch { /* optional */ }
  };
  const loadSenders = async () => {
    try {
      const data = await invoke({ action: 'senders' });
      if (data.senders?.length) {
        setSenders(data.senders);
        setFromEmail((current) => current || data.senders[0]);
      }
    } catch { /* optional */ }
  };

  useEffect(() => {
    loadHistory();
    loadUsage();
    loadTemplates();
    loadSenders();
    // "Reply" from the Contact Forms page pre-fills the address.
    const to = params.get('to');
    if (to) {
      setAudience('custom');
      setEmails(to);
      setSubject((s) => s || 'Re: your message to FinLit Zambia');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const blanks = useMemo(() => {
    const text = `${subject}\n${format === 'html' ? customHtml : message}`;
    return [...new Set([...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]))];
  }, [subject, message, customHtml, format]);
  const usesFirstName = blanks.includes('first_name');
  const otherBlanks = blanks.filter((b) => b !== 'first_name');

  const content = () => ({
    format,
    kind: kind || (audience === 'custom' ? 'personal' : 'announcement'),
    subject,
    message: format === 'html' ? customHtml : message,
    buttonText: format === 'branded' && buttonText ? buttonText : undefined,
    buttonUrl: format === 'branded' && buttonUrl ? buttonUrl : undefined,
    vars: Object.fromEntries(
      Object.entries(vars).filter(([k, v]) => v.trim() && blanks.includes(k) && (k !== 'first_name' || audience === 'custom')),
    ),
  });

  const handleFile = async (file?: File) => {
    if (!file) return;
    if (file.size > MAX_HTML_BYTES) {
      toast({ title: 'That file is too big (limit about 300 KB).', variant: 'destructive' });
      return;
    }
    setCustomHtml(await file.text());
    setPreviewHtml(null);
    toast({ title: `Loaded ${file.name}` });
  };

  const handlePreview = async () => {
    try {
      const data = await invoke({ action: 'preview', ...content() });
      setPreviewHtml(data.html);
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    }
  };

  const applyTemplate = (id: string) => {
    if (id === 'new') {
      setTemplateId('');
      setSubject('');
      setMessage('');
      setCustomHtml('');
      setButtonText('');
      setButtonUrl('');
      setFormat('branded');
      setPreviewHtml(null);
      return;
    }
    const t = templates.find((x) => x.id === id);
    if (!t) return;
    setTemplateId(id);
    setFormat(t.format);
    setSubject(t.subject);
    if (t.format === 'html') setCustomHtml(t.message);
    else setMessage(t.message);
    setButtonText(t.button_text ?? '');
    setButtonUrl(t.button_url ?? '');
    setPreviewHtml(null);
  };

  const handleSaveTemplate = async () => {
    const current = templates.find((t) => t.id === templateId);
    const name = window.prompt('Name this template:', current?.name ?? '')?.trim();
    if (!name) return;
    try {
      const overwrite = current && current.name === name;
      const data = await invoke({ action: 'template_save', name, id: overwrite ? current.id : undefined, ...content() });
      toast({ title: overwrite ? 'Template updated' : 'Template saved' });
      await loadTemplates();
      if (data.id) setTemplateId(data.id);
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    }
  };

  const handleDeleteTemplate = async () => {
    const current = templates.find((t) => t.id === templateId);
    if (!current || !window.confirm(`Delete the template "${current.name}"?`)) return;
    try {
      await invoke({ action: 'template_delete', id: current.id });
      toast({ title: 'Template deleted' });
      setTemplateId('');
      loadTemplates();
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    }
  };

  const send = async (dryRun: boolean, test = false) =>
    invoke({ audience, emails, from: fromEmail || undefined, dryRun, test, ...content() });

  const handleTest = async () => {
    setIsSending(true);
    try {
      await send(false, true);
      toast({ title: 'Test email sent to your own address' });
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    } finally {
      setIsSending(false);
    }
  };

  const handleSend = async () => {
    const body = format === 'html' ? customHtml : message;
    if (!subject.trim() || !body.trim()) {
      toast({ title: 'Please add a subject and a message', variant: 'destructive' });
      return;
    }
    setIsSending(true);
    try {
      const preview = await send(true);
      const recipientDetails = audience === 'custom' && preview.recipients?.length
        ? `\n\n${preview.recipients.join('\n')}` : '';
      const ok = window.confirm(`Send this email to ${preview.count} ${preview.count === 1 ? 'person' : 'people'}?${recipientDetails}`);
      if (!ok) return;
      const result = await send(false);
      if (result.failed?.length) {
        toast({
          title: `Sent to ${result.sent}, but ${result.failed.length} failed`,
          description: `Failed: ${result.failed.slice(0, 5).join(', ')}`,
          variant: 'destructive',
        });
      } else {
        toast({ title: `Email sent to ${result.sent} ${result.sent === 1 ? 'person' : 'people'}` });
        if (contactId && audience === 'custom' && result.sent > 0) {
          const recipients = preview.recipients ?? [];
          if (recipients.length) {
            await supabase.from('contact_submissions').update({ status: 'contacted' })
              .eq('id', contactId).eq('status', 'new').in('email', recipients);
          }
        }
        setSubject('');
        setMessage('');
        setCustomHtml('');
        setButtonText('');
        setButtonUrl('');
        setEmails('');
        setPreviewHtml(null);
        setTemplateId('');
        setVars({});
      }
      loadHistory();
      loadUsage();
    } catch (e) {
      toast({ title: (e as Error).message, variant: 'destructive' });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Send Email</h1>
        <p className="text-muted-foreground">Email learners, facilitators, or anyone else. Each person gets their own copy.</p>
        {usage && (
          <p className="text-xs text-muted-foreground mt-1">
            About {usage.used} of {usage.limit} emails used this month (includes contact form emails).
          </p>
        )}
      </div>

      <div className="bg-card rounded-xl p-6 shadow-soft space-y-4">
        <div className="space-y-2">
          <Label>Start from a saved template</Label>
          <div className="flex gap-2">
            <Select value={templateId || undefined} onValueChange={applyTemplate}>
              <SelectTrigger><SelectValue placeholder={templates.length ? 'Choose a template' : 'No templates saved yet'} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="new">New blank email</SelectItem>
                {templates.map((t) => (
                  <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {templateId && (
              <Button type="button" variant="outline" size="icon" onClick={handleDeleteTemplate} aria-label="Delete template">
                <Trash2 size={16} />
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Send from</Label>
          <Select value={fromEmail} onValueChange={setFromEmail}>
            <SelectTrigger><SelectValue placeholder="Loading..." /></SelectTrigger>
            <SelectContent>
              {senders.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Send to</Label>
          <Select value={audience} onValueChange={setAudience}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {audiences.map((a) => (
                <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {audience === 'custom' && (
          <div className="space-y-2">
            <Label htmlFor="emails">Email addresses</Label>
            <Textarea
              id="emails"
              rows={3}
              placeholder="name@example.com, another@example.com"
              value={emails}
              onChange={(e) => setEmails(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Separate addresses with commas, spaces, or new lines. Only addresses already in your FinLit records (learners, facilitators, contact form messages, or program applicants) can be emailed.
            </p>
          </div>
        )}

        <div className="space-y-2">
          <Label>Type of email</Label>
          <Select
            value={kind || (audience === 'custom' ? 'personal' : 'announcement')}
            onValueChange={(v) => setKind(v as 'personal' | 'announcement')}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="personal">Personal or account message (replies, welcome, payment, one-to-one)</SelectItem>
              <SelectItem value="announcement">Announcement or promotion (news, offers, reminders to many people)</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Personal messages are far more likely to reach the main inbox. Announcements get an automatic unsubscribe link and
            skip anyone who has unsubscribed, so don't use "personal" for promotions.
          </p>
        </div>

        <div className="space-y-2">
          <Label>Style</Label>
          <Select value={format} onValueChange={(v) => { setFormat(v as 'branded' | 'html'); setPreviewHtml(null); }}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="branded">FinLit branded message (we do the design)</SelectItem>
              <SelectItem value="html">My own HTML (upload or paste)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="subject">Subject</Label>
          <Input id="subject" maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} />
        </div>

        {format === 'branded' ? (
          <>
            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea id="message" rows={8} maxLength={10000} value={message} onChange={(e) => setMessage(e.target.value)} />
              <p className="text-xs text-muted-foreground">
                It's placed in the FinLit email design with the logo. Leave a blank line between paragraphs.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="buttonText">Button text (optional)</Label>
                <Input id="buttonText" maxLength={60} placeholder="Continue learning" value={buttonText} onChange={(e) => setButtonText(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="buttonUrl">Button link (optional)</Label>
                <Input id="buttonUrl" maxLength={1000} placeholder="https://www.finlit-zm.org" value={buttonUrl} onChange={(e) => setButtonUrl(e.target.value)} />
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="html">HTML</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()}>
                <Upload size={14} className="mr-2" />
                Upload .html file
              </Button>
              <input
                ref={fileInput}
                type="file"
                accept=".html,.htm,text/html"
                className="hidden"
                onChange={(e) => {
                  handleFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </div>
            <Textarea
              id="html"
              rows={12}
              className="font-mono text-xs"
              placeholder="<html>...</html>"
              value={customHtml}
              onChange={(e) => setCustomHtml(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Images must be online links (https://...). Files on your computer can't be included. Scripts are removed
              automatically.
            </p>
          </div>
        )}

        {(usesFirstName || otherBlanks.length > 0) && (
          <div className="rounded-lg border bg-secondary/40 p-4 space-y-3">
            <p className="text-sm font-medium text-foreground">Fill in the blanks</p>
            {usesFirstName && (
              <div className="space-y-1">
                <Label htmlFor="var-first_name">First name</Label>
                {audience === 'custom' ? (
                  <Input
                    id="var-first_name"
                    placeholder="Optional. Leave empty to use their account name, or &quot;there&quot;"
                    value={vars.first_name ?? ''}
                    onChange={(e) => setVars({ ...vars, first_name: e.target.value })}
                  />
                ) : (
                  <p className="text-xs text-muted-foreground">Filled in automatically for each person from their account.</p>
                )}
              </div>
            )}
            {otherBlanks.map((b) => (
              <div key={b} className="space-y-1">
                <Label htmlFor={`var-${b}`}>{prettify(b)}</Label>
                <Textarea
                  id={`var-${b}`}
                  rows={2}
                  value={vars[b] ?? ''}
                  onChange={(e) => setVars({ ...vars, [b]: e.target.value })}
                />
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={handlePreview}>
            <Eye size={16} className="mr-2" />
            Preview
          </Button>
          <Button type="button" variant="outline" onClick={handleSaveTemplate}>
            <Save size={16} className="mr-2" />
            Save as template
          </Button>
          <Button type="button" variant="outline" onClick={handleTest} disabled={isSending}>
            Send me a test
          </Button>
        </div>

        {previewHtml && (
          <iframe
            title="Email preview"
            sandbox=""
            srcDoc={previewHtml}
            className="w-full h-[480px] rounded-lg border bg-white"
          />
        )}

        <Button onClick={handleSend} disabled={isSending}>
          <Send size={16} className="mr-2" />
          {isSending ? 'Sending...' : 'Send email'}
        </Button>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">Sent emails</h2>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing sent yet.</p>
        ) : (
          history.map((r) => (
            <div key={r.id} className="bg-card rounded-xl p-4 shadow-soft">
              <button type="button" className="w-full text-left" onClick={() => setOpenId(openId === r.id ? null : r.id)}>
                <div className="font-medium text-foreground">{r.subject}</div>
                <div className="text-xs text-muted-foreground">
                  {new Date(r.created_at).toLocaleString()} · {audienceLabel(r.audience)} · sent to {r.sent_count} of{' '}
                  {r.recipients.length}
                  {r.failed.length > 0 && ` · ${r.failed.length} failed`}
                  {r.sent_by_email && ` · by ${r.sent_by_email}`}
                </div>
              </button>
              {openId === r.id && (
                <div className="mt-3 space-y-3 text-sm">
                  <p className="whitespace-pre-wrap break-words text-foreground">
                    {r.message.length > 2000 ? `${r.message.slice(0, 2000)}…` : r.message}
                  </p>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Recipients</p>
                    <p className="text-foreground break-words">{r.recipients.join(', ')}</p>
                  </div>
                  {r.failed.length > 0 && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Failed</p>
                      <p className="text-destructive break-words">{r.failed.join(', ')}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default AdminSendEmail;
