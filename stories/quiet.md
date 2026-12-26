---
no: 3
title: How V knows when to shut up
where: Floor 10, V, the planner
floor: v
back: v-first
next: feed
about: V texts you first, so most of the work went into when it says nothing. These are the rules, and they’re plain code.
alt: V, the planner, on its floor with a speech bubble.
---
Most planners sit there till you open them. I wanted V to check in like a friend would.

But if an app texts you too much, you mute it, and then it can’t help you with anything. So most of the work went into when V says nothing.

## One thing at a time {first}

There are a few moments in a day when V could speak: the morning note, 11, 1, 3:30, 6, a look at what’s left at 8, and a short goodnight at 9:15.

At each one my code makes a list of everything V could say and picks the most useful line. It only sends that one, and the rest get dropped. If a moment is missed by more than 20 minutes it’s skipped, because nobody wants a late “good morning”.

[[first]]

## The rules for shutting up {v}

- Never two messages within 45 minutes.
- If you’ve just had the app open, nothing. You’ve already seen your day.
- “Do this one now” comes twice a day at most.
- If you’ve been away a full day, V invites you back once. A few days later it tries once more, softer. After that it leaves you alone.
- It doesn’t count your streaks or the days you missed.

I don’t let the AI decide any of this. The timing is plain code, so I can see exactly why V texted you or why it didn’t.

## It learns your morning {first}

The first note starts at 8. If you usually look later than that, it moves towards you a little at a time, up to 8:30. You can turn that off, and then it deletes the times it learned.

## What it remembers {memory}

Tell V you’re vegetarian or that the gym takes you an hour, and it keeps that. Some facts expire by themselves, and anything sensitive needs your yes first. You can see all of it and make it forget.

When you ask something, my code scores every memory against your message and sends the model 20 at most. The answers are better too, because the model isn’t reading your whole life to tell you about lunch.

[[memory]]

## Reminders are separate {push}

If you asked for 5:30 it has to come at 5:30. So reminders have their own system that only does that, and it works with the app closed and with no AI.

## What it gets wrong {v}

The hours are my guess at a normal day. If you work nights, you get a “good morning” that isn’t one. V can learn a small shift in your morning, but not a whole different life.

Sometimes it also has something useful and doesn’t say it. I’m okay with that. You can always open the app and ask.
