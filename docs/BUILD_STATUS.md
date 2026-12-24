# Build status and handover

Updated December 25, 2026. Live at **https://aakash-kr-7.github.io/portfolio/** (GitHub Pages, `gh-pages` branch).

## What's done

| Part | Where |
| --- | --- |
| 3D map of the whole Asweare system: 22 parts, each its own animated object, wires with flowing light, drag to turn, hover or tap a part to light up what it connects to, click to open its story | `src/system/scene.ts`, `src/system/models.ts`, `src/system/graph.ts` |
| Four scroll-driven journeys through the map (a photo, a chat message, asking V, deleting an account), 21 steps, with real recordings where one matches the step | `src/motion/follow.ts`, data in `graph.ts` |
| The film of Asweare's name, then one Tuesday in the app in seven moments, each with the parts of the system it used | `index.html`, `src/motion/day.ts`, `src/styles/day.css` |
| 13 "wanted / got in the way / how" cards, every claim checked against the Asweare code (again on December 25) | `index.html`, inventory in `docs/RESEARCH_AND_DESIGN_NOTES.md` section 3 |
| Real admin console screenshot (sample data, labelled dev by the console itself), real app recordings (the ones on asweare.app), brand art | `public/media/` |
| MENO as a short side section, How I work, contact | `index.html` |
| Reduced-motion and no-WebGL versions (still image of the map, journeys as lists) | `html.static`, `html.no-webgl` in `src/styles/main.css` |
| Link preview (Open Graph image), canonical address, favicon | `index.html`, `public/media/system.jpg` |

## What's left, in order

**Start with [`REFERENCES_3D_AND_MOTION.md`](REFERENCES_3D_AND_MOTION.md)** (added December 24): nine ranked 3D and motion upgrades with recipes, prompts and references. The first three were tried on a scratch copy and are ready as patches in [`recipes/`](recipes/). They are not applied to the site yet.

1. **Opening map:** it's small and a little dim on wide screens, and a few objects overlap from the default angle (Admin console with Website, Push worker with V, Live socket with Home-screen widget). Options: spread those node positions in `graph.ts`, raise the glow, or let the map run larger behind a stronger text gradient. **Cause of the dimness found December 24:** the custom shaders skip the last colour conversion, a one-line fix each. See the references doc, section 1.
2. **Real-phone pass:** frame rate of the map on a mid-range Android; tap-to-open on touch.
3. **Your phone recordings** for the gaps: deleting an account, and a reminder in the app's current look (list and export settings in `docs/NEEDS_YOUR_COMPUTER.md`). Add a `video` name to the matching steps in `graph.ts`.
4. **Resume button:** put the PDF at `public/resume.pdf` and set `resume: 'resume.pdf'` in `src/config.ts`.
5. **Android download link:** set `apk` in `src/config.ts` once asweare.app/download serves a release.
6. **Admin sign-in wording:** the console card says it sits behind Cognito with an authenticator code. If production admin sign-in is switched on, nothing needs to change; if you want to say it's in daily use, do it only once it is.
7. **Live API badge:** allow CORS for the site's origin on `GET /health/ready` in the Asweare API, read-only.
8. **Custom domain** (below).

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # type-check, then build to dist/
npm run preview   # serve dist/ at http://localhost:4173
```

## Deploy (how the live site was put up)

GitHub Actions on this account were failing over a spending limit, so the site does not build on GitHub. Build locally and push the built files to the `gh-pages` branch; GitHub's own "pages build and deployment" then serves them (it ran fine on Dec 22):

```bash
npm run build
touch dist/.nojekyll
cd dist
git init -b gh-pages
git add -A && git commit -m "Built site"
git push -f https://github.com/aakash-kr-7/portfolio.git gh-pages
```

Pages is set to serve from `gh-pages` at the root. `vite.config.ts` uses `base: './'`, so the same build works at `/portfolio/`, at a root domain, or on Vercel.

## Custom domain later (for example a .me name)

1. Buy the domain.
2. In the domain's DNS, for a root domain add four A records to 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153 (and AAAA records 2606:50c0:8000::153, 2606:50c0:8001::153, 2606:50c0:8002::153, 2606:50c0:8003::153), plus a CNAME for `www` to `aakash-kr-7.github.io`. For a subdomain, only a CNAME to `aakash-kr-7.github.io`.
3. Add a file `public/CNAME` containing just the domain (so every build keeps it), rebuild and redeploy.
4. In the repo's Settings > Pages, enter the domain under Custom domain, wait for the DNS check, then tick Enforce HTTPS.
5. Change the `og:image`, `og:url` and `canonical` addresses in `index.html` to the new domain.

GitHub recommends verifying the domain in your account settings (Settings > Pages > Add a domain) so nobody else can claim it.
