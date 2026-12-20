-- Rebuilds the five default emails in the new FinLit design (soft green page, white card, text-first, no banner images).
-- They use the simple writing marks in the message box (# headline, ## heading, 1. steps, > note, ~ small note, [[Button]](link)).
-- A default is only replaced if nobody has edited it; anything you changed is left alone. Safe to run more than once.

UPDATE public.admin_email_templates
SET format = 'branded', subject = $s$Welcome to FinLit: your first ten minutes$s$, message = $m$# You’re in. Let’s make money make sense.

Hi {{first_name}},

Welcome to FinLit Zambia. We’re a youth-led team teaching the money skills that matter in everyday Zambian life: mobile money, budgeting, insurance, tax and retirement.

Here’s the easiest way to begin.

## Your first ten minutes

1. **Take the 17-question intake**
Three to four minutes, no right or wrong answers. It maps your money habits and shows where to start.
2. **Open your free starter lesson**
Short, interactive and made for your phone.
3. **Unlock the rest when you’re ready**
K20 a month opens every lesson, your Yungsta character practice and your certificates.

[[Start your intake]](https://www.finlit-zm.org/diagnostic)

Finish a module and you earn a FinLit certificate you can be proud of. Questions at any point? Just reply to this email.

Glad you’re here,
Joseph Peter Chabinga
Executive Director, FinLit Zambia

~ You’re receiving this because you created a FinLit account.$m$, button_text = NULL, button_url = NULL, updated_at = now()
WHERE name = $n$Welcome (new learner)$n$ AND created_by_email = 'default' AND updated_at = created_at;

INSERT INTO public.admin_email_templates (name, format, subject, message, created_by_email)
SELECT $n$Welcome (new learner)$n$, 'branded', $s$Welcome to FinLit: your first ten minutes$s$, $m$# You’re in. Let’s make money make sense.

Hi {{first_name}},

Welcome to FinLit Zambia. We’re a youth-led team teaching the money skills that matter in everyday Zambian life: mobile money, budgeting, insurance, tax and retirement.

Here’s the easiest way to begin.

## Your first ten minutes

1. **Take the 17-question intake**
Three to four minutes, no right or wrong answers. It maps your money habits and shows where to start.
2. **Open your free starter lesson**
Short, interactive and made for your phone.
3. **Unlock the rest when you’re ready**
K20 a month opens every lesson, your Yungsta character practice and your certificates.

[[Start your intake]](https://www.finlit-zm.org/diagnostic)

Finish a module and you earn a FinLit certificate you can be proud of. Questions at any point? Just reply to this email.

Glad you’re here,
Joseph Peter Chabinga
Executive Director, FinLit Zambia

~ You’re receiving this because you created a FinLit account.$m$, 'default'
WHERE NOT EXISTS (SELECT 1 FROM public.admin_email_templates WHERE name = $n$Welcome (new learner)$n$);

UPDATE public.admin_email_templates
SET format = 'branded', subject = $s$Your FinLit account is ready$s$, message = $m$# Three minutes is all it takes to start.

Hi {{first_name}},

You created a FinLit account recently, and we’d love to help you get going. No pressure at all. If life got busy, that’s completely fine.

The quickest way in is the 17-question intake. It takes three to four minutes, has no right or wrong answers, and picks the free starter lesson that suits you best.

[[Take the intake]](https://www.finlit-zm.org/diagnostic)

If something got in the way, like data costs, time, or not knowing where to begin, just reply and tell us. We read every reply, and it helps us make FinLit better.

Hope to see you inside,
Joseph Peter Chabinga
Executive Director, FinLit Zambia

~ You’re receiving this because you created a FinLit account. If you’d rather not get reminders, just reply “stop” and we won’t send more.$m$, button_text = NULL, button_url = NULL, updated_at = now()
WHERE name = $n$Nudge: not started yet$n$ AND created_by_email = 'default' AND updated_at = created_at;

INSERT INTO public.admin_email_templates (name, format, subject, message, created_by_email)
SELECT $n$Nudge: not started yet$n$, 'branded', $s$Your FinLit account is ready$s$, $m$# Three minutes is all it takes to start.

Hi {{first_name}},

You created a FinLit account recently, and we’d love to help you get going. No pressure at all. If life got busy, that’s completely fine.

The quickest way in is the 17-question intake. It takes three to four minutes, has no right or wrong answers, and picks the free starter lesson that suits you best.

[[Take the intake]](https://www.finlit-zm.org/diagnostic)

If something got in the way, like data costs, time, or not knowing where to begin, just reply and tell us. We read every reply, and it helps us make FinLit better.

Hope to see you inside,
Joseph Peter Chabinga
Executive Director, FinLit Zambia

~ You’re receiving this because you created a FinLit account. If you’d rather not get reminders, just reply “stop” and we won’t send more.$m$, 'default'
WHERE NOT EXISTS (SELECT 1 FROM public.admin_email_templates WHERE name = $n$Nudge: not started yet$n$);

UPDATE public.admin_email_templates
SET format = 'branded', subject = $s$It’s fixed: you can unlock FinLit now$s$, message = $m$# It’s fixed. Thank you for your patience.

Hi {{first_name}},

When you tried to unlock FinLit, your payment didn’t go through. That happened because our system was down. That’s on us, not you, and we’re truly sorry for the frustration.

The problem is fixed and payments are working again. We’re grateful you gave us a chance and stuck with us.

## Try again in three steps

1. **Log in to your account**
Go to [finlit-zm.org](https://www.finlit-zm.org/modules) and sign in as usual.
2. **Choose to unlock full access**
Open the lessons page and tap the unlock button.
3. **Approve on your phone**
Enter your Airtel, MTN or Zamtel mobile money number, then approve the K20 prompt with your PIN.

[[Try again]](https://www.finlit-zm.org/modules)

> **Money left your wallet but nothing unlocked?**
> Reply to this email with the number you paid from and roughly when. We’ll sort it out personally.

If anything still doesn’t work, just reply here and we’ll help.

With thanks, and sorry again,
Joseph Peter Chabinga
Executive Director, FinLit Zambia

~ You’re receiving this because you tried to pay for FinLit and the payment didn’t go through. We’ll only write about this once.$m$, button_text = NULL, button_url = NULL, updated_at = now()
WHERE name = $n$Payment fixed$n$ AND created_by_email = 'default' AND updated_at = created_at;

INSERT INTO public.admin_email_templates (name, format, subject, message, created_by_email)
SELECT $n$Payment fixed$n$, 'branded', $s$It’s fixed: you can unlock FinLit now$s$, $m$# It’s fixed. Thank you for your patience.

Hi {{first_name}},

When you tried to unlock FinLit, your payment didn’t go through. That happened because our system was down. That’s on us, not you, and we’re truly sorry for the frustration.

The problem is fixed and payments are working again. We’re grateful you gave us a chance and stuck with us.

## Try again in three steps

1. **Log in to your account**
Go to [finlit-zm.org](https://www.finlit-zm.org/modules) and sign in as usual.
2. **Choose to unlock full access**
Open the lessons page and tap the unlock button.
3. **Approve on your phone**
Enter your Airtel, MTN or Zamtel mobile money number, then approve the K20 prompt with your PIN.

[[Try again]](https://www.finlit-zm.org/modules)

> **Money left your wallet but nothing unlocked?**
> Reply to this email with the number you paid from and roughly when. We’ll sort it out personally.

If anything still doesn’t work, just reply here and we’ll help.

With thanks, and sorry again,
Joseph Peter Chabinga
Executive Director, FinLit Zambia

~ You’re receiving this because you tried to pay for FinLit and the payment didn’t go through. We’ll only write about this once.$m$, 'default'
WHERE NOT EXISTS (SELECT 1 FROM public.admin_email_templates WHERE name = $n$Payment fixed$n$);

UPDATE public.admin_email_templates
SET format = 'branded', subject = $s$Ten minutes, your honest opinion on FinLit$s$, message = $m$# Ten minutes. Your honest opinion.

Hi {{first_name}},

I’m Joseph, Executive Director of FinLit Zambia, a youth-led NGO that teaches money skills to young Zambians. {{personal_line}} It’s exactly the audience we’re trying to reach.

So I’m writing with a simple request: would you try FinLit for about ten minutes?

## What the ten minutes looks like

1. **Make a free account**
It takes about a minute.
2. **Take the 17-question intake**
Three to four minutes, no right or wrong answers. It maps your money habits and shows where to start.
3. **Open your free starter lesson**
Short, interactive and made for your phone.

[[Start the 10-minute intake]](https://www.finlit-zm.org/diagnostic)

Prefer to look around first? [finlit-zm.org](https://www.finlit-zm.org)

## What FinLit is

Lessons on mobile money, budgeting, insurance, tax and retirement, taught as short interactive modules. Learners practise real decisions with their own Yungsta character, and earn a certificate for every module they complete.

## The honest part

We’re a small youth-led team and we can’t pay creators right now. So there’s no obligation at all. If the lessons feel useful and you think your audience would benefit, a story, a post or a short video would mean the world to us. If they don’t, a quick reply telling us why helps just as much.

For full transparency: the account, the intake and your first lesson are free, and full access to every lesson is K20 a month.

If it makes sharing easier, I’m happy to send ready-made captions and visuals, or walk you through the platform on a quick call.

Thank you for reading this far,
Joseph Peter Chabinga
Executive Director, FinLit Zambia

~ You’re receiving this note because we think your content reaches young Zambians. If you’d rather not hear from us again, just reply “no thanks” and we won’t write again.$m$, button_text = NULL, button_url = NULL, updated_at = now()
WHERE name = $n$Creator outreach: first email$n$ AND created_by_email = 'default' AND updated_at = created_at;

INSERT INTO public.admin_email_templates (name, format, subject, message, created_by_email)
SELECT $n$Creator outreach: first email$n$, 'branded', $s$Ten minutes, your honest opinion on FinLit$s$, $m$# Ten minutes. Your honest opinion.

Hi {{first_name}},

I’m Joseph, Executive Director of FinLit Zambia, a youth-led NGO that teaches money skills to young Zambians. {{personal_line}} It’s exactly the audience we’re trying to reach.

So I’m writing with a simple request: would you try FinLit for about ten minutes?

## What the ten minutes looks like

1. **Make a free account**
It takes about a minute.
2. **Take the 17-question intake**
Three to four minutes, no right or wrong answers. It maps your money habits and shows where to start.
3. **Open your free starter lesson**
Short, interactive and made for your phone.

[[Start the 10-minute intake]](https://www.finlit-zm.org/diagnostic)

Prefer to look around first? [finlit-zm.org](https://www.finlit-zm.org)

## What FinLit is

Lessons on mobile money, budgeting, insurance, tax and retirement, taught as short interactive modules. Learners practise real decisions with their own Yungsta character, and earn a certificate for every module they complete.

## The honest part

We’re a small youth-led team and we can’t pay creators right now. So there’s no obligation at all. If the lessons feel useful and you think your audience would benefit, a story, a post or a short video would mean the world to us. If they don’t, a quick reply telling us why helps just as much.

For full transparency: the account, the intake and your first lesson are free, and full access to every lesson is K20 a month.

If it makes sharing easier, I’m happy to send ready-made captions and visuals, or walk you through the platform on a quick call.

Thank you for reading this far,
Joseph Peter Chabinga
Executive Director, FinLit Zambia

~ You’re receiving this note because we think your content reaches young Zambians. If you’d rather not hear from us again, just reply “no thanks” and we won’t write again.$m$, 'default'
WHERE NOT EXISTS (SELECT 1 FROM public.admin_email_templates WHERE name = $n$Creator outreach: first email$n$);

UPDATE public.admin_email_templates
SET format = 'branded', subject = $s$Following up: ten minutes on FinLit$s$, message = $m$# Did FinLit land in your inbox at a busy time?

Hi {{first_name}},

I wrote last week about FinLit, the youth-led Zambian platform that teaches money skills in short, interactive lessons. I know your inbox is probably full, so I’ll keep this short.

If you have ten minutes, the intake takes three to four of them. It maps your money habits and opens a free starter lesson picked for you. That’s all I’m asking for. If it’s useful and you feel like sharing it, wonderful. If it isn’t your thing, no hard feelings at all.

[[Try it in 10 minutes]](https://www.finlit-zm.org/diagnostic)

Thank you either way,
Joseph Peter Chabinga
Executive Director, FinLit Zambia

~ You’re receiving this note because we think your content reaches young Zambians. If you’d rather not hear from us again, just reply “no thanks” and we won’t write again.$m$, button_text = NULL, button_url = NULL, updated_at = now()
WHERE name = $n$Creator outreach: follow-up$n$ AND created_by_email = 'default' AND updated_at = created_at;

INSERT INTO public.admin_email_templates (name, format, subject, message, created_by_email)
SELECT $n$Creator outreach: follow-up$n$, 'branded', $s$Following up: ten minutes on FinLit$s$, $m$# Did FinLit land in your inbox at a busy time?

Hi {{first_name}},

I wrote last week about FinLit, the youth-led Zambian platform that teaches money skills in short, interactive lessons. I know your inbox is probably full, so I’ll keep this short.

If you have ten minutes, the intake takes three to four of them. It maps your money habits and opens a free starter lesson picked for you. That’s all I’m asking for. If it’s useful and you feel like sharing it, wonderful. If it isn’t your thing, no hard feelings at all.

[[Try it in 10 minutes]](https://www.finlit-zm.org/diagnostic)

Thank you either way,
Joseph Peter Chabinga
Executive Director, FinLit Zambia

~ You’re receiving this note because we think your content reaches young Zambians. If you’d rather not hear from us again, just reply “no thanks” and we won’t write again.$m$, 'default'
WHERE NOT EXISTS (SELECT 1 FROM public.admin_email_templates WHERE name = $n$Creator outreach: follow-up$n$);
