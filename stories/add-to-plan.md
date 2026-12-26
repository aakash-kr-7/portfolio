---
no: 5
title: Why there’s a planner in a social app
where: Floor 8, People
floor: live
back: people-add
next: took-out
about: You can add what a friend’s doing to your own day in one tap. Your friend finds out, but not what you called it or when it is.
alt: The people floor of the building, with a row of phones round a brass bell.
---
Every time I talk to someone about Asweare, they ask me what a planner has to do with a social app. This is the answer.

Your friend posts that they’re going to a pottery class. You tap once and it’s in your day. That’s the whole feature, and it’s the only place in the app where the two sides touch.

## Nothing leaves the planner {db}

I had one rule from the start. What’s in your planner is private. Nobody sees it, and the social side of the app can’t read it.

But if you add your friend’s plan to your day, it’d be nice if they knew. So I made one exception, and I wrote it down in the same file as the app’s safety rules.

## What your friend gets {live}

They get one line saying you added it. They don’t get what you called it, what day it’s on or how long you’ve given it. You might’ve renamed it to “that thing Riya won’t stop talking about”, and that stays with you.

I didn’t want to just be careful about it, so the message has no space for those things. It’s one row in the database with ten columns, and none of them is a title or a date for your task. If somebody adds one later, a test fails.

If your friend makes the post private, or one of you blocks the other, the line goes too.

## When you’ve done it {feed}

If you finish it, you can say “Did it too” on their post. You see it before it goes, you don’t have to do it, and Undo takes it back.

My own admin console won’t count these. Who adds what from whose post isn’t mine to look at.
