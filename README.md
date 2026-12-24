# Aakash Kumar, portfolio

The portfolio of **Aakash Kumar**, a backend and full-stack engineer in Delhi NCR. It shows two systems he built end to end:

- **[Asweare](https://www.asweare.app):** a social app for the people you actually know. Flutter app, TypeScript API, PostgreSQL 17 and an AWS CDK stack in Mumbai, live since December 14, 2026.
- **[MENO](https://github.com/aakash-kr-7/meno):** a memory layer for AI coding tools. FastAPI, PostgreSQL with pgvector, Redis, an MCP server and a Python SDK.

## The idea

The page sells the person, not the app. A 3D map of the whole Asweare system sits behind the hero: every tile is a part he built and wired up. Scroll and four journeys play through it (a photo, a chat message, asking the AI for a plan, deleting an account), each step lighting the parts it touches. Then the film of Asweare’s name, and one Tuesday in the app from 8:12 am to 10:52 pm: on the phone, what the person sees; beside it, what the system was doing at that moment. Then 13 short stories: what he wanted, what got in the way, how he got it working.

Why this and not a generic effect: see [the design notes](docs/RESEARCH_AND_DESIGN_NOTES.md).

## Stack

| Piece | Choice | Why |
| --- | --- | --- |
| Build | Vite 8 + TypeScript, no framework | One page, about 61 kB gzipped before the 3D chunk loads |
| Motion | GSAP 3.15 (ScrollTrigger, SplitText) | Industry standard for scroll work, fully free since 2025 |
| Scroll | Lenis, driven by GSAP's ticker | Smooth scroll that never disagrees with ScrollTrigger about a frame |
| 3D | Three.js with hand-written GLSL shaders | Glass tiles, flowing wires, a travelling packet; loaded after the text, paused off screen |
| Type | Anybody (variable width) + Figtree | Width axis animated directly; Figtree is Asweare's own UI face |

## What moves

- **Opening:** the name fills the screen the moment the page paints. One orange dot runs through it like a message through a system, each letter swelling as it passes, then the letters fly into the header. It is inline in `index.html`, so it waits for nothing. Once per session; any click, key or scroll skips it, and `?opening` in the address replays it.
- **Loading:** the 3D map arrives in the background, or its picture does if it can't load (`src/motion/stage.ts`). When frames run slow its quality steps down (`src/motion/pace.ts`); `?quality=0` to `?quality=3` fixes a level.
- **The system:** 22 glass tiles and their wires in 3D, slowly turning, with pointer parallax. Hover a tile for its name, click to read its story.
- **Follow it through:** a pinned section; each scroll step lights one path, a glowing packet travels it, the caption explains it, and a real app recording plays alongside.
- **Cards:** rise in as a group and unfold their stories smoothly.
- **One Tuesday:** the sky follows the clock, one phone stays beside the words and changes recording with them, and the sun crosses the page and lands as the full stop of "Done."
- **Contact:** each letter of "Let's build something." changes weight and width with the pointer.

Under `prefers-reduced-motion`, or without WebGL, the page shows a still frame of the system and the journeys as plain lists.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # type-check, then build to dist/
npm run preview   # serve dist/
```

## Edit the personal bits

Everything personal is in [`src/config.ts`](src/config.ts): email, LinkedIn, resume, live-status URL and links that are not ready yet. A link set to `null` is hidden, never left broken.

## Project layout

```
index.html            all copy, readable without JavaScript
src/config.ts         links and facts that change
src/system/graph.ts   the system's parts, wires and journeys, in plain words
src/system/scene.ts   the Three.js scene and its shaders
src/motion/follow.ts  the pinned journeys
src/motion/day.ts     the film and the Tuesday: sky, sun and the one phone
src/motion/media.ts   lazy videos, card reveals
src/motion/stage.ts   loads the map in the background
src/motion/pace.ts    lowers the map's quality when frames run slow
src/motion/           cursor, kinetic type, setup
src/styles/main.css   tokens and layout
src/styles/day.css    the film, the Tuesday, and the cards' newer pieces
public/media/         real app recordings, the console screenshot, brand art
docs/                 research, inventory, what's left, what needs a real computer
```

## Docs

- [Research and design notes](docs/RESEARCH_AND_DESIGN_NOTES.md)
- [What needs your own computer](docs/NEEDS_YOUR_COMPUTER.md)
- [Build status: done and left](docs/BUILD_STATUS.md)
