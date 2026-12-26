---
no: 15
title: How I put it on AWS and cut the bill
where: Floor 1, AWS
floor: cloud
back: aws
next: meno-twice
about: My first real deploy on AWS, what broke on the way, and how I got it from about $158 a month to about $40.
alt: The bottom floor of the building, a server cabinet with its drawer open and one server inside.
---
I’d never deployed anything like this before. I wanted to learn AWS properly, so I built it the way you’re supposed to for a big app. Then I saw what it would cost.

## The big version {big}

It had two copies of the API on Fargate, a load balancer to split people between them, and two small servers so everything inside could reach the internet without being on it.

It didn’t go up in one go. For those two small servers I’d picked a type called `t4g.micro`, and that part of Mumbai was out of them for hours. AWS can just run out of a type of computer. So now the code has a second and a third choice.

Then the database changes stopped halfway. On my laptop I’m the superuser, so I can do anything. On RDS the main login isn’t a superuser, and it can’t touch things owned by a role it made itself. So it borrows that role, does the one change, and gives it back.

## The bill {small}

The estimate for all of that was about $158 a month. The pilot was planned for about 50 people.

[[bill]]

So I went through it and asked what happens to 50 people if this isn’t here. For the load balancer and the two small servers, nothing happens to them.

I moved everything onto one ARM server. A program called Caddy sits in front of it and handles the certificate, and if the API restarts it holds your request for up to 30 seconds. The database is the one thing I didn’t put on there to save more, because AWS looks after it for me and I can’t get lost data back.

It now costs me about $1.3 to $1.5 a day for everything, so about $40 a month.

## What I gave up {small}

If that one server dies, the app is down until a new one is up. I’m okay with that for now. I wouldn’t be for thousands of people.

The big version is still there in the code, so I can go back to it. And I can practise the whole setup in Docker on my laptop, firewall and everything, before I touch AWS.

## Backups, and people who left {cloud}

A locked copy of the database leaves AWS every night. The tricky part is what happens after you restore one. If somebody deleted their account last week and I bring back a copy from before that, they’re in there again.

So I also keep a list of deletions, and after a restore my code runs all of them again. I tried it for real. I deleted an account, restored it from a backup, and deleted it again.

I don’t regret building it big, because that’s how I learned what each piece is for. I’d just check the price first next time.
