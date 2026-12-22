# Build status

Updated December 22, 2026.

## Done and working

| Part | State |
| --- | --- |
| Project setup: Vite 8, TypeScript strict, GSAP, Lenis, OGL, self-hosted variable fonts | Done. `npm run build` passes type-check. |
| Intro: dot to island to page, once per session, skippable | Done |
| Hero: WebGL dot field, masked headline with width-axis motion, live API badge with honest fallback | Done |
| Proof strip with counters | Done |
| Asweare stack descent: rail, travelling dot, four layers lighting up, chips | Done |
| Four decisions as dynamic-island pills | Done |
| Six-month timeline: pinned sideways scroll on desktop, native swipe on phones | Done |
| MENO: tiers, animated decay bars, facts | Done |
| How I build | Done |
| Contact: pointer-driven kinetic type, links | Done |
| Custom cursor on mouse devices | Done |
| Reduced-motion version | Done |
| All personal links in one file (`src/config.ts`) | Done |

**Checked on the cloud machine** with headless Chrome at 1440x900 and 390x844 (phone), with and without reduced motion: no script errors, no sideways overflow, all sections render. Measured build: 71 kB gzipped JavaScript, 4 kB CSS, about 77 kB of fonts for Latin text.

## Left to do

1. Real Asweare screen recordings and screenshots in the app layer (needs your phone).
2. Resume PDF (`public/resume.pdf`), then turn the resume link on in `src/config.ts`.
3. Real user count once analytics show one (`USERS` in `src/config.ts`).
4. Link the Asweare architecture repo (`showcase` in `src/config.ts`) once it's public, and the Android download (`apk`) once asweare.app/download serves a release. Both links are hidden until then.
5. Hosting (GitHub Pages or Vercel) and a custom domain.
6. Ideas 2 to 8 in the design notes: phone mock with the island, shader section transition, self-drawing architecture diagram, MENO demo console, case-study pages, quality tiers, optional sound.
7. Open Graph image (1200x630) for link previews on LinkedIn and WhatsApp.
8. Real-device performance pass and Lighthouse.
