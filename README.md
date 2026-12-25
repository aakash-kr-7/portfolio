# Aakash Kumar, portfolio

I build the whole app, from the screen to the servers. [Asweare](https://www.asweare.app) is the proof: a live social app I designed, built, secured and run on AWS. This page is that system as a tower of working machines. Send a message through it, see how each part works, then try to break it.

A second tower next door is [MENO](https://github.com/aakash-kr-7/meno), project memory for coding agents.

Add `?role=ai`, `backend`, `mobile` or `cloud` to the address and the page points itself at that job.

## How it's made

| Piece | How |
| --- | --- |
| The towers | Modelled from Python in Blender. Its bounce light is path traced once, in colour, and saved as three pictures: key light, sky and night lamps |
| Steel, brass and glass | Hand-written shaders in Three.js. Each floor has a picture of its own inside, and every reflection is bent to where the object really stands. The glass refracts what's behind it |
| The motion | One function describes a message's whole trip, second by second. Scrolling only sets where it should get to; the ball travels there on its own clock, with weight. At rest, six of them run at once |
| The liquid glass | A lens you can drag over the phone. Its springs are the app's own, ported from Dart |
| The threads on the database wheel | The real schema: 137 pins for tables, 230 threads for foreign keys, drawn in one call |
| V's two boards | 18 reminder tests, before and after a fix. The ball rolls by gravity, polishes the rail it uses, and the other one tarnishes |
| Four product decisions | Undo one and the app changes in front of you. The crowd is up to 1,100 balls and about forty lines of physics |
| Your message | Really encrypted in your browser, with HKDF and AES-256-GCM, the way Asweare does it. The result is what's printed round the anvil |
| Sound | The machine's sounds are made live with Web Audio. |
| Everything else | Vite and TypeScript. No framework, no animation library |

It steps its quality down by itself on slower machines. With reduced motion or no WebGL, the same words sit over still pictures of the machine, one for each part of the page.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # type-check, then build to dist/
```

Handover notes, how to change the model and how to deploy: [`docs/BUILD_STATUS.md`](docs/BUILD_STATUS.md).
