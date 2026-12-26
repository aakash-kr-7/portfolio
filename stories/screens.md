---
no: 7
title: How I keep 40 screens from turning into a mess
where: Floor 11, The app
floor: phone
back: front-look
next: glass
about: About 40 screens in Flutter, all built the same way. How the app knows what you’ve saved, and what stops me from taking shortcuts.
alt: The phone on the roof of the building.
---
The first few screens of an app are easy. You put the code wherever, and it works. Then you have 40 of them, you change one thing in Discover, and something in the feed breaks.

## Every feature is built the same way {phone}

Each one has three parts: what you see, the rules, and where the data comes from. The feed is built like that, Settings is built like that, and so are messages.

It sounds like extra work, and it is at the start. But when something’s wrong I already know which file to open.

I also don’t trust myself to stick to it when I’m in a hurry. So there’s a test that fails if a screen goes straight for the data and skips the rules. A few old shortcuts are still in there on a list, and the test only lets that list get shorter.

## One place that knows {feed}

This one bit me. Saved posts, Discover, the feed and the post page each had their own idea of what you’d saved. So you’d save something on one screen, open the next one, and it didn’t know.

Now there’s one place in the app that knows it, and every screen asks that. I use Riverpod for this. You save a post in Discover and it’s already saved in the feed.

## Opening fast {phone}

A page opens with what the app already has, and then it fills in the new stuff. You don’t sit there looking at a spinner. If you’re reading something and new data comes in, it doesn’t move away from under you.

## One look {glass}

I designed all of it too. Colours, text sizes, spacing and buttons live in one package that every screen uses, so if I change a button, it changes everywhere. There’s only one orange, and it’s for the dot, the plus button and any switch that’s on.

It works in light and dark, with large text, with a screen reader, and with motion turned off. I went through that page by page, and that took a while.
