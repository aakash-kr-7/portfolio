---
no: 16
title: Why I built my own memory for AI agents
where: Next door, MENO
floor: m2
back: meno-team
next: v-tools
about: My coding agents forgot what we’d decided, and keeping notes for them by hand cost me time and tokens. So I built MENO, and it’s open source.
alt: MENO’s building, with Claude, ChatGPT and Antigravity on the top floor.
---
I built Asweare to learn technologies, and I learned the ones I wanted to learn. I did it with coding agents: mostly Claude Code, with ChatGPT and Antigravity next to it.

So I also had to learn how to work with them. I wrote my own skills for the things I kept repeating, like checking a database change or going through everything before a release. I wrote hooks that stop an agent from touching files it shouldn’t. That part worked.

Memory didn’t.

## What it was like without it {meno-team}

You decide something in one chat, and the next chat has no idea. So I kept a big pile of notes for them, and I maintained it myself.

It got out of hand. At one point there were 542 records and about 260,000 words, and every agent was supposed to go through the parts that mattered before it did anything. That’s a lot of tokens before a single line of code gets written.

And I kept changing my mind, because that’s how you build something. The old decision was still in there, in the same confident voice as the new one, and the agent couldn’t tell which one I still meant. I had to remember it all myself. In the end I deleted 531 of those records.

## The first MENO {meno-notes}

I already had something for this. MENO began as an open source project, when I was playing around with MCP, memory graphs and knowledge graphs. It was a pretty common problem and I wanted to see if I could solve it.

It had everything. Your notes went into Postgres and got turned into vectors, so you could search by meaning. A graph linked them together. Redis kept the recent ones. There were nine tools and a server to run it all.

I think the idea was quite good. It was also a lot to install for something that’s meant to save you time.

## The one I use now {meno-stale}

I kept building on it and using it, and it ended up as something much smaller.

A memory is a text file in your repo. It says what you decided and why, and it quotes the lines of code it’s about. When an agent asks, MENO opens the code and looks for those lines. If they’re still there, it gets the answer. If they’ve changed, it still gets the note, but it’s marked “check first”.

[[stale]]

There’s no database and no account. It’s in Git with everything else, so you can review it in a pull request, and an old branch has the decisions that were true on that branch.

## Not wasting tokens {meno-notes}

This was a big part of it for me. A memory tool that puts everything into every chat is just my pile of notes again.

So MENO only gives the agent the notes that match what it’s doing. It gives each one once, not on every message. A note can quote 12 lines of code at most, because one of them once quoted a whole file. And when nothing matches, it says nothing.

Saying nothing is harder than it sounds. I tried vector search again, and one model could find 98% of the notes, but it couldn’t tell when there was nothing to find. It’d fill the chat with something unrelated. So I search by words, and each memory carries a few extra words that people might ask with. If you ask with the same words, it finds everything. If you say it differently, it finds a bit more than half.

## Breaking it {meno-team}

The first time I watched a real session with it, the agent did the work and didn’t write anything down. So now MENO asks once if a decision wasn’t saved.

Then I had it reviewed by something whose only job was to break it, and that found 15 problems. After that I still caught it keeping “use Postgres” and “use SQLite” next to each other as if both were true. All of those are fixed.

It sees that the code changed. It doesn’t know if you were wrong, so that part is still on you.

It’s free and open source. I use it with Claude Code, and it’s built to work with other agents too, so if you try it with one of those, tell me what breaks.
