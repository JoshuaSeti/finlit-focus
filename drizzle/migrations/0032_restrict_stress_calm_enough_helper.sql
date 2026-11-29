CREATE OR REPLACE FUNCTION public.stress_calm_enough(p uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SECURITY INVOKER
 SET search_path TO 'public'
AS $function$
  SELECT coalesce((SELECT stress FROM public.sim_profiles WHERE id = p), 0) < public.sim_cfg('stress_overload_at', 60)
$function$;

REVOKE ALL ON FUNCTION public.stress_calm_enough(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.stress_calm_enough(uuid) TO service_role;