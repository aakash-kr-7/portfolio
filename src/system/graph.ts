/**
 * Asweare as one system, in plain words. Every node and every journey step here was checked
 * against the Asweare code on December 25, 2026 (see docs/RESEARCH_AND_DESIGN_NOTES.md, inventory).
 * Positions are scene units: phone side on the left, cloud in the middle, outside services around it.
 * They were spread by a search over the opening camera's projection, so that no part or name covers
 * another at 1280, 1440 and 1920 wide or on a phone. Moving one by hand can bring an overlap back.
 */
export type Group = 'device' | 'cloud' | 'data' | 'outside';
export interface Node { id: string; label: string; group: Group; pos: [number, number, number]; card?: string; blurb: string; mine: boolean }

export const NODES: Node[] = [
  { id: 'phone', label: 'Android app', group: 'device', pos: [-4.7, -0.5, -0.6], card: 'glass', blurb: 'Flutter app with my own design system', mine: true },
  { id: 'glass', label: 'Liquid glass', group: 'device', pos: [-6.4, 2.3, 0.4], card: 'glass', blurb: 'Real bending glass, with fallbacks for slower phones', mine: true },
  { id: 'planner', label: 'Offline Planner', group: 'device', pos: [-5.1, -2.1, 2.2], card: 'v', blurb: 'Its own database on the phone, syncs later', mine: true },
  { id: 'widget', label: 'Home-screen widget', group: 'device', pos: [-4.9, -3.6, -1.1], card: 'native', blurb: 'Kotlin widget for today\'s plan, built, not switched on yet', mine: true },
  { id: 'web', label: 'Website', group: 'device', pos: [-4.3, 4.8, -1.7], card: 'wishes', blurb: 'asweare.app, with the waitlist and wishes', mine: true },
  { id: 'console', label: 'Admin console', group: 'device', pos: [-4.5, 4.9, 1.9], card: 'console', blurb: 'My admin tools, behind an authenticator code', mine: true },
  { id: 'cognito', label: 'Sign-in', group: 'outside', pos: [-0.4, 4.7, -1.5], card: 'console', blurb: 'Cognito with Google sign-in, wired in', mine: false },
  { id: 'api', label: 'API', group: 'cloud', pos: [-3.2, 2.2, -0.3], card: 'aws', blurb: 'TypeScript API, one small server in Mumbai', mine: true },
  { id: 'realtime', label: 'Live socket', group: 'cloud', pos: [-3.9, -5.1, 3.5], card: 'chat', blurb: 'WebSockets fed by PostgreSQL signals', mine: true },
  { id: 'v', label: 'V, the AI', group: 'cloud', pos: [1.5, -4.4, 0.7], card: 'v', blurb: 'The AI helper, with spend limits and Undo', mine: true },
  { id: 'queue', label: 'Job queues', group: 'cloud', pos: [1.5, 2.3, 1], card: 'aws', blurb: 'Queues, so slow work never blocks you', mine: true },
  { id: 'media', label: 'Photo worker', group: 'cloud', pos: [3.6, 4.4, -0.2], card: 'photos', blurb: 'Python worker that redraws every photo', mine: true },
  { id: 'moderation', label: 'Moderation', group: 'cloud', pos: [5.6, 1.9, 1.3], card: 'photos', blurb: 'Words and photo checked together', mine: true },
  { id: 'push', label: 'Push worker', group: 'cloud', pos: [1.7, -0.6, 1.5], card: 'push', blurb: 'Sends pushes with no words inside', mine: true },
  { id: 'erasure', label: 'Erasure sweep', group: 'cloud', pos: [5, -5.4, 1.5], card: 'privacy', blurb: 'Deletes accounts everywhere, on a schedule', mine: true },
  { id: 'db', label: 'PostgreSQL', group: 'data', pos: [2.4, -1.5, -1.9], card: 'privacy', blurb: '213 migrations, one login per job, encrypted fields', mine: true },
  { id: 'storage', label: 'Photo storage', group: 'data', pos: [5.7, -1.7, -1.3], card: 'photos', blurb: 'S3 buckets: quarantine and clean copies', mine: true },
  { id: 'cdn', label: 'CloudFront', group: 'data', pos: [6.2, 0.7, -2.9], card: 'aws', blurb: 'Serves photos fast on links that expire', mine: false },
  { id: 'gemini', label: 'Gemini', group: 'outside', pos: [2.2, -4.5, -2.2], card: 'v', blurb: 'The model behind V, with a backup', mine: false },
  { id: 'openai', label: 'OpenAI checks', group: 'outside', pos: [7.4, 4.4, 1.4], card: 'photos', blurb: 'Moderation model, wired in', mine: false },
  { id: 'firebase', label: 'Firebase', group: 'outside', pos: [-1, -5.5, 2.3], card: 'push', blurb: 'Delivers the wake-up, never the words', mine: false },
  { id: 'posthog', label: 'PostHog', group: 'outside', pos: [7.4, -3.4, 1.4], card: 'analytics', blurb: 'Analytics, split by purpose, erasable', mine: false },
];

export const EDGES: Array<[string, string]> = [
  ['glass', 'phone'], ['planner', 'phone'], ['widget', 'planner'], ['phone', 'api'], ['phone', 'cognito'],
  ['web', 'api'], ['console', 'api'], ['console', 'cognito'], ['api', 'cognito'], ['api', 'db'],
  ['api', 'realtime'], ['realtime', 'phone'], ['db', 'realtime'], ['api', 'v'], ['v', 'gemini'], ['v', 'db'],
  ['api', 'queue'], ['queue', 'media'], ['media', 'storage'], ['queue', 'moderation'], ['moderation', 'openai'],
  ['moderation', 'db'], ['media', 'db'], ['storage', 'cdn'], ['cdn', 'phone'], ['db', 'push'], ['push', 'firebase'],
  ['firebase', 'phone'], ['db', 'erasure'], ['erasure', 'storage'], ['erasure', 'posthog'], ['db', 'posthog'],
  ['api', 'storage'],
];

/** What travels along the wire, drawn in cargo.ts. It must match what the step's text says really happens. */
export type CargoKind = 'pass' | 'photo' | 'copies' | 'bubble' | 'envelope' | 'ripple' | 'question' | 'plan' | 'key';
export interface Step {
  path: string[]; title: string; text: string; video?: string;
  cargo?: CargoKind;
  /** The part where the cargo turns into something else. */
  changes?: { at: string; to: CargoKind };
  /** The last part answers: what the cargo became travels back towards where the request came from. */
  returns?: boolean;
  /** What burns away at the last part of the path. */
  burns?: 'photos' | 'events';
}
export interface Journey { id: string; name: string; steps: Step[] }

/** Follow one thing through every part it touches. Each step is a path through the nodes above. */
export const JOURNEYS: Journey[] = [
  {
    id: 'photo', name: 'A photo you post',
    steps: [
      { path: ['phone', 'api'], title: 'The phone asks first', cargo: 'ripple', changes: { at: 'api', to: 'pass' }, returns: true, video: 'post', text: 'Before any bytes move, the API hands the phone a one-time upload pass for that one photo.' },
      { path: ['api', 'storage'], title: 'Quarantine', cargo: 'photo', text: 'The original lands in a locked bucket. The API can write it there, but it can never read it back.' },
      { path: ['api', 'queue', 'media'], title: 'Redrawn from scratch', cargo: 'photo', changes: { at: 'media', to: 'copies' }, text: 'A Python worker picks the job off a queue, rebuilds the image in three sizes and strips everything hidden inside the file.' },
      { path: ['media', 'storage', 'cdn'], title: 'Served fast, signed', cargo: 'copies', video: 'feed', text: 'Only the clean copies go out, through CloudFront, on links that expire.' },
      { path: ['queue', 'moderation', 'openai'], title: 'Checked with its words', cargo: 'copies', text: 'The photo and its caption go to OpenAI together. Anything borderline is held for a person to review.' },
      { path: ['moderation', 'db', 'api', 'phone'], title: 'Posted', cargo: 'copies', video: 'post', text: 'Only then does the post reach your people, and the phone says so.' },
    ],
  },
  {
    id: 'message', name: 'A chat message',
    steps: [
      { path: ['phone', 'api', 'db'], title: 'Saved, sealed', cargo: 'bubble', changes: { at: 'api', to: 'envelope' }, text: 'The message is stored encrypted, with a key made for that one record.' },
      { path: ['db', 'realtime'], title: 'A tap on the shoulder', cargo: 'ripple', text: 'PostgreSQL tells the API that something changed. The signal carries no words, only "look again".' },
      { path: ['realtime', 'phone'], title: 'Live, without leaking', cargo: 'ripple', video: 'letters', text: 'An open socket nudges the other phone, which fetches the message itself. Typing dots work the same way.' },
      { path: ['db', 'push', 'firebase'], title: 'Away from the app', cargo: 'ripple', text: 'If they are not in the chat, a worker asks Firebase to wake their phone. The push has no message in it.' },
      { path: ['firebase', 'phone', 'api'], title: 'Google never sees it', cargo: 'ripple', text: 'Woken up, the phone asks my API for the words and draws the notification itself. They can reply from there.' },
    ],
  },
  {
    id: 'plan', name: 'Asking V for a plan',
    steps: [
      { path: ['planner', 'phone', 'api'], title: 'Type it or say it', cargo: 'question', video: 'tell', text: 'You tell V your day the way it sits in your head, by typing or out loud.' },
      { path: ['api', 'v'], title: 'Allowed to answer?', cargo: 'question', text: 'Before any AI call, the API checks your daily allowance, a global spend limit and the provider’s quota.' },
      { path: ['v', 'gemini'], title: 'A backup, then a backup', cargo: 'question', text: 'V asks Gemini. If that fails a second connection takes over, and if both are out a plain scripted answer still comes back.' },
      { path: ['v', 'db'], title: 'Small things now, big things ask', cargo: 'plan', video: 'tell', text: 'Five clear changes or fewer save at once, with Undo. Bigger lists, and deleting what is yours, wait for a yes. V never posts or messages for you.' },
      { path: ['api', 'phone', 'planner'], title: 'Yours, even offline', cargo: 'plan', video: 'clear', text: 'The plan lands in a Planner that works without signal and catches up later.' },
      { path: ['db', 'push', 'firebase', 'phone'], title: 'On time', cargo: 'ripple', video: 'notified', text: 'At the time you picked, the reminder arrives with Done and Snooze right in the notification.' },
    ],
  },
  {
    id: 'delete', name: 'Deleting your account',
    steps: [
      { path: ['phone', 'api', 'db'], title: 'You ask to leave', cargo: 'key', text: 'The account is marked for deletion. You get 30 days to change your mind, then it is erased.' },
      { path: ['db', 'erasure'], title: 'A sweep on a schedule', cargo: 'key', text: 'A scheduled job erases what is due. Before launch I found that nothing was running it, and fixed that.' },
      { path: ['erasure', 'storage'], title: 'Every copy', cargo: 'ripple', burns: 'photos', text: 'Photos go with every stored version and every half-finished upload, and it checks they are really gone.' },
      { path: ['erasure', 'posthog'], title: 'Even the analytics', cargo: 'ripple', burns: 'events', text: 'The same sweep deletes their usage events from PostHog, not just from my own database.' },
    ],
  },
];
