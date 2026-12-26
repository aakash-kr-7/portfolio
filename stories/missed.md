---
no: 8
title: The bug 3,137 tests missed
where: Floor 2, GitHub
floor: ship
back: github
next: v-lied
about: Deleting an account worked every time I tried it. In production, nothing would ever have started it. Every test passed.
alt: The GitHub floor, with changes on a belt waiting to get past the gate.
---
I have 3,137 tests. They all passed. And one feature in the app would never have run.

It was account deletion. That’s a bad one to get wrong. If you ask me to delete your things, I have to actually delete them.

## It worked every time {ship}

You ask to leave, your account gets marked, and a job goes through the database and clears what’s yours. I ran that job by hand and it did exactly what it should. The tests ran it too, and it passed.

Then I asked a different question. In production, what starts this job?

Nothing. There was no schedule and no trigger. The code was finished, and it was sitting there waiting for somebody to call it.

<!-- Aakash: how did you notice? -->

## Why the tests couldn’t see it {tests}

A test calls the thing it’s testing. That’s what a test is. So every test I wrote for deletion did the one step that was missing in real life, and then told me everything was fine.

I could’ve written a thousand more like that and they’d all have passed.

[[tests]]

It also doesn’t make any noise. When something crashes, you get an error. When something never starts, you get a quiet day, and a quiet day looks good.

## Now silence is the alarm {ship}

The first half of the fix was easy. The job runs on a schedule.

The second half is the one I care about. Every time it runs it checks in, and an alarm watches for that. If the check-in doesn’t come, I get told. I’m not waiting for an error any more, because there might never be one.

## I rehearse starting things now {tests}

After that I stopped trusting “it works” on its own. I also want to know that it starts, and that it survives being interrupted.

So before a release I run all the database changes against a copy, stop them halfway on purpose, and run them again. On December 23 I did that with 212 of them.

## What it cost me {ship}

Every background job needs two things now: a way to start, and something that notices when it doesn’t. It’s more to set up, and an alarm that watches for silence can be wrong too. If the alarm itself breaks, I’m back to a quiet day that looks good.

I haven’t fully solved that one. At some point a person has to go and look, and here that’s me.

What I ask about every feature now is short. Not only “does it work?” but “who starts it, and how would I know if they didn’t?”
