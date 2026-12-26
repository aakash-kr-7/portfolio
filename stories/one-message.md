---
no: 7
title: What happens to one message
where: Floor 6, API
floor: api
back: api
next: missed
about: You text Riya “Chai at 6?”. Everything that happens between your phone and hers, one floor at a time.
alt: The API floor, where a stamp comes down on every request.
---
You text Riya “Chai at 6?” and it shows up on her phone. Here’s what happened in between.

## It gets an ID before it leaves {m-phone}

The first thing your phone does is save the message to itself, with an ID it just made up. Only then does it try to send.

So if you’re in the metro with no signal, nothing’s lost. The message is on your phone, waiting.

## Are you still signed in? {m-door}

At the server, the first question is who you are. Your phone shows a token, a kind of pass. I check that it’s real and hasn’t expired.

Then I ask one more thing: is this sign-in still alive? A pass stays valid until it runs out, even if you signed out because you lost your phone. So I look it up every time.

## Have I seen this one? {m-api}

Say the server saved your message, but your signal dropped before you heard back. Your phone can’t tell if it went through, so it sends it again.

If I compared the words, I’d delete things you meant to say twice. If I compared the time, I’d miss slow retries. So I look at the ID. If I’ve seen it, you get the first answer back and nothing new is saved. Tap Send twice yourself and that’s two IDs, so two messages.

## Locked with its own key {m-seal}

Before it’s stored, the text gets encrypted. Every message has its own key, tied to the exact row it lives in. If somebody walks off with a copy of the database, they’ve got gibberish.

My server can still open it, so this isn’t end-to-end encryption. I’d rather say that than let you assume it.

## The database checks too {m-db}

Being signed in doesn’t mean you’re in Riya’s conversation. My API checks that. And if I ever forget to, the database has its own rules and still says no.

## The bell {m-bell}

Now the message is saved and Riya needs to know. The database rings a bell, and every open app that cares hears it.

The bell only says “something changed”. It never carries the message. And if one phone is on bad signal and can’t keep up, I hang up on that one, so it doesn’t slow down everybody else. It reconnects and catches up by itself.

## The empty push {m-push}

If Riya’s app is closed, a notification has to wake her phone. Those go through Google and sit on a lock screen, so mine has nothing in it. It just says there’s something new.

Her phone wakes up, asks my server for the rest, and I check again if she’s allowed to see it. If she blocked you a second ago, she gets nothing.

[[push]]

## What it costs {m-done}

A lot of small trips. An extra lookup at the door, an extra trip to fetch the words, a receipt to store for every send. I could save all of that by trusting things a bit more.

I tested the live part with 150 people at once for an hour, on my own machine. 147,909 requests, and 99.96% of them worked. So the extra trips are fine at that size. I don’t know yet what they’re like at a hundred times that, because I haven’t been there.

And after all that, it says “Chai at 6?”.
