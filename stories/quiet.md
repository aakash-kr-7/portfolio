---
no: 6
title: How V knows when to stay quiet
where: Floor 10, V, the planner
floor: v
back: v-first
next: one-message
about: An AI that texts first is one bad day away from being muted. The rules that decide when V talks, and the longer list that keeps it quiet.
alt: V, the planner, on its floor with a speech bubble.
---
Most planners sit there till you open them. I wanted V to check in like a friend would.

The trouble is that an app that texts first is about one bad day away from being muted. So most of the work went into the times it says nothing.

<!-- Aakash: which app annoyed you into this? -->

## One thing, at most {first}

There are a few moments in a day when V could speak: the morning note, 11, 1, 3:30, 6, a look at what’s left at 8, and a short goodnight at 9:15.

At each one my code makes a list of everything V could say, and picks the most useful line. One. The rest get dropped, not saved up for later.

If a moment is missed by more than 20 minutes, it’s skipped. A late “good morning” is worse than none.

[[first]]

## The rules for shutting up {v}

- Never two messages within 45 minutes.
- If you’ve just had the app open, nothing. You’ve already seen your day.
- “Do this one now” comes twice a day at most.
- If you’ve been away a full day, V invites you back once. A few days later it tries once more, softer. After that it leaves you alone.

It also never counts anything at you. No days missed, no streaks.

None of this is the AI’s decision. A model is good at sounding friendly and bad at knowing it should stop. So the timing is plain code, and I can read exactly why V did or didn’t speak.

## It learns your morning {first}

The first note starts at 8. If you usually look later than that, it drifts towards you, a little at a time, up to 8:30.

## It remembers, but not everything {memory}

Tell V you’re vegetarian or that the gym takes you an hour, and it keeps that. Some facts expire by themselves, and anything sensitive needs your yes first. You can see all of it and make it forget.

When you ask something, my code scores every memory against your message and sends the model 20 at most. That’s cheaper, and the answers are better, because the model isn’t reading your whole life to tell you about lunch.

[[memory]]

## Reminders don’t follow these rules {push}

If you asked to be reminded at 5:30, that’s not V being chatty. That’s a promise. It has its own system that only does that, and it goes off with the app closed and with no AI involved.

Mixing those two up would’ve been the easy mistake. One should be shy. The other should never be.

## What isn’t solved {v}

The hours are my guess at a normal day. Someone who works nights gets a “good morning” that isn’t one. V learns a small shift in your morning, not a whole different life.

And quiet has a price. Every rule here means V sometimes had something useful and didn’t say it. I’m okay with that. You can always open the app and ask.
