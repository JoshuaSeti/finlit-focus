-- =====================================================================================
-- Fin: per-learner prompt limits + admin-managed reference documents (tax codes, etc.)
-- =====================================================================================

-- ---- 1. Usage counters ---------------------------------------------------------------
-- bucket = 'free-lifetime'  -> a free learner's lifetime prompts
--          'day:YYYY-MM-DD' -> a paid learner's prompts for that (Lusaka) day
--          'global:YYYY-MM-DD' (user_id = all-zero uuid) -> optional site-wide daily ceiling
CREATE TABLE public.fin_usage (
  user_id    uuid        NOT NULL,
  bucket     text        NOT NULL,
  count      integer     NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, bucket)
);
ALTER TABLE public.fin_usage ENABLE ROW LEVEL SECURITY;
-- No policies on purpose: browsers can never read or change counters. Only edge functions
-- (service role) touch this table, through the two functions below.

-- Atomically spend one prompt. Returns the new count, or -1 when the limit is already reached.
-- One INSERT .. ON CONFLICT statement, so two simultaneous requests can't both slip under the limit.
CREATE OR REPLACE FUNCTION public.fin_use_prompt(p_user uuid, p_bucket text, p_limit integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v integer;
BEGIN
  IF p_limit IS NULL OR p_limit <= 0 THEN RETURN -1; END IF;
  INSERT INTO public.fin_usage AS u (user_id, bucket, count)
  VALUES (p_user, p_bucket, 1)
  ON CONFLICT (user_id, bucket)
  DO UPDATE SET count = u.count + 1, updated_at = now()
  WHERE u.count < p_limit
  RETURNING u.count INTO v;
  RETURN COALESCE(v, -1);
END;
$$;

-- Give a prompt back (used when Google fails, so a learner never loses a prompt to an outage).
CREATE OR REPLACE FUNCTION public.fin_refund_prompt(p_user uuid, p_bucket text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.fin_usage SET count = GREATEST(count - 1, 0), updated_at = now()
  WHERE user_id = p_user AND bucket = p_bucket;
$$;

REVOKE ALL ON FUNCTION public.fin_use_prompt(uuid, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fin_refund_prompt(uuid, text)       FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fin_use_prompt(uuid, text, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.fin_refund_prompt(uuid, text)       TO service_role;

-- ---- 2. Reference documents ----------------------------------------------------------
CREATE TABLE public.fin_sources (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  title       text        NOT NULL,
  description text,
  storage_path text       NOT NULL,
  file_name   text        NOT NULL,
  mime_type   text        NOT NULL,
  size_bytes  bigint,
  enabled     boolean     NOT NULL DEFAULT true,
  sync_status text        NOT NULL DEFAULT 'pending',   -- pending | synced | failed | disabled
  sync_error  text,
  synced_at   timestamptz,
  created_by  uuid,
  created_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.fin_sources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage Fin sources" ON public.fin_sources
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'));

-- Private bucket for the uploaded files (admins only; learners never read the raw files)
INSERT INTO storage.buckets (id, name, public)
VALUES ('fin-sources', 'fin-sources', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Admins manage Fin source files" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'fin-sources' AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin')))
  WITH CHECK (bucket_id = 'fin-sources' AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin')));
