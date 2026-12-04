-- A missed day pauses WhatsApp reminders until the person sends START again.
ALTER TABLE public.whatsapp_contacts ADD COLUMN IF NOT EXISTS paused_at timestamptz;
