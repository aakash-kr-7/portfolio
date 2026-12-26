---
no: 1
title: My own AI was lying to me
where: Floor 10, V, the planner
floor: v
back: v-proof
next: photos
about: V said “I’ll remind you” and saved nothing, 14 times out of 18. How I caught it, and why it now needs a receipt before it can say “done”.
alt: V, the planner in Asweare, on its floor of the building next to the three ways it can answer.
---
V is the planner in Asweare. You text it “remind me to leave at 5:30” and it says “I’ll remind you”. It always sounded so sure.

Then I went and looked, and there was no reminder at all.

<!-- Aakash: what made you look? One or two sentences about that moment. -->

## 4 out of 18 {boards-a}

So I stopped reading V’s replies and started checking its work. On November 24 I asked it for 18 short-term reminders through the real API and read the reminders back to see what was actually saved.

Four. The other fourteen weren’t there.

That’s the thing with a language model. Saying “done” and doing it are two separate things, and it’s a lot better at saying. If I’d marked V on its replies, I’d have passed it every time.

[[boards]]

## No receipt, no “done” {receipt}

The problem was that V could just answer you nicely without doing anything, and nothing checked.

Now V can’t change anything without using a real tool. The model fills in a form, my API checks the form, and only then does anything get saved. When it does, my code gets a receipt.

Then it reads V’s reply before you do. If V says it did something and there’s no receipt for it, that sentence gets thrown out and V gets one more try.

## It isn’t allowed to guess {ask}

“Remind me at 6.” Morning or evening? A model will happily pick one for you. Mine isn’t allowed to. My code works out what you said about time, and if both are still ahead of you today, V has to ask.

You can try that in the building. Text it at 5 am.

## 15 out of 18 {boards-b}

After the fix, 15 of them were really there. I only reran the ones that had failed and kept the earlier passes, so it isn’t a clean second run.

And three still didn’t make it. “In 90 seconds” wasn’t something it could do. “2 minutes from now” got refused for no good reason. And when I asked for two reminders in one message, it saved one and told me it had saved both. That last one is the same lie again, just smaller.

## What it cost me {v}

The second try takes time and money. I also had to line up each person’s messages, because “move it to six” could run before the reminder it’s about even exists. I tested that queue with 200 requests at once, on my own machine with a simulated model, and it didn’t lose one.

## The best fix was asking the AI less {rules}

“Done with gym” never goes to a model now, even if you spell it wrong. My code handles it. It’s instant and it’s free.

The model calls that are left share $3 a day, for everyone. When that’s gone they stop until tomorrow, and the planner carries on without them.

[[rules]]

## How I check it now {evals}

Those 18 were one part of a bigger test. It started at 200 requests and it’s 368 now. Each one gets a fresh account and a live model, and I read the planner afterwards, not the reply. Making up a change costs V far more points than an awkward sentence. I can live with awkward.

If you take one thing from this: don’t ask an AI if it did the job. Go and look.

<!-- Aakash: what would you do differently if you started V again today? -->
