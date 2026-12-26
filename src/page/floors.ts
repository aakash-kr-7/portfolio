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
  { id: 'phone', no: 11, name: 'The app', title: 'I designed and built every screen in the app.', roles: ['mobile'],
    shows: [['Screens', 'about 40, light and dark', 'front-look'], ['Liquid glass', 'inspired by Apple, with my own springs', 'front-glass'], ['Dynamic Island', 'handles every state change', 'front-island'], ['Settings', '23 things, and off means off', 'front-settings'], ['Offline sync', 'actions queue up and sync later', 'front-offline']],
    stack: 'Flutter, Dart, Riverpod, Drift, SQLite, Kotlin, GLSL', code: ['glass', 'See the spring code'] },
  { id: 'v', no: 10, name: 'V, the planner', title: 'Text it and it updates your day.', roles: ['ai'],
    shows: [['Talk to it', 'bad spelling is fine', 'v-talk'], ['Proactive messages', 'V texts first, with a cooldown', 'v-first'], ['Plans your day', 'my own code picks the times', 'v-plan'], ['Works without AI', 'because models go down', 'security'], ['Checks itself', 'against what really got saved', 'v-talk']],
    stack: 'Gemini, tool calling, JSON Schema, TypeScript', code: ['v', 'See how V talks about itself'] },
  { id: 'evals', no: 9, name: 'V’s tests', title: 'I test V with 368 messages.', roles: ['ai'],
    shows: [['What gets checked', 'the planner, not what V says', 'v-talk'], ['The AI switched off', 'the planner has to survive that too', 'security'], ['All the other tests', '3,000+ of them, on every part of the app', 'github']],
    story: { title: 'V sounds right even when it’s wrong.', problem: 'If I only read what V says, I’d pass it every time.', fix: 'So every test gets a fresh account. I send the message through the real API, and then I open the planner to see what actually changed.', cost: 'It’s slow, because these are live models.', result: 'V loses a lot more points for making something up than for sounding awkward.' },
    stack: 'Node.js, live model evals, API tests' },
  { id: 'live', no: 8, name: 'People, live', title: 'A feed, a chat and one way into your plan.', roles: ['backend', 'mobile', 'cloud'],
    shows: [['The feed', 'my own ranking, no likes', 'people-feed'], ['Add to my plan', 'your friend’s plan in your day', 'people-add'], ['Chat', 'real time, over WebSockets', 'people-chat']],
    story: { title: 'One phone on a slow connection could slow my whole server down.', problem: 'When something changes, every open phone gets told. But if one of them can’t keep up, its updates pile up in my server’s memory, so one person in a lift could slow it down for everybody.', fix: 'I gave every phone a limit. More than 64 KiB waiting, or 32 jobs queued, and I drop that one phone. It reconnects and catches up by itself.', cost: 'I only send “something changed”, so the phone makes one more trip to get the message. That’s fine by me, because that’s when I check you’re still allowed to read it.', result: 'I ran 150 people against it for an hour on my own machine. 147,909 requests, and 99.96% of them worked.' },
    stack: 'WebSockets, LISTEN/NOTIFY, Firebase Cloud Messaging, Kotlin', code: ['up', 'See what the phone does with a push'] },
  { id: 'door', no: 7, name: 'Sign-in', title: 'Sign out actually signs you out.', roles: ['backend', 'cloud'],
    shows: [['Who are you?', 'everything private checks', 'api'], ['What you’re allowed to see', 'signing in isn’t enough', 'data'], ['Try to break it', 'pick an attack', 'security']],
    story: { title: 'A sign-in can outlive a sign-out.', problem: 'You get in with an email code or Google, and your phone gets a pass that’s valid until it runs out. If somebody has a copy of it, they could still be in after you sign out.', fix: 'On every private request I check the pass, and then I ask my own server if that session is still alive.', cost: 'That’s one more lookup on the way in. I’m fine paying for it.', result: 'Once you sign out, the next check refuses the old pass, even though it hasn’t run out yet.' },
    stack: 'TypeScript, Fastify, Amazon Cognito, Google sign-in, Caddy', code: ['door', 'See the check'] },
  { id: 'api', no: 6, name: 'API', title: 'I built 312 API endpoints in TypeScript.', roles: ['backend', 'ai'],
    shows: [['Safe retries', 'send it ten times, it’s saved once', 'api'], ['Tools for V', 'the AI goes through the same checks', 'v-talk'], ['Attack it', 'uploads, bad photos, a restart', 'security']],
    stack: 'TypeScript, Node.js, Fastify, REST, JSON Schema', code: ['db', 'See the receipt code'] },
  { id: 'seal', no: 5, name: 'Encryption', title: 'Every message is locked with its own key.', roles: ['backend'],
    shows: [['Copy the database', 'then try to read what you stole', 'security'], ['Access rules', '823 of them, inside PostgreSQL', 'data'], ['Notifications', 'nothing readable goes through Google', 'people-chat']],
    story: { title: 'What if somebody walks off with a backup?', problem: 'All my access checks live in the running app. A stolen copy of the database doesn’t go through any of them.', fix: 'I encrypt the text before it’s saved. Each message gets its own key, tied to the exact row it belongs to, and the root key is kept somewhere else in AWS.', cost: 'My server can still open them, so this isn’t end-to-end encryption. If someone takes over the running server, this doesn’t save you.', result: 'A stolen backup is gibberish. Even moving one message to another row breaks it, and you can try that yourself in the security section.' },
    stack: 'AES-256-GCM, HKDF, AWS Secrets Manager, Node.js crypto', code: ['seal', 'See how a message gets locked'] },
  { id: 'queue', no: 4, name: 'Photos', title: 'Photos get opened by a separate worker.', roles: ['backend', 'cloud'],
    shows: [['Flood it with uploads', 'strangers get turned away first', 'security'], ['Every size it needs', 'three copies, and no location', 'security']],
    stack: 'Amazon SQS, Python, Pillow, Docker, S3, CloudFront', code: ['photo', 'See how a photo gets cleaned'] },
  { id: 'db', no: 3, name: 'Database', title: '823 rules about who gets to see what.', roles: ['backend'],
    shows: [['Access rules', 'on all 136 app tables', 'data'], ['The feed’s ranking', 'it runs right inside the database', 'people-feed']],
    stack: 'PostgreSQL 17, PL/pgSQL, row-level security, 213 migrations' },
  { id: 'ship', no: 2, name: 'GitHub', title: 'I set up tools to catch my mistakes.', roles: ['mobile', 'backend', 'cloud'],
    shows: [['Tests and scans', 'try sneaking a key past them', 'github'], ['Real phones', 'new ones and a 6-year-old Redmi', 'github']],
    stack: 'GitHub Actions, Gitleaks, CodeRabbit, Sourcery, Dependabot, CloudWatch' },
  { id: 'cloud', no: 1, name: 'AWS', title: 'I run it all on AWS for about $40 a month.', roles: ['cloud'],
    shows: [['The bill', 'about $158 a month down to about $40', 'aws'], ['On time', 'the jobs that send your 5:30 reminder', 'v-first'], ['Restart the API', 'and see who notices', 'security']],
    stack: 'AWS CDK, EC2, ECS, RDS, SQS, CloudFront, EventBridge', code: ['server', 'See the server, as code'] },
];

/** What the role picker says, and where on the page that work starts. */
export const ROLES: Record<Role | 'all', { name: string; stack: string; go?: [text: string, to: string] }> = {
  all: { name: 'Everything', stack: 'All 11 floors, and MENO next door.' },
  ai: { name: 'AI', go: ['Start with V', 'v-talk'], stack: 'I gave V real tools and cut down how often it needs the AI, I test it with 368 messages, and I built MENO, an open source memory system for AI agents.' },
  backend: { name: 'Backend', go: ['Start with the API', 'api'], stack: 'I built 312 API endpoints in TypeScript, 823 access rules in PostgreSQL, and a separate worker in Python for the photos.' },
  mobile: { name: 'Mobile and UI', go: ['Start with the app', 'front-look'], stack: 'I designed and built about 40 screens in Flutter, plus the native Android parts in Kotlin. It runs on new phones and a 6-year-old Redmi.' },
  cloud: { name: 'Cloud', go: ['Start with AWS', 'aws'], stack: 'I put the whole thing on AWS from code, got it from about $158 to about $40 a month, and set up alerts for jobs that never start.' },
};

/** What the shadow on the wall is showing, for each floor: see world/shade.ts. */
export const SHADOWS: Record<Floor['id'], string> = { phone: 'Your day', v: 'Texting V', evals: 'V’s test run', live: 'The feed', door: 'The sign-in code', api: 'Sent four times, saved once', seal: 'Your messages, locked', queue: 'Your photos', db: 'Who gets to see what', ship: 'An update going out', cloud: 'The 5:30 reminder' };

/** What the ride says as the message goes by, and the colour of the room. [until, name, note, room], in seconds of the trip. */
export const RIDE: Array<[number, string, string, string]> = [
  [2.1, 'Your phone', 'It saves a copy first', '#a9cfe6'], [3.1, 'Going down', 'Past V, its tests and everyone who’s online', '#e9b9c4'], [6.8, 'Sign-in', 'Are you still signed in?', '#efc2a8'], [11.1, 'API', 'Checks if it already has this one', '#a5d3c3'], [15.0, 'Encryption', 'Your words, locked with their own key', '#9dc6e4'],
  [15.8, 'Photos', 'Plain text skips this one', '#eccd96'], [17.95, 'Database', 'Saved', '#efbda8'], [19.35, 'Back up', 'Lets every open app know', '#eccd96'], [21.6, 'Push', 'Wakes her phone, no message in it', '#a5d3c3'], [99, 'Delivered', 'Her phone fetches the message', '#a9cfe6'],
];
