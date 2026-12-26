---
no: 2
title: How the planner works out your day
where: Floor 10, V, the planner
floor: v
back: v-plan
next: quiet
about: The AI works out what you mean and my own code does the planning. What it leaves room for, and what happens when you’re late.
alt: V, the planner, on its floor of the building.
---
You can ask a big AI model to plan your day and it’ll give you something that looks great. Then you check it and it put two things at 4, or it gave you eleven hours of work before dinner.

So in Asweare the AI doesn’t plan. It works out that you said “I’m 45 minutes late”, and from there it’s my own code.

## What it does {v}

It’s plain arithmetic over one day. It knows what already has a time, how long things usually take you, when you wake up and when you want quiet. Then it finds a place for everything that doesn’t have a time yet.

- It leaves 10 minutes between two things, and 15 around an appointment.
- After an hour and a half of work it puts in a break.
- It keeps lunch free at 1.
- It never moves something that has a fixed time to make room for something that doesn’t.

Because it’s arithmetic, it can’t double-book you, and I can always see why it did what it did.

## When the day goes wrong {v}

You can say you’re late, and everything after now moves. You can ask what to do right now if you’ve got 20 minutes. You can move what you didn’t finish yesterday, or make today lighter.

If a lot of things would change, it shows you the list first and waits for your yes.

## Undo {receipt}

Everything can be undone. But if you moved something again after V did, putting the old day back would break your newer one. So it checks first, and if something changed in the meantime it tells you.

And since none of this needs an AI, you can still plan your day when the AI is down.
