-- Editable reminder wordings and rules for the WhatsApp reminders (managed from Admin > WhatsApp > Reminder messages).
-- Only edge functions (service role) touch these tables; RLS is on with no policies.
ALTER TABLE public.whatsapp_contacts ADD COLUMN IF NOT EXISTS grace_dates date[] NOT NULL DEFAULT '{}';

CREATE TABLE IF NOT EXISTS public.whatsapp_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.whatsapp_message_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('learning','streak','subscribe','keepalive','footer')),
  text text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.whatsapp_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_message_variants ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.whatsapp_settings FROM anon, authenticated;
REVOKE ALL ON public.whatsapp_message_variants FROM anon, authenticated;

-- Grace days: how many missed days per week are forgiven before reminders pause (0 = strict).
INSERT INTO public.whatsapp_settings (key, value) VALUES ('grace_days_per_week', '1') ON CONFLICT (key) DO NOTHING;

-- Starting wordings (edit or replace them in the admin panel). Safe to run more than once.

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Hi {first_name}, got 3 minutes? One money lesson now and you're ahead of yesterday.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Hi {first_name}, got 3 minutes? One money lesson now and you're ahead of yesterday.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v${first_name}, your future self has a request: learn one money skill today.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v${first_name}, your future self has a request: learn one money skill today.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Quick one, {first_name}: a 3-minute FinLit lesson is waiting for you.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Quick one, {first_name}: a 3-minute FinLit lesson is waiting for you.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Small steps, big savings. Ready for today's lesson, {first_name}?$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Small steps, big savings. Ready for today's lesson, {first_name}?$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v${first_name}, today is a good day to start your learning streak.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v${first_name}, today is a good day to start your learning streak.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Hey {first_name}! Your FinLit lesson takes less time than a cup of tea.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Hey {first_name}! Your FinLit lesson takes less time than a cup of tea.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v${first_name}, your {streak_days}-day streak is on the line! 3 minutes keeps it alive.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v${first_name}, your {streak_days}-day streak is on the line! 3 minutes keeps it alive.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v$Don't break the chain, {first_name}! {streak_days} days in a row, keep it going today.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v$Don't break the chain, {first_name}! {streak_days} days in a row, keep it going today.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v${streak_days} days in a row, {first_name}. One short lesson and the streak lives on.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v${streak_days} days in a row, {first_name}. One short lesson and the streak lives on.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v$Your {streak_days}-day streak is waiting for today's lesson, {first_name}.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v$Your {streak_days}-day streak is waiting for today's lesson, {first_name}.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v${first_name}, you've come too far to stop at {streak_days} days. 3 minutes is all it takes.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v${first_name}, you've come too far to stop at {streak_days} days. 3 minutes is all it takes.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v$Hi {first_name}, your FinLit lessons are waiting. Unlock every lesson for K20 a month.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v$Hi {first_name}, your FinLit lessons are waiting. Unlock every lesson for K20 a month.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v${first_name}, K20 a month opens every FinLit lesson, practice and certificate.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v${first_name}, K20 a month opens every FinLit lesson, practice and certificate.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v$Ready for more, {first_name}? Unlock all of FinLit for K20 a month.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v$Ready for more, {first_name}? Unlock all of FinLit for K20 a month.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v$Your money skills are one step away, {first_name}. Unlock FinLit for K20 a month.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v$Your money skills are one step away, {first_name}. Unlock FinLit for K20 a month.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v${first_name}, a small step today: unlock all FinLit lessons for K20 a month.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v${first_name}, a small step today: unlock all FinLit lessons for K20 a month.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$Nice work today, {first_name}! ✅$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$Nice work today, {first_name}! ✅$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$Well done, {first_name}! Today's lesson is done. ✅$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$Well done, {first_name}! Today's lesson is done. ✅$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$That's today's lesson done, {first_name}. Proud of you! ✅$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$That's today's lesson done, {first_name}. Proud of you! ✅$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v${first_name}, lesson complete for today. ✅$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v${first_name}, lesson complete for today. ✅$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'footer', $v$Reply 👍 to get tomorrow's reminder, or STOP to stop.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'footer' AND text = $v$Reply 👍 to get tomorrow's reminder, or STOP to stop.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'footer', $v$Send a 👍 and we'll nudge you again tomorrow. STOP to stop.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'footer' AND text = $v$Send a 👍 and we'll nudge you again tomorrow. STOP to stop.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'footer', $v$Reply with a 👍 to keep these coming. STOP to stop.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'footer' AND text = $v$Reply with a 👍 to keep these coming. STOP to stop.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'footer', $v$A quick 👍 keeps tomorrow's reminder on. STOP to stop.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'footer' AND text = $v$A quick 👍 keeps tomorrow's reminder on. STOP to stop.$v$);
