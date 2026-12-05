-- 1. Restrict admin role and profile visibility to super admins (regular admins only see facilitators and non-admin profiles)
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
CREATE POLICY "Admins can view facilitator roles"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (private.is_admin(auth.uid()) AND role = 'facilitator'::public.app_role);

DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can manage profiles" ON public.profiles;

CREATE POLICY "Super admins can manage all profiles"
  ON public.profiles
  FOR ALL
  TO authenticated
  USING (private.is_super_admin(auth.uid()))
  WITH CHECK (private.is_super_admin(auth.uid()));

CREATE POLICY "Admins can view non-admin profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (private.is_admin(auth.uid()) AND NOT private.is_admin(user_id));

CREATE POLICY "Admins can manage non-admin profiles"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (private.is_admin(auth.uid()) AND NOT private.is_admin(user_id))
  WITH CHECK (private.is_admin(auth.uid()) AND NOT private.is_admin(user_id));

-- 2. Restrict push_subscriptions.endpoint to official HTTPS browser Web Push hosts
ALTER TABLE public.push_subscriptions
  DROP CONSTRAINT IF EXISTS push_subscriptions_endpoint_allowed_host;

ALTER TABLE public.push_subscriptions
  ADD CONSTRAINT push_subscriptions_endpoint_allowed_host
  CHECK (
    length(endpoint) <= 2048
    AND endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/[^[:space:]]+$'
  );