# Build status and handover

Version 7, December 25, 2026. Branch `marble-machine`, not committed. The live site at https://aakash-kr-7.github.io/portfolio/ still serves version 3 until this is deployed. Versions 5 and 6 were never committed either. Both are kept as git refs:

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
| Four deep dives | Evals, the denial of service, autoscaling, real-time delivery. Four steps each |
| Failure modes | Six ways to break it |
| MENO | Four floors, each one clickable |
| Live, Calls I made, Also built | The app, the founder's decisions, and the small cards |
| End | Contact |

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
| Light, enamel, metal and glass. Floor heights | `src/world/light.ts` |
| Focus, glow, film tone, the soft ground behind the words | `src/world/post.ts` |
| Renderer, camera, quality steps | `src/world/world.ts` |
| The model and its light (Blender, from Python) | `tooling/machine/build.py`, packed by `pack.py` |

Floor heights live in two places that must match: `Z` and `H` in `build.py`, `Y` and `FLOOR_H` in `light.ts`.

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
| 4 of 18, then 15 of 18 | `tooling/acceptance/REPORT.md`, group remind-soon |
| 3.2 s, 2.6 s, 0.22 s | `P20261224-07-PHONE-CHECK` |
| 30 requests, 10 effects | `pilot_prep/handoff/BUILD-7.md`, row 1 |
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
