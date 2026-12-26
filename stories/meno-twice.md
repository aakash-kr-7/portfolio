---
no: 10
title: I built MENO twice
where: Next door, MENO
floor: m2
back: meno-team
next: glass
about: The first version had vector search, a knowledge graph and memories that faded with age. The second is a folder of text files, and it’s better.
alt: MENO’s building, with Claude, ChatGPT and Antigravity on the top floor.
---
Claude did most of the coding on Asweare with me. ChatGPT measured things and gave me second opinions, and I used Antigravity too. None of them knew what I’d told the others.

So every new chat started from zero, and I kept explaining the same decision. MENO is the memory I built so I could stop doing that.

I’ve built it twice.

## The impressive one {meno-notes}

The first version had everything. Notes went into Postgres and got turned into vectors, so you could search by meaning. There was a knowledge graph that linked them together. There was a cache, and a server to run it all.

And it had a memory that faded. A decision lost half its weight every 180 days, a bug report every 30, a bit like people forget.

It sounds great when you explain it. It was a lot to install for something that’s meant to save you time, and most of what broke in it broke because of all those parts.

<!-- Aakash: the moment you decided to throw it out? -->

## Old isn’t wrong {meno-team}

The fading sounds clever. It was the wrong idea.

A two-year-old decision can still be holding up the whole project. Something you decided yesterday might already be reversed. Age tells you nothing about which one that is.

What you really want to know is if it’s still true. And for code, there’s a cheap way to check.

## Notes that quote the code {meno-stale}

Now a memory is a small text file in your repo. It says what you decided and why, and it quotes the lines of code it’s about.

When an agent reads it, MENO looks for those lines. Still there? Then here’s your answer. Gone? You still get the note, marked “check first”.

[[stale]]

No database, no account. You can open it, edit it, and review it in a pull request like everything else. And if you go back to an old branch, you get the decisions that were true on that branch, for free.

## Did it get worse at finding things? {meno-notes}

I measured it, because throwing out vector search sounds like a step back.

On made-up test projects it found every memory when the question was direct, and 56% when the question was reworded. Adding vectors back on top didn’t find any more, and it would’ve meant downloading a model first. So they stayed out.

It’s test data that I generated, so it tells me which version is better. It doesn’t tell me how it’ll do on your project.

## What isn’t solved {meno-team}

MENO notices that code changed. It can’t tell if the decision is now wrong. That’s why it says “check first” and never “wrong”.

It also depends on the agent choosing to write things down. I can remind it, but I can’t force it. And I’ve only really used it in Claude Code on Windows. The other tools I’ve tested with sample inputs.

The first version is more fun to explain. The second one is the one I use.
