---
no: 13
title: How I keep people out of Asweare
where: The whole building
floor: door
back: security
next: missed
about: I’m a Certified Ethical Hacker, so I tested the security of my own app. What the server checks, how your messages are locked, and what happens to a bad photo.
alt: The building at night, with uploads from nobody hitting the sign-in floor.
---
I’m a Certified Ethical Hacker, so I try to break my own app. This is what’s in the way.

## Getting in {door}

You sign in with an email code or with Google, so there’s no password to steal. Your phone gets a pass that’s good for a while.

The normal problem with those is that they keep working after you sign out, until they run out. So if somebody has a copy of yours, they could still be in. I check on every private request if that sign-in is still alive, so signing out really does sign you out.

## Flooding it {held}

The server looks at who you are before it reads what you sent. If you’re a stranger with a big file, you get refused while the file is still on your side. It’s been tested with 200 uploads at once from nobody, and it carried on.

If you’re signed in there are limits too, on how many photos can come in at once and how fast you can ask for things. And you can’t hold a connection open by never finishing your request.

## Sending a bad photo {photo}

A photo can be small to send and huge to open. So the app’s server never opens them. A separate worker does, with its own memory and 30 seconds to finish. If a file gets it stuck, that worker gets thrown away and the app doesn’t notice.

It doesn’t keep your original either. It makes a new picture from the pixels, so the location your phone saved in the photo is gone.

## Stealing the database {m-seal}

Your messages are encrypted before they’re saved. Each one has its own key, tied to the exact place it’s stored, and the main key is kept somewhere else in AWS. So a stolen copy is just gibberish.

My server can still open them, because it has to. So it’s not end-to-end encryption.

## Leaking one by accident {db}

This one would be my own mistake and not a hacker’s. So the database has its own rules about who can see what, and there’s a scan that stops me from saving a password or a key into the code.

Notifications don’t have your words in them either. They go through Google, so they only say there’s something new, and your phone gets the rest from my server.
