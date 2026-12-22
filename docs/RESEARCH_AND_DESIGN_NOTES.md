# Research and design notes

Written so the next person or coding agent can carry on without redoing the research. Version 2, December 22, 2026.

## 1. The brief, in Aakash's words

- "Somebody who just opens that, immediately they should be like, oh my, what the fuck." From the substance as much as the visuals.
- "Talk more about the app and the stuff that we have done." Not stats for their own sake. The v1 line "439 commits across 53 working days" was cut for that reason.
- "Find niche. Find the ones that actually receive awards." The v1 dot field was called the most basic effect there is, and it was right.
- Copy in his own language: blunt, confident, short sentences. No swearing on the page.
- Projects shown: Asweare and MENO only. No user numbers until analytics show them. Nothing an interviewer could disprove.
- Who opens it: founders and engineers at Delhi NCR startups, often on a mid-range Android phone, often for under a minute.

## 2. What actually wins, from the winners' own pages

| Site and award | What makes it land | How it's built |
| --- | --- | --- |
| **Igloo Inc**, Awwwards Site of the Year and Developer Site of the Year 2024, by Abeto ([case study](https://awwwards.com/igloo-inc-case-study.html)) | One object per project (a procedurally generated ice block), a camera path through the whole site, UI that is part of the scene | Three.js with three-mesh-bvh, Svelte, GSAP, Vite. The UI itself is rendered in WebGL, so glitches and text scrambles are shader work (scrambles shift an SDF texture offset instead of restyling DOM). Volumes exported from Houdini through a custom VDB-to-browser compressor, smaller than a normal image. Frame rate measured all through development. |
| **Messenger**, Awwwards Developer Site of the Year 2025, by Abeto ([winners](https://www.awwwards.com/annual-awards/winners)) | Same studio, same thesis: one world, one continuous experience, no page boundaries | Real-time WebGL; no public write-up yet. |
| **Lando Norris**, Awwwards Site of the Year 2025 ([winners](https://www.awwwards.com/annual-awards/winners)) | A person's site that feels like an event: the subject's own world (racing, helmet, livery) drives every visual | Heavy real-time 3D and video. Too heavy to copy on a portfolio budget; the lesson is the subject's world, not the stack. |
| **Terminal Industries**, Awwwards SOTD Sep 2025 (7.68, Developer Award 7.89), CSSDA WOTD, by Rejouice ([Awwwards](https://www.awwwards.com/sites/terminal-industries), [site](https://terminal-industries.com)) | One cinematic hero object (a truck at dusk), headlines that split and stack on scroll, a live calculator that turns the pitch into numbers you play with | **CSS and Vue only, no WebGL.** Proof that award-level motion doesn't need a GPU scene, which matters for a mid-range Android audience. |
| **MindMarket**, Awwwards SOTD Dec 2025 (7.85), by Louis Paquet, Independent of the Year 2025 ([Awwwards](https://www.awwwards.com/sites/mindmarket)) | A single continuous thread that the scroll follows; Rive animations ride the path; cards stack on scroll | GSAP, Rive, DatoCMS. The connecting device is the UX, not decoration. |
| **100 Lost Species**, Awwwards SOTD Oct 2025 ([Awwwards](https://www.awwwards.com/sites/100-lost-species)) | The site is the message: it erases itself after 100 seconds | UI as narrative. |
| **Arnaud Rocca portfolio** ([Codrops, Mar 2026](https://tympanus.net/codrops/2026/03/31/arnaud-roccas-portfolio-from-a-gsap-powered-motion-system-to-fluid-webgl/)) | A real fluid simulation driving a slider; a "leftovers" text transition that keeps shared letters | Nuxt, GSAP effects auto-registered from a folder, OGL fluid sim, frame-rate-independent dissipation `pow(d, dt*60)`, split text reverted after animating. |
| **Shader uniforms to clip-path wipes** ([Codrops, May 2026](https://tympanus.net/codrops/2026/05/06/from-shader-uniforms-to-clip-path-wipes-how-gsap-drives-my-portfolio/)) | Pixelated noise-mask video transitions, scroll-scrubbed next-project morph | One `progress` uniform tweened by GSAP and read by a stateless shader; View Transition API for routes. |
| **Stas Bondar '25** ([Codrops, Mar 2025](https://tympanus.net/codrops/2025/03/25/stas-bondar-25-the-code-techniques-behind-a-next-level-portfolio/)) | Bayer-dither shader on images, physics text, Flip thumbnail-to-hero | Astro, GSAP (SplitText, Flip, Draggable, quickTo), Three.js, Barba.js. |
| **Brice Deguigne '26** ([Codrops, Nov 2026](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/)) | A 3D room of particle projects | Three.js on WebGPU via TSL with WebGL 2 fallback, baked lighting, quality tiers by GPU, cut first load from 8.8 MB to about 3 MB. |

**What the winners have in common, and the generic stuff they avoid:**

1. **One world, taken from the subject.** Igloo is ice, Lando is racing, Terminal is the yard. None of them decorates with an effect that could belong to anyone else. A cursor-reactive dot field could belong to anyone, which is why v1 felt basic.
2. **One device that carries the whole scroll.** Igloo's camera path, MindMarket's thread, Terminal's truck.
3. **The UI is part of the story,** not a frame around it (Igloo's WebGL UI, 100 Lost Species).
4. **Award-level doesn't require WebGL.** Terminal Industries got a 7.89 developer score with CSS and Vue.
5. **Performance is designed in,** with quality tiers, idle pauses and small payloads.

## 3. Concepts considered

| Concept | Verdict |
| --- | --- |
| **A. Cursor dot field (v1)** | Rejected. Generic, says nothing about Asweare. |
| **B. Full WebGL world (Igloo-style)**: a 3D campus where posts float | Rejected for now. Weeks of 3D work, heavy on mid-range Android, and the 3D would compete with the actual product. |
| **C. A 3D phone model (Apple-style)** rotating through screens | Considered. Needs a modelled phone and real screen recordings; looks like every product launch page. |
| **D. "Noise to people" hero**: a wall of machine feed that the scroll tears away | **Kept as Act 0.** It's Asweare's thesis in one image, and asweare.app already uses a noise-versus-friends motif. |
| **E. "The island narrates the backend"**: one phone; its dynamic island says the app's real lines ("Sending your Post…", "Back online. Your Pulse went through.", "Taken back. Nobody sees it now.") and a caption beside it says what the system did to make each line true | **Chosen as the signature.** Only Aakash can have this: it's his island, his strings, his engineering. It shows the product and the engineering in the same frame, which is exactly the gap a founder wants closed. |
| **F. Teardown**: the same phone tilts and comes apart into its layers (screen, client, API, data, cloud) | **Chosen as Act 2,** the payoff of "end to end". Built in CSS 3D (`preserve-3d`, `translateZ`), compositor-only, so it runs on phones. Inspired by Terminal's CSS-only approach and exploded-view product pages. |
| **G. MENO as a clock**: scroll moves time from day 0 to day 180 and each memory fades by its own half-life | **Chosen.** It is MENO's ranking formula, shown rather than described. |

## 4. The page as built (v2)

1. **Intro:** an orange dot grows into the island with his name, then opens. Once per session; any key or click skips it.
2. **Act 0, the noise:** five drifting columns of invented feed cards (ads, bait, bots, "People you may know"). Headline: "Feeds forgot your friends. I built one that didn't." Scrolling splits the wall from the middle and the cards scatter. `src/motion/noise.ts`.
3. **Act 1, the island:** a pinned stage, eight screens of scroll on desktop. The phone shows a feed built from the app's own fonts (Bricolage for the brand, IBM Plex Serif for what people write, Figtree for UI), colours and post types, with the Pexels photos the app ships. The island says the real lines; the caption says the engineering:
   - "Sending your Post…" then "Posted to your people." → operation ids, outbox, SQS.
   - "Back online. Your Pulse went through." → Drift offline store and replay.
   - "In your Planner" → Borrow makes a private copy; Postgres roles keep the feed out.
   - "Saved." after V's draft → V can't post; per-person allowance, spend fuse, provider quota.
   - "Taken back. Nobody sees it now." → deletion and the erasure job he caught wasn't running before launch.
4. **Act 2, the teardown:** the phone tilts to an isometric view and four plates slide out underneath (Client, API, Data, Cloud). The layer list lights up as each one arrives. `src/motion/stage.ts`.
5. **Three facts that tell a founder something:** live on AWS since Dec 14, 3,100+ automated tests, and the NAT fallback story (cost sense plus a real production problem).
6. **MENO:** a sticky day counter and five memories of different types fading as the scroll moves time forward. `src/motion/decay.ts`.
7. **How I work:** three blunt lines (spec first, agents used hard and checked, all layers shipped).
8. **Contact:** "Let's build something." with letters that change weight and width around the pointer.

## 5. How each effect is made

- **Smooth scroll:** Lenis driven from `gsap.ticker`, `lagSmoothing(0)`, `lenis.on('scroll', ScrollTrigger.update)`.
- **Fonts before measuring:** `document.fonts.load()` for each face before creating ScrollTriggers, plus a `ResizeObserver` on `<main>` that calls `ScrollTrigger.refresh()`. v1 shipped with triggers 600 px off without this.
- **Noise wall:** columns are duplicated card sets animated with `yPercent` 0 to -50 on infinite repeat (seamless loop), opposite directions per column. A scrubbed timeline spreads columns by `xPercent` from the centre with a slight rotate and fade.
- **Island morph:** measure width, swap text, measure again, tween `width` from old to new with `expo.out`, then `clearProps`. Same trick as a Flip, without the plugin. The progress bar under "Sending your Post…" is driven by scroll.
- **Pinned stage:** one GSAP timeline with total duration 1, so every tween's position reads as a share of the scroll. `ScrollTrigger.create({ pin: true, scrub: 0.7, animation: tl })` plus an `onUpdate` that picks the island line and the caption from progress.
- **Teardown:** `.stack { transform-style: preserve-3d }` inside a parent with `perspective: 1800px`; tween the stack to `rotateX(58) rotateZ(-26)`, then each plate to `z: -depth * gap`. All compositor transforms.
- **MENO clock:** one tween of `{ day: 0 → 180 }` scrubbed by scroll; each card's opacity is `0.12 + 0.88 * 0.5^(day / halfLife)` and its bar is `scaleX` of the same value.
- **Kinetic contact:** SplitText chars; per frame, each char's weight and width ease toward a target based on its distance from the pointer. Touch devices get a one-time width sweep instead.
- **Reduced motion:** no intro, native scroll, captions stacked beside a sticky still phone, MENO shown at day 60.

## 6. Selling the candidate

Sources: [Underdog, a portfolio that proves you can ship](https://underdog.io/blog/software-engineer-portfolio), [Underdog, what hiring managers check on GitHub](https://underdog.io/blog/what-hiring-managers-look-for-on-github), [Toptal, writing a tech summary](https://www.toptal.com/resume/career-center/how-to-write-a-professional-resume-summary-a-guide-for-tech-professionals).

- **Show the product and the engineering in the same frame.** That's the whole point of the island captions.
- **Decisions beat feature lists.** Each caption is a decision with its reason.
- **One honest war story beats ten claims.** The erasure job that nothing was running, caught before launch; the Mumbai zone that ran out of instance capacity mid-deploy.
- **Numbers only when they change a founder's view.** Live since a date, test count, nothing about commit counts.
- **Say how AI was used.** In 2026 hiring managers expect it; what they check is whether a human owned the architecture and verified the work.
- **Voice:** first person, short, plain verbs. "Every layer is mine." "Delete means delete." No "passionate", no "rockstar".

## 7. Should his face be on the site?

**No.** The award-winning personal sites that use a face (photo-driven WebGL, face-tracking) are designers' and creative developers' sites, where the person is the product. For a backend and full-stack engineer, the product is the proof, and the phone is a stronger hero than a face. A photo also adds load on phones and gives a founder nothing to decide on. Keep the face for LinkedIn and GitHub, where people expect it. If he ever wants one here, the right shape is a small, plain, well-lit headshot in the contact block, not an effect.

## 8. Next ideas, in order

1. **Real screen recordings in the phone.** Replace each `.screen` with a muted, looping `<video playsinline>` per step (feed scroll, posting, island, Planner with V, take-back). See NEEDS_YOUR_COMPUTER.md. This is the single biggest upgrade.
2. **Pulse interaction:** let visitors tap a Pulse on the phone and watch the island answer, offline toggle included. Turns the demo into something they play with, like Terminal's calculator.
3. **Shader transition from the noise into the phone:** a pixelated noise-mask wipe with one `progress` uniform in OGL, only on devices that pass a quick GPU check.
4. **Architecture plate that draws itself:** SVG paths across the Cloud plate (app to ALB to Fargate to RDS, SQS to workers), stroke-dashoffset scrubbed.
5. **MENO console:** a tiny client-side "store / retrieve" demo with canned data showing ranking change as days pass.
6. **Case-study pages** (`/asweare`, `/meno`) with View Transitions from the home acts.
7. **Quality tiers:** drop the noise wall's columns and the teardown's plate count if frame time goes above 20 ms.
8. **Sound,** off by default: a soft tick when the island speaks.

## 9. Known limits

- The phone UI is recreated for the web from the app's design tokens, strings and assets, not captured from the app. Real recordings will replace it.
- The live API badge needs a CORS header from the API for the portfolio's origin; otherwise it says "Live on AWS Mumbai since December 14, 2026".
- No WebGL anywhere, on purpose. Against Igloo or Lando Norris it is less atmospheric; against Terminal Industries it is in the same class of approach.
