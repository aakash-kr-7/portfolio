# Aakash Kumar, portfolio

The portfolio of **Aakash Kumar**, a backend and full-stack engineer in Delhi NCR. It shows two systems he built end to end:

- **[Asweare](https://www.asweare.app):** a social app for the people you actually know. Flutter app, TypeScript API, PostgreSQL 17 and an AWS CDK stack in Mumbai, live since December 14, 2026.
- **[MENO](https://github.com/aakash-kr-7/meno):** a memory layer for AI coding tools. FastAPI, PostgreSQL with pgvector, Redis, an MCP server and a Python SDK.

## The idea

One phone tells the whole story. Its dynamic island says the app's real lines ("Sending your Post…", "Back online. Your Pulse went through.", "Taken back. Nobody sees it now."), and the caption beside it says what the system did to make each line true. Then the phone comes apart into its layers: screen, client, API, data, cloud. Every layer is his.

Why this and not a generic effect: see [the design notes](docs/RESEARCH_AND_DESIGN_NOTES.md).

## Stack

| Piece | Choice | Why |
| --- | --- | --- |
| Build | Vite 8 + TypeScript, no framework | One page, no hydration cost, about 59 kB of gzipped JavaScript |
| Motion | GSAP 3.15 (ScrollTrigger, SplitText) | Industry standard for scroll work, fully free since 2025 |
| Scroll | Lenis, driven by GSAP's ticker | Smooth scroll that never disagrees with ScrollTrigger about a frame |
| 3D | CSS 3D transforms (`preserve-3d`, `translateZ`) | The teardown runs on the compositor, so it holds up on mid-range Android. No WebGL. |
| Type | Anybody (variable width) for the site; Bricolage Grotesque, IBM Plex Serif and Figtree inside the phone | The phone uses Asweare's own three voices: brand, people, interface |

## What moves

- **Intro:** an orange dot grows into the island with the name, then opens. Once per session; any click or key skips it.
- **The noise:** five columns of invented feed junk (ads, bait, bots) drift behind the headline "Feeds forgot your friends. I built one that didn't." Scrolling tears the wall open from the middle.
- **The island:** a pinned stage. A post drops in, the phone goes offline and catches up, a plan is borrowed into the Planner, V drafts a task, a post is taken back. The island speaks each line; the caption explains the engineering.
- **The teardown:** the phone tilts and four plates slide out underneath it. The layer list lights up as each one lands.
- **MENO:** scroll moves time from day 0 to day 180, and each memory fades by its own half-life.
- **Contact:** each letter of "Let's build something." changes weight and width with the pointer.

Under `prefers-reduced-motion` the same content shows still: captions beside a still phone, MENO at day 60, no intro.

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
src/motion/noise.ts   the hero's noise wall
src/motion/stage.ts   the island stage and the teardown
src/motion/decay.ts   the MENO clock
src/motion/           intro, cursor, kinetic type, setup
src/styles/main.css   tokens, layout, the phone UI
public/media/         photos in the phone (credits in CREDITS.md)
docs/                 research, design notes, what's left, what needs a real computer
```

## Docs

- [Research and design notes](docs/RESEARCH_AND_DESIGN_NOTES.md)
- [What needs your own computer](docs/NEEDS_YOUR_COMPUTER.md)
- [Build status: done and left](docs/BUILD_STATUS.md)
