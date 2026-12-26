---
no: 4
title: The maths behind my feed
where: Floor 8, People
floor: live
scene: feed
back: people-feed
next: add-to-plan
also: took-out
about: I wrote my own ranking for the feed in PostgreSQL. It doesn’t look at likes, the maths is simple, and it only ever has to look at 25 people.
alt: The people floor of the building, with a row of phones round a brass bell.
---
The feed in Asweare only has people you know in it, so newest first sounds like enough.

But if one friend posts six times on a badminton day, you don’t see anybody else.

## The rule {feed}

I didn’t want to fix that with likes. If the feed runs on likes, the person with the most followers wins, and that’s exactly what I don’t want on here.

So it’s still newest first, with a limit. For every spot on the page my code picks the best post it can, in this order:

- Somebody who has fewer than three posts on this page, and hasn’t just had two in a row.
- Somebody who has fewer than three, even if it makes three in a row.
- Somebody who already has three, as long as it doesn’t make three in a row.
- Whoever’s left.

Inside each of those, the newest one wins. So if you only have one friend posting, you still see all of their posts. The limit only does something when somebody else is waiting.

That’s the whole algorithm. I’m not going to overinflate it.

## What happens to the ones that wait {live}

If I skip a post on page one, it has to come back later or you’d never see it. I could remember every skipped post. But a person’s posts are already in order, so I only need to remember where I stopped for each person who got held back.

## Making it fast {db}

It worked fine until I tested it with 100 people reading at the same time. Both processors on the database were full.

The database was going through way too many posts to fill one page. But a page only has 20 posts. So I never need more than 20 people, and I never need more than the 20 newest from any one of them.

So now it takes the 25 people who posted most recently and at most 20 posts from each. That’s 500 posts at the very most, and it’s still 500 if everybody posts for five years. The fix is just a small bit of counting.

## Some other things I had to think about {feed}

If somebody blocks you while you’re scrolling, your next page was made for what you were allowed to see a minute ago. So the server refuses it and your feed starts again.

You can see who reacted to a post, by name, but there’s no number. And everyone sees different names, because you only get to see the ones you’re allowed to. So the database checks each face for each person looking, and that’s a lot more work than showing a number.

It also ends. You get to the bottom and it says you’re caught up.

## What I want to do next {discover}

Discover, where you meet new people, is just rules right now, and rules only know what I thought of. I want to put machine learning in there next.
