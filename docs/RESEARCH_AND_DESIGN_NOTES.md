# Research and design notes

Written so the next person or coding agent can continue without redoing the research. Researched December 22, 2026.

## 1. The brief

- **Who opens it:** founders, engineering managers and recruiters at Delhi NCR startups, often on a phone, often for under a minute.
- **The reaction to aim for:** "this person actually built all of that", within seconds. The visuals get attention; the substance has to hold it.
- **Positioning:** lead as an engineer who shipped, not as a founder. One real product, every layer, live on AWS. Open to internships and full-time roles, pay floor ₹30k a month.
- **Projects shown:** Asweare and MENO only. Nothing else.

## 2. What the best portfolios do, and how they're built

| Site / case study | What stands out | How it's built |
| --- | --- | --- |
| [Shader uniforms to clip-path wipes (Codrops, May 2026)](https://tympanus.net/codrops/2026/05/06/from-shader-uniforms-to-clip-path-wipes-how-gsap-drives-my-portfolio/) | Video transitions with pixelated noise masks and chromatic aberration; scroll-scrubbed "next project" morph; scramble text reveals | Vite + React + TS, GSAP (SplitText, ScrollTrigger), **OGL** over Three.js for size, Lenis synced to GSAP's ticker, one `progress` uniform tweened by GSAP and read by a stateless shader, View Transition API for routes. Pauses the rAF loop after 90 idle frames. |
| [Arnaud Rocca (Codrops, Mar 2026)](https://tympanus.net/codrops/2026/03/31/arnaud-roccas-portfolio-from-a-gsap-powered-motion-system-to-fluid-webgl/) | A real fluid simulation driving a slider; a "leftovers" text transition that keeps shared letters | Nuxt SSG, GSAP effects auto-registered from a folder, OGL fluid sim (advection, curl, vorticity, pressure), frame-rate-independent dissipation `pow(d, dt*60)`, split text reverted after animating to save DOM nodes, `<noscript>` static fallback |
| [Stas Bondar '25 (Codrops, Mar 2025)](https://tympanus.net/codrops/2025/03/25/stas-bondar-25-the-code-techniques-behind-a-next-level-portfolio/) | Bayer-matrix dither shader on images, physics text that falls (Matter.js), Flip thumbnail-to-hero transition | Astro, GSAP (SplitText, ScrollTrigger, Flip, Draggable, quickTo), Three.js, Barba.js page transitions, dynamic imports per case study |
| [Brice Deguigne '26 (Codrops, Nov 2026)](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/) | A full 3D room with particle projects | Three.js on WebGPU via TSL (falls back to WebGL 2), baked lighting from Blender, quality tiers picked by GPU detection and lowered live if frame rate drops. Cut first load from 8.8 MB to about 3 MB. |
| [Best award-winning sites of 2026 (Hon Tran)](https://www.hontran.dev/blog/best-award-winning-websites-2026) | By-Kin, Iventions, Mat Voyce (kinetic type), Uncommon Studio, Minh Pham | Mostly Next.js or Astro + GSAP, with Three.js used for atmosphere, not spectacle. Benchmarks: Active Theory, Lusion, Resn, Obys, Unseen. |
| [GSAP is free (Webflow, 2025)](https://webflow.com/blog/gsap-becomes-free) | | Every GSAP plugin, including SplitText and the former Club plugins, is free for commercial use. |

**Patterns that repeat across every winner:**

1. GSAP + ScrollTrigger + Lenis is the default spine. Lenis is always driven from GSAP's ticker.
2. Lightweight WebGL (OGL) for one signature effect, with one uniform driven by GSAP.
3. Split text everywhere, but reverted or kept shallow to protect the DOM.
4. One orchestrated intro, then motion that answers scroll or the pointer.
5. A designed reduced-motion version, not just "animations off".
6. Ruthless load budgets: fonts first, defer the rest, pause loops when idle.

## 3. How to sell a candidate (what hiring managers say they want)

Sources: [Underdog, portfolio that proves you can ship](https://underdog.io/blog/software-engineer-portfolio), [Underdog, what hiring managers look for on GitHub](https://underdog.io/blog/what-hiring-managers-look-for-on-github), [Toptal, writing a tech summary](https://www.toptal.com/resume/career-center/how-to-write-a-professional-resume-summary-a-guide-for-tech-professionals).

- **Every claim should be checkable.** Link a claim to a commit, a demo or a write-up. Unlinked keyword lists are ignored.
- **Two or three finished systems beat many experiments.** Hence Asweare and MENO only.
- **Say exactly what you built**, then the trade-offs, costs and limits. Decisions are more convincing than feature lists, which is why the "four decisions" section exists.
- **Numbers tied to a workload** (tests, migrations, deploy date) instead of adjectives like "passionate" or "results-driven".
- **Summary formula:** identity + specialty + proof + role fit, in two to four lines.
- **If AI wrote part of the code, say how you used it.** Hiring managers in 2026 expect it; what they check is whether a human set the architecture and verified the work. The "How I build" section answers that directly.
- **GitHub profile:** one-line pitch, current focus, pinned repos with a problem-first README, a contact path.

**Wording rules used on the site** (from his own emails: short plain sentences, no exclamation marks, formal with companies):

- First person, plain verbs: built, shipped, chose, run, check.
- No "passionate", "rockstar", "ninja", "results-driven", "dynamic team".
- Keywords recruiters search for, used inside real sentences: backend, full-stack, Flutter, TypeScript, Node.js/Fastify, PostgreSQL, AWS, CDK, Docker, REST APIs, FastAPI, Python, CI/CD, system design.
- Facts used are checked against the repos: 206k lines of Dart (app 179k + design system 27k), 3,144 tests (1,413 mobile, 130 design system, 486 API, 1,051 database, 37 web, 27 infra), 210 migrations, 439 commits on 53 days since Oct 5, 2026, first AWS deploy Dec 14, 2026. MENO: first commit Jun 17, 2026; 20+ endpoints, 9 MCP tools, 30 integration tests.
- "Six months" holds only as the span of the work, from MENO's first commit (Jun 17) to now. Don't stretch it to 7 or 8, and don't say "almost every day": MENO's history is 15 commits on four days in June, and the record between Jun 29 and Sep 24 is thin. The strong, checkable number is Asweare's: 439 commits on 53 days between Oct 5 and Dec 22, 2026. The Tether design set (10 documents, 80+ files) is dated Sep 24, 2026 in Drive.
- **No user numbers until analytics show them.** `src/config.ts` has a `USERS` slot.

## 4. Design system

- **Colours:** white `#ffffff`, ink `#19191f`, Asweare orange `#ff6a1f` (both from Asweare's brand mark), MENO teal `#0c4f56` with `#8fd3cd` lines, warm grey panels `#f4f3f1`.
- **Type:** Anybody variable (width axis 50 to 150 and weight 100 to 900) for display, Figtree variable for body (Asweare's web face). Headlines sit at width 70 to 80; motion moves the width axis, not just position.
- **Signature:** the orange dot. It's the intro, the cursor, the rail marker, the island bullets and the favicon. It comes from Asweare's mark and its dynamic island.
- **Layout:** full-width bands, content up to 1280 px, left-aligned. Dark ink band for numbers, teal band for MENO, orange band for contact.

## 5. Ideas not built yet, in priority order

1. **Real screen recordings of Asweare** in the descent section (the phone layer especially). Needs a real device; see NEEDS_YOUR_COMPUTER.md.
2. **A phone mock that plays the dynamic island** while the "app" layer is active, built from those recordings or from the design system's own island.
3. **Shader transition between sections** (pixelated noise mask with a `progress` uniform, like the May 2026 Codrops case), for hero to proof strip.
4. **Architecture diagram that draws itself** on scroll in the cloud layer (SVG paths with stroke-dashoffset scrubbed): app to ALB to Fargate to RDS, SQS to workers.
5. **MENO live demo:** a small typed "store / retrieve" console showing decay ranking with canned data, all client-side.
6. **Case-study pages** (`/asweare`, `/meno`) with View Transitions from the home cards.
7. **Quality tiers** for the dot field: lower point count if frame time rises above 20 ms.
8. **Sound** (optional, off by default): a soft tick when islands open.

## 6. Known limits

- The live API badge depends on the Asweare API sending a CORS header for this site's origin. Without one, the badge falls back to "Live on AWS Mumbai since December 14, 2026". To make it truly live, allow the portfolio's origin on `GET /health/ready` only.
- The dot field uses WebGL 1 points. If WebGL is unavailable the canvas is removed and the hero still reads on white.
