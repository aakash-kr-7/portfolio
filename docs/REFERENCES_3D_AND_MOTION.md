# 3D and motion references, and how to build the best of them here

Written December 24, 2026, against commit `327956d`. For Aakash and for any coding agent working on this repo.

This picks up where section 6 of [`RESEARCH_AND_DESIGN_NOTES.md`](RESEARCH_AND_DESIGN_NOTES.md) stops. That section says what award-winning sites have in common. This one says which ideas belong on **this** site, how to build them with the code already here, and what each costs on a phone.

> **Applied December 24, 2026:** recipes 1, 2, 3, 5, 6 and 7 are in the site, with the rough edges under recipe 2 fixed. Don't apply the patches again. Recipe 4 is partly done (`warmUp()` and `setQuality()` in `scene.ts`); 8 and 9 are not built.

**Contents:** [Build this first](#1-build-this-first) · [The ranked list](#2-the-ranked-list) · [Recipes](#3-recipes) · [The references](#4-the-references) · [Licences](#5-what-you-can-and-cannot-reuse) · [Not checked](#6-what-i-could-not-check)

How sure each claim is:

- **Tried** means I built it on a scratch copy of this repo and looked at the result.
- **Confirmed** means the maker wrote it down or the source is public.
- **Guess** means I worked it out from looking.

---

## 1. Build this first

### Ride the packet

Right now the visitor stands outside the map and watches a dot move. Put the camera **behind the dot** instead. You scroll, and you are the photo: you leave the phone, swing into the API, drop onto the queue, and get thrown up to the photo worker.

![The camera arriving at the API, travelling with the photo](images/ride-api.webp)

![Leaving the job queue for the photo worker](images/ride-queue.webp)

*Both are real renders of this site's own map from my scratch copy, not mockups.*

Why this one:

- **It is the pitch, made physical.** The headline there says "One tap touches half the system." From outside, that is a claim. From inside, the visitor goes through every part Aakash built.
- **Nobody else can use it.** It only works if you have a real system with 22 parts. A dot field, a floating blob or a laptop model could be on anyone's site.
- **Most of it exists.** The parts, wires, four journeys and scroll timing are all in the repo. The new part is one 33-line file and a camera change.

### Why the map looks dim today

It isn't mainly the size. The map's own shaders are missing one line.

Three.js does its light maths in one colour space and screens show another. Built-in materials convert at the end. Hand-written shaders have to ask for it, and the eight in `scene.ts` and `models.ts` don't. So the brand orange `#ff6a1f` comes out as dark red, and lavender comes out as deep blue. The fix is this line at the end of each fragment shader's `main()`:

```glsl
#include <colorspace_fragment>
```

| Live now | With the one-line fix | With the fix, real lighting and bigger parts |
| --- | --- | --- |
| ![Opening as it is live](images/opening-now.webp) | ![Same scene, colours corrected](images/opening-true-colours.webp) | ![Lit, larger, framed tighter](images/opening-lit.webp) |

### It's ready to apply

Both steps are saved as patches in [`recipes/`](recipes/). They have **not** been applied to the site.

| Patch | What it does | Size |
| --- | --- | --- |
| [`01-true-colours.patch`](recipes/01-true-colours.patch) | The one-line colour fix in all eight shaders | 8 lines of code |
| [`02-light-ride-power-on.patch`](recipes/02-light-ride-power-on.patch) | Studio lighting, bigger parts, the ride, and the opening where the map switches on outward from the phone | 2 new files, 4 changed |

What I checked: both apply cleanly to a fresh clone of `327956d`, the type-check and build pass, and I looked at the opening, five moments of the ride across three journeys (photo, chat, deletion), scrolling back up, the hover state, the reduced-motion still and the phone width. The 3D file grows from 156 kB to 166 kB gzipped. No new package is needed.

What I did not check: **speed on a real graphics card or a real phone.** My machine has neither. Do that before deploying.

**Prompt for Claude Code:**

```text
Read docs/REFERENCES_3D_AND_MOTION.md sections 1 and 3 (recipes 1 to 3).
On a new branch, run:
  git apply --check docs/recipes/01-true-colours.patch && git apply docs/recipes/01-true-colours.patch
  git apply --check docs/recipes/02-light-ride-power-on.patch && git apply docs/recipes/02-light-ride-power-on.patch
If a patch no longer applies, don't force it: read it and make the same change by hand.
Run npm install, npx tsc --noEmit, then npm run dev. Look at the opening and all 21 journey steps
at 1440x900 and 390x844, and once with reduced motion on.
Then fix the known rough edges listed under recipe 2, one commit each.
Don't deploy. Show me the dev server first.
```

---

## 2. The ranked list

Ranked by how much the site changes for the work it takes.

| # | Build | Where it goes | State | Phone cost |
| --- | --- | --- | --- | --- |
| 1 | [True colours and studio light](#recipe-1-true-colours-and-studio-light) | Opening map | Tried, patch ready | Colours: none. Light: medium |
| 2 | [Ride the packet](#recipe-2-ride-the-packet) | Follow it through | Tried, patch ready | Low: it's a camera move |
| 3 | [The system switches on](#recipe-3-the-system-switches-on) | First three seconds | Tried, patch ready | Low |
| 4 | [Phone safety net](#recipe-4-phone-safety-net) | Whole scene | Not built | Saves cost |
| 5 | [The packet is the real thing](#recipe-5-the-packet-is-the-real-thing) | Follow it through | Not built | Low |
| 6 | [The scan shield](#recipe-6-the-scan-shield) | Photo step 5 | Not built | Low to medium |
| 7 | [The deletion you can feel](#recipe-7-the-deletion-you-can-feel) | Deletion journey | Not built | Medium |
| 8 | [Dark burns into light](#recipe-8-dark-burns-into-light) | Between the map and the cards | Not built | Low |
| 9 | [X-ray the phone](#recipe-9-x-ray-the-phone) | Inside the app | Not built | Medium |

**If there's one evening:** 1 to 3, then 4. That is a different site.
**If there's a weekend:** add 5, 6 and 7. Then each journey ends on something the visitor remembers.
**Stop there** unless it still feels thin. Every winner below picked one device and pushed it. None of them tried to do nine.

---

## 3. Recipes

Three rules for all of them:

1. **Reduced motion always gets a finished picture**, never a frozen half-animation. The site already does this through `opts.still` and the plain-list journeys. Keep it that way.
2. **One change, one commit**, each looked at on a phone.
3. **Words stay in HTML.** 3D carries the feeling. Text stays selectable, searchable and readable without WebGL.

### Recipe 1: True colours and studio light

**Tried. In patches 01 and 02.**

| Piece | How | Settings that worked |
| --- | --- | --- |
| Colour fix | `#include <colorspace_fragment>` last in every custom fragment shader | |
| Reflections | A small room of glowing boxes, blurred once with `PMREMGenerator`. No image to download | White 4 overhead, orange 14 on the phone's side, lavender 6 on the cloud's side, mint 3 from below |
| Bodies | `MeshPhysicalMaterial`, with the active, hover and dim controls added through `onBeforeCompile` | metalness 0.3, roughness 0.24, clearcoat 1, envMapIntensity 1.7 |
| Key light | One `DirectionalLight` | 1.6, no shadows |
| Glow | `UnrealBloomPass` on a half-float target | strength 0.3, radius 0.6, **threshold 1.0** |
| Lens | Slight colour fringe, dark corners, fine grain | fringe 0.00025, grain 0.018 |
| Size | `SIZE = 1.6` in `scene.ts` | They read as objects, not icons, from about 1.5 |

Traps I hit, so you don't have to:

- **Don't install the `postprocessing` package.** Its current version (6.39.6) asks for a Three.js below 0.188, and this repo is on 0.188. Use the passes in `three/addons`. They come with Three.js.
- **Bloom threshold at 1.0 is what makes it look expensive.** Only things brighter than white glow. Lower it and everything turns to fog.
- **The background goes grey** with the composer if you use `setClearColor`. Set `scene.background`.
- **It's easy to overdo.** My first pass had far more glow and fringe, and the API's face burnt out to white.

**Phone:** the patch skips the bloom and lens passes on phones, so highlights look flatter and the API part comes out nearly pure white there. First thing to fix: try `envMapIntensity` near 0.9 on mobile, and swap `MeshPhysicalMaterial` for `MeshStandardMaterial`, which is cheaper.

**Reduced motion:** same light, one still frame.

**Learned from:** Cerebrium, which uses one coloured studio light to make every object look like one family, and tunes its bloom so detail survives.

### Recipe 2: Ride the packet

**Tried. In patch 02, mostly `src/system/ride.ts`.**

How it works:

1. Take the wires on the step's `path` from `graph.ts`, flipping any that run backwards.
2. Join them into one smooth `CatmullRomCurve3` using 8 samples per wire. Fewer samples give rounder corners.
3. Every frame, find the packet at progress `p` and put the camera **4.2 behind, 1.15 above, 1.1 to the side**, looking 3.2 ahead. On phones, 5.6 behind.
4. Multiply the direction's vertical part by 0.35 before stepping back. This keeps the horizon level, and it's the difference between a ride and motion sickness.
5. Widen the lens from 50 to 66 degrees with speed.
6. Turn each part to face the camera as it approaches. They're modelled from the front and look thin side-on.
7. Dim the rest to 0.62, not to black. Seeing the system go past is the point.

![The ride at phone width](images/ride-phone.webp)

**Known rough edges, in the order I'd fix them:**

1. **A part can block the view at the start of a step**, mostly the phone. Fade out anything within about 2.5 units of the camera, using the same `discard` trick as `uReveal`.
2. **Hard cuts between some steps**, where the next path starts somewhere else (photo step 4 ends at CloudFront, step 5 starts at the queue). Either lift the camera up and over for half a second, or accept the cut and flash the new wire first.
3. **A label can land on the tabs.** "Photo worker" does. Hide labels in the top-left area while the ride is on.
4. **Labels are still low-contrast in the opening**, and Admin console with Website, Push worker with V, and Live socket with Home-screen widget still overlap. Move those six in `graph.ts`.
5. **Parts at the right edge are cut off in the opening** at 1440 wide (Photo worker, PostHog). Lower `w` and `h` in the desktop `frame()` call (now 0.74 and 1.2) until they fit.

**Phone cost:** low. It draws the same parts from closer up.

**Reduced motion:** no ride. The plain list of steps already stands in.

**Learned from:** Joseph Santamaria's scroll-driven world and Cerebrium's data running through pipes. To go further, the [Blender camera path tutorial](https://tympanus.net/codrops/2026/07/07/building-a-scroll-driven-3d-gallery-using-a-blender-camera-path-with-three-js-and-gsap/) shows how to draw the rail by hand. Read it for the idea: its repo has no licence.

### Recipe 3: The system switches on

**Tried. In patch 02.**

The page opens on black. The phone draws itself as glowing lines, then fills in solid. The wires leaving it grow outward, and whatever they reach draws itself next, until all 22 parts are on. It takes 3.2 seconds, and it follows the order a real request would travel.

![The map part-way through switching on](images/power-on.webp)

- Count how many wires each part is from the phone (a breadth-first search over `EDGES`).
- Animate one number, `wave`, from 0 to the furthest count with GSAP. Each part works out its own state from it.
- Lines come from `EdgesGeometry`. Rounded boxes have no sharp edges, so they borrow the outline of a plain box.
- Bodies fill in through 3D noise cells, not a fade.

**Phone cost:** low, and it ends after three seconds. **Reduced motion:** starts fully on.

**Idea to add:** let clicking any part replay the wave **from that part**. "What breaks if this goes down?" becomes something you can press.

**Learned from:** Brice Deguigne's wireframe wave, which draws only the real edges of the building.

### Recipe 4: Phone safety net

**Partly built.** In `scene.ts`: `warmUp()` (step 1) and `setQuality()` with four levels (step 3). Still to do: the frame-time watcher that calls it (step 2) and fewer draw calls (step 4, about 216 now). Check speed on a real phone before deploying. Recruiters open links on phones. Deguigne puts it best: if it loads slowly or stutters, the recruiter who opened it is already gone.

1. **Warm up before showing.** The first time a material is drawn, the browser stops to compile it. Call `renderer.compileAsync(scene, camera)` and draw one hidden frame before the intro starts. Emotion Agency found it must be done **against the composer's own target**, or it compiles the wrong version. Theirs went from 1,555 ms to 1.5 ms.
2. **Watch the real frame time and step down.** Average the last 60 frames. If it's above 22 ms for two seconds, drop one level and remember it in `sessionStorage`. Never step back up mid-visit, because the flicker is worse than the lower quality.
3. **Levels:** full, then pixel ratio 1.25, then no bloom or lens, then no stars and plain materials.
4. **Cut draw calls.** The map makes about 205 a frame with the patches (163 before). Merge each part's non-moving pieces with `mergeGeometries` from `three/addons`, and draw all 22 floor rings as one `InstancedMesh`. Under 100 should be reachable.
5. **Avoid `fract(sin(x))` for random numbers in shaders.** It breaks on some phone chips. Emotion Agency hit this. Patch 02 already swaps it out.

```text
Read recipe 4 in docs/REFERENCES_3D_AND_MOTION.md. Add it to src/system/scene.ts in this order:
shader warm-up, frame-time watcher with four quality levels, then merged geometry for the static
pieces of each part. Log renderer.info.render.calls before and after in the commit message.
Add ?quality=0..3 to force a level so I can compare them on my phone.
Don't change how anything looks at full quality.
```

### Recipe 5: The packet is the real thing

**Not built.** At the moment a glowing dot travels. Make it what it carries, and let it change when the story says it changes. Then nobody needs the caption to understand encryption.

| Journey | Leaves as | Changes at | Becomes |
| --- | --- | --- | --- |
| A photo | A small photo card with a location pin stuck on it | Photo worker | Three clean cards in three sizes, and the pin falls off |
| | | Moderation | A light sweeps across it, then a tick |
| A message | An open speech bubble | API | A closed envelope with a seal |
| | | Live socket and Firebase | **Nothing travels but a ripple**, because the signal really carries no words |
| Asking V | A question mark made of light | Gemini | Words streaming out one at a time |
| Deletion | A key card with a name on it | Erasure sweep | Dust ([recipe 7](#recipe-7-the-deletion-you-can-feel)) |

How:

- Add `cargo?: 'photo' | 'copies' | 'bubble' | 'envelope' | 'ripple' | 'words' | 'dust'` to each step in `graph.ts`.
- Build each one as a small `THREE.Group` of rounded boxes and planes in `models.ts`, with the same lit material. The two swap when progress passes the changing part: scale the old one to 0 and the new one up from 0, with `back.out(1.7)` over 0.35 seconds.
- Use a photo of your own or a drawn picture. The repo is public, so no real user's photo.

**Phone cost:** low, two or three extra objects. **Reduced motion:** not shown, the list covers it.

```text
Read recipe 5 in docs/REFERENCES_3D_AND_MOTION.md and the JOURNEYS in src/system/graph.ts.
Add a cargo field to each step and build the cargo models in src/system/models.ts using the
existing body and glow materials. Start with the photo journey only and show me before the rest.
Every change of form must match what the step's text says really happens. If the text and the
table disagree, the text wins.
```

### Recipe 6: The scan shield

**Not built.** On "Checked with its words", the ride stops at a curved wall of hexagons in front of Moderation. The photo touches it, hexagons light up outward from that point, and it opens.

- Shape: part of a sphere, `SphereGeometry(2.2, 48, 32, 0, 1.6, 0.8, 1.4)`, additive blending, double-sided, no depth write.
- Look: bright at glancing angles, `pow(1.0 - abs(dot(normal, view)), 2.5)`, times a hexagon grid, times slow noise so it feels alive.
- Hit: pass the touch point as `uHit` and time since as `uAge`. Light a ring where `abs(distance(position, uHit) - uAge * 1.8) < 0.25`, fading over 1.2 seconds.
- Let `uAge` follow scroll, not the clock, so scrolling back undoes it.

**Phone cost:** low to medium. See-through surfaces close to the camera are what phones hate, so keep it under half the screen. **Reduced motion:** not shown.

**Learned from:** Cerebrium's security shield. They describe a glancing-angle glow, noise, a hexagon grid and a trail from the mouse. The numbers above are my starting points, not theirs.

### Recipe 7: The deletion you can feel

**Not built.** The "Erasure sweep" cube already breaks up in a loop. Tie it to scroll and spread it: as the sweep reaches Photo storage, the pictures there burn away from the edges and lift off as embers. Then PostHog. Then the screen is still for one beat, and the text says it checks they are really gone.

- Give the burn a `uCut` from 0 to 1 driven by the step's progress. Discard where noise is below `uCut`. Colour the thin band just above it bright orange, at about 3, so the bloom catches it.
- Sample points on the surface with `MeshSurfaceSampler` from `three/addons`: 1,500 on desktop, 400 on phones, in one `Points`. Each point uses the **same noise value** as the surface under it, so it leaves exactly as the edge passes.
- Move them up and sideways with noise and fade over about a second of progress.

**Phone cost:** medium. Halve the points at each quality level. **Reduced motion:** not shown.

**Learn from:** Codrops' [dissolve tutorial](https://tympanus.net/codrops/2025/02/17/implementing-a-dissolve-effect-with-shaders-and-particles-in-three-js/).

```text
Read recipes 6 and 7 in docs/REFERENCES_3D_AND_MOTION.md. Build recipe 7 first, for the step
['erasure', 'storage'] only. Everything must be driven by the step's progress, so scrolling back
puts the photos together again. Compare frame time with and without it at 390x844 with 4x CPU
slowdown, and tell me the numbers.
```

### Recipe 8: Dark burns into light

**Not built.** The page currently jumps from the dark map to the light cards. Let the light spread through the dark like ink through paper.

- One full-screen quad at the end of the pinned section, one number from scroll.
- `edge = distance from a corner + layered noise * 0.35`. Below the number, show the cards' background colour. In a thin band at the edge, show brand orange.
- Read the colour from the CSS variable, so the last frame matches the section below exactly. If it's off by one shade, the trick is ruined.
- **No-WebGL version:** a `clip-path` wipe, already noted in section 6 of the research notes.

**Phone cost:** low, one quad for a moment. **Reduced motion:** a plain edge between sections, as now.

**Learned from:** Joseph Santamaria's ink-bleed menu, built from layered noise. ITom's page tears like paper for the same moment. That's lovely, and it's that site's signature, so don't copy it.

### Recipe 9: X-ray the phone

**Not built, and the riskiest.** Hold down on the phone in "Inside the app" and its screen turns to glass. Underneath is the working system: the parts that screen is talking to, lit up.

- Draw the pointer into a small off-screen texture that fades a little each frame, so the reveal has a trail.
- Mix the recording and a second render of the map using that texture.
- Render the map only while someone is holding.
- Touch: long-press, with a visible hint. Block the text-selection menu on that element only.

**Phone cost:** medium, since the scene is drawn as well as the video. **Reduced motion:** a button that switches between two still pictures.

**Learn from:** Codrops' [X-ray tutorial](https://tympanus.net/codrops/2026/03/23/building-a-dual-scene-fluid-x-ray-reveal-effect-in-three-js/). Its main version uses WebGPU, so look at its `webgl` branch.

---

## 4. The references

Ordered by how useful they are here, not by awards.

### Closest to what this site is trying to do

#### Cerebrium: invisible infrastructure you can almost touch

[Site](https://cerebrium.ai/) · [How it was made](https://tympanus.net/codrops/2026/07/23/building-cerebrium-making-serverless-infrastructure-tangible/)

- **Why it works:** same problem as this site: servers are invisible and boring to look at. They turned them into huge glossy pipes with light running through, **filling the whole frame**. Our map is a diagram seen from a distance. Theirs is a place.
- **Confirmed:** Three.js, GSAP, models from Cinema 4D and Blender. The pipes don't move. A narrow window of light slides along each one, with its own speed and gap. One purple studio light colours everything. They built it for WebGPU first and went back to WebGL, because the first load took around 20 seconds to compile.
- **Use it for:** recipes 1, 2 and 6. **Stay on WebGL.**

#### LLM Visualization, by Brendan Bycroft: a real system, explained by walking through it

[Site](https://bbycroft.net/llm) · [Code](https://github.com/bbycroft/llm-viz) (MIT)

- **Why it works:** it's the real thing at real scale, not a metaphor. Chapters on the left, and the camera goes where the chapter is. People share it because they finally understood something.
- **Confirmed:** public source, MIT licence, chapters tied to camera positions.
- **Use it for:** the journeys. This is what "sell them on what I know" looks like at its best. Notice how little it decorates.

#### pwntechx network: riding along with packets

[Site](https://pwntechx.github.io/Newsz/)

- **Why it works:** packets travel between places and open a world when they arrive.
- **Confirmed by the maker on the Three.js forum:** all packets are drawn in one go, about 195 draw calls for everything.
- **Use it for:** recipe 2, and as a yardstick: we're at about 205 for a much smaller scene, so there's room. No licence, so look only.

### Portfolios that made one person unforgettable

#### Brice Deguigne '26

[Site](https://www.bricelab.dev/) · [How it was made](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/)

- **Why it works:** a huge concrete hall where each project is a sculpture made of points. It feels expensive because the light is right.
- **Confirmed:** light is baked in Blender, so it costs nothing live. The floor reflection is drawn at a third of the size, and frozen on phones. 120,000 points per project, shuffled so a phone can load only part and still see the whole shape. First load cut from 8.8 MB to about 3 MB. Four quality levels that step down when it stutters. 50 to 60 fps on a Galaxy A54.
- **Use it for:** recipes 3 and 4. The best write-up here on making 3D work on ordinary phones.

#### ITom, by Tomasz Szmajda

[Site](https://itomdev.com) · [Code](https://github.com/ITomPoland/portfolio-itom) (code MIT, artwork not) · [How it was made](https://tympanus.net/codrops/2026/06/11/sketching-the-impossible-a-3d-portfolio-built-without-a-single-3d-model/)

- **Why it works:** **a student** who couldn't model in 3D, so the whole world is flat rectangles with sketch-style textures, and that became the look. FWA of the Day, GSAP Site of the Day.
- **Confirmed:** things start as sketches and paint themselves when you point at them, using noise in a small shader. Removing every light and tinting the textures instead is what fixed the speed. All rooms are compiled behind the loader, 500 units below the floor.
- **Use it for:** nerve. A weakness became the style. Ours is the opposite: no designer, but a real system. **Show the system.**

#### Joseph Santamaria

[Site](https://joseph-san.com/) · [How it was made](https://tympanus.net/codrops/2026/04/28/more-than-a-portfolio-building-a-scroll-driven-3d-world-with-something-to-say/)

- **Why it works:** scrolling feels like one camera take through a film, not a page.
- **Confirmed:** Three.js, GSAP and Blender. Repeated objects drawn together took it from about 30 fps to 144. Smoke and haze are drawn small and scaled up on phones. The menu opens as spreading ink.
- **Use it for:** recipes 2 and 8.

#### Daiki Fujita 2026

[Site](https://daikifujita.com/) · [How it was made](https://tympanus.net/codrops/2026/12/09/daiki-fujita-portfolio-2026/)

- **Why it works:** one ice shard, made perfectly. It bends the **real page** behind it.
- **Confirmed:** the shard is generated in code. The page is repainted onto a canvas so the ice has something to bend, and each colour bends slightly differently. Every sound is made live in the browser, with no audio files.
- **Use it for:** a lesson from the write-up itself. Early versions scattered images everywhere and read as busy. The site found its voice once there was **one object to follow**. Ours is the packet.

#### Houmahani Kane

[Site](https://houmahani.com) · [How it was made](https://tympanus.net/codrops/2026/11/26/houmahani-kane-portfolio/)

- **Why it works:** one sphere that becomes a different thing for each project. Small, calm, complete.
- **Confirmed:** Vite, Three.js and GSAP, the same kit as here. Each change takes about a second.
- **Use it for:** recipe 5, one object changing form. It also shows a kind message when 3D can't run.

#### Bruno Simon, folio 2025

[Case study](https://www.awwwards.com/brunos-portfolio-case-study.html) · [Code](https://github.com/brunosimon/folio-2025) (MIT)

- **Why it works:** it's a game. You drive around the work.
- **Confirmed:** one tiny colour texture shared by every object. Repeated objects drawn together. The phone preset drops blur and shadow detail.
- **Use it for:** reading the code. It's the best-organised open 3D site I found. Don't make a car portfolio.

### Studios to steal discipline from

#### Emotion Agency

[Site](https://emotion-agency.com) · [How it was made](https://tympanus.net/codrops/2026/12/18/emotion-agency/)

- **Why it works:** every page is a place in one landscape, and you fly between them.
- **Confirmed:** one clock runs everything (`gsap.ticker`). Every system that wants to move the camera writes to its own slot, and **one** piece of code combines them and moves it once per frame. A particle shape reforms for each section.
- **Use it for:** recipe 4, and the camera slots. Once drag, hover, scroll and ride all want the camera, `scene.ts` will need them.

#### 6G Studio

[Site](https://6g-studio.com/) · [How it was made](https://tympanus.net/codrops/2026/12/04/6g-studio-portfolio/)

- **Why it matters:** made **with Claude Code**, on Vite, TypeScript, Three.js and GSAP, the same as this repo.
- **Confirmed:** they gathered 38 references, tried about 40 gallery layouts, and measured frame times in headless Chrome.
- **Use it for:** how to work. Ask for five versions of a moment, look at all five, keep one.

#### What the Rain Saw

[Site](https://whattherainsaw.byholm.co/) · [How it was made](https://tympanus.net/codrops/2026/12/02/what-the-rain-saw/)

- **Why it works:** I had this one running live, and it's gorgeous: a painted night street, one red umbrella, wet reflections. It appears at once, with no loader.
- **Confirmed:** the Blender scene was built through Python **with Claude**. One scroll number drives everything. A paint filter runs at 75% size, and shrinking its brush from 9 to 6 took it from 54 ms to 29 ms. 40,000 raindrops on desktop, 12,000 on phones, in one draw. Phones and reduced motion get still brush strokes.
- **Use it for:** proof that a coding agent and Blender can make something beautiful, and that one accent colour is enough.

#### Igloo Inc and Messenger, by Abeto

[Igloo case study](https://www.awwwards.com/igloo-inc-case-study.html) · [Messenger case study](https://www.awwwards.com/messenger.html)

Both are already in the research notes. New since then: **Messenger now has a write-up.**

- **Confirmed for Messenger:** every colour in the game comes from one 16×16 pixel image, so the mood of the whole world changes in one place. Four levels of detail per object. Things are removed from memory the moment they aren't needed, because iPhones close heavy pages without warning. The planet was modelled as an unfolded cube.
- **Confirmed for Igloo:** they got the camera right with plain grey shapes before any styling, and measured speed all the way through.

### Worth ten minutes, for taste

| Site | Look at |
| --- | --- |
| [Trionn](https://trionn.com/) | One clock for every animation, and shaders warmed up before you see them |
| [Oryzo, by Lusion](https://oryzo.ai) | Awwwards Site of the Month, April 2026. A photographed object in 3D, 78,000 points on desktop and 44,000 on phones |
| [False Earth](https://false-earth.mingjyunhung.com/) ([code](https://github.com/momentchan/false-earth), MIT) | Atmosphere from code you can read |
| [The Spark](https://spark.ethanchiu.io) | How far one light can carry a page |
| [Three.js conference](https://threejs.paris) | What the people who make the tools think looks good |
| [Mathis Biabiany](https://www.mathis-biabiany.fr/) | One of the developers behind Cerebrium |

### Seven habits that keep showing up

1. **One device, pushed all the way.** A shard, a corridor, an umbrella. Ours is the packet.
2. **Fill the frame.** Objects get big enough to be cut off by the edges of the screen. This is the biggest visual gap between our map and all of these.
3. **One light for everything.** That's what makes a scene look designed.
4. **One accent colour, used sparingly.** Orange should mean "the thing you're following", and nothing else.
5. **Grey shapes first.** Get the camera right before the materials.
6. **One clock, one number.** Scroll drives a single value and everything reads it, so scrolling back always works.
7. **They measured.** The best write-ups give before and after numbers, not opinions.

---

## 5. What you can and cannot reuse

Ideas and techniques are free to use. Someone else's models, artwork, sounds and exact design aren't. Every picture in this doc is a render of this repo's own scene.

| Source | Licence | So |
| --- | --- | --- |
| Three.js 0.188 and `three/addons` | MIT | Already in the project |
| GSAP, including SplitText and ScrollTrigger | GSAP's own standard licence, free for sites like this | Already in the project |
| `llm-viz`, `folio-2025`, `false-earth` | MIT | Code can be reused if you keep the copyright notice |
| `portfolio-itom` | MIT for code only | Not the drawings |
| Codrops downloadable demos | MIT unless the article says otherwise ([their page](https://tympanus.net/codrops/licensing/)) | Keep the notice. Not the images or models |
| X-ray and dissolve tutorial repos | The README says MIT, but there's no licence file | Fine to learn from. Write your own version |
| `curve-gallery`, pwntechx network | None stated | Look only |

Helpers if you ever need them, all MIT: `three-mesh-bvh` (fast picking), `detect-gpu` (guess the phone's class), `lil-gui` (sliders while tuning), `stats-gl` (frame times), `@gltf-transform/cli` (shrink models). None is needed for recipes 1 to 8.

---

## 6. What I could not check

- **Real speed.** I rendered with software, not a graphics card. The pictures are true. The frame rates aren't known.
- **Touch.** I looked at phone width, but never dragged or tapped on a real phone.
- **Some sites live.** What the Rain Saw ran fully. ITom showed its loader. For Cerebrium, Deguigne, Emotion Agency, Santamaria, Kane, 6G Studio, `llm-viz` and pwntechx, the 3D didn't start in my browser, so I went by the makers' write-ups and pictures. I read Fujita's, Bruno Simon's, Igloo's and Messenger's write-ups without opening the sites. The ten-minute table is from write-ups and award listings. **Open the top five yourself on a good screen**, because stills don't do them justice.
- **Recipes 4 to 9** are plans. The numbers in them are places to start.
