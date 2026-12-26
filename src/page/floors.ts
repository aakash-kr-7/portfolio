import type { Focus } from '../world/tower';

/**
 * What opens when a floor is clicked: everything on that floor, each with a way to the place on the page where it runs,
 * then the stories from stories/ that happened there, or one short engineering problem where there isn't a long one. Facts come from the Asweare repo and its build records
 * (December 25 and 26, 2026). Check again before changing one. `code` names a slip in slips.ts and says what it is.
 */
export type Role = 'ai' | 'backend' | 'mobile' | 'cloud';
/** What it is, one line about it, and the id it lives at on the page. */
type Show = [string, string, string];
interface Story { title: string; problem: string; fix: string; cost: string; result: string }
export interface Floor { id: Exclude<Focus, 'm0' | 'm1' | 'm2' | 'm3'>; no: number; name: string; title: string; roles: Role[]; shows: Show[]; /** left out where a long story from stories/ tells it better */ story?: Story; stack: string; code?: [slip: string, label: string] }

/** From the top of the tower down. */
export const FLOORS_DOWN: Floor[] = [
  { id: 'phone', no: 11, name: 'The app', title: 'I built every screen in the app.', roles: ['mobile'],
    shows: [['Liquid glass', 'on every bar, switch and button', 'front-glass'], ['Dynamic Island', 'the orange dot opens up and talks', 'front-island'], ['No waiting', 'it still works with no signal', 'front-offline'], ['Colours', 'one orange, light and dark', 'front-look']],
    stack: 'Flutter, Dart, Riverpod, Drift, SQLite, Kotlin, GLSL', code: ['glass', 'See the spring code'] },
  { id: 'v', no: 10, name: 'V, the planner', title: 'Text it and it updates your day.', roles: ['ai'],
    shows: [['Talk to it', 'it adds, moves and finishes real tasks', 'v-talk'], ['It texts first', 'and knows when to stay quiet', 'v-first'], ['Plans your day', 'my code does the maths, not the AI', 'v-plan'], ['Works without AI', 'because models go down', 'security'], ['Can’t fake it', 'it has to show proof', 'v-proof']],
    stack: 'Gemini, tool calling, JSON Schema, spending limits', code: ['v', 'See how V talks about itself'] },
  { id: 'evals', no: 9, name: 'V’s tests', title: '368 requests, all trying to catch V out.', roles: ['ai'],
    shows: [['Before and after', '4 of 18 saved, then 15 of 18', 'v-proof'], ['The AI switched off', 'the planner has to survive that too', 'security'], ['All the other tests', '3,137 of them, on every part of the app', 'github']],
    story: { title: 'V sounds right even when it’s wrong.', problem: 'If I only read what V says, I’d pass it every time.', fix: 'So I check the planner. Every test gets a fresh account, I send the message through the real API, and then I read back the tasks and reminders to see what actually changed.', cost: 'It’s slow, because these are live models. In the November run I only reran what had failed, so that score includes earlier passes.', result: 'Making up a change now costs V far more points than an awkward sentence. I started with 200 requests. Now it’s 368.' },
    stack: 'Node.js, live model evals, API tests' },
  { id: 'live', no: 8, name: 'People, live', title: 'Updates from your people, live.', roles: ['backend', 'mobile', 'cloud'],
    shows: [['The feed', 'ranked so nobody gets buried', 'people-feed'], ['Real time', 'every open phone hears the bell', 'people-chat'], ['Private alerts', 'the push never carries the message', 'people-private']],
    story: { title: 'One phone on bad signal could eat my server.', problem: 'When something changes, every open phone gets told. But if one of them can’t keep up, its updates pile up in my server’s memory. One person in a lift and everyone feels it.', fix: 'I gave every phone a limit. More than 64 KiB waiting, or 32 jobs queued, and I hang up on that one phone. It reconnects and catches up by itself.', cost: 'I only send “something changed”, so the phone makes one more trip to get the message. That’s fine by me, because that’s when I check you’re still allowed to read it.', result: 'I ran 150 people against it for an hour on my own machine. 147,909 requests, and 99.96% of them worked.' },
    stack: 'WebSockets, LISTEN/NOTIFY, Firebase Cloud Messaging, Kotlin', code: ['up', 'See what the phone does with a push'] },
  { id: 'door', no: 7, name: 'Sign-in', title: 'Sign out actually signs you out.', roles: ['backend', 'cloud'],
    shows: [['One way in', 'every endpoint checks who you are', 'api'], ['What you’re allowed to see', 'signing in isn’t enough', 'data'], ['Try to break it', 'I did, and it broke once', 'security']],
    story: { title: 'Tokens can outlive a sign-out.', problem: 'A sign-in token stays valid until it expires. Say you lose your phone and sign out. Whoever has it could still be in.', fix: 'On protected requests I check the signature and the expiry, and then I ask my own server if that session is still alive.', cost: 'That’s one more lookup on the way in. I’m fine paying for it.', result: 'Once the session ends, the next check refuses the old token, even though its signature is still good.' },
    stack: 'TypeScript, Fastify, Amazon Cognito, Google sign-in, Caddy', code: ['door', 'See the check'] },
  { id: 'api', no: 6, name: 'API', title: '300+ endpoints, and one way in.', roles: ['backend', 'ai'],
    shows: [['Safe retries', 'send it ten times, it’s saved once', 'api'], ['Tools for V', 'the AI goes through the same checks', 'v-talk'], ['Attack it', 'uploads, bad photos, a restart', 'security']],
    stack: 'TypeScript, Node.js, Fastify, REST, JSON Schema', code: ['db', 'See the receipt code'] },
  { id: 'seal', no: 5, name: 'Encryption', title: 'Every message is locked with its own key.', roles: ['backend'],
    shows: [['Copy the database', 'then try to read what you stole', 'security'], ['Access rules', '823 of them, inside PostgreSQL', 'data'], ['Private alerts', 'nothing readable goes through Google', 'people-private']],
    story: { title: 'What if somebody walks off with a backup?', problem: 'All my access checks live in the running app. A stolen copy of the database doesn’t go through any of them.', fix: 'I encrypt the text before it’s saved. Each message gets its own key, tied to the exact row it belongs to, and the root key is kept somewhere else in AWS.', cost: 'My server can still open them, so this isn’t end-to-end encryption. If someone takes over the running server, this doesn’t save you.', result: 'A stolen backup is gibberish. Even moving one message to another row breaks it, and you can try that yourself in the security section.' },
    stack: 'AES-256-GCM, HKDF, AWS Secrets Manager, Node.js crypto', code: ['seal', 'See how a message gets locked'] },
  { id: 'queue', no: 4, name: 'Photos', title: 'Photos get opened by a separate worker.', roles: ['backend', 'cloud'],
    shows: [['Flood it with uploads', 'the attack that worked', 'security'], ['Every size it needs', 'three copies, and no location tags', 'security']],
    stack: 'Amazon SQS, Python, Pillow, Docker, S3, CloudFront', code: ['photo', 'See how a photo gets cleaned'] },
  { id: 'db', no: 3, name: 'Database', title: '823 rules about who gets to see what.', roles: ['backend'],
    shows: [['Access rules', 'and all 136 app tables, on a wheel', 'data'], ['The feed’s ranking', 'it runs right inside the database', 'people-feed']],
    story: { title: 'Making it safe made it slow.', problem: 'If I forget one filter in my API, someone could read a message that isn’t theirs. I put the rules in the database itself, and then every read had to pay for those checks.', fix: 'I found 14 functions that were being planned from scratch each time and made them reuse their plan. Then I tested the same load on the next size of database, so I’d know what more money buys.', cost: 'The small database still missed my target of 1.5 seconds with 100 people on it at once. The next size up adds about $15 a month.', result: 'On the small one, 95% of requests went from 3.2 seconds to 2.6. On the bigger one it’s 0.22. If more people come, I know what to do and what it’ll cost me.' },
    stack: 'PostgreSQL 17, PL/pgSQL, row-level security, 213 migrations' },
  { id: 'ship', no: 2, name: 'GitHub', title: 'Every change has to get past five checks.', roles: ['mobile', 'backend', 'cloud'],
    shows: [['Five checks', 'try sneaking a key past them', 'github']],
    stack: 'GitHub Actions, Gitleaks, Semgrep, CodeRabbit, Sourcery, Dependabot, CloudWatch' },
  { id: 'cloud', no: 1, name: 'AWS', title: 'I built it big, then cut the bill.', roles: ['cloud'],
    shows: [['The bill', 'about $158 a month down to $40', 'aws'], ['On time', 'the jobs that make V text you at 5:30', 'v-first'], ['Restart the API', 'and see who notices', 'security']],
    stack: 'AWS CDK, EC2, ECS, RDS, SQS, CloudFront, EventBridge', code: ['server', 'See the server, as code'] },
];

export const ROLES: Record<Role | 'all', { title: string; stack: string }> = {
  all: { title: 'Full-stack engineer', stack: '' },
  ai: { title: 'Full-stack and AI engineer', stack: 'I connected V to the planner, wrote 368 test requests to keep it honest, and built MENO so my coding tools share the same decisions.' },
  backend: { title: 'Full-stack engineer focused on backend systems', stack: 'I built the TypeScript API, wrote the PostgreSQL access rules, and moved the image processing out to Python workers.' },
  mobile: { title: 'Full-stack engineer focused on mobile', stack: 'I designed and built every screen in Flutter, wrote the native Android parts in Kotlin, and the iPhone version is almost 75% done. Every change goes through GitHub.' },
  cloud: { title: 'Full-stack engineer focused on cloud infrastructure', stack: 'I wrote the infrastructure in TypeScript, tested that I can recover the database, and set up alerts for the failures that stay quiet.' },
};

/** What the ride says as the message goes by, and the colour of the room. [until, name, note, room], in seconds of the trip. */
export const RIDE: Array<[number, string, string, string]> = [
  [2.1, 'Your phone', 'It saves a copy first', '#a9cfe6'], [3.1, 'Going down', 'Past V, its tests and everyone who’s online', '#e9b9c4'], [6.8, 'Sign-in', 'Are you still signed in?', '#efc2a8'], [11.1, 'API', 'Same send ID means same message', '#a5d3c3'], [15.0, 'Encryption', 'Your words, locked with their own key', '#9dc6e4'],
  [15.8, 'Photos', 'Plain text skips this one', '#eccd96'], [17.95, 'Database', 'Saved, with a receipt', '#efbda8'], [19.35, 'Back up', 'The database rings the bell', '#eccd96'], [21.6, 'Push', 'Wakes her phone, no message in it', '#a5d3c3'], [99, 'Delivered', 'Her phone fetches the message', '#a9cfe6'],
];
