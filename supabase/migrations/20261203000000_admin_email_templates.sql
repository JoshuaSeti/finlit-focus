-- Saved email templates for the admin portal (Send Email page).
-- Only the admin-send-email function (service role) reads and writes this table;
-- RLS is on with no policies, so nobody can touch it directly from the browser.
CREATE TABLE IF NOT EXISTS public.admin_email_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by_email text,
  name text NOT NULL,
  format text NOT NULL DEFAULT 'branded',
  subject text NOT NULL,
  message text NOT NULL,
  button_text text,
  button_url text
);

ALTER TABLE public.admin_email_templates ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_email_templates FROM anon, authenticated;
