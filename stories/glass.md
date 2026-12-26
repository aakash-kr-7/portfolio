---
no: 5
title: Why my first glass looked cheap
where: Floor 11, The app
floor: phone
back: front-glass
next: quiet
about: I put liquid glass on every control in the app, all the time, and it looked cheap. It got better when I made it flat until you touch it.
alt: The phone on the roof of the building, with its glass tab bar and buttons floating off the screen.
---
I went a bit crazy on the liquid glass. It started with one tab bar. Then I wanted it on every bar, switch and button in the app, so I built the whole set.

I put it on everything, all the time. And after all that work, it just looked cheap.

## Everything was shiny {glass}

When one thing on a screen is glass, you look at it. When everything is, you don’t know where to look, and it starts to feel like a sticker.

It was also expensive. A phone running at 60 frames a second gets about 16 milliseconds to draw each one, and I was spending that on bending light through buttons that weren’t even moving.

## Flat until you touch it {phone}

So now everything lies flat. A switch that’s on is just a flat mark.

Put your finger on it and it lifts up into glass. Drag it and it stretches. Let go and it lands, and it’s flat again. You only see the glass when you’re the one doing something.

[[springs]]

## The stretch is two springs {island}

The part I like most is how it moves. Every thumb has two edges, and each edge is on its own spring.

The one in front takes 0.27 seconds for a swing. The one behind takes 0.43. So the front runs ahead, the back is late, and in between it’s long. Then the back catches up. Nobody drew that stretch. It’s just what happens when two springs disagree.

It’s the same thing on this page. I moved the springs over from the app, number for number.

## What isn’t mine {glass}

The shader that bends the light is an open-source package called liquid_glass_easy. I didn’t write that, and I’m not going to pretend I did. The springs, the controls and what happens on slower phones are mine.

## What it cost me {phone}

I had to draw every control more than once. There’s real glass, a painted version for phones that can’t keep up, and a plain one if you’ve turned motion off. They all have to be the same size and feel the same under a finger.

And there’s something I still owe you: a frame-rate recording from a real phone. I built it to run at 60, but until I’ve recorded that, it’s a target and not a result.

In the end I didn’t make the glass better by adding anything. I made it better by hiding it most of the time.
