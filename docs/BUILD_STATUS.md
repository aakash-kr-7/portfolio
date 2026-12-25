# Build status and handover

Version 9, December 25, 2026. On `main`. It's version 7's tower with version 8's plain words, told as one trip. The live site at https://aakash-kr-7.github.io/portfolio/ still serves version 3 until this is deployed. Tags: `version-7` is the old tower page, `version-8` is the app taken apart into layers.

## The idea

One message goes through the whole app, and the reader follows it. Each section is one part of the tower: what went wrong or could, what Aakash built, one thing to press, and "How it works" for the people who want more. The order is his: front end, API, AI, database, real time, testing, security, AWS, real people, then "built with AI agents", which leads into MENO.

The orange ball rolling down the left edge is the same message. It marks where you are, and each tick is a link. The idea of one object tying the story together comes from [One Thread](https://www.awwwards.com/sites/yogi-suria-one-thread), an Awwwards Site of the Day.

## Rules that keep it good

- **The heading says what it does,** in words anyone who knows tech would say out loud. No "Topic: claim" headings.
- **Then the problem, then what he built.** One thing to press in each section, never a stack of panels.
- **Orange is the message,** or the thing that just changed. Don't use it for decoration.
- **The mechanism has to be true.** 137 pins because there are 137 tables. If the app changes, change the machine.
- **Numbers carry their conditions.** Estimated, local test, dated: say so.

## Where things are

| Part | File |
| --- | --- |
| The words of every section | `index.html` |
| The sheets behind "How it works", the roles, the ride's captions | `src/page/floors.ts` |
| Where the camera stands and what the machine does in each section | `src/page/shots.ts` |
| Scrolling, the ball on the left, buttons, the ride | `src/main.ts` |
| Links and email | `src/config.ts` |
| The liquid glass on the phone, and its springs ported from Dart | `src/world/drop.ts`, `src/world/liquid.ts` |
| The schema strung on the database wheel | `src/world/loom.ts`, `src/data/schema.json` |
| MENO's notes and their wires | `src/world/notes.ts` |
| V and the two boards of 18 tests | `src/world/fork.ts` |
| The camera, the polished floor and the order things are drawn in | `src/world/world.ts` |
| Focus, camera blur, contact shade, the wall behind the words, colour | `src/world/post.ts` |
| Everything else in the tower | `src/world/tower.ts`, `src/world/floors.ts`, `src/world/light.ts` |
| MENO's real check, below the tower | `src/page/memory.ts`, with `src/page/meno/engine.js` copied unchanged from its repo |
| The four product decisions | `src/page/calls.ts` |

Switches: `?role=ai`, `backend`, `mobile` or `cloud` aims the page at a job. `?still` is the version without 3D, `?fast` skips the opening, `?quality=0` to `3` forces a quality level, `?debug` puts `world` on `window`.

After changing how a section looks, remake the fallback pictures and the link preview with the dev server running:

```bash
node tooling/stills.mjs
```

## How a frame is made

1. The empty room, small. Behind the words the machine fades away and leaves this real wall.
2. The towers upside down, only when their feet are in view, for the polished floor. Not on phones.
3. Everything solid, then a copy of that for the glass to bend, then the glass. The scene is drawn once, not twice.
4. Contact shade, focus, glow, camera blur, colour, smooth edges.

Quality level 0 has all of it. Level 1 drops focus and contact shade, level 2 drops real refraction, the floor and camera blur, and level 3 drops the glow. If the graphics context is lost, the page switches to the still pictures.

Anything with weight uses `Spring1` from `src/world/liquid.ts`: the drawer, the gauges, the gate, V's lean and the friend's phone when a message lands. Set `tower.thud` when something heavy lands and the camera feels it.

## Changing the tower's model

`tooling/machine/build.py` makes it in Blender and `all.sh` exports and bakes it. After a new bake, clean the light maps, or the lettering gets smudges and the shelves get dotted lines:

```bash
node tooling/machine/dump.mjs
python tooling/machine/clean.py
```

## What was checked

Headless Chrome on an RTX 4060 laptop, at 1920 x 1080 and full quality: 3.4 to 5.1 ms a frame (median, script and graphics together) in the hero, tower, database, testing and AWS sections. Looked at in 1440 x 900 and 390 x 844, plus reduced motion, quality levels 2 and 3, and a lost graphics context. Before the December 25, 2026 visual pass, 1280 x 720 and 1920 x 1080 were looked at too.

**Not checked:** a real phone, a laptop without its own graphics card, Safari, Firefox, a screen reader.

## What the page claims, and the proof

Everything is in the private Asweare repo unless it says otherwise.

| Claim | Proof |
| --- | --- |
| Liquid glass: springs, components, three tiers | `packages/design_system/lib/src/components/glass`. The shader itself is the open-source package `liquid_glass_easy`, and the page says so |
| Made to run at 60 frames a second | A target, in `planning/PERFORMANCE.md`. **There's no recorded measurement on a phone**, so don't write "runs at 60 fps" until there is |
| 300+ endpoints | Registering the API's modules against stubs gave 312, with a few modules left out |
| 137 tables, row-level security forced on all 136 that hold app data, 823 policies, 762 functions, 384 indexes, 230 foreign keys | Counted in the catalog of a fully migrated local database. The 137th is the migration log |
| 213 migrations | `database/migrations` |
| 3,137 tests: 1,577 API and database, 1,432 app, 128 design system | `P20261223-04-RELEASE-GATE`. Four failed at first on an overloaded machine and passed alone |
| 368 AI test cases; 4 of 18, then 15 of 18, on November 24 | `tooling/acceptance` and its `REPORT.md`, group remind-soon |
| 30 requests, 10 messages | `pilot_prep/handoff/BUILD-7.md`, row 1 |
| 150 active users for an hour, 147,909 requests, 99.96% successful, p95 delivery 2.1 s | `planning/acceptance-scenarios.csv`, O04-MIXED. Local |
| 3.2 s, 2.6 s, 0.22 s | `P20261224-07-PHONE-CHECK`. The last is the next database size up, which isn't live |
| Every message has its own key | `messaging-service.ts` derives it from the message's ID |
| $158 a month for the first version | `P20261214-01-PASS-D-DEPLOY`, an estimate |
| About $40 a month now | **Worked out for this page, not from a bill.** See below |
| MENO | `README.md` and `docs/DESIGN.md` in the public [meno repo](https://github.com/aakash-kr-7/meno) |

### The AWS numbers

730 hours at the Mumbai list prices in `planning/aws_launch_passes.md`, before credits and tax.

| | First version | Now |
| --- | --- | --- |
| Database and its disk | $33 (db.t4g.small) | $18 (db.t4g.micro) |
| Load balancer | $17 | $0 |
| Network gateways | $16 (two t4g.small) | $0 |
| Servers, logs, secrets, addresses | $92, what's left of $158 | $22: server $8, disk $3, address $4, about $7 for secrets and alarms |
| Total | $158 | $40 |

Check it against the real bill in AWS Billing, then change the numbers in `index.html` (section `aws` and the hero) and `src/page/floors.ts`.

## Not done

1. **Resume.** Put it at `public/resume.pdf` and set `resume` in `src/config.ts`. The links appear by themselves.
2. **A frame-rate recording of Asweare on a real phone,** so 60 can be a result and not a budget.
3. **The real AWS bill,** to replace the $40 estimate.
4. **Real numbers from the admin console.** The picture still uses sample data.

## Run and deploy

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # type-check, then build to dist/
```

GitHub Actions on this account were refused over a spending limit, so build locally and push the built files:

```bash
npm run build
touch dist/.nojekyll
cd dist
git init -b gh-pages
git add -A && git commit -m "Built site"
git push -f https://github.com/aakash-kr-7/portfolio.git gh-pages
```

## Custom domain later

1. Buy the domain. For a root domain add four A records: 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153. Add a CNAME for `www` to `aakash-kr-7.github.io`.
2. Add `public/CNAME` with just the domain in it, rebuild and deploy.
3. In the repo's Settings > Pages, enter the domain, wait for the DNS check, then tick Enforce HTTPS.
4. Change `og:image`, `og:url` and `canonical` in `index.html`.
