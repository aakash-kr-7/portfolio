# Creative engineering: how the best sites are built, and the first fork

> About version 7. The tower stayed, but the fork panel, the stale context timeline and the deep dives have changed since. [`BUILD_STATUS.md`](BUILD_STATUS.md) is current.

December 25, 2026. This follows [`CREATIVE_STRATEGY.md`](CREATIVE_STRATEGY.md), which chose the direction. Here: what the engineering write-ups teach, what was compared, and what got built.

![V has been trusted, then checked. The left board holds 4 balls out of 18, the right one 15. The used rail is bright and the other has gone dark.](images/fork-tower.jpg)

## 1. The idea nobody else has

**Rails show their history.** A real railway line stays bright because wheels keep polishing it. Stop running trains and it rusts. Robert Mallet reported this in [1850](https://doi.org/10.1016/0016-0032(50)90150-5), and [any siding](https://www.railforums.co.uk/threads/why-do-unused-railways-rust-and-used-ones-do-not.117157/) still shows it.

So each fork's two brass rails start dull. The ball polishes the one it rolls down, just behind itself, and the one that isn't chosen tarnishes while you watch. When you see the finished picture you can tell which way Aakash went, without reading a word. It isn't a style. It's what a decision looks like in a machine.

It came from the work, not from a gallery: a marble machine about choices needed a way to show a road not taken.

## 2. What the write-ups teach

I read all six in full, apart from the last part of the Bondar, Vigne and Arizio pieces.

| Write-up | What it's really about | What we took |
| --- | --- | --- |
| [Stas Bondar '25](https://tympanus.net/codrops/2025/03/25/stas-bondar-25-the-code-techniques-behind-a-next-level-portfolio/) | One shader, used everywhere, becomes a voice. Update one running animation; don't start a new one every frame | One signature material. Everything that moves keeps its own speed between frames |
| [Stefan Vitasović 2025](https://tympanus.net/codrops/2025/03/05/case-study-stefan-vitasovic-portfolio-2025/) | A "motion motif" that repeats like a hook in a song. Drops WebGL on phones | The motif is the tipping cradle. We keep 3D on phones, because it's one small scene |
| [Merouane Bali](https://tympanus.net/codrops/2025/01/21/the-journey-of-creating-a-3d-portfolio/) | A bridge between page state and the 3D scene. Phones get a different site | The page owns the state. The machine is told what to act out |
| [Aurel's Grand Theater](https://tympanus.net/codrops/2025/05/20/behind-the-curtain-building-aurels-grand-theater-from-design-to-code/) | Two years to find the idea, one to build it. Small props make a place feel lived in. About 150 physics bodies made it heavy on the CPU | No physics engine. One ball, one equation |
| [Au-rel.io](https://tympanus.net/codrops/2026/11/09/au-rel-io/) | The cursor's label flies into the page title. "A different gesture on mobile" | On phones the answer takes the question's place |
| [Bruno Arizio 2019](https://tympanus.net/codrops/2019/12/18/case-study-portfolio-of-bruno-arizio/) | "Born from motion, not from a layout." Sends textures to the graphics card before they're needed | The fork was a moving sketch before it had a layout. The tower already warms up this way |

Checked against [Bruno Simon's source](https://github.com/brunosimon/folio-2025), which fixes the order everything updates in, and [Not Boring](https://notbor.ing/), below.

## 3. The eleven questions

| Question | Best evidence found | Decision here |
| --- | --- | --- |
| **World-building** | Vigne: scattered props suggest people. Fujita: one object to follow beats many floating ones | Reuse what's in the rooms. V makes the claim, and the Score dial that was already on the wall gives the verdict |
| **Interactive explanations** | [Ciechanowski](https://ciechanow.ski/mechanical-watch/): one new part at a time. [Sam Rose](https://samwho.dev/load-balancing/): balls and boxes beat words | One ball shows how it works. Eighteen holes show how often |
| **WebGL and HTML** | [Controls belong outside the canvas](https://steo.io/journal/accessibility-of-canvas-and-webgl-content/), and one path should handle every kind of input | Real buttons and a live status line. Clicking the cradle in 3D presses the same button |
| **Materials and baked light** | [One game](https://casestudies.forged.build/aura-underground-one-frame/) measured live bounce light at 21.6 ms a frame, and nothing for baked | Baked light stays. New parts are lit by the tower's own formula, so nothing was baked again |
| **Camera** | [Springs carry speed; simple easing stays closer](https://stackwith.me/blog/spring-camera-threejs.html). [Never let the subject outrun it](https://www.ryanjuckett.com/damped-springs/) | Kept the spring. Following the ball was tried and dropped: see section 4 |
| **Shared elements** | Napoli measures both ends and animates the difference | The orange ball is the shared element: full stop, message, request, passed test |
| **Typography** | Small mono labels are everywhere this month | None here. Question, two buttons, one big result |
| **Physics** | Vigne regrets the CPU cost | Gravity along the rail's slope, 5/7 of it because a solid ball also has to spin, plus drag. Fixed steps of 1/240 s |
| **Sound and silence** | Andy Allen: [no real button sounds the same twice](https://launchedfm.com/episode/95-boring-software-andy-allen) | Every hit varies a little. After V's cheerful claim there's 1.15 s of nothing, because nothing happened |
| **Phones** | Both Vitasović and Bali build something lighter | Same machine, new composition: machine on top, words in a fixed place below |
| **Performance** | [Zerofield](https://zerofield.dev/projects/studio/) measures in alternating pairs, because one laptop's clock wanders | Measured the same way: section 5 |

## 4. What was compared

| Choice | Tried | Kept, and why |
| --- | --- | --- |
| How to split the track | Railway points, from the first sketch | **A tipping cradle.** Points can't send a ball back the way it came. A cradle can, and "it rests, you tip it" explains itself |
| Camera | Leaning 16% toward the ball and moving in | **5%.** At 16% the boards were cropped and slid under the words. The result matters more than the ride |
| Room colour | Mint, cream, pink, pale grey, sky | **Sky.** It's the only one that doesn't blend with the pink room or the yellow one |
| Tarnish | Strong green and brown patches | **Slow, broad browning.** The patches looked like camouflage |
| Boards | On the floor, behind its tray | **In front.** The "False claims" tray hid three holes |
| "Show me what you did" | Only his final choice | **Both, in order.** It's what happened, and the left board needs its 4 to mean anything |

## 5. Numbers

On an RTX 4060 laptop in the app's browser. **Not a real phone.**

| | Result |
| --- | --- |
| Extra model or texture downloads | None. The fork is built in code |
| Extra JavaScript, compressed | About 5 KB |
| Extra time per frame, 1440 x 900 | 0.5 ms (2.1 to 2.6 ms, middle of 120 frames each way) |
| Extra draw calls | 34, down from 62 after merging what stands still |
| Extra triangles | 97,000, down from 160,000 |
| One run at 30, 60 and 144 Hz | First way 4.27 s at all three. Second way 4.80, 4.82 and 4.83 s |
| "Just show me", start to finish | 9.8 s |
| Page length | 22.9 screens, from 24.1 |

The JavaScript and page length were measured just before the final merge and phone changes, so expect them to be very slightly off.

## 6. What was built

- **The fork** (`src/world/fork.ts`, `src/page/fork.ts`), replacing the first deep dive. The other three are untouched.
- **The rail material** (`worn()` in `src/world/light.ts`), ready for the next forks.
- **MENO's words**, which now match its public repo. The tower next door is described as the first version, because that's what it shows. Only its top floor is lit.
- **The phone hero**: the tower now starts below the last line of text, however long the text is.
- **A small bug found on the way:** the words' background faded faster on faster screens. It's now the same everywhere.

![The same fork on a phone.](images/fork-tower-phone.jpg)

**Checked:** each choice, both in a row, scrolling past without choosing, nine fast clicks, leaving halfway and coming back, opening a floor on top, clicking the cradle, keyboard only, 1440 x 900, 1280 x 720, 375 x 812, 360 x 660, and the version without 3D.

**Not checked**

- **How it sounds.** The code runs without errors, but I can't hear it. Turn the sound on and listen.
- **A real phone**, for speed and touch.
- **A screen reader.** The structure is right on paper.

## 7. What the next forks can use

`Fork` is written for this one decision. Building the second will show what to share. The rail material, the ball's motion, the cradle, the boards and the page side should all carry over.

| Fork | What's already in the tower |
| --- | --- |
| API security | The flood of uploads and the three pins |
| AWS | The cluster that folds into its drawer |
| Product: points and levels | Nothing yet |
| MENO | The second tower, which has to fold from four floors to one. That needs the model split and baked again, with Blender's Python module, which isn't installed on this machine now |
