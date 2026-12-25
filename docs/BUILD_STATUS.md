# Build status and handover

Version 7 plus the first fork, December 25, 2026. Branch `marble-machine`. Version 7 is committed; the fork, the MENO rewrite, the MENO figure, the finishing pass, the phone hero fix and the benchmark pass are not. Why the fork exists: [`CREATIVE_STRATEGY.md`](CREATIVE_STRATEGY.md). How it was built: [`CREATIVE_ENGINEERING.md`](CREATIVE_ENGINEERING.md). The live site at https://aakash-kr-7.github.io/portfolio/ still serves version 3 until this is deployed. Versions 5 and 6 were never committed either. Both are kept as git refs:

```bash
git worktree add ../portfolio-v6 refs/backup/version-6
git worktree add ../portfolio-v5 refs/backup/version-5
```

## The idea

Aakash started a company's worth of software and built every floor of it. Asweare is an eleven-floor tower of working machines. MENO is a second, shorter tower, joined by a bridge. The page sells judgment first and engineering as the proof: what he decided, what it cost, what broke, what the numbers were.

Three readers, one page: a recruiter with ten seconds (first screen), a hiring manager with two minutes (the tower and the deep dives), an engineer with ten (the spec sheets, the code and the break-it section).

Rules that keep it good:

- **Keyword first.** Every heading opens with the term a recruiter searches for, then says what happened.
- **Orange means the message,** or the thing that belongs to the person you're following. Don't use it for decoration.
- **The mechanism has to be true.** Three pins because there are three checks. Three queues because there are three. If the app changes, change the machine.
- **Numbers carry their conditions.** Local test, stub model, estimated: say so. See "What the page claims" below.
- **Never call the infrastructure small.** It was sized for launch on purpose.

## The page

| Section | What it does |
| --- | --- |
| Hero | Lights come on from the ground up. "Send it down" follows the visitor's message through the whole tower and back |
| The tower | All eleven floors, labelled. Click one to open its spec sheet. The role lens lights the floors that matter |
| The fork | One request rests in front of V. The reader tips it one way or the other before finding out what Aakash did. Scrolling past plays both |
| Three deep dives | The denial of service, autoscaling, real-time delivery. Four steps each |
| Failure modes | Six ways to break it |
| MENO | Its first version, four floors, each one clickable: one kept, three taken out |
| Stale context | Both versions of MENO reading the same eighteen months. Change a line of code, decide on something else, say how the two relate, drag any day |
| Live | The app |
| Product decisions | Four calls on one phone. Undo any of them and it turns into the other app |
| Also built | The small cards |
| End | Contact. If the visitor sent their own message, it's here too, with a link to email it for real |

`?role=ai`, `backend`, `mobile` or `cloud` opens the page aimed at that job: the title in the hero, the lit floors and the order of the spec sheets all follow. Use it as the link in an application.

Other switches: `?still` is the version for people without WebGL or with reduced motion, `?fast` skips the opening, `?quality=0` to `3` forces a quality level. In dev, `world`, `chapters`, `openSpec('evals')`, `startAttack('flood')` and `startRide()` are on `window`.

## Where things are

| Part | File |
| --- | --- |
| The words on the page | `index.html` |
| The spec sheets, the role lens, the ride's captions | `src/page/floors.ts` |
| Links, email, the release shown | `src/config.ts` |
| Where the camera stands, and what the machine does at each step | `src/page/shots.ts` |
| Scrolling, the spec sheet, the ride, the small instruments | `src/main.ts` |
| The message's trip, and how it gets anywhere (`Trip`) | `src/world/journey.ts` |
| The door, the press, V, the wheel, the phones, the six attacks | `src/world/tower.ts` |
| The turntable, evals, queues, real-time, cloud, release gate, MENO | `src/world/floors.ts` |
| The fork: its rails, ball, boards and timing | `src/world/fork.ts` |
| The fork's words and buttons, which work with no machine | `index.html`, `src/page/fork.ts` |
| The stale context figure: the story, the timeline, what each day means | `src/page/stale.ts` |
| The wires in it | `src/page/rope.ts` |
| Product decisions: the phone, the falling badges, the crowd | `src/page/calls.ts`, words in `index.html` |
| The pictures for people without 3D | `public/media/still/`, picked by `STILLS` in `src/main.ts` |
| MENO's own checks, copied unchanged from its repo | `src/page/meno/engine.js` |
| Light, enamel, metal, glass and the rail that tarnishes. Floor heights | `src/world/light.ts` |
| Focus, glow, film tone, the soft ground behind the words | `src/world/post.ts` |
| Renderer, camera, quality steps | `src/world/world.ts` |
| The model and its light (Blender, from Python) | `tooling/machine/build.py`, packed by `pack.py` |

Floor heights live in two places that must match: `Z` and `H` in `build.py`, `Y` and `FLOOR_H` in `light.ts`.

## The stale context figure

The top half is one day and the bottom half is every day at once, an idea from Bret Victor's [Ladder of Abstraction](https://worrydream.com/LadderOfAbstraction/). Orange is the SQLite decision and green is Postgres in the words, the wires and the bars, as [Ciechanowski](https://ciechanow.ski/mechanical-watch/) does it.

- **The story is made up, the checks are not.** `engine.js` decides whether the quoted lines are still there, whether two decisions are about the same thing, and what an agent that asks gets back. When MENO's `rank.js` changes, copy it again.
- **Say "check first", never "wrong".** MENO sees that code changed. It can't tell whether the decision is now false.
- **Dragging never animates.** The hand is the animation. Only clicks slide the cards, and only a wire that loses its line swings.
- **It works without 3D and with reduced motion,** where the wires jump to where they'd come to rest.

## Product decisions

- **What's real:** the 400, 3,000, 9,000 and 18,000 point steps, 50 points for an ordinary task and the title "The Finisher" are from `202611010014_private_progression.sql`. `202611280001_retire_xp.sql` removed them. The $3 cap is in `202611230001_pilot_inference_budget.sql`.
- **What's made up:** the people, their follower counts and the running bill. The caption says so. Keep it there.
- **Levels were private,** so they show on the visitor's own page and never beside a friend's name.
- **Balls here are people,** so they're never orange. Orange is the message.
- **The physics sleeps** once everyone has settled, and when the phone is off screen. With reduced motion it's worked out in one go.

## How the edges stay clean

Three things used to leave stairs and sparkle on the machine. All three fixes are in `light.ts` and `post.ts`.

- **Every material squeezes its brightness before edges are averaged,** through `paintable`. Make new materials with it, not with `ShaderMaterial`, or they'll come out too bright.
- **Thin metal blurs its reflection with distance** (`SPREAD`). Without it, far rods sparkle.
- **The blur keeps the smoothed pixels at a sharp edge,** and a last pass (`smooth`) walks along whatever steps are left. Film grain goes on after that.

Cost on an RTX 4060 laptop at 1440 x 900: 0.1 to 0.4 ms a frame, on top of 2.2 to 3.2.

**Checking it in headless Chrome:** set a real screen size. Its default is 800 x 600, which the page takes for a phone and draws at lower quality.

## Rules for things you press

- A press shrinks to 97% over 160 ms, the same everywhere. The list of buttons is in `main.css` under "hands". Add new ones there.
- Hover styles go inside the `(hover: hover)` block, or they stick on touch screens.
- Things leave about twice as fast as they arrive.
- The header comes back when the keyboard reaches it, even if it was hidden by scrolling.

## How the ball moves

The page sets a destination and the message travels there on its own clock (`Trip` in `journey.ts`), with real acceleration and a speed limit, so scrolling can't make it jump or freeze. It bounces a little when it lands and stretches when it falls. The camera is a spring that looks at where the message is about to be.

## How it runs on ordinary machines

There are no real-time shadow maps. Bounce light is baked, slabs shade moving things with an exact formula, and balls cast analytic shadows. The scene is drawn twice when glass is on, because glass needs the picture behind it. After five seconds, if the middle frame time is over 23 ms, it drops one quality level at a time. If that doesn't help, the screen itself is the limit, and it goes back to where it was.

## Changing the model

Needs Python 3.11 with `pip install bpy==4.5.4 "numpy<2" pillow fonttools brotli skia-pathops`, and an NVIDIA card.

```bash
export BPY=/path/to/python3.11
sh tooling/machine/run.sh look full api meno   # pictures, to judge a change: about 12 seconds each
sh tooling/machine/all.sh 64                   # export, bake, reflections, pack: about 5 minutes
sh tooling/machine/all.sh 320                  # the final
```

Run one bake at a time: they write the same files. Export and bake must come from the same `build.py`, because the light map only fits the shapes it was made for.

## What the page claims, and the proof

All of it is in the Asweare repo.

| Claim | Proof |
| --- | --- |
| Designed for 10,000 users | `planning/acceptance-scenarios.csv`, O01-GROWTH: 10,000 registered and 1,000 active accounts through the analytics pipeline, passed locally. The autoscaling stack is `git show fd33d345:infra/aws/src/stack.ts` |
| 150 active users for an hour, 147,909 requests, 99.96% successful | Same file, O04-MIXED: 53 failures. Message delivery p95 was 2.1 s against a 2 s target, and the real-time spec sheet says so |
| 70 uploads, 896 MiB, then 200 at 97 MiB | `P20261223-03-SECURITY-AUDIT` |
| 4 of 18, then 15 of 18, on November 24 | `tooling/acceptance/REPORT.md`, group remind-soon |
| MENO: five tools, no database, 16 of 16 direct and 9 of 16 reworded questions, tested for real in Claude Code only | `README.md` and `docs/DESIGN.md` in the public [meno repo](https://github.com/aakash-kr-7/meno) |
| The first version of MENO: a decision's half-life of 180 days, age as a fifth of the ranking score | `core/ranking.py` at `33663db` in the meno repo: `0.2 * recency` |
| 3.2 s, 2.6 s, 0.22 s | `P20261224-07-PHONE-CHECK` |
| 30 requests, 10 effects | `pilot_prep/handoff/BUILD-7.md`, row 1 |
| XP steps, 50 points and "The Finisher" in the product decisions | `202611010014_private_progression.sql` |
| XP, levels and titles removed; no follower totals; about 50 people in the pilot; invite only | `PRODUCT.md` |

Don't write "handles 10,000 users" or "10,000 concurrent". It's designed for that and tested in parts. "Load on the one server is unmeasured" is still open in `P20261223-06-LIVE-MOVE`.

## Not done

1. **Resume.** Put it at `public/resume.pdf` and set `resume` in `src/config.ts`. The buttons appear by themselves.
2. **One mixed load run at 10,000 accounts.** `node tooling/mixed_load.mjs --users 150 --seconds 3600 --registered 10000` in the Asweare repo. It insists on Node 22.23.5, which wasn't installed on December 25.
3. **A real phone.** Only tested at phone size on a laptop graphics card.
4. **Real numbers from the admin console.** The picture still uses sample data.
5. **Custom domain.** Steps below.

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
