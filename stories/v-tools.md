---
no: 1
title: How I got an AI to run a planner
where: Floor 10, V, the planner
floor: v
back: v-talk
next: planner
about: You can text V pretty badly and it still sorts out your day. How I gave an AI real tools, cut down how often I call it, and stopped it from saying things it hadn’t done.
alt: V, the planner, on its floor of the building.
---
You can text V “gym, dsa n lab record dun” and it ticks off three tasks. That message never even goes to an AI. My own code reads it.

Getting there took three things: giving the AI real tools, calling it a lot less, and not believing what it says.

## Real tools {receipt}

The first V could only talk. That’s fine for a chatbot, but this is a planner, so when I say “move gym to 6” I want gym to be at 6.

So now V works through tools. There’s one that changes tasks, one that remembers something and one that forgets it. V fills in what it wants, my API checks every field, and then the normal planner code makes the change. It’s the same code that runs when you do it by hand, so V can’t do anything you couldn’t.

One call can carry up to 20 changes. “Gym at 6, move dentist to Friday and add milk” is three things, and I didn’t want three trips to the AI for it. If one of them fails, the others still go through. If it wants to change more than five, it asks you first. And you can undo it.

## Calling the AI less {rules}

“Done with gym” isn’t a hard sentence, and I was sending it to a big model anyway. That costs tokens, and you sit there waiting.

So I wrote a part that goes first. It knows the ways people spell tomorrow (tmrw, 2moro, tomorow), it reads your open tasks, and it works out what you mean. If it’s sure, it uses the same tools as V does. If it isn’t sure, it doesn’t guess. It passes your message to the AI exactly as you wrote it.

[[rules]]

About a quarter of my test messages get handled there, without a single token. For reminders it’s more than half. And if the AI is down, this part keeps working.

When a message does need the AI, I try not to waste the trip. V gets your day and at most 20 of the things it remembers about you, picked by how well they match what you said. It gets four rounds at most, and then it has to answer.

[[memory]]

One thing I learned about Gemini: if you force it to use a tool, it refuses when that tool’s rules have number or length limits in them. So I took the limits out of what Gemini sees. My API was checking all of that anyway.

## Not believing it {evals}

A model is really good at saying “done”. In my early tests V would tell me it had set a reminder, and there’d be no reminder.

It had the tools, but I’d left it up to the model whether to use them (`tool_choice` was on `auto`). So a lot of the time it just wrote back something friendly.

Now if you’re clearly asking for a change, V has to call a tool. And my server writes down every change that really happens. Before you see V’s reply, my code compares the two. If V says it did something and there’s no record of it, that sentence gets thrown out and V has to try again.

It changed how I test it too. I don’t read the replies. Each test starts a new account, sends a message through the real API, and then opens the planner to see what got saved. I’ve got 368 of those messages now, and a lot of them are spelled the way people really text.

## What it still can’t do {v}

It only does English. Sometimes it asks you something a person would’ve just known. And it needs my server, so with no signal there’s no V.
