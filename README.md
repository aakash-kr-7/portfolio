# Aakash Kumar, portfolio

The portfolio of **Aakash Kumar**, a backend and full-stack engineer in Delhi NCR. It tells the story of two systems he built end to end:

- **[Asweare](https://www.asweare.app):** a social app for the people you actually know. Flutter app, TypeScript API, PostgreSQL 17 and an AWS CDK stack in Mumbai, live since December 14, 2026.
- **[MENO](https://github.com/aakash-kr-7/meno):** a memory layer for AI coding tools. FastAPI, PostgreSQL with pgvector, Redis, an MCP server and a Python SDK.

The site is itself meant as evidence: a small, fast, hand-built motion system rather than a template.

## Stack

| Piece | Choice | Why |
| --- | --- | --- |
| Build | Vite 8 + TypeScript, no framework | One page, no hydration cost, 71 kB of gzipped JavaScript in total |
| Motion | GSAP 3.15 (ScrollTrigger, SplitText) | Industry standard for award-level scroll work, and fully free since 2025 |
| Scroll | Lenis, driven by GSAP's ticker | Smooth scroll that never disagrees with ScrollTrigger about a frame |
| WebGL | OGL | The hero's dot field in one draw call, at a fraction of Three.js's size |
| Type | Anybody (variable width) + Figtree | Width and weight axes are animated directly; Figtree is Asweare's own UI face |

## What moves, and why

- **Intro:** one orange dot grows into a "dynamic island" with the name, then opens into the page. It's Asweare's own UI idea. About 1.8 s once per session, a short fade after that, and any click or key skips it.
- **Hero:** a WebGL field of people-dots. Dots near the pointer swell and turn orange; on phones the attractor drifts by itself. The headline rises out of a mask while its width axis relaxes.
- **The stack descent:** a dot falls down a rail through four layers (app, API, database, cloud), and each layer lights up as you reach it.
- **Decisions:** pills that open like the dynamic island: the pill stretches, the dot swells, the detail arrives.
- **Timeline:** six months scroll sideways while the page is pinned on desktop; phones get a native swipe.
- **Contact:** each letter of "Let's build something." changes weight and width with the pointer's distance.

Under `prefers-reduced-motion` the same content shows with no movement: no intro, native scroll, a still dot field and final numbers.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # type-check, then build to dist/
npm run preview   # serve dist/
```

## Edit the personal bits

Everything personal is in [`src/config.ts`](src/config.ts): email, LinkedIn, resume, live-status URL and the real user count. A link set to `null` is hidden, never left broken. The user count stays hidden until there's a real number.

## Project layout

```
index.html            all copy lives here, readable without JavaScript
src/config.ts         links and facts that change
src/main.ts           entry
src/links.ts          fills links from config
src/live.ts           asks the Asweare API if it's up
src/motion/           one file per motion idea
src/styles/main.css   tokens and layout
docs/                 research, design notes, what's left, and what needs a real computer
```

## Docs

- [Research and design notes](docs/RESEARCH_AND_DESIGN_NOTES.md)
- [What needs your own computer](docs/NEEDS_YOUR_COMPUTER.md)
- [Build status: done and left](docs/BUILD_STATUS.md)
