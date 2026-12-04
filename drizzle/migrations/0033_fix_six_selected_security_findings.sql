-- 1. Enforce unexpired lesson_access on direct reads of the modules storage bucket
DROP POLICY IF EXISTS "Read published module files" ON storage.objects;
CREATE POLICY "Read published module files" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'modules'
  AND (
    private.is_admin((SELECT auth.uid()))
    OR (
      EXISTS (
        SELECT 1
        FROM public.learning_modules m
        WHERE m.is_published
          AND m.storage_path = objects.name
      )
      AND EXISTS (
        SELECT 1
        FROM public.lesson_access a
        WHERE a.user_id = (SELECT auth.uid())
          AND a.expires_at > now()
      )
    )
  )
);

-- 2. Restrict add_friend to public profiles and do not disclose another learner's friendship row
CREATE OR REPLACE FUNCTION public.add_friend(p_profile uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  u uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in first' USING ERRCODE = '42501';
  END IF;
  SELECT user_id INTO u
  FROM public.profiles
  WHERE id = p_profile
    AND coalesce(show_publicly, false) = true;
  IF u IS NULL OR u = auth.uid() THEN
    RAISE EXCEPTION 'Not found' USING ERRCODE = 'P0002';
  END IF;
  INSERT INTO public.learner_friends (user_id, friend_id)
  VALUES (auth.uid(), u)
  ON CONFLICT DO NOTHING;
  RETURN jsonb_build_object('ok', true);
END
$function$;

REVOKE ALL ON FUNCTION public.add_friend(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.add_friend(uuid) TO authenticated, service_role;

-- 3. Move placement questions, answer keys, and randomized sessions into private schema
CREATE TABLE IF NOT EXISTS private.placement_questions (
  q_key text PRIMARY KEY,
  sort_order integer NOT NULL UNIQUE,
  stage text NOT NULL CHECK (stage IN ('scenario', 'allocation', 'reality')),
  group_id text NOT NULL CHECK (group_id IN ('group-0', 'group-1', 'group-2', 'group-3', 'group-4')),
  prompt text NOT NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS private.placement_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  option_order jsonb NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  submitted_at timestamp with time zone
);

CREATE INDEX IF NOT EXISTS placement_sessions_user_idx
  ON private.placement_sessions (user_id, created_at DESC);

REVOKE ALL ON private.placement_questions, private.placement_sessions FROM PUBLIC, anon, authenticated;
GRANT ALL ON private.placement_questions, private.placement_sessions TO service_role;

INSERT INTO private.placement_questions (q_key, sort_order, stage, group_id, prompt, options)
VALUES
  ('q2', 1, 'scenario', 'group-1', 'You receive an unexpected K500. What do you do first?', '[
    {"id":"a","text":"Put most of it away into savings or reserve","prudent":true,"points":{"SAV":3,"PLN":2}},
    {"id":"b","text":"Use it to pay down a pending debt or bill","prudent":true,"points":{"PLN":3}},
    {"id":"c","text":"Share some with family or friends who need it","prudent":false,"points":{"GEN":2,"IMP":1}},
    {"id":"d","text":"Buy something I''ve wanted for a while","prudent":false,"points":{"IMP":3}}
  ]'::jsonb),
  ('q3', 2, 'scenario', 'group-1', 'A friend asks to borrow K300 and says they will pay back "soon."', '[
    {"id":"a","text":"I lend it and agree on a clear date to be repaid","prudent":true,"points":{"GEN":2,"PLN":2}},
    {"id":"b","text":"I lend only half to protect my own cash balance","prudent":true,"points":{"GEN":1,"PLN":2}},
    {"id":"c","text":"I say no politely because I have no spare funds","prudent":false,"points":{"SAV":1}},
    {"id":"d","text":"I lend it and don''t expect it back","prudent":false,"points":{"GEN":3}}
  ]'::jsonb),
  ('q4', 3, 'allocation', 'group-1', 'You earn an unexpected K5,000 bonus or profit.', '[]'::jsonb),
  ('q6', 4, 'scenario', 'group-2', 'You come into K50,000 lump sum. What happens in the first week?', '[
    {"id":"a","text":"I put it in a safe place (bank, T-bills) and take time to plan","prudent":true,"points":{"SAV":3,"PLN":3}},
    {"id":"b","text":"I start or expand a business immediately","prudent":false,"points":{"RSK":3,"PLN":1}},
    {"id":"c","text":"I help family members and clear outstanding debts","prudent":false,"points":{"GEN":3,"PLN":1}},
    {"id":"d","text":"I buy the things I''ve wanted for a long time","prudent":false,"points":{"IMP":3}}
  ]'::jsonb),
  ('q7', 5, 'scenario', 'group-0', 'Someone you trust says: "Put in K2,000 and get K3,000 back in 30 days. Guaranteed."', '[
    {"id":"a","text":"I ask who regulates it and how returns are made, then decide","prudent":true,"points":{"PLN":2}},
    {"id":"b","text":"I ask friends who already joined if they got paid","prudent":false,"points":{"SCM":2}},
    {"id":"c","text":"I try with a small amount first to test it","prudent":false,"points":{"SCM":2,"RSK":2}},
    {"id":"d","text":"I put in the money right away—guaranteed returns are rare","prudent":false,"points":{"SCM":3,"RSK":3}}
  ]'::jsonb),
  ('q8', 6, 'scenario', 'group-3', 'A relative passes away and the family expects funeral contributions.', '[
    {"id":"a","text":"I give the amount I have budgeted for emergency family contributions","prudent":true,"points":{"GEN":2,"PLN":2}},
    {"id":"b","text":"I give a smaller realistic amount and explain my limits","prudent":true,"points":{"GEN":1}},
    {"id":"c","text":"I give whatever amount is asked, even if it hurts my budget","prudent":false,"points":{"GEN":3}},
    {"id":"d","text":"I borrow money so I can give the expected amount","prudent":false,"points":{"GEN":3},"flag_debt":true}
  ]'::jsonb),
  ('q9', 7, 'scenario', 'group-0', 'Where do you mostly keep money you want to save?', '[
    {"id":"a","text":"A formal bank account or Treasury bill","prudent":true,"points":{"SAV":3}},
    {"id":"b","text":"A chilimba (rotating village banking group)","prudent":true,"points":{"SAV":2,"PLN":1}},
    {"id":"c","text":"A mobile money wallet (MTN or Airtel Money)","prudent":false,"points":{"SAV":1}},
    {"id":"d","text":"Cash at home","prudent":false,"points":{"SAV":1}},
    {"id":"e","text":"I don''t save right now","prudent":false,"points":{"IMP":1}}
  ]'::jsonb),
  ('q10', 8, 'scenario', 'group-1', 'Have you ever borrowed from kaloba (informal high-interest lenders)?', '[
    {"id":"a","text":"Never","prudent":true,"points":{"PLN":3}},
    {"id":"b","text":"Once, in a real emergency","prudent":true,"points":{"PLN":2}},
    {"id":"c","text":"A few times when times were hard","prudent":false,"points":{"PLN":1},"flag_debt":true},
    {"id":"d","text":"Often—it helps me bridge month-to-month","prudent":false,"points":{"IMP":1},"flag_debt":true}
  ]'::jsonb),
  ('q11', 9, 'scenario', 'group-1', 'How do you keep track of where your money goes each month?', '[
    {"id":"a","text":"I write down or record every significant expense","prudent":true,"points":{"PLN":3}},
    {"id":"b","text":"I check my balance on my phone regularly","prudent":true,"points":{"PLN":1}},
    {"id":"c","text":"Only when the money runs low","prudent":false,"points":{}},
    {"id":"d","text":"I don''t track it","prudent":false,"points":{"IMP":1}}
  ]'::jsonb),
  ('q12', 10, 'scenario', 'group-1', 'It''s the day before payday and you are completely out of money.', '[
    {"id":"a","text":"This doesn''t happen because I always maintain a reserve buffer","prudent":true,"points":{"PLN":3,"SAV":3}},
    {"id":"b","text":"I freeze all spending and wait for payday","prudent":true,"points":{"PLN":2}},
    {"id":"c","text":"I do a small quick side hustle or sell something","prudent":false,"points":{"PLN":2,"RSK":1}},
    {"id":"d","text":"I borrow from friends or a lender to get through","prudent":false,"points":{},"flag_debt":true}
  ]'::jsonb),
  ('q13', 11, 'scenario', 'group-2', 'Friends around you are spending heavily on things you cannot afford.', '[
    {"id":"a","text":"It doesn''t affect me—I stick to my own pace","prudent":true,"points":{}},
    {"id":"b","text":"I ask how they afford it and learn from their habits","prudent":true,"points":{"PLN":1}},
    {"id":"c","text":"I feel the pressure strongly but hold back","prudent":false,"points":{"IMP":1}},
    {"id":"d","text":"I try to match them so I do not feel left out","prudent":false,"points":{"IMP":3}}
  ]'::jsonb),
  ('q14', 12, 'scenario', 'group-4', 'Would you rather have K1,000 today, or K1,500 guaranteed in three months?', '[
    {"id":"a","text":"K1,500 in three months (50% return)","prudent":true,"points":{"PLN":2,"SAV":1}},
    {"id":"b","text":"Depends strictly on whether I have an urgent bill right now","prudent":false,"points":{"PLN":1}},
    {"id":"c","text":"K1,000 today—money today is always better","prudent":false,"points":{"IMP":3}}
  ]'::jsonb),
  ('q15', 13, 'reality', 'group-2', 'In the last 30 days, did you actually put any money into savings?', '[
    {"id":"a","text":"Yes, I saved money","prudent":true,"points":{"SAV":3,"PLN":1}},
    {"id":"b","text":"No, I did not save","prudent":false,"points":{}}
  ]'::jsonb),
  ('q16', 14, 'reality', 'group-3', 'In the last 30 days, did you lend money you didn''t expect back, or give money you couldn''t really afford?', '[
    {"id":"a","text":"No, I stayed within my limits","prudent":true,"points":{}},
    {"id":"b","text":"Yes, I gave or lent beyond my comfort","prudent":false,"points":{"GEN":3}}
  ]'::jsonb),
  ('q17', 15, 'reality', 'group-4', 'In the last 30 days, did you buy something over K200 that was completely unplanned?', '[
    {"id":"a","text":"No, all purchases over K200 were budgeted","prudent":true,"points":{"PLN":1}},
    {"id":"b","text":"Yes, I made an unplanned purchase over K200","prudent":false,"points":{"IMP":3}}
  ]'::jsonb)
ON CONFLICT (q_key) DO UPDATE
  SET sort_order = EXCLUDED.sort_order,
      stage = EXCLUDED.stage,
      group_id = EXCLUDED.group_id,
      prompt = EXCLUDED.prompt,
      options = EXCLUDED.options;

CREATE OR REPLACE FUNCTION public.start_placement_session()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  q record;
  v_ids jsonb;
  v_texts jsonb;
  v_order jsonb := '{}'::jsonb;
  v_questions jsonb := '[]'::jsonb;
  v_session_id uuid;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Sign in required' USING ERRCODE = '42501';
  END IF;

  IF NOT private.is_admin(uid)
     AND EXISTS (SELECT 1 FROM public.placement_results WHERE user_id = uid AND server_scored)
     AND NOT EXISTS (SELECT 1 FROM public.lesson_access WHERE user_id = uid AND expires_at > now()) THEN
    RAISE EXCEPTION 'Paid access required for retakes' USING ERRCODE = '42501';
  END IF;

  FOR q IN
    SELECT q_key, stage, prompt, options
    FROM private.placement_questions
    ORDER BY sort_order
  LOOP
    IF q.stage = 'allocation' THEN
      v_questions := v_questions || jsonb_build_array(
        jsonb_build_object('key', q.q_key, 'stage', q.stage, 'prompt', q.prompt, 'options', '[]'::jsonb)
      );
    ELSE
      SELECT
        jsonb_agg(s.opt_id ORDER BY s.rn),
        jsonb_agg(s.opt_text ORDER BY s.rn)
      INTO v_ids, v_texts
      FROM (
        SELECT
          elem ->> 'id' AS opt_id,
          elem ->> 'text' AS opt_text,
          row_number() OVER (ORDER BY gen_random_uuid()) AS rn
        FROM jsonb_array_elements(q.options) AS elem
      ) s;

      v_order := v_order || jsonb_build_object(q.q_key, v_ids);
      v_questions := v_questions || jsonb_build_array(
        jsonb_build_object('key', q.q_key, 'stage', q.stage, 'prompt', q.prompt, 'options', v_texts)
      );
    END IF;
  END LOOP;

  INSERT INTO private.placement_sessions (user_id, option_order)
  VALUES (uid, v_order)
  RETURNING id INTO v_session_id;

  RETURN jsonb_build_object('session_id', v_session_id, 'questions', v_questions);
END
$function$;

REVOKE ALL ON FUNCTION public.start_placement_session() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_placement_session() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.submit_placement_session(
  p_session_id uuid,
  p_choices jsonb,
  p_allocations jsonb
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  v_sess private.placement_sessions;
  q record;
  v_choice_raw text;
  v_idx integer;
  v_order_arr jsonb;
  v_opt_id text;
  v_opt jsonb;
  v_mult integer;
  v_sav integer;
  v_fam integer;
  v_wnt integer;
  v_inv integer;
  v_dbt integer;
  v_g text;
  v_c jsonb := '{"group-0":0,"group-1":0,"group-2":0,"group-3":0,"group-4":0}'::jsonb;
  v_t jsonb := '{"group-0":0,"group-1":0,"group-2":0,"group-3":0,"group-4":0}'::jsonb;
  v_traits jsonb := '{"IMP":0,"GEN":0,"SCM":0,"RSK":0,"PLN":0,"SAV":0}'::jsonb;
  v_has_debt boolean := false;
  v_scores jsonb := '{}'::jsonb;
  v_correct integer := 0;
  v_start_group text := NULL;
  v_gc integer;
  v_gt integer;
  v_tk text;
  v_tv integer;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Sign in required' USING ERRCODE = '42501';
  END IF;

  IF p_session_id IS NULL
     OR p_choices IS NULL OR jsonb_typeof(p_choices) <> 'object'
     OR p_allocations IS NULL OR jsonb_typeof(p_allocations) <> 'object' THEN
    RAISE EXCEPTION 'Invalid placement submission';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(uid::text, 0));

  IF NOT private.is_admin(uid)
     AND EXISTS (SELECT 1 FROM public.placement_results WHERE user_id = uid AND server_scored)
     AND NOT EXISTS (SELECT 1 FROM public.lesson_access WHERE user_id = uid AND expires_at > now()) THEN
    RAISE EXCEPTION 'Paid access required for retakes' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_sess
  FROM private.placement_sessions
  WHERE id = p_session_id
    AND user_id = uid
    AND submitted_at IS NULL
    AND created_at > now() - interval '2 hours'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or expired placement session';
  END IF;

  IF NOT (
    coalesce(p_allocations ->> 'savings', '') ~ '^[0-9]+$' AND
    coalesce(p_allocations ->> 'family', '') ~ '^[0-9]+$' AND
    coalesce(p_allocations ->> 'wants', '') ~ '^[0-9]+$' AND
    coalesce(p_allocations ->> 'investing', '') ~ '^[0-9]+$' AND
    coalesce(p_allocations ->> 'debts', '') ~ '^[0-9]+$'
  ) THEN
    RAISE EXCEPTION 'Invalid allocation values';
  END IF;

  v_sav := (p_allocations ->> 'savings')::integer;
  v_fam := (p_allocations ->> 'family')::integer;
  v_wnt := (p_allocations ->> 'wants')::integer;
  v_inv := (p_allocations ->> 'investing')::integer;
  v_dbt := (p_allocations ->> 'debts')::integer;

  IF v_sav < 0 OR v_fam < 0 OR v_wnt < 0 OR v_inv < 0 OR v_dbt < 0
     OR (v_sav + v_fam + v_wnt + v_inv + v_dbt) <> 100 THEN
    RAISE EXCEPTION 'Allocation percentages must sum to 100';
  END IF;

  v_traits := jsonb_build_object(
    'IMP', least(3, v_wnt / 10),
    'GEN', least(3, v_fam / 10),
    'SCM', 0,
    'RSK', least(3, v_inv / 10),
    'PLN', CASE WHEN (v_sav + v_dbt) >= 40 THEN 2 ELSE 0 END,
    'SAV', least(3, v_sav / 10)
  );

  FOR q IN
    SELECT q_key, stage, group_id, options
    FROM private.placement_questions
    ORDER BY sort_order
  LOOP
    v_t := jsonb_set(v_t, ARRAY[q.group_id], to_jsonb((v_t ->> q.group_id)::integer + 1));

    IF q.stage = 'allocation' THEN
      IF (v_sav + v_dbt) >= 40 THEN
        v_c := jsonb_set(v_c, ARRAY[q.group_id], to_jsonb((v_c ->> q.group_id)::integer + 1));
      END IF;
    ELSE
      v_choice_raw := p_choices ->> q.q_key;
      IF v_choice_raw IS NULL OR v_choice_raw !~ '^[0-9]+$' THEN
        RAISE EXCEPTION 'Missing or invalid answer';
      END IF;
      v_idx := v_choice_raw::integer;
      v_order_arr := v_sess.option_order -> q.q_key;
      IF v_order_arr IS NULL OR v_idx < 0 OR v_idx >= jsonb_array_length(v_order_arr) THEN
        RAISE EXCEPTION 'Answer index out of range';
      END IF;

      v_opt_id := v_order_arr ->> v_idx;
      SELECT elem INTO v_opt
      FROM jsonb_array_elements(q.options) AS elem
      WHERE elem ->> 'id' = v_opt_id
      LIMIT 1;

      IF v_opt IS NULL THEN
        RAISE EXCEPTION 'Invalid answer option';
      END IF;

      IF coalesce((v_opt ->> 'prudent')::boolean, false) THEN
        v_c := jsonb_set(v_c, ARRAY[q.group_id], to_jsonb((v_c ->> q.group_id)::integer + 1));
      END IF;

      IF coalesce((v_opt ->> 'flag_debt')::boolean, false) THEN
        v_has_debt := true;
      END IF;

      v_mult := CASE WHEN q.stage = 'reality' THEN 2 ELSE 1 END;
      FOREACH v_tk IN ARRAY ARRAY['IMP', 'GEN', 'SCM', 'RSK', 'PLN', 'SAV'] LOOP
        v_tv := coalesce(((v_opt -> 'points') ->> v_tk)::integer, 0) * v_mult;
        IF v_tv <> 0 THEN
          v_traits := jsonb_set(v_traits, ARRAY[v_tk], to_jsonb((v_traits ->> v_tk)::integer + v_tv));
        END IF;
      END LOOP;
    END IF;
  END LOOP;

  UPDATE private.placement_sessions
  SET submitted_at = now()
  WHERE id = p_session_id;

  FOREACH v_g IN ARRAY ARRAY['group-0', 'group-1', 'group-2', 'group-3', 'group-4'] LOOP
    v_gc := (v_c ->> v_g)::integer;
    v_gt := (v_t ->> v_g)::integer;
    v_correct := v_correct + v_gc;
    v_scores := v_scores || jsonb_build_object(v_g, jsonb_build_object('c', v_gc, 't', v_gt));
    IF v_start_group IS NULL AND v_gt > 0 AND v_gc::numeric / v_gt < 0.66 THEN
      v_start_group := v_g;
    END IF;
  END LOOP;

  v_start_group := coalesce(v_start_group, 'group-4');

  INSERT INTO public.placement_results (user_id, scores, start_group, correct, total, server_scored)
  VALUES (uid, v_scores, v_start_group, v_correct, 15, true);

  RETURN jsonb_build_object(
    'scores', v_scores,
    'start_group', v_start_group,
    'correct', v_correct,
    'total', 15,
    'raw_traits', v_traits,
    'has_debt_flag', v_has_debt
  );
END
$function$;

REVOKE ALL ON FUNCTION public.submit_placement_session(uuid, jsonb, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_placement_session(uuid, jsonb, jsonb) TO authenticated, service_role;

-- Disable and revoke the legacy all-zero-accepting submit_placement(integer[]) RPC
CREATE OR REPLACE FUNCTION public.submit_placement(p_answers integer[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RAISE EXCEPTION 'Use start_placement_session and submit_placement_session' USING ERRCODE = '42501';
END
$function$;

REVOKE ALL ON FUNCTION public.submit_placement(integer[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_placement(integer[]) TO service_role;

-- 4. Convert stored 10-year signed URLs on team_members to opaque team-photo references
UPDATE public.team_members
SET image_url = 'team-photo:' || regexp_replace(
  split_part(image_url, '?', 1),
  '^https?://[^/]+/storage/v1/object/sign/team-photos/',
  ''
)
WHERE image_url ~ '^https?://[^/]+/storage/v1/object/sign/team-photos/[^/?#]+(\?.*)?$';

UPDATE public.team_members
SET gallery = (
  SELECT coalesce(jsonb_agg(
    CASE
      WHEN jsonb_typeof(elem) = 'object'
        AND (elem ->> 'url') ~ '^https?://[^/]+/storage/v1/object/sign/team-photos/[^/?#]+(\?.*)?$'
      THEN jsonb_set(
        elem,
        '{url}',
        to_jsonb(
          'team-photo:' || regexp_replace(
            split_part(elem ->> 'url', '?', 1),
            '^https?://[^/]+/storage/v1/object/sign/team-photos/',
            ''
          )
        )
      )
      ELSE elem
    END
  ), '[]'::jsonb)
  FROM jsonb_array_elements(gallery) AS elem
)
WHERE jsonb_typeof(gallery) = 'array'
  AND gallery::text LIKE '%/storage/v1/object/sign/team-photos/%';
