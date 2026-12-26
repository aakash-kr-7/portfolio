---
no: 8
title: Why my first glass looked cheap
where: Floor 11, The app
floor: phone
back: front-glass
next: settings
about: I got liquid glass working on Android, put it on everything, and it looked cheap. It got better when I made it flat until you touch it.
alt: The phone on the roof of the building, with its glass tab bar and buttons floating off the screen.
---
Apple’s liquid glass was the inspiration. I wanted the same reflections and the same colours stretching at the edges in my Flutter app, so I found a library that does it, liquid_glass_easy, and started building it in. It began with one tab bar. Then I wanted it everywhere, and getting it to work on Android was such a task to do.

And after all that work, it just looked cheap.

## I’d put it on everything {glass}

If one thing on the screen is glass, you look at it. If everything’s glass, you don’t know where to look.

It was also expensive. A phone running at 60 frames a second gets about 16 milliseconds to draw each one, and I was spending that on bending light through buttons that weren’t even moving.

It’s very easy to make this look cheap and quite difficult to make it look premium.

## Now it’s flat until you touch it {phone}

A switch that’s on is just a flat mark. It only turns into glass when you put your finger on it. It stretches when you drag it and goes flat again when you let go.

[[springs]]

## How the stretch works {island}

This is the part I like most. Everything you drag has two edges, and each edge is on its own spring. The front one takes 0.27 seconds for a swing and the back one takes 0.43.

So the front runs ahead, the back is late, and in between it’s long. I didn’t animate the stretch at all. It just comes out of the two springs moving at different speeds.

It’s the same on this page. I moved the springs over from the app with the same numbers.

## What isn’t mine {glass}

The shader that bends the light comes from liquid_glass_easy, which is open source, so I didn’t write that part. The springs, the controls and what happens on slower phones are mine.

I also had to draw every control more than once. There’s the real glass, a painted version for phones that can’t keep up, and a plain one if you’ve turned motion off. They all have to be the same size and feel the same under your finger.

I’ve run it on a few different Androids, and the oldest is a Redmi that’s about six years old. It’s smooth on all of them.
