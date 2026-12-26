---
no: 3
title: Things I took out of my own app
where: Floor 8, People
floor: live
back: people-feed
next: building
about: Asweare had XP, levels and titles like “The Finisher”. I deleted all of it before the pilot, along with follower totals and streaks. Why.
alt: The people floor of the building, with a row of phones round a brass bell.
---
Asweare used to have levels.

You finished a task and got 50 points. At 400 you went up a level, then at 3,000, 9,000 and 18,000. There were titles you could earn. One of them was “The Finisher”.

It all worked. It was in the app, in the API and in the database. On November 28, before the pilot, I deleted it.

## Friends shouldn’t come with a score {phone}

Asweare is for people you actually know. You post something, your friends see it, you plan your day next to them.

Points make that a game. Finishing a lab record is worth something because it’s done, and now you don’t have to think about it. Put “+50 XP” on it and you start picking the tasks that pay.

I didn’t want that anywhere near friends. So the levels went, and I didn’t hide them behind a setting. I dropped the tables. What you’d finished stayed. What it was worth is gone.

<!-- Aakash: why did the levels really go? Is “friends shouldn’t come with a score” the whole reason? -->

[[undo]]

## No totals, no streaks {live}

The same idea took out a few more things.

**Follower totals.** Nobody can see how many people follow you. A number like that tells you who’s popular. It doesn’t tell you who your friend is.

**Streaks.** Miss a day and nothing happens. V doesn’t mention it either. If you’ve been away it invites you back once, then once more, and then it leaves you alone.

## A feed that ignores likes {feed}

Then I had to decide what your feed shows first.

The usual answer is whatever gets the most reactions. That would’ve brought the score back through the side door, so mine never looks at likes, or follower counts, or how long you stared at something.

It’s new posts first, with one rule on top. If one friend posts six times, they don’t get to push everyone else out. Nobody gets three in a row, or more than three on a page, while somebody else is waiting.

## Meeting new people, with a reason {discover}

Discover is the one place that shows you people you don’t know, so it has to explain itself. Shared interest first, then a shared community, then what’s new. You can always see why someone’s there, and if you say you’re not interested, that topic drops for 7 days.

It can’t use your planner, your messages, or anything you told V.

[[discover]]

## Letting people in slowly {wide}

The last thing I took out was the open door. You can download the app today, but I read every request to join myself. The first pilot had room for around 50 people.

That’s slow, and an app that wants to grow isn’t supposed to do it.

## What it cost me {phone}

Points and streaks work. They’re very good at getting people to come back, and I don’t have them. If someone stops opening Asweare, nothing in the app will guilt them into it. It has to be worth opening.

The other cost is Discover. Right now it’s all rules, so I can explain every result, but rules only know what I thought of. The next step is a model that learns the order while my rules still decide who gets in. I haven’t built that yet.

Those levels were finished and working. Deleting them says more about what the app is for than building them did.
