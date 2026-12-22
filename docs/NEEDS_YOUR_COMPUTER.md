# What needs your own computer

The site was built on a cloud machine with no phone, no design apps and no access to the live Asweare API from inside it. These steps would make the biggest difference, in order.

## 1. Real captures of Asweare (biggest impact)

The phone on the site is a web recreation. Swapping in real recordings, one per step of the island stage, makes it undeniable. Record these on your phone, 4 to 8 seconds each, portrait, with test accounts and no real people's faces or names:

1. **Feed scroll:** a few posts of different types going past.
2. **Posting:** choose a photo, post a Moment, the island says "Sending your Post…" then "Posted to your people."
3. **Offline:** airplane mode on, send a Pulse, airplane mode off, the island says "Back online. Your Pulse went through."
4. **Borrow:** open a post, Borrow it, land in the Planner with "In your Planner".
5. **V:** ask V for a task, it drafts it, you save it, "Saved."
6. **Take-back:** take a post back, "Taken back. Nobody sees it now."

- Export as **MP4 (H.264) and WebM (VP9)**, 720 px wide, under 1.5 MB each: `ffmpeg -i in.mov -vf scale=720:-2 -c:v libvpx-vp9 -b:v 0 -crf 34 -an out.webm`
- Also take **3 or 4 still screenshots** (PNG, 1080 px wide) for poster frames and the architecture repo.
- Drop them in `public/media/` and ask your coding agent to put each one inside `.screen` in the phone for its step (idea 1 in the design notes).

## 2. Test on real phones

- One mid-range Android (the people you're emailing at NCR startups often use one) and one iPhone if you can borrow it.
- Check: the intro plays once and doesn't stutter, the noise wall drifts smoothly, the phone stage scrolls without jumps, the teardown plates separate cleanly, nothing is cut off.
- Chrome DevTools on your laptop with the phone plugged in (Remote debugging) shows frame times if anything feels slow.

## 3. Lighthouse and real network

- Run Lighthouse (Chrome DevTools, mobile, throttled) on the deployed URL. Target performance above 90.
- The cloud machine couldn't reach `api.asweare.app`, so the live badge was only tested in its fallback state.

## 4. Turn the live API badge on (backend change, your call)

- In the Asweare API, allow CORS from the portfolio's origin on `GET /health/ready` only, read-only, no credentials. Then the hero shows "api.asweare.app is up right now" with a live green dot.

## 5. Hosting (waits on your yes)

- **GitHub Pages:** copy `docs/deploy-pages.yml.example` to `.github/workflows/deploy-pages.yml`, then in the repo's Settings > Pages choose "GitHub Actions". The site lands at `https://aakash-kr-7.github.io/portfolio/`.
- **Vercel** (nicer URL, free): import the repo, framework "Vite", build `npm run build`, output `dist`. Add a custom domain like `aakash.asweare.app` if you want.
- Note: GitHub Actions on your account were refused for billing reasons on the private Asweare repo since Dec 14. Public repos get free minutes, but check Settings > Billing first.

## 6. Resume PDF

- Export the new resume (Asweare and MENO only) as `public/resume.pdf`, then set `resume: 'resume.pdf'` in `src/config.ts`. Until then the resume buttons stay hidden.

## 7. Nice to have on a real machine

- **Figma** (free): sketch the case-study pages before building them.
- **Blender** (free): only if you ever want a 3D phone model in the hero. Bake lighting and keep the .glb under 1 MB.
- **A screen recorder with cursor highlighting** (OBS, free) for a 30 second walkthrough video of the site for LinkedIn.
