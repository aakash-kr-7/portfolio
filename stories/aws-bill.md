---
no: 9
title: I built it big, then took it apart
where: Floor 1, AWS
floor: cloud
back: aws
next: meno-twice
about: I designed my AWS setup for 10,000 users, ran it for nine days, saw the estimate, and cut it from about $158 a month to about $40.
alt: The bottom floor of the building, a server cabinet with its drawer open and one server inside.
---
I’d never deployed anything like this before. So I learned AWS and built it properly, designed for 10,000 users.

Then I looked at what it would cost. About $158 a month. The pilot was planned for about 50 people.

## What “properly” meant {big}

There was a load balancer in front, which shares visitors out between servers. There were network gateways, so the servers could reach the internet without being on it. There were extra copies of things, so one could fail and another would carry on.

All of that is what you’re supposed to do. I still think it’s a good design. It just wasn’t for the app I had.

## Nine days {big}

I ran the big version for nine days. It worked. Nothing was wrong with it except the size.

But a load balancer that shares visitors between servers is a strange thing to pay for when one server is nearly asleep.

## Taking it apart {small}

For every line on that bill the question was the same. What happens to 50 people if this isn’t here?

[[bill]]

The load balancer went. The gateways went. The extra copies went. The app moved to one ARM server, which is cheaper for the same work.

The database is the one thing I didn’t move onto that server to save more. It stayed on RDS, where backups are looked after. If a server dies, I can make a new one. If the data’s gone, it’s gone.

These are estimates from the Mumbai price list, before credits and tax, and the $40 isn’t from a real bill yet.

<!-- Aakash: the real bill, to replace the estimate. -->

## What it cost me {small}

One server means one thing that can go down. If the API restarts, the proxy in front holds your request for up to 30 seconds, so you probably won’t notice. If the whole machine goes, the app goes with it until a new one is up.

I decided that’s okay for a pilot, and it wouldn’t be for 10,000 people.

## I didn’t throw the big one away {big}

Everything is written as code, in TypeScript. Both versions are in Git. If people show up, I can deploy the big one again without having to remember how I did it.

That’s the part I’d tell someone starting out. I don’t regret building it big, because that’s how I learned what each piece is for. I’d just check the price before switching it on, not after.
