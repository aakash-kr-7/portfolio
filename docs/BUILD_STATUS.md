# Build status

Updated December 22, 2026 (version 2).

## Done and working

| Part | State |
| --- | --- |
| Project setup: Vite 8, TypeScript strict, GSAP, Lenis, self-hosted variable fonts | Done. `npm run build` passes type-check. |
| Intro: dot to island to page, once per session, skippable | Done |
| Hero: noise wall of feed junk that tears open on scroll, live API badge with honest fallback | Done |
| The island stage: five steps (posting, offline, Borrow to Planner, V, take-back), real app strings, captions on the engineering | Done |
| Phone UI recreated from Asweare's tokens, fonts, post types and Pulses, with the app's own Pexels photos | Done |
| The teardown: phone splits into client, API, data and cloud plates in CSS 3D, layer list lights up | Done |
| Three facts: live since Dec 14, 3,100+ tests, the NAT fallback | Done |
| MENO: scroll-driven half-life clock over five memory types | Done |
| How I work, contact with kinetic type, custom cursor | Done |
| Reduced-motion version | Done |
| v1 dot field, decision pills, timeline and commit stats | Removed |

**Checked on the cloud machine** with headless Chrome at 1440x900 and 390x844, with and without reduced motion: no script errors, no sideways overflow, every step renders with the right island line. Build: 59 kB gzipped JavaScript, 5 kB CSS.

## Left to do

1. Real Asweare screen recordings inside the phone, one per step (needs your phone; see NEEDS_YOUR_COMPUTER.md). Biggest single upgrade.
2. Resume PDF (`public/resume.pdf`), then turn the resume link on in `src/config.ts`.
3. Link the Asweare architecture repo (`showcase`) once it's public, and the Android download (`apk`) once there is a release. Both are hidden until then.
4. Hosting (GitHub Pages or Vercel) and a custom domain.
5. Ideas 2 to 8 in the design notes: tappable Pulses, shader wipe from the noise into the phone, self-drawing architecture plate, MENO console, case-study pages, quality tiers, sound.
6. Open Graph image (1200x630) for LinkedIn and WhatsApp previews.
7. Real-device performance pass and Lighthouse.
