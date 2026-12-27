# Build status and handover

Version 14, December 27, 2026, on `main` and live at https://aakashkr7.dev/. The sundial is gone: its numbers were confusing and did nothing. The building now casts the shadow of a phone, MENO got real rooms, and on phones the building has the top of the screen. The paragraph below is about the version before it.

Version 13, December 26, 2026, on `main` and live at https://aakashkr7.dev/. Version 12 was "perfect" apart from its background: castles had nothing to do with the app. Now the building stands on a sundial, because the app plans a day. Tags: `version-7`, `version-8`, `version-10` (the complex), `version-11` (the clouds) and `version-12` (the kingdom).

## The idea

The whole app is one building and scrolling takes you down it: the app on the roof, then V, V's tests, people, sign-in, API, encryption, photos, database, GitHub, and AWS holding it all up. MENO is next door, joined to the GitHub floor, because its notes live in the repo.

The first screen is the whole building with what each floor is built with next to it. Four sections have several features: the app (5), V (3), people (3) and MENO (2). With API, database, security, GitHub and AWS that makes 18 screens. MENO starts on a page of its own, `#meno-why`: orange like the opening, with a pile of notes that grows as it's scrolled. Read in order, the headings alone tell the whole story. Each feature gets a screen of scrolling, its own camera and usually its own demo. A glass menu on the right jumps to any of them, and every one has its own address, like `#v-plan`.

A feature is always told the same way: the heading, one or two short sentences, what it's built with (`.stack`), the notebook that opens its story if there is one, something to press, and two to four words that say so (`.tip`). On a laptop the floor name is 13% down the window and the heading 18%, on every screen, always the same size. If a window is too short, the `.tip` goes first, then the `.stack`, then the demo gets shorter. The heading, the sentences and the notebook never go.

Everything that can be pressed has an arrow on it. An arrow fades once its thing has been used.

## Rules that keep it good

- **The heading says what it does,** in words anyone who knows tech would say out loud. No "Topic: claim" headings.
- **What it does and what it's built with stay on the page. How and why open.** Nobody should have to click to find out what the tech is.
- **A link to a story always reads the same:** "Read the full story: ", the title and the minutes. It's made in `link` in `tooling/stories.ts` and in `storyLink` in `src/main.ts`. It looks like a closed notebook and sits right above the demo.
- **If two things touch, it shows.** A ring, sparks or dust, and a flash that lights the room. See `src/world/fx.ts`. Small hits stay small.
- **Nothing outside that doesn't mean something.** The hours, the shadow, still water and sky. No scenery.
- **No sound.** The only sounds are the app's own, in their box in the extras.
- **If it can be pressed, it has an arrow.** In the page that's a `.tip` right after it; in the building it's a pin in `main.ts`.
- **White marble and brass are the building, colour and steel are the machines.** One wall colour to a room.
- **Orange is the message,** or the thing that just changed. Don't use it for decoration. There's one: `--hot`, `#ff5416`. Only the picture of the app's own palette uses the app's `#ff6a1f`.
- **Nothing in the building stands left of 40% of the screen,** or it melts under the words. The camera moves in, not along.
- **On a phone the machine gets the space between the bar and the words,** so check the long sections there after adding a line.
- **The mechanism has to be true.** 137 pins because there are 137 tables. If the app changes, change the machine.
- **Numbers carry their conditions.** Estimated, local test, dated: say so.

## Where things are

| Part | File |
| --- | --- |
| The words of every section | `index.html` |
| The sixteen stories, and the page each one gets | `stories/*.md`, `stories/page.html` |
| Demos inside a story, and the two the page shares with one | `stories/parts/*.html`, `src/page/parts.ts` |
| Turning a story into a sheet and a page | `tooling/stories.ts` |
| The sheet, its address and the Back button | `src/page/reader.ts`, and "what opens over the building" in `src/main.ts` |
| What the building does while a story is read | `SCENES` in `src/page/shots.ts` |
| The notebooks on the floors | `src/world/books.ts` |
| What opens when a floor is clicked (everything on it, then one problem he solved), the roles, the ride's captions | `src/page/floors.ts` |
| Where the camera stands and what the machine does in each section | `src/page/shots.ts` |
| Scrolling, the camera between sections, buttons, the ride | `src/main.ts` |
| How every bar, switch and button moves | `src/page/glass.ts` |
| Texting V: what's shown, and V's rules about time | `src/page/chat.ts`, `src/page/clock.ts` |
| Every other demo | `src/page/demos.ts` |
| The island by the name, and the arrows | `src/page/island.ts`, `src/page/tips.ts` |
| The floor, the wall and both shadows | `src/world/land.ts`. What's on the phone in the shadow, for each floor: `SCREENS` in `src/world/shade.ts`, and its names are `SHADOWS` in `src/page/floors.ts`. Where the light pushes it in each section: `SHADE` in `src/page/shots.ts`. `ground()` in `build.py` only bakes the soft shade round the buildings' feet |
| Rings, sparks, dust, light trails, and the light from a hit | `src/world/fx.ts`. What a message sets off on its way is `score()` in `src/world/tower.ts` |
| The bad photo coming apart | `src/world/shards.ts` |
| V in the extras, to poke, throw and shake | `src/page/play.ts` |
| The opening: the name, drawn from the letters' outlines, and the line under it. It opens onto `media/still/top.webp` | `src/page/name.ts`, `src/page/opening.ts` |
| The orange page before MENO, and its pile of notes | `#meno-why` in `index.html`, `src/page/pile.ts` |
| What each floor is built with, on the first screen | `.tech` in `index.html`, placed by `placeRows` in `src/main.ts` |
| Links, email (opens Gmail) and WhatsApp | `src/config.ts` |
| The app's controls floating off the phone, and the springs ported from Dart | `src/world/controls.ts`, `src/world/liquid.ts` |
| V answering, and the sign with the tool it used | `src/world/talk.ts` |
| The schema strung on the database wheel | `src/world/loom.ts`, `src/data/schema.json` |
| What the floors act out live: the day board, the feed and chat, the slow phone, the 312 endpoints, the query, the letters, the outbox, the traffic, the trunk | `src/world/live.ts`, built from the cards, wires and lights in `src/world/net.ts`. What the reader has done is in `src/world/now.ts`: the page writes it, the floors read it |
| The rooms: alcoves (`niche`), side walls, laid floors (`RUG`), plants, and each floor's strips and globes (`lamp_glow_*`) | `floor()` and `build()` in `tooling/machine/build.py`. The sun's place is `area` in `lights()` there and `KEY` in `src/world/light.ts`: change both |
| MENO's building: three agents, the notes, the note beside its code | `Meno` in `src/world/floors.ts` |
| The two boards on the floor of V's tests | `src/world/fork.ts` |
| The camera, and the order things are drawn in | `src/world/world.ts` |
| Focus, camera blur, contact shade, the wall behind the words, colour, and the glass lens for the page's controls | `src/world/post.ts` |
| Everything else in the tower | `src/world/tower.ts`, `src/world/floors.ts`, `src/world/light.ts` |
| MENO's real check, in "Old notes" | `src/page/meno/engine.js`, copied unchanged from its repo, called from `stale` in `src/page/demos.ts` |

Switches: `?role=ai`, `backend`, `mobile` or `cloud` aims the page at a job. `?still` is the version without 3D, `?fast` skips the opening, `?quality=0` to `4` forces a quality level, `?debug` puts `world` on `window`.

After changing how a section looks, remake the fallback pictures, which are also the ones on the stories, with the dev server running (or set `SITE` to another address):

```bash
node tooling/stills.mjs
```

It shoots every part twice, wide and upright (`public/media/still/tall`), and the page picks by the shape of the window.

## The stories

One file in `stories/` makes both versions. Change it and both change, along with the link on the page and its "3 min".

- `## Heading {scene}` starts a part. The scene is what the building does while that part is read: a name from `SCENES`, or a floor.
- `[[rules]]` puts in `stories/parts/rules.html`. Its starting state has to make sense with no JavaScript.
- `<!-- Aakash: … -->` is a note for him and never gets published. **These are the lines only he can write.** Find them with `grep -rn "Aakash:" stories`.
- `next` is the story after this one, `back` is where "See it in the building" goes, `about` is the search description.
- To add one: write the file, give another story's `next` its name, put `<!--read name-->` in `index.html` right after the `.stack`, add a place for its notebook in `src/world/books.ts` (the app, V and People each keep all of theirs in one spot, and only the one for this screen shows) and a line in `READ` in `tooling/stills.mjs`.
- `also` offers one more story at the end. That's the only way to `took-out`, apart from the People floor's panel.
- To take one away: delete the file and give its old address a new one in `MOVED` in `tooling/stories.ts`.

On a laptop it's paper on the left with the building moving on the right. On a phone it fills the screen and the building rests. With no 3D or no JavaScript, the link is an ordinary link. Opening one adds a step to the browser's history, so Back closes it and the page is where it was.

The page sets a `<base>` before anything loads. Without it, changing the address to `/read/…` would break every file that loads later. Don't remove it.

Where the facts come from, beyond the table below: The levels are `202611010014_private_progression.sql` and were dropped by `202611280001_retire_xp.sql`. V's hours and limits are in `checkin-rules.ts`. MENO's results are in its `docs/DESIGN.md`. The big AWS setup ran from December 14 to 23.

## How a frame is made

1. The floor and the wall with no building on them, small. Behind the words the building fades away and leaves this, softened.
2. Everything solid, then rings, sparks, dust and trails.
3. A copy of that for the glass to bend, then the glass.
4. Contact shade, focus, glow, camera blur, colour, smooth edges.
5. The page's glass. `page/glass.ts` says where each control is, and `post.ts` bends the finished picture through it. First the bars and buttons, then the thumbs that lie on them. The words on top are ordinary HTML.

The glass is only real over the 3D picture. Over a plain page, or from level 2 down, CSS draws a quieter version of it.

Between two sections (`LEGS` in `shots.ts`) the camera leaves with the message and rides down with it, and the words fade out while it does.

Quality level 0 has all of it. Level 1 drops focus and contact shade, level 2 drops real refraction and camera blur, level 3 drops the glow, and level 4 is the only one that gives up a lot of sharpness. Phones start at level 1 and draw 2 to 2.25 pixels per CSS pixel. The numbers are at the top of `src/world/world.ts`. The baked light comes in three sizes: 4096, 3072 (`_m`, phones and Intel chips) and 2048 (`_s`, phones with 4 GB or less). A computer with no graphics chip gets the still pictures, because one frame took it 1.6 seconds. If the graphics context is lost, the page switches to the still pictures.

Anything with weight uses `Spring1` from `src/world/liquid.ts`: the drawer, the gauges, the gate, V's lean and the friend's phone when a message lands. Set `tower.thud` when something heavy lands and the camera feels it, and call `fx.hit(where, look, power)` for the rest. Nothing is made for a floor nobody's looking at, and the four pools have a fixed size, so a busy second costs the same as a quiet one.

## Changing the tower's model

`tooling/machine/build.py` makes it in Blender and `all.sh` does everything after that, in about five minutes on an RTX 4060. `sh run.sh land 1024 256` bakes only the soft shade on the stone. The first step keeps the finished model, so the bakes don't build it again. `sh run.sh look v` renders one floor in half a minute. Floor heights and their order are in both `build.py` (`Z`) and `src/world/light.ts` (`FLOORS`, `Y`), and the seconds of a message's trip are in `AT` in `journey.ts`. After a new bake, clean the light maps:

```bash
export BPY=path/to/python-3.11-with-bpy
sh tooling/machine/all.sh 256
node tooling/machine/dump.mjs
"$BPY" tooling/machine/clean.py
```

## What was checked

Headless Chrome on an RTX 4060 laptop, at 1920 x 1080 and full quality, script and graphics together, median: 5.3 ms a frame in the hero, 4.4 at V, 5.2 with the whole building in view, 4.9 at AWS and 4.7 at MENO. With the clouds those were 6.4, 6.1, 10.8 and 5.0. Looked at in 1920 x 1080, 1600 x 900 and 390 x 844, plus the version without 3D and the opening. A script pressed every demo, followed nine links, rode the whole ride, and measured that all 26 panels fit at 1920 x 1080, 1536 x 864, 1440 x 900 and 1280 x 720.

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
| About $40 a month now | Checked against the real bill on December 26, 2026. See below |
| Discover: people you know last, then a topic you turned down, shared interest, shared community, everyone else, new before old | `control.discovery_candidates_before_trends` in `202611250008_discover_known_last.sql`. "Not interested" lasts 7 days: `control.discovery_not_interested` |
| Discover never uses the planner, messages or V | `TETHER_SPEC/03_SOCIAL/Search_and_Discovery.md`, and the function reads none of those tables |
| Machine learning is next for Discover | His plan, December 26, 2026. **Nothing is built yet**, and the page says so |
| Discover is one database read | `control.discover_today` in `202611290003_discover_page.sql` |
| The feed opens from an encrypted saved page, and taps show at once | `feed_controller.dart`, `RecoverySlot.feedCache` and `pulseIntents` |
| Settings saves carry a revision | `services/api/src/settings-service.ts`, `expected_revision` |
| V's moods: a hop, ticklish, a leap, dizzy on the fourth, asleep when left alone, the shake, "Hey. That was high." | `v_figure.dart` (`VTap`), `v_director.dart` (`shaken`, `huff`) |
| V asks when a time is unclear, and can't make one up | `services/api/src/time-phrases.ts` (`decideWhen`), `heard-time.ts` (`settleClock`, `inventedTime`), `assistant-actions.ts`. The page's `clock.ts` is a smaller copy: it only knows reminders and deleting |
| The feed: only people you know, newest first, at most two in a row and three on a page while somebody else is waiting | `control.feed_page` in `database/migrations/202612160001_hot_reads.sql` |
| V's moments in the day, 45 minutes apart, quiet if the app was just open, two invitations and then nothing, a learned morning time | `services/api/src/checkin-rules.ts`. V's lines on the page are its own, with sample tasks filled in |
| The planner's arithmetic | `day-planner.ts`: 10 minutes between things, 15 round an appointment, a break after 90, lunch at 1 |
| At most 20 memories for a message | `memory-ranking.ts`, `MEMORY_LIMIT` |
| Simple messages never reach a model | `fast-path.ts` |
| V's claims are checked against receipts | `reply-claims.ts` |
| Pushes carry no words | `push-notice.ts`, `NoticeMessagingService.kt` |
| The island's order | `island.dart`, `IslandKind` |
| Gitleaks and tests in GitHub Actions | `.github/workflows/foundation.yml` |
| CodeRabbit and Sourcery | Their reviews on the repo's pull requests, 3 to 16 |
| Semgrep | The `nosemgrep` notes in the code, each with a reason. It isn't a step in the workflow, so don't write that it is |
| Sounds from two notes | `tooling/generate_asweare_sounds.py`. The six on the page are the app's own files, made smaller |
| Claude, ChatGPT and Antigravity | His own words, December 26, 2026 |
| Glass on the bar, switches, week strip, create button and island | `packages/design_system/lib/src/components/glass` |
| The admin console is React and TypeScript | `apps/web/package.json` |
| 200 uploads at once from nobody get refused before the file is read | The upload test after the fix: the API sat at 97 of 896 MiB. The first version stopped at 70 |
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

**Checked against the real bill on December 26, 2026** (AWS Cost Explorer, before tax and credits). The big setup cost $4.44 to $4.51 on a full day, December 17 to 22, which is about $135 a month, or $160 with 18% tax. The small one cost $1.25 on December 24 and $1.09 on December 25. On those two days the server was free (AWS charged $0 for the t4g.small) and a credit paid for the database. Without them: database about $18 a month, everything else about $24. If the bill changes, change the numbers in `index.html` (section `aws` and the hero) and `src/page/floors.ts`.

## The README's film

`docs/tour.webp` is made by `tooling/tour.mjs`. How to run it is at the top of the file.

## Not done

1. **A frame-rate recording of Asweare on a real phone,** so 60 can be a result and not a budget.
2. **Real numbers from the admin console.** The picture still uses sample data.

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

## Custom domain: aakashkr7.dev

Connected on December 27, 2026. The DNS is at name.com: four A records to GitHub (185.199.108.153 to 185.199.111.153) and a CNAME for `www` to `aakash-kr-7.github.io`. `public/CNAME` has to stay in every build, or GitHub drops the domain. `www` and the old github.io address both redirect to it.

The address is also in `index.html` (`og:image`, `og:url`, `canonical`) and `SITE` in `src/config.ts`.

## The opening

About four seconds. The name lands, stands still long enough for the line to be read, its letters turn into windows, and the page falls through the full stop onto `public/media/still/top.webp` (`tall/top.webp` on a phone). The live building fades in over that picture. The wide one is 2400 x 1200 on purpose, and `.view` in `main.css` lines it up at 67%, which is `MAP.x` plus a half, so nothing jumps on any screen shape. Remake it with `node tooling/stills.mjs top` after moving `MAP` or `TOP_TALL` in `src/page/shots.ts`. On a slow connection the pauses get shorter: measured at 1.6 Mbit/s, the first screen can be read after about 4 to 4.5 seconds.

The first screen and the building screen share one camera, `MAP`. The longer film that used to play here is in the history, at 789e905.

The link preview, `public/media/og.jpg`, is the first screen at 1200 x 630: `node tooling/stills.mjs og`. `?fast` opens the page without the opening.
