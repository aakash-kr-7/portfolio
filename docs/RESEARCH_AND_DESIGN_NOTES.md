# Research and design notes

Written so the next person or coding agent can carry on without redoing the research. Version 3, December 22, 2026.

## 1. What the page is for, in Aakash's words

- "The portfolio's point is to sell them on my technical knowledge. Tell them that I wanted to learn this, this, and this, and I learned it end to end, and I did it on a production level."
- "Tell them all the interconnectedness." Not the app's features: asweare.app already sells the app.
- No jargon. Name the real tools, but explain them by what they do.
- MENO is a side part. No day-0-to-180 section.
- "For the past 9 months I've been working again and again on projects." No commit counts or proof lines.
- More ideas, references, images and 3D.

Versions 1 and 2 failed for the same reason: they sold Asweare. Version 3 sells the person who built every part of it.

## 2. The page (v3)

1. **Hero over a 3D map of the whole system.** 22 glass tiles, one per part of Asweare, wired together. "I wanted to know how real software works. All of it." Hover a tile for its name, click it to jump to the story of how it was built.
2. **Follow it through.** A pinned section plays four journeys through the same 3D scene: a photo you post (6 steps), a chat message (5), asking V for a plan (6), deleting your account (4). Each step lights its path, a glowing packet travels along it, a caption says what happened in plain words, and a real app recording plays in a phone frame beside it.
3. **What I learned building it.** 13 cards, each written as *wanted this, this got in the way, this is how I got it working*, plus what it connects to. Real recordings in three cards, the real admin console in one, the brand and V's expressions in one.
4. **One Tuesday in the app** (added December 25, before the cards; it replaced the row of older recordings). The film of the name, then seven moments from 8:12 am to 10:52 pm. Each has the app on the phone and, beside it, the parts of the system it used and one true thing about them.
5. **MENO**, short: the problem, what was learned, the stack.
6. **How I work**, three lines, then contact.

## 3. Inventory: what Aakash built, checked in the code

Checked against the private Asweare repo (branch `refactor/pilot-perfection`, commit `64eb92d`) and its build records in `build_control/`. File paths are in that repo.

| Part | What it is | What made it hard | How it was solved | Where to see it |
| --- | --- | --- | --- | --- |
| Liquid glass on Android | Refracting glass for bars, sheets and the tab lens | GPU shader cost; Skia and OpenGL ES can't run it well | Three tiers in `packages/design_system/lib/src/components/glass/glass_material.dart`: refractive, translucent (no shader), solid (reduced motion, high contrast). Shaders warmed once per run; translucent until ready. Tuned on a real phone (record P20261221-01). Uses `liquid_glass_easy`. | Tab bar in every recording |
| Real-time chat | Live messages and typing dots | Two API tasks behind a load balancer; slow clients | `services/api/src/messaging-realtime.ts`: one Postgres LISTEN connection per task, NOTIFY carries no bodies, WebSocket hints only, phone refetches through the API. Backpressure closes sockets over 64 KB buffered or 32 queued jobs. Typing throttled with `pg_try_advisory_lock`. | App DMs |
| Push notifications | Reminders, DMs, requests | Push content would be visible to Google | `services/api/src/hosted-reminder-worker.ts`: FCM HTTP v1 with a self-signed RS256 service-account JWT; data-only push with opaque ids. Android `NoticeMessagingService.kt` fetches the words from `/v1/push/notice` and draws the notification. Actions: done, snooze (10 min), later (60 min), reply, check-in answers (`push-notice.ts`). Signed-out installs show nothing. | `notified` recording |
| Planner and V | Offline planner and AI helper | Cost, outages, safety | Drift database on the phone. `assistant-budget.ts`: per-person allowance, global spend fuse, provider quota. Two model attempts then scripted continuity (`assistant-provider.ts`). Tools read day/week/history (`assistant-tools.ts`). Memory you can correct and undo (`assistant-memory.ts`). Answers streamed over server-sent events. Voice input with `speech_to_text`. | `plan` recording |
| Admin console | Founder overview, moderation, image review, bugs, access, wishes | Highest-risk surface | `apps/web/src/admin-review.tsx`, `founder-dashboard.tsx`, `services/api/src/admin-auth.ts`: Cognito password + TOTP, short sessions, CSRF, SQL rechecks the MFA admin session per call, views audited, revoke all sessions. Hosted through CloudFront `/v1/admin/*`. **Note:** the Dec 14 deploy record says admin sign-in stays disabled until founders enroll TOTP. | `media/console.webp` (sample data) |
| Photos and moderation | Upload, process, moderate, serve | Malicious files, metadata, harmful content | Upload grant from the API (`media-service.ts`), quarantine bucket the API can write but not read, Python worker (`workers/media`) decodes in an isolated subprocess (30 s, CPU/memory limits), 320/1080/2048 WebP, metadata stripped. OpenAI `omni-moderation` with caption and photo together (`openai-moderation.ts`), held at 0.85 for harassment/violence/illicit. Feeds only show approved revisions. Approved renditions via a signed media CloudFront. | Feed |
| Analytics (PostHog) | Product numbers | Privacy | Encrypted outbox → delivery worker → PostHog per purpose (social, private quality, research); erasure adapter; daily distinct-people counts back into the console (`analytics-*.ts`). **Collection is wired but switched off in production** (`infra/aws/src/stack.ts`: "no analytics service or schedule is activated"). `posthog_flutter` is a dependency but not used in `lib/`. | Console overview |
| AWS | Whole backend | Cost and launch-day capacity | One CDK stack in ap-south-1: Fargate API x2, ALB, Multi-AZ RDS PostgreSQL 17, six SQS queues, Cognito + Google, CloudFront (website, media, releases), EventBridge Scheduler, CloudWatch → SNS email, NAT instances falling back t4g.micro → small → nano. Updates through change sets (record P20261214-01). | Live API |
| Database and privacy | Data layer | Permission bugs | 210 migrations, 36 roles, one login per capability. Per-record AES-256-GCM with HKDF-derived keys (`private-content.ts`) for messages, tasks, captions, V's memory and more. Scheduled erase-due sweep; record P20261212-02 caught that nothing ran it. | n/a |
| Design system and identity | Flutter package, brand, V | Consistency | `packages/design_system`: tokens, three voices (Bricolage, IBM Plex Serif, Figtree), motion, glass, the island, V with golden image tests (`test/companion/goldens`). | `media/v_expressions.webp`, `media/wordmark.svg` |
| Native Android | Things Flutter can't do | Needs Kotlin | `android/app/src/main/kotlin/app/asweare/asweare/`: Planner home-screen widget, notification service and action receiver, ShakeBridge (shake to develop a photo in the composer), contacts matching with an HMAC-SHA256 matching key (`contact-service.ts`). | `notified` recording (widget) |
| Wishes and early access | Website waitlist | Bots, stored emails | Started as a Lambda + one DynamoDB item behind a signed origin (record P20261215-02), moved into the API (P20261217-01): each email sealed under its own id, honeypot field, one per email per platform, deleted a year after the last wish, founder can remove fakes. | asweare.app |
| Testing | Confidence | Solo, huge surface | 1,413 app, 130 design system, 486 API, 1,051 database (real PostgreSQL 17), 37 web, 27 infra tests; golden image tests for V; integration journeys; a build record for every pass. | n/a |

Things not on the page because they're weaker or unverified: Discover and trends, Circles, accountability partners, challenges, cards and share links, account support CLI.

### What changed on December 25, 2026

Checked again at Asweare commit `037ea1b`. Where this list and the table above differ, this list is newer.

- **V:** five clear changes or fewer save at once with Undo; more, anything unclear, or deleting something waits for a yes (`MAX_DIRECT_CHANGES` in `assistant-reply.ts`, `assistant-actions.ts`, PRODUCT.md). The site used to say nothing saves without a yes.
- **Hosting:** since December 23 everything runs on one `t4g.small` with Caddy and a Single-AZ database (record P20261223-06). No load balancer, no Fargate services, no NAT servers. Three work queues, each with a dead-letter queue.
- **V's backup** is a second Gemini connection, not a different model (PRODUCT.md).
- **Home-screen widget and contacts matching** are built but hidden in the pilot (`apps/mobile/lib/app/pilot_scope.dart`).
- **Glass** is flat at rest and glass only in motion (owner decision, December 22).
- **Migrations:** 213. **Tests:** still over 3,100 by the build records (1,490 app, 137 design system, about 490 API, 1,061 database, 47 media, 30 infra).
- **Credit:** Aakash built every part; one friend helped with ideas for the front end and features.
- **Recordings:** from `apps/web/public/home/app` in the Asweare repo. Invented people, test accounts, Unsplash photos (the note at the foot of asweare.app says so). The film is `home/world/*-arrive.mp4`. The person in them is Ira Kapoor. `notified` is the one older clip, cut to the notification itself.

## 4. The signature idea and why

**The system as one explorable 3D object, and journeys that travel through it.** It answers "interconnectedness" literally: the visitor sees every part, sees the wires, and watches one photo or message touch half of them. It's specific to Aakash (only his system has these parts) and carries real information, which is what separates award winners from template effects.

Considered and dropped: a terminal-style architecture diagram (reads as a doc, not a product), a scrolling timeline of the build (they rejected time-based proof), a 3D phone model (that sells the app again), a pure card grid (no connection story).

## 5. How each effect is made

- **Scene:** Three.js r188, loaded in its own chunk after the text (`src/system/scene.ts`). Data in `src/system/graph.ts`.
- **Parts:** each of the 22 parts is its own low-poly object that shows what it does (`src/system/models.ts`): a phone with a scrolling feed, a lens over coloured bars (liquid glass), a checklist that ticks itself, a monitor with moving bars (console), a padlock that opens (sign-in), a hub with orbiting satellites (API), pulsing rings (live socket), V blinking, a conveyor of boxes (queues), one photo in three sizes (photo worker), a shield with a tick (moderation), a bell that rings (push), a cube that dissolves (erasure), stacked discs (PostgreSQL), a bucket photos drop into (storage), a wireframe globe (CloudFront), an orb (the AI model), a magnifier (moderation model), a mast sending waves (Firebase), a donut chart (analytics). Four tiny shaders (body with Fresnel rim, additive glow, scrolling screen, noise dissolve) share per-part uniforms. Brand logos are deliberately not drawn.
- **Play:** drag turns the whole system with inertia; hovering (tap on phones) a part lights it, its wires and its neighbours, sends sparks along its wires and opens a one-line description; click (second tap) opens its story. Labels are de-cluttered each frame, nearest first.
- **Framing:** `camera.setViewOffset` moves the rendered centre into the free part of the page (right of the words in the opening, between the card and the phone in the journeys, between headline and card on phones), and the camera distance is fitted to the lit path's bounding box.
- **Wires:** quadratic Bézier curves lifted toward the camera, `TubeGeometry`, a shader that runs dashes along the tube's UV, direction flips to match the journey.
- **Packet:** a core sphere, a pulsing additive sprite and a 24-point trail, moved along the step's curves by scroll progress.
- **Camera:** damped toward a target fitted to the lit path's bounding box, shifted so the path clears the caption card (right on desktop, above it on phones); pointer parallax; slow orbit tied to the hero scroll.
- **Atmosphere:** shader point field with twinkle; a fading shader grid floor with a slow radial pulse; fog.
- **Labels:** HTML spans projected from 3D every frame, so they stay sharp and readable.
- **Performance:** DPR capped (1.5 phone, 1.75 desktop), antialias off on phones, fewer points on phones, render loop stops when the canvas is off screen or the tab is hidden.
- **Journeys:** one ScrollTrigger pin, 21 steps, progress → step index and local progress (`src/motion/follow.ts`).
- **Cards:** native `<details>` with `interpolate-size` so they open smoothly in Chromium; staggered reveal with ScrollTrigger.batch.
- **Reduced motion or no WebGL:** a still frame (or `media/system-still.jpg`), journeys as plain lists. The opening is skipped for reduced motion only.
- **Admin console image:** the real React console from `apps/web/src` mounted in a throwaway harness with sample data in the `dev` environment, so the console's own banner says it isn't production.

## 6. Award references

More references, with recipes for building the ideas here, are in [`REFERENCES_3D_AND_MOTION.md`](REFERENCES_3D_AND_MOTION.md).

| Site and award | What makes it land | How it's built |
| --- | --- | --- |
| **Igloo Inc**, Awwwards Site of the Year and Developer Site of the Year 2024, by Abeto ([case study](https://awwwards.com/igloo-inc-case-study.html)) | One object per project (a procedurally generated ice block), a camera path through the whole site, UI that is part of the scene | Three.js with three-mesh-bvh, Svelte, GSAP, Vite. The UI itself is rendered in WebGL, so glitches and text scrambles are shader work (scrambles shift an SDF texture offset instead of restyling DOM). Volumes exported from Houdini through a custom VDB-to-browser compressor, smaller than a normal image. Frame rate measured all through development. |
| **Messenger**, Awwwards Developer Site of the Year 2025, by Abeto ([winners](https://www.awwwards.com/annual-awards/winners)) | Same studio, same thesis: one world, one continuous experience, no page boundaries | Real-time WebGL with Three.js. The studio has since published a [case study](https://www.awwwards.com/messenger.html). |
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


## 7. Next ideas

1. Recordings from Aakash for deleting an account, and for a reminder in the current design.
2. Tap a tile on phones too (raycast on tap, not hover).
3. A shader transition from the dark system into the light cards.
4. Short case-study pages per card for interview prep links.
5. Quality tiers by GPU (drop glow sprites and points on weak phones).
6. Open Graph image per section.

## 8. Known limits

- The live API badge needs a CORS header for the portfolio's origin; until then it shows the fallback line.
- Admin sign-in and PostHog collection are built but switched off in production per the repo; the page words both carefully.
- JavaScript: about 61 kB gzipped for the page plus 143 kB for the 3D chunk.
