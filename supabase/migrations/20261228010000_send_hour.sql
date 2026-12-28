alter table public.whatsapp_contacts add column if not exists send_hour smallint check (send_hour between 0 and 23);
