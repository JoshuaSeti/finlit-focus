-- Messages are now sent exactly as written: no link or reply line is added at the end any more.
-- Each message below is complete, with its own ending, so no two have to look alike. The link is just finlit-zm.org.
-- Switches off the previous built-in wordings and the old separate ending lines (kept, not deleted). Anything you wrote yourself is left alone.

UPDATE public.whatsapp_message_variants SET enabled = false, updated_at = now() WHERE kind = 'footer' AND enabled = true;

UPDATE public.whatsapp_message_variants SET enabled = false, updated_at = now()
WHERE enabled = true AND (kind, text) IN (
  ('learning', $v${first_name}. Three minutes. One lesson. Then go back to your day feeling quietly smug about it.$v$),
  ('learning', $v$Hey {first_name}, I'm not saying your money fixes itself in 3 minutes. I'm saying it's a start.$v$),
  ('learning', $v$Quick question, {first_name}: do you know where your money went this week? No? Today's lesson helps with that, and it's short.$v$),
  ('learning', $v${first_name}, today's homework is the good kind. Short, useful, and nobody's marking it.$v$),
  ('learning', $v$Be honest, {first_name}, you were scrolling anyway. Trade 3 minutes of it for a lesson?$v$),
  ('learning', $v$I saved you a seat, {first_name}. Today's lesson is 3 minutes and your wallet will thank you.$v$),
  ('learning', $v${first_name}, nobody gets good with money by accident. Three minutes today?$v$),
  ('learning', $v$Psst, {first_name}. Lesson time. I'll wait.$v$),
  ('learning', $v$One small lesson today, {first_name}. Tomorrow you'll be the person who already knows this stuff.$v$),
  ('learning', $v$Good {part_of_day}, {first_name}. One lesson, then the rest of your day is yours.$v$),
  ('learning', $v${first_name}, {module} is still sitting there at {percent}%. Let's finish what we started.$v$),
  ('learning', $v$Just {sections_left} left in {module}, {first_name}. Very winnable.$v$),
  ('learning', $v${score}% on {last_module}, {first_name}. I haven't forgotten. Ready for the next one?$v$),
  ('streak', $v${first_name}, your {streak_days}-day streak is looking at me nervously. Please don't make this weird. 3 minutes.$v$),
  ('streak', $v$Hey {first_name}, I've put a lot of emotional energy into that {streak_days}-day streak. Don't let me down.$v$),
  ('streak', $v$Do not let today be the day, {first_name}. {streak_days}-day streak, one short lesson from safe.$v$),
  ('streak', $v$I'll only say this once, {first_name} (I'll say it again tomorrow): that {streak_days}-day streak needs today's lesson.$v$),
  ('streak', $v$Your {streak_days}-day streak and I are both waiting, {first_name}. No pressure. Some pressure.$v$),
  ('streak', $v$A {streak_days}-day streak is not nothing, {first_name}. Protect it. 3 minutes.$v$),
  ('streak', $v$You're on {streak_days} and your record is {best_streak}, {first_name}. Today's a good day to chase it.$v$),
  ('streak', $v$Quick one, {first_name}: just {sections_left} left in {module}. Do a bit today and the streak lives.$v$),
  ('comeback', $v${first_name}, it's been a few days. I'm not mad. I'm a little bit mad. Come back for 3 minutes?$v$),
  ('comeback', $v$Hey stranger. Your lessons miss you, {first_name}. I miss you. The lessons especially.$v$),
  ('comeback', $v$Did something happen, {first_name}? No judgement. If life got busy, one short lesson gets you back in.$v$),
  ('comeback', $v$Remember me, {first_name}? Your friendly money buddy. I've got a short lesson with your name on it.$v$),
  ('comeback', $v$Small lesson, big comeback, {first_name}. 3 minutes and you're back in the game.$v$),
  ('comeback', $v$I kept your place, {first_name}. {module} is right where you left it.$v$),
  ('comeback', $v$It's been {days_away} days, {first_name}. Not judging, just counting. One lesson?$v$),
  ('comeback', $v$No lecture, {first_name}. Just one 3-minute lesson to get your rhythm back.$v$),
  ('lapsed', $v${first_name}, it's been over a week. Everything okay? Whenever you're ready, one tiny lesson is all it takes to come back.$v$),
  ('lapsed', $v$I'll be honest, {first_name}, I've started talking to your unfinished lessons. Please come back.$v$),
  ('lapsed', $v$This is me quietly leaving the door open, {first_name}. One short lesson and you're back.$v$),
  ('lapsed', $v$Long time, {first_name}. No guilt. Money habits can restart in 3 minutes.$v$),
  ('lapsed', $v$Your lessons are still here, {first_name}. Still short, still judgement-free. Come when you can.$v$),
  ('lapsed', $v$It's been {days_away} days, {first_name}. I'm still here when you're ready. No lecture, I promise.$v$),
  ('lapsed', $v$Haven't heard from you in a while, {first_name}, so I'm just saying: you can restart any time. Even today.$v$),
  ('subscribe', $v${first_name}, the free lessons were the starter. The main meal is K20 a month.$v$),
  ('subscribe', $v$Real talk, {first_name}: K20 a month gets you every lesson, every practice round and a certificate. That's it. No tricks.$v$),
  ('subscribe', $v$If the free lessons helped even a little, {first_name}, the rest are K20 a month. Worth a look?$v$),
  ('subscribe', $v$K20 a month. Every lesson. A certificate with your name on it. Your call, {first_name}.$v$),
  ('subscribe', $v$You're {percent}% through {module}, {first_name}. Finishing it, and everything after, is K20 a month.$v$),
  ('subscribe', $v${score}% on {last_module}, {first_name}. The rest of FinLit is K20 a month if you want more.$v$),
  ('subscribe', $v$Quick thing, {first_name}: all of FinLit is K20 a month. If now's not the time, no stress.$v$),
  ('subscribe', $v$A certificate with your name on it comes with K20 a month, {first_name}.$v$),
  ('keepalive', $v$That's today done, {first_name}. Go enjoy the rest of it.$v$),
  ('keepalive', $v$Look at you, {first_name}. Lesson done. I'm telling nobody, but I'm impressed.$v$),
  ('keepalive', $v${streak_days} days in a row, {first_name}. Quietly iconic.$v$),
  ('keepalive', $v$Done and dusted, {first_name}. See you tomorrow?$v$),
  ('keepalive', $v$Nice one, {first_name}. Your money brain got a workout today.$v$),
  ('keepalive', $v$Just {sections_left} left in {module}, {first_name}. Easy win waiting for tomorrow.$v$),
  ('keepalive', $v$Lesson done. You're allowed to feel good about that, {first_name}.$v$),
  ('keepalive', $v$Good work today, {first_name}. That's how it starts.$v$),
  ('footer', $v$Reply 👍 and I'll keep the reminders coming. STOP if you've had enough.$v$),
  ('footer', $v$Send a 👍 so I know you're still there. STOP to stop.$v$)
);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v${first_name}. Three minutes. One lesson. Then go back to your day feeling quietly smug about it.

finlit-zm.org

Send me a 👍 so I know you're in.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v${first_name}. Three minutes. One lesson. Then go back to your day feeling quietly smug about it.

finlit-zm.org

Send me a 👍 so I know you're in.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Hey {first_name}, I'm not saying your money fixes itself in 3 minutes. I'm saying it's a start. finlit-zm.org

Reply with anything and I'll check in tomorrow too.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Hey {first_name}, I'm not saying your money fixes itself in 3 minutes. I'm saying it's a start. finlit-zm.org

Reply with anything and I'll check in tomorrow too.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Quick question, {first_name}: do you know where your money went this week?

No? Today's lesson helps with that, and it's short.
finlit-zm.org$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Quick question, {first_name}: do you know where your money went this week?

No? Today's lesson helps with that, and it's short.
finlit-zm.org$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v${first_name}, today's homework is the good kind. Short, useful, and nobody's marking it.

finlit-zm.org

👍 if you're doing it today. STOP if you'd rather I stopped nagging.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v${first_name}, today's homework is the good kind. Short, useful, and nobody's marking it.

finlit-zm.org

👍 if you're doing it today. STOP if you'd rather I stopped nagging.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Be honest, {first_name}, you were scrolling anyway.

Trade 3 minutes of it for a lesson: finlit-zm.org

Drop a 👍 if I win.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Be honest, {first_name}, you were scrolling anyway.

Trade 3 minutes of it for a lesson: finlit-zm.org

Drop a 👍 if I win.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$I saved you a seat, {first_name}. Today's lesson is 3 minutes and your wallet will thank you.

finlit-zm.org

Tell me how it goes after, I'm curious.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$I saved you a seat, {first_name}. Today's lesson is 3 minutes and your wallet will thank you.

finlit-zm.org

Tell me how it goes after, I'm curious.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v${first_name}, nobody gets good with money by accident.

Three minutes today? finlit-zm.org

Send a 👍 and I'll nudge you again tomorrow. STOP anytime to end these.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v${first_name}, nobody gets good with money by accident.

Three minutes today? finlit-zm.org

Send a 👍 and I'll nudge you again tomorrow. STOP anytime to end these.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Psst, {first_name}. Lesson time. I'll wait.

finlit-zm.org

Send a 👍 when you're back.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Psst, {first_name}. Lesson time. I'll wait.

finlit-zm.org

Send a 👍 when you're back.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$One small lesson today, {first_name}. Tomorrow you'll be the person who already knows this stuff.

finlit-zm.org

Any reply keeps these coming.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$One small lesson today, {first_name}. Tomorrow you'll be the person who already knows this stuff.

finlit-zm.org

Any reply keeps these coming.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Good {part_of_day}, {first_name}.

One lesson, then the rest of your day is yours: finlit-zm.org

Send a 👍 to keep me texting you.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Good {part_of_day}, {first_name}.

One lesson, then the rest of your day is yours: finlit-zm.org

Send a 👍 to keep me texting you.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v${first_name}, {module} is still sitting there at {percent}%. Let's finish what we started.

finlit-zm.org

Reply 👍 and I'll check in tomorrow.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v${first_name}, {module} is still sitting there at {percent}%. Let's finish what we started.

finlit-zm.org

Reply 👍 and I'll check in tomorrow.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v$Just {sections_left} left in {module}, {first_name}. Very winnable.

finlit-zm.org

Tell me when you've done it.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v$Just {sections_left} left in {module}, {first_name}. Very winnable.

finlit-zm.org

Tell me when you've done it.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'learning', $v${score}% on {last_module}, {first_name}. I haven't forgotten. Ready for the next one?

finlit-zm.org

Send a 👍 and I'll keep the reminders going. STOP to opt out.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'learning' AND text = $v${score}% on {last_module}, {first_name}. I haven't forgotten. Ready for the next one?

finlit-zm.org

Send a 👍 and I'll keep the reminders going. STOP to opt out.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v${first_name}, your {streak_days}-day streak is looking at me nervously. Please don't make this weird.

3 minutes, finlit-zm.org

Send a 👍 once it's safe.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v${first_name}, your {streak_days}-day streak is looking at me nervously. Please don't make this weird.

3 minutes, finlit-zm.org

Send a 👍 once it's safe.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v$Hey {first_name}, I've put a lot of emotional energy into that {streak_days}-day streak. Don't let me down.

finlit-zm.org

Reply to keep my reminders coming. STOP if I'm too much.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v$Hey {first_name}, I've put a lot of emotional energy into that {streak_days}-day streak. Don't let me down.

finlit-zm.org

Reply to keep my reminders coming. STOP if I'm too much.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v$Do not let today be the day, {first_name}.

{streak_days}-day streak. One short lesson from safe.
finlit-zm.org

Shout when it's done.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v$Do not let today be the day, {first_name}.

{streak_days}-day streak. One short lesson from safe.
finlit-zm.org

Shout when it's done.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v$I'll only say this once, {first_name} (I'll say it again tomorrow): that {streak_days}-day streak needs today's lesson. finlit-zm.org

👍 and I'll stop.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v$I'll only say this once, {first_name} (I'll say it again tomorrow): that {streak_days}-day streak needs today's lesson. finlit-zm.org

👍 and I'll stop.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v$Your {streak_days}-day streak and I are both waiting, {first_name}. No pressure. Some pressure.

finlit-zm.org

Send a 👍 and I'll nudge you tomorrow too.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v$Your {streak_days}-day streak and I are both waiting, {first_name}. No pressure. Some pressure.

finlit-zm.org

Send a 👍 and I'll nudge you tomorrow too.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v$A {streak_days}-day streak is not nothing, {first_name}. Protect it.

finlit-zm.org

Tell me when it's done.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v$A {streak_days}-day streak is not nothing, {first_name}. Protect it.

finlit-zm.org

Tell me when it's done.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v$You're on {streak_days} and your record is {best_streak}, {first_name}. Today's a good day to chase it.

finlit-zm.org

Reply 👍 if you're going for it. STOP to stop.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v$You're on {streak_days} and your record is {best_streak}, {first_name}. Today's a good day to chase it.

finlit-zm.org

Reply 👍 if you're going for it. STOP to stop.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'streak', $v$Quick one, {first_name}: just {sections_left} left in {module}. Do a bit today and the streak lives.

finlit-zm.org

Send a 👍 to keep these coming.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'streak' AND text = $v$Quick one, {first_name}: just {sections_left} left in {module}. Do a bit today and the streak lives.

finlit-zm.org

Send a 👍 to keep these coming.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'comeback', $v${first_name}, it's been a few days. I'm not mad. I'm a little bit mad.

Come back for 3 minutes? finlit-zm.org

A 👍 will do for now.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'comeback' AND text = $v${first_name}, it's been a few days. I'm not mad. I'm a little bit mad.

Come back for 3 minutes? finlit-zm.org

A 👍 will do for now.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'comeback', $v$Hey stranger. Your lessons miss you, {first_name}. I miss you. The lessons especially.

finlit-zm.org

Say something so I know you're still out there 😄$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'comeback' AND text = $v$Hey stranger. Your lessons miss you, {first_name}. I miss you. The lessons especially.

finlit-zm.org

Say something so I know you're still out there 😄$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'comeback', $v$Did something happen, {first_name}? No judgement. If life got busy, one short lesson gets you back in.

finlit-zm.org

Reply if you want me to keep checking in. STOP if not.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'comeback' AND text = $v$Did something happen, {first_name}? No judgement. If life got busy, one short lesson gets you back in.

finlit-zm.org

Reply if you want me to keep checking in. STOP if not.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'comeback', $v$Remember me, {first_name}? Your friendly money buddy.

I've got a short lesson with your name on it: finlit-zm.org

Send a 👍 and we're friends again.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'comeback' AND text = $v$Remember me, {first_name}? Your friendly money buddy.

I've got a short lesson with your name on it: finlit-zm.org

Send a 👍 and we're friends again.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'comeback', $v$Small lesson, big comeback, {first_name}. 3 minutes and you're back in the game.

finlit-zm.org

Reply 👍 and I'll check in tomorrow.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'comeback' AND text = $v$Small lesson, big comeback, {first_name}. 3 minutes and you're back in the game.

finlit-zm.org

Reply 👍 and I'll check in tomorrow.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'comeback', $v$I kept your place, {first_name}. {module} is right where you left it.

finlit-zm.org

Tell me when you're back.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'comeback' AND text = $v$I kept your place, {first_name}. {module} is right where you left it.

finlit-zm.org

Tell me when you're back.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'comeback', $v$It's been {days_away} days, {first_name}. Not judging, just counting. One lesson?

finlit-zm.org

Send a 👍 if you're in. STOP if you're done with me.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'comeback' AND text = $v$It's been {days_away} days, {first_name}. Not judging, just counting. One lesson?

finlit-zm.org

Send a 👍 if you're in. STOP if you're done with me.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'comeback', $v$No lecture, {first_name}. Just one 3-minute lesson to get your rhythm back. finlit-zm.org

Any reply keeps me texting.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'comeback' AND text = $v$No lecture, {first_name}. Just one 3-minute lesson to get your rhythm back. finlit-zm.org

Any reply keeps me texting.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'lapsed', $v${first_name}, it's been over a week. Everything okay?

Whenever you're ready, one tiny lesson is all it takes to come back: finlit-zm.org

A reply, any reply, and I'll keep the door open.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'lapsed' AND text = $v${first_name}, it's been over a week. Everything okay?

Whenever you're ready, one tiny lesson is all it takes to come back: finlit-zm.org

A reply, any reply, and I'll keep the door open.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'lapsed', $v$I'll be honest, {first_name}, I've started talking to your unfinished lessons. Please come back.

finlit-zm.org

Send a 👍 and I'll stop talking to them.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'lapsed' AND text = $v$I'll be honest, {first_name}, I've started talking to your unfinished lessons. Please come back.

finlit-zm.org

Send a 👍 and I'll stop talking to them.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'lapsed', $v$This is me quietly leaving the door open, {first_name}.

One short lesson and you're back: finlit-zm.org

Reply if you'd like me to keep texting. STOP is fine too, no hard feelings.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'lapsed' AND text = $v$This is me quietly leaving the door open, {first_name}.

One short lesson and you're back: finlit-zm.org

Reply if you'd like me to keep texting. STOP is fine too, no hard feelings.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'lapsed', $v$Long time, {first_name}. No guilt. Money habits can restart in 3 minutes.

finlit-zm.org

Send a 👍 to say hi.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'lapsed' AND text = $v$Long time, {first_name}. No guilt. Money habits can restart in 3 minutes.

finlit-zm.org

Send a 👍 to say hi.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'lapsed', $v$Your lessons are still here, {first_name}. Still short, still judgement-free.

Come when you can: finlit-zm.org

Drop a 👍 so I know you saw this.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'lapsed' AND text = $v$Your lessons are still here, {first_name}. Still short, still judgement-free.

Come when you can: finlit-zm.org

Drop a 👍 so I know you saw this.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'lapsed', $v$It's been {days_away} days, {first_name}. I'm still here when you're ready. No lecture, I promise.

finlit-zm.org

Reply and I'll keep checking in. STOP to stop.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'lapsed' AND text = $v$It's been {days_away} days, {first_name}. I'm still here when you're ready. No lecture, I promise.

finlit-zm.org

Reply and I'll keep checking in. STOP to stop.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v${first_name}, the free lessons were the starter. The main meal is K20 a month.

finlit-zm.org

Send a 👍 to keep hearing from me.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v${first_name}, the free lessons were the starter. The main meal is K20 a month.

finlit-zm.org

Send a 👍 to keep hearing from me.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v$Real talk, {first_name}: K20 a month gets you every lesson, every practice round and a certificate. That's it. No tricks.

finlit-zm.org

Reply 👍 if you want more reminders. STOP to opt out.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v$Real talk, {first_name}: K20 a month gets you every lesson, every practice round and a certificate. That's it. No tricks.

finlit-zm.org

Reply 👍 if you want more reminders. STOP to opt out.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v$If the free lessons helped even a little, {first_name}, the rest are K20 a month. Worth a look?

finlit-zm.org

Tell me what you think.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v$If the free lessons helped even a little, {first_name}, the rest are K20 a month. Worth a look?

finlit-zm.org

Tell me what you think.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v$K20 a month. Every lesson. A certificate with your name on it.

Your call, {first_name}. finlit-zm.org

Send a 👍 so I know you saw this.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v$K20 a month. Every lesson. A certificate with your name on it.

Your call, {first_name}. finlit-zm.org

Send a 👍 so I know you saw this.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v$You're {percent}% through {module}, {first_name}. Finishing it, and everything after, is K20 a month.

finlit-zm.org

A 👍 keeps my messages coming.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v$You're {percent}% through {module}, {first_name}. Finishing it, and everything after, is K20 a month.

finlit-zm.org

A 👍 keeps my messages coming.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v${score}% on {last_module}, {first_name}. The rest of FinLit is K20 a month if you want more.

finlit-zm.org

Reply 👍 to hear from me tomorrow.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v${score}% on {last_module}, {first_name}. The rest of FinLit is K20 a month if you want more.

finlit-zm.org

Reply 👍 to hear from me tomorrow.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'subscribe', $v$Quick thing, {first_name}: all of FinLit is K20 a month. If now's not the time, no stress.

finlit-zm.org

Send a 👍 either way. STOP if you'd rather not get these.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'subscribe' AND text = $v$Quick thing, {first_name}: all of FinLit is K20 a month. If now's not the time, no stress.

finlit-zm.org

Send a 👍 either way. STOP if you'd rather not get these.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$That's today done, {first_name}. Go enjoy the rest of it.

Send a 👍 and I'll see you tomorrow.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$That's today done, {first_name}. Go enjoy the rest of it.

Send a 👍 and I'll see you tomorrow.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$Look at you, {first_name}. Lesson done. I'm telling nobody, but I'm impressed.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$Look at you, {first_name}. Lesson done. I'm telling nobody, but I'm impressed.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v${streak_days} days in a row, {first_name}. Quietly iconic.

Reply 👍 to keep the reminders coming.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v${streak_days} days in a row, {first_name}. Quietly iconic.

Reply 👍 to keep the reminders coming.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$Done and dusted, {first_name}. See you tomorrow?$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$Done and dusted, {first_name}. See you tomorrow?$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$Nice one, {first_name}. Your money brain got a workout today.

Any reply and I'll text you tomorrow.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$Nice one, {first_name}. Your money brain got a workout today.

Any reply and I'll text you tomorrow.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$Just {sections_left} left in {module}, {first_name}. Easy win waiting for tomorrow.

finlit-zm.org$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$Just {sections_left} left in {module}, {first_name}. Easy win waiting for tomorrow.

finlit-zm.org$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$Lesson done. You're allowed to feel good about that, {first_name}.

👍 if you do.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$Lesson done. You're allowed to feel good about that, {first_name}.

👍 if you do.$v$);

INSERT INTO public.whatsapp_message_variants (kind, text)
SELECT 'keepalive', $v$Good work today, {first_name}. That's how it starts.$v$
WHERE NOT EXISTS (SELECT 1 FROM public.whatsapp_message_variants WHERE kind = 'keepalive' AND text = $v$Good work today, {first_name}. That's how it starts.$v$);
