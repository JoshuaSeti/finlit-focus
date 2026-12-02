-- Record of emails sent from the admin portal (Send Email page).
-- Only the admin-send-email function (service role) reads and writes this table;
-- RLS is on with no policies, so nobody can touch it directly from the browser.
CREATE TABLE IF NOT EXISTS public.admin_email_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_by uuid,
  sent_by_email text,
  audience text NOT NULL,
  subject text NOT NULL,
  message text NOT NULL,
  recipients text[] NOT NULL DEFAULT '{}',
  sent_count integer NOT NULL DEFAULT 0,
  failed text[] NOT NULL DEFAULT '{}'
);

ALTER TABLE public.admin_email_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_email_log FROM anon, authenticated;
