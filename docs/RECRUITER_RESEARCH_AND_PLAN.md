# What recruiters look for, and the plan for version 7

Researched December 25, 2026, and built the same day as version 7. See [BUILD_STATUS.md](BUILD_STATUS.md) for what's there and what isn't. The scale claim changed from 100,000 users to "designed for 10,000", which the records support. Every Asweare fact was checked in the private repo; the file or record is named so it can be checked again.

> **MENO was rebuilt on December 25, 2026** without pgvector, the graph, decay, FastAPI or Redis. Wherever this page counts on MENO for those, they're true only in the past tense.

## 1. What the evidence says

Strong evidence first. Advice blogs were read but are marked as advice.

| Finding | Source | What it changes |
| --- | --- | --- |
| Side projects and portfolios are the top signal outside interviews (38%), ahead of internships (35%), GitHub (34%), degree (23%) and school prestige (17%). AI fluency is the most common expectation for early-career hires | [CodePath survey of 200+ engineering leaders, Fortune, Dec 2025](https://fortune.com/2025/12/18/tech-hiring-slow-but-not-fully-stalled-exclusive-codepath-data-new-secret-to-land-tech-role/) | The site is worth the effort. AI work has to be visible early |
| First resume scan is about 7.4 seconds, and job titles get the most attention. One job site's own study, so treat as rough | [Ladders, via HR Dive](https://www.hrdive.com/news/eye-tracking-study-shows-recruiters-look-at-resumes-for-74-seconds/541582/) | Put a job title in the first line |
| 57% of viewing time is above the fold, 74% in the first two screens | [NN/g, 130,000 fixations](https://www.nngroup.com/articles/scrolling-and-attention/) | Version 6 is about 55 screens long at 1440x900. The best proof is far too deep |
| People scan headings and mostly take in the first two words | [NN/g F-pattern](https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/), [first two words](https://www.nngroup.com/articles/first-2-words-a-signal-for-scanning/), [layer-cake](https://www.nngroup.com/articles/layer-cake-pattern-scanning/) | "Nobody gets in on trust" tells a scanner nothing. "Authentication: ..." does |
| Needlessly long words make the writer seem less intelligent | [Oppenheimer 2006](https://onlinelibrary.wiley.com/doi/10.1002/acp.1178) | Don't inflate |
| The same claim is judged more true in concrete words than abstract ones | [Hansen and Wänke 2010](https://doi.org/10.1177/0146167210386238) | "2 to 4 autoscaled tasks behind an ALB" beats "scalable" |
| Precise numbers read as more believable, but only when precision makes sense for the thing measured | [Zhang and Schwarz 2013](https://dornsife.usc.edu/norbert-schwarz/wp-content/uploads/sites/231/2023/11/13_jesp_zhang___schwarz_precise_numbers.pdf), [Jerez-Fernandez 2014](https://journals.sagepub.com/doi/10.1177/0956797613504301) | Use measured numbers with their conditions |
| Naming a weakness and answering it is more persuasive than hiding it. Naming it without an answer is not | [O'Keefe meta-analysis](https://dokeefe.net/pub/OKeefe99AICA.pdf) | Incidents work only with the fix and the result next to them |
| Overused on 134,312 resumes: dynamic, passionate, proven track record, results-driven, operational efficiency. "Spearheaded" and "leveraged" now read as AI-written | [Careerminds 2026](https://careerminds.com/blog/the-most-overused-words-oovn-resumes-and-which-lead-to-a-hire); the second part is advice | Verb list in section 5 |
| Interviewers now ask what you rejected, what breaks, and what you'd change, because code is cheap to generate | Advice, but consistent: [Rootly](https://rootly.com/blog/re-thinking-candidates-take-homes-in-the-ai-era-transcripts-over-code), [Metaview](https://www.metaview.ai/resources/blog/vibe-coding-competency), [Andrew Wegner](https://andrewwegner.com/ai-broke-our-interview-process-i-had-to-fix-it.html) | Lines of code go. Decisions, failures and evals take their place |

The jargon studies used the general public. For an engineer, "idempotency" is the plain word. So: exact technical terms, no inflated adjectives.

## 2. What live postings ask for

Eight postings open in India this week, read in full: PayPal ML/AI Intern, Qualcomm Associate (agentic), iion AI Intern, Intangles AI/ML Engineer, SambaNova Cloud Intern, Infra360 DevOps Intern (Gurugram), Infilect Full-Stack Intern, Kodense Junior FDE. A small sample, so directional.

| They ask for | Where it shows up | Do we have it? |
| --- | --- | --- |
| LLM evaluation, test sets, golden datasets | All 4 AI roles | **Yes, and the site never mentions it.** 368-case harness, `tooling/acceptance` |
| Agents, tool or function calling, structured output | All 4 AI roles, plus Kodense | Yes. V: read tools, one write tool, forced tool calls |
| Guardrails, fallbacks, prompt injection | Intangles, iion, PayPal | Yes. Claim check, two-model failover, untrusted-data rules |
| Cost and latency trade-offs | PayPal, Intangles | Yes. Token budgets, $3 a day fuse |
| RAG, embeddings, vector database | 3 of 4 AI roles | **MENO only** (pgvector). Asweare has none |
| MCP | 3 of 4 AI roles | **MENO only** (server with 9 tools) |
| Python | Every AI and cloud role | MENO (FastAPI) and the media worker |
| Docker, Linux, AWS, CI/CD | Cloud roles and Kodense | Yes |
| Infrastructure as code | Both cloud roles, Terraform by name | Yes, in AWS CDK. Say "IaC (AWS CDK)" |
| Monitoring, alerting, incident response | SambaNova, Infra360 | Yes. CloudWatch alarms to SNS, runbooks |
| Kubernetes, Terraform, Prometheus, Grafana | SambaNova; Infra360 as a plus | **No. Don't claim them** |
| Judgment to review and test AI-generated code | PayPal, in those words | Yes. Currently one buried sentence |

## 3. The biggest misses in version 6

1. No job title on the first screen.
2. The strongest AI proof, the eval harness, is missing.
3. MENO holds the keywords Asweare lacks (MCP, RAG, pgvector, knowledge graph, FastAPI, Redis) and sits near the very end.
4. Headings are slogans, so a scanner learns nothing from them.
5. The infrastructure story sounds like a retreat. It was real autoscaling architecture, then right-sizing.
6. The folding page, lines of code and film take as much room as real engineering.

## 4. Claims: what we can say, and what would get him caught

**Say these**

| Claim | Proof |
| --- | --- |
| Ran an autoscaling AWS architecture in production: ALB, 2 to 4 Fargate tasks scaling on CPU and memory, two availability zones, automatic rollback. Live nine days | `git show fd33d345:infra/aws/src/stack.ts`, records P20261214-01 and P20261223-06 |
| Right-sized it to one ARM host for launch traffic. The old setup was estimated at $158 a month | Same records |
| Load tested: 200 people messaging the AI within a minute, p95 1.5 s, nothing lost | `pilot_prep/handoff/BUILD-7.md`, row 4. Local, stub model. State that |
| 100 concurrent users: p95 from 3.2 s to 2.6 s by caching query plans, 0.22 s one database size up | P20261224-07 |
| Found and fixed a denial of service: 70 anonymous uploads crashed the API at 896 MiB. After the fix, 200 leave it at 97 MiB | P20261223-03 |
| Built an LLM eval harness: 368 cases graded on database state, severity-weighted, optional second-model judge, confidence intervals | `tooling/acceptance/README.md` |
| Evals caught the agent claiming reminders it never set. Forced tool calls and a claim check took that group from 4 of 18 to 15 of 18 | `tooling/acceptance/REPORT.md` |
| Transactional outbox, SQS with dead-letter queues, idempotency receipts, `SKIP LOCKED` workers | `outbox.ts`, migrations |
| Row-level security, 36 least-privilege database roles, AES-256-GCM field encryption with per-user keys | `database/`, `private-content.ts` |

**Don't say these**

| Claim | Why not |
| --- | --- |
| Handles 100,000 users | Never tested. The largest runs are 100 to 200 people at once |
| We have a load balancer, or autoscaling, in the present tense | Removed December 23. The current group is fixed at one instance |
| End-to-end encrypted | The server holds the keys. Say "field-level encryption at rest" |
| 173 of 200 evals pass, as a headline | Only 93 cases were rerun after the fix, and the full 368 have no complete recent run |

**How to earn the 100,000 number:** `tooling/mixed_load.mjs` already accepts `--registered 100000`. Run it with 150 active users for an hour and the line becomes "Load tested against a 100,000-account dataset, 150 concurrent users, p95 X ms". That is true, specific, and survives a follow-up question.

## 5. Words

**Verbs:** built, designed, shipped, deployed, automated, load tested, benchmarked, instrumented, hardened, migrated, cut, debugged, traced, evaluated.
**Avoid:** spearheaded, leveraged, orchestrated (unless it's containers), passionate, dynamic, cutting-edge, robust, seamless, "scalable" on its own, small.
**Shape of every floor:** `Keyword: what I did.` then problem, decision and what I rejected, result with a number, stack.

| Now | Version 7 |
| --- | --- |
| I build software all the way down. | **Full-Stack and AI Engineer.** I design, ship and run production systems, from the Flutter client to the AWS infrastructure. |
| The app is Flutter. | **Offline-first mobile client.** Flutter and Kotlin, with a local SQLite store and custom GPU shaders. |
| Nobody gets in on trust. | **Authentication and session security.** JWT verification with server-side revocation on every request. |
| Steal the database and you get noise. | **Field-level encryption.** AES-256-GCM with HKDF-derived keys per user, bound to each record. |
| Photos get opened in a locked room. | **Event-driven media pipeline.** SQS, sandboxed Python workers, dead-letter queues, AI moderation. |
| V is built to lose its brain. | **LLM agent with tool calling.** Multi-model failover, guardrails, and token and cost budgets. |
| Everything lands in Postgres. | **PostgreSQL data layer.** Row-level security, idempotent writes, 213 migrations. |
| I built the big version. Then I threw it away. | **Autoscaling AWS infrastructure, as code.** ALB and ECS Fargate across two zones in CDK, then right-sized for launch. (The database was single-zone, so never say "multi-AZ" on its own.) |
| Then it goes all the way back up. | **Real-time delivery.** WebSockets, Postgres LISTEN/NOTIFY and FCM push that never carries message content. |
| Now try to break it. | **Failure modes and recovery.** Six ways to break it, live. |

## 6. Flow

Three readers, one page: a recruiter with 10 seconds, a hiring manager with 2 minutes, an engineer with 10.

1. **First screen, 10 seconds.** Name, job title, one line, tower, and a proof strip: live on Android, real users, AWS, LLM evals. Resume, GitHub and email in reach.
2. **Role lens.** Four buttons: AI, Backend, Frontend and mobile, Cloud and DevOps. Picking one lights the floors that matter, reorders the tour and changes the stack line. It also works as a link, `?role=ai`, so each application gets a site aimed at that job.
3. **The whole tower, clickable.** Every floor labelled with its keyword. Click one and the camera flies in and opens a spec sheet: problem, decision, trade-off, result, stack, code. Click out and you're back.
4. **Four deep dives by scroll.** The best stories, full treatment:
   - **LLM agent and evals.** The agent that lied about reminders, and the harness that caught it.
   - **The incident.** 70 uploads, 896 MiB, the fix, 97 MiB.
   - **Autoscaling, then right-sizing.** The tower grows its autoscaled tasks, load rises, then it folds down for launch.
   - **Real-time and data consistency.** Idempotency, ordering, LISTEN/NOTIFY.
5. **Failure modes.** Kept. Renamed, and moved right after the deep dives.
6. **MENO as a second, smaller tower.** MCP server, pgvector retrieval, knowledge graph, decay ranking. A bridge links the two.
7. **Also built.** One row of small cards: shader, sound system, ray-traced film, admin console.
8. **End.** How I work with AI: what I decide, what I verify, what I reject. Then contact.

Target length: 20 to 25 screens instead of 55.

## 7. New floors

From 7 to 11. New ones are bold.

| Floor | Keyword | Mechanism |
| --- | --- | --- |
| 1 | Mobile client | The phone that comes apart (kept) |
| 2 | Edge and authentication | Three pins (kept), plus a rate-limit valve |
| **3** | **API and idempotency** | A turntable that stamps every request with a number and sends repeats back their first answer |
| 4 | Encryption | The press (kept) |
| 5 | LLM agent | V and the valves (kept), with arms that really pick up tools |
| **6** | **LLM evals** | An inspection line: test cards run past V, a gauge scores each, false claims drop into a red tray |
| **7** | **Queues and workers** | A sorting line with three queues, retries, and a dead-letter tray. The photo room joins this floor |
| 8 | PostgreSQL | The wheel (kept), with a gate per row for row-level security |
| **9** | **Real-time** | The bell, live connections fanning out, and one slow client being cut off |
| 10 | Cloud and IaC | The drawer, with server modules that multiply under load and fold away |
| 11 | CI/CD, monitoring and security | The base: gauges, alarm lamps, a release gate that refuses a bad build |

## 8. Smoother ball

Cause, found in the code: scroll position maps to the ball through straight segments (`RIDE` in `src/world/tower.ts`). Its speed jumps at every joint, and it freezes on long holds while the page still moves.

Fix: scroll sets a destination and the ball travels there on its own clock, with real acceleration, a speed limit and no freezing. Add slight motion blur, a settling bounce on each landing, and a smooth curve for the camera so it leads the ball a little. Test on a 60 Hz and a 144 Hz screen.

## 9. Demoted or cut

- Lines of code: cut as a headline. The code tower's zoom is worth keeping only if it becomes a map of the architecture.
- The folding page: from a full section to a small card.
- Repaint: remove from the page, or keep as a hidden extra.
- Sounds and film: small cards.

## 10. Needed from Aakash

1. Resume PDF.
2. Real user count he's happy to state, and the current AWS bill (for a true before and after).
3. Yes or no to running the 100,000-account load test and a full eval run. The eval run uses the Gemini key and its quota.
4. Whether MENO can grow from a small section to a second tower.
5. Whether a public architecture repo for Asweare is possible, since the code itself is private.
