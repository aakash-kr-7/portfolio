---
no: 2
title: 70 photos took down my server
where: Floor 4, Photos
floor: queue
back: security
next: took-out
about: I attacked my own API with 70 uploads and no account, and it fell over. What it was doing wrong, and why 200 at once didn’t matter after the fix.
alt: The building at night, with uploads from nobody hitting the sign-in floor.
---
I’m a Certified Ethical Hacker, so I pointed it at my own app. This one was only about uploading photos.

I didn’t sign in. I didn’t even have an account. I just sent photos at the server, a lot of them at the same time.

At 70 it stopped answering. Not only for photos. For everyone, for everything.

<!-- Aakash: what were you trying that day, and what did it feel like when it fell over? -->

## It was being polite to strangers {fall}

The API runs in a box with a memory limit of 896 MiB. When a photo arrived, it loaded the whole file into that memory first. Then it asked who sent it.

So a stranger could make my server hold a big file just by offering one. Do that 70 times at once and the box is full, and a full box gets stopped.

Nothing about that code looks wrong when you read it. Each step was fine. They were just in the wrong order.

## Who are you, then what’s in the file {held}

The main fix is one sentence long: check who’s asking before reading what they sent.

If you’re not signed in, you get turned away while the photo is still on your side. My server never has to hold it.

Then I ran it again, and this time I sent 200 at once. The API sat at 97 MiB and carried on.

[[flood]]

## I don’t open photos in there at all now {queue}

Keeping strangers out isn’t enough, because someone with an account can send a bad file too. A photo can be small to send and huge to open.

So the API doesn’t open photos any more. It puts them in a queue, and a separate worker picks them up. The worker has its own memory limit and 30 seconds to finish. If a file gets it stuck, the worker gets thrown away and the API never notices.

The worker also doesn’t keep your original. It builds a fresh image from the pixels, in three sizes, so the location your phone wrote into the photo stays out.

## What it cost me {photo}

Your photo takes a moment to show up, because it’s waiting in a line now. That’s a real downside in a social app, where you post something and want to see it.

I also needed a place for the photos that keep failing, so I hear about them. Before this there was one thing that could break. Now there are three small ones: the queue, the worker and the pile of failures. Each of them can break without taking the rest down, and that’s the trade I wanted.

## What isn’t solved {dark}

It’s still one server. If the whole machine goes, the app goes with it until a new one is up. This fix keeps one kind of attack out. It doesn’t make me hard to knock over in every way there is.

What I’d take from it is this. Testing that uploading works, and testing what happens when somebody does it wrong on purpose, are two different tests. Only one of them found this.
