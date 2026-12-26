---
no: 10
title: What the app does when your signal drops
where: Floor 11, The app
floor: phone
back: front-offline
next: one-message
about: Asweare keeps a saved copy to read and holds what you do until you’re back. Most of it came from fixing a limit I’d set too low myself.
alt: The phone on the roof of the building.
---
A lot of this started with a mistake of mine.

Early on I put a rule on my server: one request a second for each person. It was a guardrail for quick testing. There was no need for anything bigger at that point, and I’d underestimated how many requests the app could actually handle.

Then the app grew. When you open it, it wants your feed, your day, your messages and the photos on all of them, and my own server kept saying no.

## The waiting line {phone}

The app sent each request as soon as the last one came back, so most of them landed in the same second and got refused. Then they all tried again together, got refused together, and gave up. If you switched tabs quickly, Discover just didn’t load.

So I made one line in the app that everything has to go through. What you tapped goes first, then what’s on your screen, and background stuff waits.

Then I fixed the actual rule. Now you can do about ten quick reads in a row, and it fills back up at about five a second. Floods still get stopped. That’s called a token bucket.

I kept the line, because it turned out to be good. When your signal is bad, what you tapped really should go before everything else.

## No signal at all {phone}

The app keeps a saved copy of what you last saw: your day, your people, your messages, the photos. It opens from that straight away and updates when it can.

If you do something with no signal, it isn’t done yet, and the app doesn’t pretend it is. It tells you you’re offline, shows that it’s waiting, and sends it when you’re back. That goes for posts, messages, reactions and changes to your day.

Each one has its own ID. So even if your phone has to send it a few times, my server only does it once.

The saved copy is encrypted on your phone, it’s for one account, and it’s gone after 30 days. If you sign out it gets wiped. If you block somebody, they’re removed from it too, because otherwise you’d open the app in the metro and still see them.

## Staying signed in {door}

To stay signed in, your phone has a pass that works once. You use it and you get a new one. If the signal drops while the new one is on its way, your phone has used the old one and never got the new one.

The lazy fix is to try the old one again. But that’s also what it looks like when somebody stole it, so the server has to refuse. So the app never does that. It asks you to sign in again and keeps all your drafts.

It’s annoying when it happens, but I couldn’t find a safe way around it.
