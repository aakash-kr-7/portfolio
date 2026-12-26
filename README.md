# Aakash Kumar, portfolio

I build the whole app, from the screen to the servers. [Asweare](https://www.asweare.app) is the proof: a live social app I designed, built, secured and run on AWS. This page is that system as one marble building, a floor for each part, in the order the page tells it. Send a message through it, jump to any feature, then try to break it. The page keeps it short. Sixteen longer stories open as a sheet of paper on the floor they happened on, and each has its own address, like `/read/v-tools`.

Live at https://aakash-kr-7.github.io/portfolio/.

The building next door is [MENO](https://github.com/aakash-kr-7/meno), one memory for all my coding agents.

Add `?role=ai`, `backend`, `mobile` or `cloud` to the address and the page points itself at that job.

## How it's made

| Piece | How |
| --- | --- |
| The buildings | Modelled from Python in Blender. Its bounce light is path traced once, in colour, and saved as three pictures: key light, sky and night lamps |
| Steel, brass and glass | Hand-written shaders in Three.js. Each floor has a picture of its own inside, and every reflection is bent to where the object really stands. The glass refracts what's behind it |
| The motion | One function describes a message's whole trip, second by second. Scrolling only sets where it should get to; the ball travels there on its own clock, with weight. At rest, six of them run at once |
| The liquid glass | Every bar, switch and button. A shader bends the finished 3D picture through each one, and the springs are the app's own, ported from Dart |
| The floors | Each one shows the real thing running, and answers the buttons beside it: your words turn into blocks on a day, posts climb past each other, 312 lights for 312 endpoints, a 64 KB buffer filling up. The page writes what you did into one small object ([`now.ts`](src/world/now.ts)) and the floors act it out ([`live.ts`](src/world/live.ts)) |
| The shadow | The building is the code, and its shadow is a phone. Point at a floor and the shadow shows the screen that floor runs. MENO is made of notes, so its shadow is one. There's no shadow map and no texture: every screen is up to 16 soft rectangles on springs, worked out for each pixel of the wall, so one screen turns into the next ([`shade.ts`](src/world/shade.ts), [`land.ts`](src/world/land.ts)) |
| The floor | Polished. The buildings stand in it upside down, and that's a few lines of arithmetic too, so it works on a small graphics chip |
| Hits | When two things touch there's a ring, sparks or dust, and a flash that lights the room. Four fixed pools draw all of it |
| The arrows | Everything you can press has one, on the page and in the building. They fade once you’ve used the thing |
| The demos | The feed's ranking, V's day, its planner, its memory and its spelling all run the app's own rules, written again for the browser |
| The Dynamic Island | The full stop after my name, with the app's order of importance |
| The marbles | Real glass: the ray bends going in and walks through twisted ribbons of colour. The idea is from Matt Rossman's [Magical Marbles](https://tympanus.net/codrops/2021/08/02/magical-marbles-in-three-js/) |
| Texting V | The app's real rules about unclear times, in the browser, with no model behind them |
| The threads on the database wheel | The real schema: 137 pins for tables, 230 threads for foreign keys, drawn in one call |
| The stories | One Markdown file each. A small Vite plugin turns it into the sheet over the building and a plain page that works without JavaScript. While you read, the building acts the story out |
| The notebooks | Every floor with a story has one lying on it. Click it |
| Your message | Really encrypted in your browser, with HKDF and AES-256-GCM, the way Asweare does it. The result is what's printed round the anvil |
| V in the extras | One springy body you can poke, throw and shake. No recorded animation |
| The opening | My name fills the screen, its letters turn into windows, and the page falls through the full stop onto the first view. That’s a still picture until the live building is ready to take its place |
| The stack | Every floor has what it’s built with written next to it. The rows are real text, and they follow the building as the camera moves |
| The photo of chai in the building | By Amit Sharma, Pexels |
| Type | Hubot Sans, with digits from Mona Sans and code in Geist Mono, all under the SIL Open Font License. Asweare's name is its own wordmark |
| Everything else | Vite and TypeScript. No framework, no animation library |

It times a few hidden frames while loading and picks a quality the machine can draw in time, then keeps watching. With reduced motion or no WebGL, the same words sit over still pictures of the machine, one for each part of the page.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # type-check, then build to dist/
```

Handover notes, how to change the model and how to deploy: [`docs/BUILD_STATUS.md`](docs/BUILD_STATUS.md).
