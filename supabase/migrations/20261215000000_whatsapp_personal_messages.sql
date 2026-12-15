-- Replace the generic reminder wording with lines that use what we know about each learner:
-- the lesson they are partway through, how far along they are, their last score, how long they've been away, their streak.
-- A wording that needs something we don't know about someone is skipped for them automatically.
-- Wordings you wrote or edited in the admin panel are left alone; only the original built-in ones are switched off (not deleted).

UPDATE public.whatsapp_message_variants SET enabled = false, updated_at = now()
WHERE enabled = true AND (kind, text) IN (
  ('learning', $v$Hi {first_name}, got 3 minutes? One money lesson now and you're ahead of yesterday.$v$),
  ('learning', $v${first_name}, your future self has a request: learn one money skill today.$v$),
  ('learning', $v$Quick one, {first_name}: a 3-minute FinLit lesson is waiting for you.$v$),
  ('learning', $v$Small steps, big savings. Ready for today's lesson, {first_name}?$v$),
  ('learning', $v${first_name}, today is a good day to start your learning streak.$v$),
  ('learning', $v$Hey {first_name}! Your FinLit lesson takes less time than a cup of tea.$v$),
  ('streak', $v${first_name}, your {streak_days}-day streak is on the line! 3 minutes keeps it alive.$v$),
  ('streak', $v$Don't break the chain, {first_name}! {streak_days} days in a row, keep it going today.$v$),
  ('streak', $v${streak_days} days in a row, {first_name}. One short lesson and the streak lives on.$v$),
  ('streak', $v$Your {streak_days}-day streak is waiting for today's lesson, {first_name}.$v$),
  ('streak', $v${first_name}, you've come too far to stop at {streak_days} days. 3 minutes is all it takes.$v$),
  ('subscribe', $v$Hi {first_name}, your FinLit lessons are waiting. Unlock every lesson for K20 a month.$v$),
  ('subscribe', $v${first_name}, K20 a month opens every FinLit lesson, practice and certificate.$v$),
  ('subscribe', $v$Ready for more, {first_name}? Unlock all of FinLit for K20 a month.$v$),
  ('subscribe', $v$Your money skills are one step away, {first_name}. Unlock FinLit for K20 a month.$v$),
  ('subscribe', $v${first_name}, a small step today: unlock all FinLit lessons for K20 a month.$v$),
  ('keepalive', $v$Nice work today, {first_name}! ✅$v$),
  ('keepalive', $v$Well done, {first_name}! Today's lesson is done. ✅$v$),
  ('keepalive', $v$That's today's lesson done, {first_name}. Proud of you! ✅$v$),
  ('keepalive', $v${first_name}, lesson complete for today. ✅$v$)
);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Hi {first_name}, got 3 minutes? One lesson and you're done for today.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Hi {first_name}, got 3 minutes? One lesson and you're done for today.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v${first_name}, today's lesson is a short one. Open it whenever you've got a minute.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v${first_name}, today's lesson is a short one. Open it whenever you've got a minute.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v${first_name}, you're {percent}% through {module}. {sections_left} left, about 3 minutes.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v${first_name}, you're {percent}% through {module}. {sections_left} left, about 3 minutes.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Hey {first_name}, {module} is right where you left it. {sections_left} to go.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Hey {first_name}, {module} is right where you left it. {sections_left} to go.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v${first_name}, finish {module} today? You're already {percent}% of the way.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v${first_name}, finish {module} today? You're already {percent}% of the way.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Your {part_of_day} lesson is ready, {first_name}. {module}, {sections_left} left.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Your {part_of_day} lesson is ready, {first_name}. {module}, {sections_left} left.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$It's been {days_away} days, {first_name}. {module} is still open at {percent}%. Three minutes is enough to pick it back up.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$It's been {days_away} days, {first_name}. {module} is still open at {percent}%. Three minutes is enough to pick it back up.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Haven't seen you in {days_away} days, {first_name}. No pressure, one short lesson gets you going again.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Haven't seen you in {days_away} days, {first_name}. No pressure, one short lesson gets you going again.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$You scored {score}% on {last_module}, {first_name}. Want to build on it with the next lesson?$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$You scored {score}% on {last_module}, {first_name}. Want to build on it with the next lesson?$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Your usual {part_of_day} slot, {first_name}. Got 3 minutes for a lesson?$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Your usual {part_of_day} slot, {first_name}. Got 3 minutes for a lesson?$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v${first_name}, your {streak_days}-day streak needs today's lesson. About 3 minutes.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v${first_name}, your {streak_days}-day streak needs today's lesson. About 3 minutes.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v${streak_days}-day streak, {first_name}, and today's lesson isn't done yet. Quick one?$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v${streak_days}-day streak, {first_name}, and today's lesson isn't done yet. Quick one?$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v${first_name}, you're on a {streak_days}-day streak. {module} has {sections_left} left, a good one to finish today.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v${first_name}, you're on a {streak_days}-day streak. {module} has {sections_left} left, a good one to finish today.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v$You're on {streak_days} and your best is {best_streak}, {first_name}. Today's lesson keeps it going.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v$You're on {streak_days} and your best is {best_streak}, {first_name}. Today's lesson keeps it going.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v$Don't let today be the one you skip, {first_name}. {streak_days}-day streak, 3 minutes to keep it.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v$Don't let today be the one you skip, {first_name}. {streak_days}-day streak, 3 minutes to keep it.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v$Hi {first_name}, the free lessons are just the start. All of FinLit is K20 a month.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v$Hi {first_name}, the free lessons are just the start. All of FinLit is K20 a month.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v${first_name}, K20 a month opens every lesson, practice round and certificate.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v${first_name}, K20 a month opens every lesson, practice round and certificate.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v${first_name}, you're {percent}% through {module}. K20 a month gets you the rest of FinLit too.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v${first_name}, you're {percent}% through {module}. K20 a month gets you the rest of FinLit too.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v$You scored {score}% on {last_module}, {first_name}. Every other lesson is K20 a month.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v$You scored {score}% on {last_module}, {first_name}. Every other lesson is K20 a month.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v${first_name}, there's more waiting after {last_module}. All lessons are K20 a month.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v${first_name}, there's more waiting after {last_module}. All lessons are K20 a month.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$Nice one today, {first_name}.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$Nice one today, {first_name}.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$Done for today. See you tomorrow, {first_name}.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$Done for today. See you tomorrow, {first_name}.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v${first_name}, that's {streak_days} days in a row. Good going.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v${first_name}, that's {streak_days} days in a row. Good going.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$Lesson done, {first_name}. {module} has {sections_left} left for next time.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$Lesson done, {first_name}. {module} has {sections_left} left for next time.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$That's today sorted, {first_name}. {streak_days} days running now.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$That's today sorted, {first_name}. {streak_days} days running now.$v$);
