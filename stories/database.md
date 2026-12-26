---
no: 12
title: How the database decides who sees what
where: Floor 3, Database
floor: db
back: data
next: security
about: 823 rules live inside PostgreSQL, so one mistake in my API can’t show your messages to someone else. What that costs, and how I made it fast again.
alt: The database floor of the building, a wheel with a pin for every table.
---
Normally your app decides what people are allowed to see. You write a check in every place that reads something. It works until you forget one, and then somebody’s reading a message that isn’t theirs.

I didn’t want to depend on never forgetting. So the rules are in the database itself. PostgreSQL calls it row-level security.

## How it works {db}

Every time my API asks for something, the database already knows who’s asking. Before it hands over a row, it checks if that person is allowed to see it. If my API forgets to ask nicely, the answer is just empty.

There are 823 of these rules, and they’re on all 136 of the app’s tables.

## The catch {db}

It’s slow. The database now has to think about every single row, and a feed is a lot of rows.

I found 14 checks that were being worked out from scratch every time, even though they were always the same. I made them remember how they’d done it. With 100 people on the app at once, 95% of requests now finish in 2.6 seconds on the small database, down from 3.2. On the next size up it’s 0.22.

So I know what I need to do when more people come, and it’s about $15 a month.

## The hardest part is faces {feed}

Under a post you see who reacted. It sounds simple, but which faces you see depends on who you are. Maybe one of them blocked you. Maybe another one only shows up for close friends. So two people can look at the same post and see different names, and every face gets checked for every person.

That’s why there’s no number there. A number would’ve been so much easier.

## It isn’t the same on AWS {cloud}

On my laptop the database lets me do anything. On AWS your main login has less power, and a few things that worked at home failed only there. Undo was one of them. So now I test with that weaker login at home too.
