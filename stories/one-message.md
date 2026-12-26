---
no: 11
title: What happens to one message
where: Floor 6, API
floor: api
back: api
next: database
about: You text Riya “Chai at 6?”. This is everything that happens between your phone and hers, one floor at a time.
alt: The API floor, where a stamp comes down on every request.
---
You text Riya “Chai at 6?” and it shows up on her phone. Here’s what happened in between.

## It gets an ID before it leaves {m-phone}

The first thing your phone does is save the message to itself, with an ID it just made up. Only then does it try to send.

So if you’re in the metro with no signal, nothing’s lost. The message is on your phone, waiting.

## Are you still signed in? {m-door}

At the server, the first question is who you are. Your phone shows a token, a kind of pass. I check that it’s real and hasn’t expired.

Then I check if that sign-in is still alive. A pass stays valid until it runs out, even if you’ve signed out since, so I look it up every time.

## Have I seen this one? {m-api}

Say the server saved your message, but your signal dropped before you heard back. Your phone can’t tell if it went through, so it sends it again.

If I compared the words, I’d delete things you meant to say twice. If I compared the time, I’d miss slow retries. So I look at the ID. If I’ve seen it, you get the first answer back and nothing new is saved. Tap Send twice yourself and that’s two IDs, so two messages.

## Locked with its own key {m-seal}

Before it’s stored, the text gets encrypted with AES-256-GCM. Every message has its own key, tied to the exact row it lives in. If somebody walks off with a copy of the database, they’ve got gibberish.

My server can still open it, so this isn’t end-to-end encryption.

## The database checks too {m-db}

Being signed in doesn’t mean you’re in Riya’s conversation. My API checks that. And if I ever forget to, the database has its own rules and still says no.

## The bell {m-bell}

Now the message is saved and Riya needs to know. The database rings a bell (`LISTEN/NOTIFY` in PostgreSQL), and every open app that cares hears it.

The bell only says something changed. It never carries the message. If one phone is on a slow connection and more than 64 KiB is waiting for it, I drop that one so it doesn’t slow down everybody else. It reconnects and catches up by itself.

## The empty push {m-push}

If Riya’s app is closed, a notification has to wake her phone. Those go through Google and sit on a lock screen, so mine only says there’s something new.

Her phone wakes up, asks my server for the rest, and I check again if she’s allowed to see it. If she blocked you a second ago, she gets nothing.

[[push]]

## Is it fast enough? {m-done}

That’s a lot of small trips. There’s an extra lookup at the door, an extra trip to fetch the words, and a record to store for every send. I could skip all of that by trusting things a bit more.

I tested it with 150 people at once for an hour, on my own machine. 147,909 requests, and 99.96% of them worked. 95% of messages arrived within 2.1 seconds. That’s fine for where the app is now.

And after all that, it says “Chai at 6?”.
