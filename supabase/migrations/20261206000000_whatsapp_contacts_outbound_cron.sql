-- WhatsApp: who has opted in, a record of every message we send, and the hourly reminder job.
-- Only edge functions (service role) touch these tables; RLS is on with no policies.
CREATE TABLE IF NOT EXISTS public.whatsapp_contacts (
  phone text PRIMARY KEY,                  -- digits only, with country code, e.g. 260971234567
  user_id uuid UNIQUE,                     -- the FinLit account, when we know it
  name text,
  confirmed_at timestamptz,                -- they tapped "Yes, confirm" in WhatsApp (double opt-in)
  opted_out_at timestamptz,                -- they replied STOP
  remind_learning boolean NOT NULL DEFAULT false,
  remind_subscribe boolean NOT NULL DEFAULT false,
  last_inbound_at timestamptz,             -- last time they wrote to us (opens the 24-hour reply window)
  subscribe_nudges_sent integer NOT NULL DEFAULT 0,
  last_subscribe_sent_date date,
  last_learning_sent_date date,
  asked_learning_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.whatsapp_outbound (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  wa_message_id text,
  phone text NOT NULL,
  kind text NOT NULL,                      -- optin_confirm, subscribe_reminder, streak_reminder, learning_reminder, ask_learning, admin_text, admin_template, auto_reply
  template text,
  body text,
  user_id uuid,
  sent_by uuid,                            -- the admin who sent it, if any
  error text
);
CREATE INDEX IF NOT EXISTS whatsapp_outbound_phone_idx ON public.whatsapp_outbound (phone, created_at DESC);
CREATE INDEX IF NOT EXISTS whatsapp_outbound_msg_idx ON public.whatsapp_outbound (wa_message_id);

ALTER TABLE public.whatsapp_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_outbound ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.whatsapp_contacts FROM anon, authenticated;
REVOKE ALL ON public.whatsapp_outbound FROM anon, authenticated;

-- Hourly job (same pattern as push-reminders): the function itself decides who is due at this Lusaka hour.
INSERT INTO private.job_tokens (name) VALUES ('whatsapp-reminders') ON CONFLICT DO NOTHING;

SELECT cron.schedule('finlit-whatsapp-reminders', '0 * * * *', $$
  SELECT net.http_post(
    url := 'https://jznoczszgcvusizcpzhc.supabase.co/functions/v1/whatsapp-reminders',
    headers := jsonb_build_object('Content-Type','application/json','x-job-token',(SELECT token FROM private.job_tokens WHERE name = 'whatsapp-reminders')),
    body := '{}'::jsonb
  );
$$);
