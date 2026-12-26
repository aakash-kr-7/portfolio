---
no: 4
title: How I made this building
where: The whole building
floor: phone
scene: wide
back: end
next: aws-bill
about: A dot field, a plain room, a city, clouds and a castle kingdom that I threw away, and why the version that stayed is a sundial.
alt: The whole building at the end of the day, its shadow on the 6 of the sundial it stands on.
---
I wanted you to be able to see a system. Most of what I built for Asweare is invisible: a message gets checked, locked, stored and passed on, and all you ever see is “sent”.

So I made it a building. The app is on the roof, the server’s at the bottom, and a message is a ball that rolls down through every floor.

Getting there took a lot of versions, and I threw most of them away.

## The ones that didn’t make it {wide}

The first page had a field of dots behind it. It looked nice and it said nothing. Then there was a 3D map, and after that the tower, standing alone in a plain room.

A tower in an empty room looks unfinished, so I kept trying to give it somewhere to be. First a small city. Then I put it in the clouds. Then I built a whole kingdom around it, with castles and a windmill.

[[versions]]

The clouds were pretty and cost me half my frame time. With the whole building in view a frame took 10.8 milliseconds. Without them it takes 5.2.

The kingdom was the closest. Everything else on the page was finally right. But the castles had no reason to be there. They were scenery, and you could tell.

<!-- Aakash: any early sketches or screenshots? And which version nearly shipped? -->

## Why it’s a sundial {sundial}

I stopped asking what would look good behind it, and asked what the app does. It plans your day.

So now the page is a day. The building stands on a sundial and it’s the hand. As you scroll, the shadow moves round the hours, and at the end it’s on 6 in the evening.

There’s no usual shadow trick behind it. The building is close enough to a stack of boxes that I can work the shadow out for every pixel, sharp at its foot and soft at its tip.

## The numbers are real {wheel}

I had one rule for the machines inside: if it’s in the building, it’s true.

The database is a wheel with 137 pins, because there are 137 tables. The 230 threads between them are the real links between those tables. If the app changes, the wheel has to change too.

The message you send at the top really gets encrypted, in your browser, the way Asweare does it. The letters printed round the metal on the encryption floor are yours.

## How it’s made {climb}

The building is modelled in Blender, from a Python script, so I can change a floor and run it again. The way light bounces around in there is slow to work out, so it’s done once and saved as pictures.

Your browser does the rest live, with Three.js and shaders I wrote. No framework.

The film at the start is shot inside this same building, frame by frame. Its last frame is the first view of the live one, so you don’t see the swap.

## What it cost me {end}

It’s heavy. Several megabytes, and a real graphics chip helps. The page times a few hidden frames while it loads and picks a quality your machine can keep up with. If there’s no 3D at all, you get the same words over still pictures.

I’ve looked at it in a lot of window sizes on my own laptop. I haven’t tested it properly on every phone, or with a screen reader, and I’d like to.

What I’d keep from all this is the question. “What would look cool here?” got me castles. “What does the app do?” got me a sundial.
