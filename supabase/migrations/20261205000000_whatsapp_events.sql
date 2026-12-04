-- WhatsApp messages and delivery updates received from Meta's webhook.
-- Only the whatsapp-webhook function (service role) writes here; RLS is on with no policies,
-- so nothing can read or write this table directly from the browser.
CREATE TABLE IF NOT EXISTS public.whatsapp_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  received_at timestamptz NOT NULL DEFAULT now(),
  happened_at timestamptz,
  kind text NOT NULL,                 -- 'message' (they wrote to us) or 'status' (sent/delivered/read/failed)
  wa_message_id text NOT NULL,
  status text NOT NULL DEFAULT '',    -- for kind = 'status'
  wa_id text,                         -- the other person's WhatsApp number
  name text,
  msg_type text,
  body text,
  phone_number_id text,
  payload jsonb,
  CONSTRAINT whatsapp_events_unique UNIQUE (kind, wa_message_id, status)
);

CREATE INDEX IF NOT EXISTS whatsapp_events_received_idx ON public.whatsapp_events (received_at DESC);
CREATE INDEX IF NOT EXISTS whatsapp_events_wa_id_idx ON public.whatsapp_events (wa_id);

ALTER TABLE public.whatsapp_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.whatsapp_events FROM anon, authenticated;
