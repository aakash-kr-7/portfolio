/**
 * Asweare as one system, in plain words. Every node and every journey step here was checked
 * against the Asweare code on December 22, 2026 (see docs/RESEARCH_AND_DESIGN_NOTES.md, inventory).
 * Positions are scene units: phone side on the left, cloud in the middle, outside services around it.
 */
export type Group = 'device' | 'cloud' | 'data' | 'outside';
export interface Node { id: string; label: string; group: Group; pos: [number, number, number]; card?: string }

export const NODES: Node[] = [
  { id: 'phone', label: 'Android app', group: 'device', pos: [-7, 0.4, 0], card: 'glass' },
  { id: 'glass', label: 'Liquid glass', group: 'device', pos: [-8.6, 2.7, -1.2], card: 'glass' },
  { id: 'planner', label: 'Offline Planner', group: 'device', pos: [-8.8, -1.9, 0.8], card: 'v' },
  { id: 'widget', label: 'Home-screen widget', group: 'device', pos: [-6.4, -3.5, -1], card: 'native' },
  { id: 'web', label: 'Website', group: 'device', pos: [-4.9, 3.8, -2], card: 'wishes' },
  { id: 'console', label: 'Admin console', group: 'device', pos: [-3.1, 4.6, 0.6], card: 'console' },
  { id: 'cognito', label: 'Sign-in', group: 'outside', pos: [-0.4, 3.8, -1.6], card: 'console' },
  { id: 'api', label: 'API', group: 'cloud', pos: [-2.2, 0.3, 0.4], card: 'aws' },
  { id: 'realtime', label: 'Live socket', group: 'cloud', pos: [-3.8, -2.4, 1.8], card: 'chat' },
  { id: 'v', label: 'V, the AI', group: 'cloud', pos: [0.2, -2.9, -0.8], card: 'v' },
  { id: 'queue', label: 'Job queues', group: 'cloud', pos: [1.6, 1.9, 1.2], card: 'aws' },
  { id: 'media', label: 'Photo worker', group: 'cloud', pos: [3.9, 3.3, -0.6], card: 'photos' },
  { id: 'moderation', label: 'Moderation', group: 'cloud', pos: [5.8, 1.7, 1.2], card: 'photos' },
  { id: 'push', label: 'Push worker', group: 'cloud', pos: [2.4, -1.3, 2.2], card: 'push' },
  { id: 'erasure', label: 'Erasure sweep', group: 'cloud', pos: [3.6, -3.7, 0.4], card: 'privacy' },
  { id: 'db', label: 'PostgreSQL', group: 'data', pos: [1.1, -0.3, -1.8], card: 'privacy' },
  { id: 'storage', label: 'Photo storage', group: 'data', pos: [5.1, -0.4, -2.1], card: 'photos' },
  { id: 'cdn', label: 'CloudFront', group: 'data', pos: [7.4, 0.5, -0.4], card: 'aws' },
  { id: 'gemini', label: 'Gemini', group: 'outside', pos: [2.2, -5.2, -2.2], card: 'v' },
  { id: 'openai', label: 'OpenAI checks', group: 'outside', pos: [7.9, 3.4, 1], card: 'photos' },
  { id: 'firebase', label: 'Firebase', group: 'outside', pos: [-0.8, -5.1, 2.2], card: 'push' },
  { id: 'posthog', label: 'PostHog', group: 'outside', pos: [6.8, -3.3, 0.8], card: 'analytics' },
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

export interface Step { path: string[]; title: string; text: string }
export interface Journey { id: string; name: string; video?: string; steps: Step[] }

/** Follow one thing through every part it touches. Each step is a path through the nodes above. */
export const JOURNEYS: Journey[] = [
  {
    id: 'photo', name: 'A photo you post', video: 'share',
    steps: [
      { path: ['phone', 'api'], title: 'The phone asks first', text: 'Before any bytes move, the API hands the phone a one-time upload pass for that one photo.' },
      { path: ['api', 'storage'], title: 'Quarantine', text: 'The original lands in a locked bucket. The API can write it there, but it can never read it back.' },
      { path: ['api', 'queue', 'media'], title: 'Redrawn from scratch', text: 'A Python worker picks the job off a queue, rebuilds the image in three sizes and strips everything hidden inside the file.' },
      { path: ['media', 'storage', 'cdn'], title: 'Served fast, signed', text: 'Only the clean copies go out, through CloudFront, on links that expire.' },
      { path: ['queue', 'moderation', 'openai'], title: 'Checked with its words', text: 'The photo and its caption go to OpenAI together. Anything borderline waits for a person in my console.' },
      { path: ['moderation', 'db', 'api', 'phone'], title: 'Posted', text: 'Only then does the post reach your people, and the phone says so.' },
    ],
  },
  {
    id: 'message', name: 'A chat message', video: 'notified',
    steps: [
      { path: ['phone', 'api', 'db'], title: 'Saved, sealed', text: 'The message is stored encrypted, with a key made for that one record.' },
      { path: ['db', 'realtime'], title: 'A tap on the shoulder', text: 'PostgreSQL tells every API server that something changed. The signal carries no words, only "look again".' },
      { path: ['realtime', 'phone'], title: 'Live, without leaking', text: 'An open socket nudges the other phone, which fetches the message itself. Typing dots work the same way.' },
      { path: ['db', 'push', 'firebase'], title: 'Away from the app', text: 'If they are not in the chat, a worker asks Firebase to wake their phone. The push has no message in it.' },
      { path: ['firebase', 'phone', 'api'], title: 'Google never sees it', text: 'Woken up, the phone asks my API for the words and draws the notification itself. They can reply from there.' },
    ],
  },
  {
    id: 'plan', name: 'Asking V for a plan', video: 'plan',
    steps: [
      { path: ['planner', 'phone', 'api'], title: 'Type it or say it', text: 'You talk to V in the Planner, by typing or by speaking to the phone.' },
      { path: ['api', 'v'], title: 'Allowed to answer?', text: 'Before any AI call, the API checks your daily allowance, a global spend limit and the provider’s quota.' },
      { path: ['v', 'gemini'], title: 'Two models deep', text: 'V asks Gemini, falls back to a second model, and streams the answer back word by word.' },
      { path: ['v', 'db'], title: 'Reads, never acts alone', text: 'V can read your day and your week. It can draft a plan. It cannot post, message or save anything without your yes.' },
      { path: ['api', 'phone', 'planner', 'widget'], title: 'Yours, even offline', text: 'The plan lands in a Planner that works without signal and syncs later, and on your home screen.' },
      { path: ['db', 'push', 'firebase', 'phone'], title: 'On time', text: 'At the time you picked, the reminder arrives with Done and Snooze right in the notification.' },
    ],
  },
  {
    id: 'delete', name: 'Deleting your account',
    steps: [
      { path: ['phone', 'api', 'db'], title: 'You ask to leave', text: 'The account is marked for deletion, and the clock starts on erasing it.' },
      { path: ['db', 'erasure'], title: 'A sweep on a schedule', text: 'A scheduled job erases what is due. Before launch I found that nothing was running it, and fixed that.' },
      { path: ['erasure', 'storage'], title: 'Every copy', text: 'Photos go with every stored version and every half-finished upload, and it checks they are really gone.' },
      { path: ['erasure', 'posthog'], title: 'Even the analytics', text: 'The same sweep deletes their usage events from PostHog, not just from my own database.' },
    ],
  },
];
