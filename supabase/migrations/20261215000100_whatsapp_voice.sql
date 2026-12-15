-- A proper voice for the reminders: a friend texting, with some personality, not a system reading out your stats.
-- Adds two new kinds (gone a few days, gone a week or more) and switches off the previous built-in wordings (kept, not deleted).
-- Anything you wrote or edited yourself in the admin panel is left alone.

ALTER TABLE public.whatsapp_message_variants DROP CONSTRAINT IF EXISTS whatsapp_message_variants_kind_check;
ALTER TABLE public.whatsapp_message_variants ADD CONSTRAINT whatsapp_message_variants_kind_check
  CHECK (kind IN ('learning','streak','subscribe','keepalive','comeback','lapsed','footer'));

UPDATE public.whatsapp_message_variants SET enabled = false, updated_at = now()
WHERE enabled = true AND (kind, text) IN (
  ('learning', $v$Hi {first_name}, got 3 minutes? One lesson and you're done for today.$v$),
  ('learning', $v${first_name}, today's lesson is a short one. Open it whenever you've got a minute.$v$),
  ('learning', $v${first_name}, you're {percent}% through {module}. {sections_left} left, about 3 minutes.$v$),
  ('learning', $v$Hey {first_name}, {module} is right where you left it. {sections_left} to go.$v$),
  ('learning', $v${first_name}, finish {module} today? You're already {percent}% of the way.$v$),
  ('learning', $v$Your {part_of_day} lesson is ready, {first_name}. {module}, {sections_left} left.$v$),
  ('learning', $v$It's been {days_away} days, {first_name}. {module} is still open at {percent}%. Three minutes is enough to pick it back up.$v$),
  ('learning', $v$Haven't seen you in {days_away} days, {first_name}. No pressure, one short lesson gets you going again.$v$),
  ('learning', $v$You scored {score}% on {last_module}, {first_name}. Want to build on it with the next lesson?$v$),
  ('learning', $v$Your usual {part_of_day} slot, {first_name}. Got 3 minutes for a lesson?$v$),
  ('streak', $v${first_name}, your {streak_days}-day streak needs today's lesson. About 3 minutes.$v$),
  ('streak', $v${streak_days}-day streak, {first_name}, and today's lesson isn't done yet. Quick one?$v$),
  ('streak', $v${first_name}, you're on a {streak_days}-day streak. {module} has {sections_left} left, a good one to finish today.$v$),
  ('streak', $v$You're on {streak_days} and your best is {best_streak}, {first_name}. Today's lesson keeps it going.$v$),
  ('streak', $v$Don't let today be the one you skip, {first_name}. {streak_days}-day streak, 3 minutes to keep it.$v$),
  ('subscribe', $v$Hi {first_name}, the free lessons are just the start. All of FinLit is K20 a month.$v$),
  ('subscribe', $v${first_name}, K20 a month opens every lesson, practice round and certificate.$v$),
  ('subscribe', $v${first_name}, you're {percent}% through {module}. K20 a month gets you the rest of FinLit too.$v$),
  ('subscribe', $v$You scored {score}% on {last_module}, {first_name}. Every other lesson is K20 a month.$v$),
  ('subscribe', $v${first_name}, there's more waiting after {last_module}. All lessons are K20 a month.$v$),
  ('keepalive', $v$Nice one today, {first_name}.$v$),
  ('keepalive', $v$Done for today. See you tomorrow, {first_name}.$v$),
  ('keepalive', $v${first_name}, that's {streak_days} days in a row. Good going.$v$),
  ('keepalive', $v$Lesson done, {first_name}. {module} has {sections_left} left for next time.$v$),
  ('keepalive', $v$That's today sorted, {first_name}. {streak_days} days running now.$v$)
);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v${first_name}. Three minutes. One lesson. Then go back to your day feeling quietly smug about it.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v${first_name}. Three minutes. One lesson. Then go back to your day feeling quietly smug about it.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Hey {first_name}, I'm not saying your money fixes itself in 3 minutes. I'm saying it's a start.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Hey {first_name}, I'm not saying your money fixes itself in 3 minutes. I'm saying it's a start.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Quick question, {first_name}: do you know where your money went this week? No? Today's lesson helps with that, and it's short.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Quick question, {first_name}: do you know where your money went this week? No? Today's lesson helps with that, and it's short.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v${first_name}, today's homework is the good kind. Short, useful, and nobody's marking it.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v${first_name}, today's homework is the good kind. Short, useful, and nobody's marking it.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Be honest, {first_name}, you were scrolling anyway. Trade 3 minutes of it for a lesson?$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Be honest, {first_name}, you were scrolling anyway. Trade 3 minutes of it for a lesson?$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$I saved you a seat, {first_name}. Today's lesson is 3 minutes and your wallet will thank you.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$I saved you a seat, {first_name}. Today's lesson is 3 minutes and your wallet will thank you.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v${first_name}, nobody gets good with money by accident. Three minutes today?$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v${first_name}, nobody gets good with money by accident. Three minutes today?$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Psst, {first_name}. Lesson time. I'll wait.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Psst, {first_name}. Lesson time. I'll wait.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$One small lesson today, {first_name}. Tomorrow you'll be the person who already knows this stuff.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$One small lesson today, {first_name}. Tomorrow you'll be the person who already knows this stuff.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Good {part_of_day}, {first_name}. One lesson, then the rest of your day is yours.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Good {part_of_day}, {first_name}. One lesson, then the rest of your day is yours.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v${first_name}, {module} is still sitting there at {percent}%. Let's finish what we started.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v${first_name}, {module} is still sitting there at {percent}%. Let's finish what we started.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Just {sections_left} left in {module}, {first_name}. Very winnable.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Just {sections_left} left in {module}, {first_name}. Very winnable.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v${score}% on {last_module}, {first_name}. I haven't forgotten. Ready for the next one?$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v${score}% on {last_module}, {first_name}. I haven't forgotten. Ready for the next one?$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v${first_name}, your {streak_days}-day streak is looking at me nervously. Please don't make this weird. 3 minutes.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v${first_name}, your {streak_days}-day streak is looking at me nervously. Please don't make this weird. 3 minutes.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v$Hey {first_name}, I've put a lot of emotional energy into that {streak_days}-day streak. Don't let me down.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v$Hey {first_name}, I've put a lot of emotional energy into that {streak_days}-day streak. Don't let me down.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v$Do not let today be the day, {first_name}. {streak_days}-day streak, one short lesson from safe.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v$Do not let today be the day, {first_name}. {streak_days}-day streak, one short lesson from safe.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v$I'll only say this once, {first_name} (I'll say it again tomorrow): that {streak_days}-day streak needs today's lesson.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v$I'll only say this once, {first_name} (I'll say it again tomorrow): that {streak_days}-day streak needs today's lesson.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v$Your {streak_days}-day streak and I are both waiting, {first_name}. No pressure. Some pressure.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v$Your {streak_days}-day streak and I are both waiting, {first_name}. No pressure. Some pressure.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v$A {streak_days}-day streak is not nothing, {first_name}. Protect it. 3 minutes.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v$A {streak_days}-day streak is not nothing, {first_name}. Protect it. 3 minutes.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v$You're on {streak_days} and your record is {best_streak}, {first_name}. Today's a good day to chase it.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v$You're on {streak_days} and your record is {best_streak}, {first_name}. Today's a good day to chase it.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v$Quick one, {first_name}: just {sections_left} left in {module}. Do a bit today and the streak lives.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v$Quick one, {first_name}: just {sections_left} left in {module}. Do a bit today and the streak lives.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'comeback', $v${first_name}, it's been a few days. I'm not mad. I'm a little bit mad. Come back for 3 minutes?$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'comeback' AND text = $v${first_name}, it's been a few days. I'm not mad. I'm a little bit mad. Come back for 3 minutes?$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'comeback', $v$Hey stranger. Your lessons miss you, {first_name}. I miss you. The lessons especially.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'comeback' AND text = $v$Hey stranger. Your lessons miss you, {first_name}. I miss you. The lessons especially.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'comeback', $v$Did something happen, {first_name}? No judgement. If life got busy, one short lesson gets you back in.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'comeback' AND text = $v$Did something happen, {first_name}? No judgement. If life got busy, one short lesson gets you back in.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'comeback', $v$Remember me, {first_name}? Your friendly money buddy. I've got a short lesson with your name on it.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'comeback' AND text = $v$Remember me, {first_name}? Your friendly money buddy. I've got a short lesson with your name on it.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'comeback', $v$Small lesson, big comeback, {first_name}. 3 minutes and you're back in the game.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'comeback' AND text = $v$Small lesson, big comeback, {first_name}. 3 minutes and you're back in the game.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'comeback', $v$I kept your place, {first_name}. {module} is right where you left it.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'comeback' AND text = $v$I kept your place, {first_name}. {module} is right where you left it.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'comeback', $v$It's been {days_away} days, {first_name}. Not judging, just counting. One lesson?$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'comeback' AND text = $v$It's been {days_away} days, {first_name}. Not judging, just counting. One lesson?$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'comeback', $v$No lecture, {first_name}. Just one 3-minute lesson to get your rhythm back.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'comeback' AND text = $v$No lecture, {first_name}. Just one 3-minute lesson to get your rhythm back.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'lapsed', $v${first_name}, it's been over a week. Everything okay? Whenever you're ready, one tiny lesson is all it takes to come back.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'lapsed' AND text = $v${first_name}, it's been over a week. Everything okay? Whenever you're ready, one tiny lesson is all it takes to come back.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'lapsed', $v$I'll be honest, {first_name}, I've started talking to your unfinished lessons. Please come back.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'lapsed' AND text = $v$I'll be honest, {first_name}, I've started talking to your unfinished lessons. Please come back.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'lapsed', $v$This is me quietly leaving the door open, {first_name}. One short lesson and you're back.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'lapsed' AND text = $v$This is me quietly leaving the door open, {first_name}. One short lesson and you're back.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'lapsed', $v$Long time, {first_name}. No guilt. Money habits can restart in 3 minutes.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'lapsed' AND text = $v$Long time, {first_name}. No guilt. Money habits can restart in 3 minutes.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'lapsed', $v$Your lessons are still here, {first_name}. Still short, still judgement-free. Come when you can.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'lapsed' AND text = $v$Your lessons are still here, {first_name}. Still short, still judgement-free. Come when you can.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'lapsed', $v$It's been {days_away} days, {first_name}. I'm still here when you're ready. No lecture, I promise.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'lapsed' AND text = $v$It's been {days_away} days, {first_name}. I'm still here when you're ready. No lecture, I promise.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'lapsed', $v$Haven't heard from you in a while, {first_name}, so I'm just saying: you can restart any time. Even today.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'lapsed' AND text = $v$Haven't heard from you in a while, {first_name}, so I'm just saying: you can restart any time. Even today.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v${first_name}, the free lessons were the starter. The main meal is K20 a month.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v${first_name}, the free lessons were the starter. The main meal is K20 a month.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v$Real talk, {first_name}: K20 a month gets you every lesson, every practice round and a certificate. That's it. No tricks.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v$Real talk, {first_name}: K20 a month gets you every lesson, every practice round and a certificate. That's it. No tricks.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v$If the free lessons helped even a little, {first_name}, the rest are K20 a month. Worth a look?$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v$If the free lessons helped even a little, {first_name}, the rest are K20 a month. Worth a look?$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v$K20 a month. Every lesson. A certificate with your name on it. Your call, {first_name}.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v$K20 a month. Every lesson. A certificate with your name on it. Your call, {first_name}.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v$You're {percent}% through {module}, {first_name}. Finishing it, and everything after, is K20 a month.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v$You're {percent}% through {module}, {first_name}. Finishing it, and everything after, is K20 a month.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v${score}% on {last_module}, {first_name}. The rest of FinLit is K20 a month if you want more.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v${score}% on {last_module}, {first_name}. The rest of FinLit is K20 a month if you want more.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v$Quick thing, {first_name}: all of FinLit is K20 a month. If now's not the time, no stress.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v$Quick thing, {first_name}: all of FinLit is K20 a month. If now's not the time, no stress.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v$A certificate with your name on it comes with K20 a month, {first_name}.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v$A certificate with your name on it comes with K20 a month, {first_name}.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$That's today done, {first_name}. Go enjoy the rest of it.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$That's today done, {first_name}. Go enjoy the rest of it.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$Look at you, {first_name}. Lesson done. I'm telling nobody, but I'm impressed.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$Look at you, {first_name}. Lesson done. I'm telling nobody, but I'm impressed.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v${streak_days} days in a row, {first_name}. Quietly iconic.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v${streak_days} days in a row, {first_name}. Quietly iconic.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$Done and dusted, {first_name}. See you tomorrow?$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$Done and dusted, {first_name}. See you tomorrow?$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$Nice one, {first_name}. Your money brain got a workout today.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$Nice one, {first_name}. Your money brain got a workout today.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$Just {sections_left} left in {module}, {first_name}. Easy win waiting for tomorrow.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$Just {sections_left} left in {module}, {first_name}. Easy win waiting for tomorrow.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$Lesson done. You're allowed to feel good about that, {first_name}.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$Lesson done. You're allowed to feel good about that, {first_name}.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$Good work today, {first_name}. That's how it starts.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$Good work today, {first_name}. That's how it starts.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'footer', $v$Reply 👍 and I'll keep the reminders coming. STOP if you've had enough.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'footer' AND text = $v$Reply 👍 and I'll keep the reminders coming. STOP if you've had enough.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'footer', $v$Send a 👍 so I know you're still there. STOP to stop.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'footer' AND text = $v$Send a 👍 so I know you're still there. STOP to stop.$v$);
