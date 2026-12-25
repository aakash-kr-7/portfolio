import { classes } from './words';

/**
 * The code that runs at each stop of the ride, from the Asweare repo. Shortened where a line ran long (… marks a cut)
 * and laid out for a narrow slip of paper, otherwise as it is. `run` is the order the lines light up in, and `say`
 * is what a debugger would show beside that line for the visitor's own message.
 */
export interface Facts { message: string; operation: string; row: string; nonce: string; body: string; tag: string }
interface Slip { file: string; code: string; run: number[]; say: Record<number, (f: Facts) => string> }
const cut = (s: string, n = 22): string => (s.length > n ? `${s.slice(0, n - 1)}…` : s), q = (s: string, n?: number): string => `'${cut(s, n)}'`;

export const SLIPS: Record<string, Slip> = {
  phone: { file: 'message_actions.dart', code: `final command = {
  'operation_id': newProfileOperationId(),
  'content': messageText(text),
};
await recovery.write(RecoverySlot.messageDrafts, drafts);
all[id] = {
  'submitted_at': DateTime.now().toUtc().toIso8601String(),
  'command': command,
};
await recovery.write(RecoverySlot.messageOperations, all);
return _submit(id, all);`, run: [1, 2, 4, 6, 9, 10], say: { 1: (f) => q(f.operation, 14), 2: (f) => q(f.message, 26), 4: () => 'saved', 9: () => 'saved' } },
  door: { file: 'auth.ts', code: `return async (token: string) => {
  const claims = await verifier.verify(token);
  if (typeof claims.origin_jti !== 'string')
    throw new Error('UNAUTHENTICATED');
  const session = await ledger.check(
    claims.iss, claims.sub, claims.origin_jti);
  return { ...requireSession(session),
    accessExpiresAt: new Date(claims.exp * 1000) };
};`, run: [0, 1, 2, 4, 6], say: { 1: () => 'signature ok', 4: () => 'revoked: false', 6: () => 'session active' } },
  seal: { file: 'private-content.ts', code: `const nonce = randomBytes(12);
const cipher = createCipheriv('aes-256-gcm',
  aesKey(this.#keys, bound.accountId, version), nonce, …);
cipher.setAAD(aad(bound, version));
const ciphertext = Buffer.concat(
  [cipher.update(body), cipher.final()]);
return { v: 1, key_version: version, …
  tag: cipher.getAuthTag().toString('base64') };`, run: [0, 1, 3, 4, 7], say: { 0: (f) => f.nonce, 3: (f) => `row ${cut(f.row, 10)}`, 4: (f) => cut(f.body, 24), 7: (f) => cut(f.tag, 14) } },
  db: { file: 'messaging-service.ts', code: `const ticket = await admitAssistantMutation(db, …, operation, …);
let selected = ticket.replay?.resourceId;
if (!ticket.replay) {
  selected = randomUUID();
  const encrypted = this.cipher.encryptToText({ accountId: selected,
    recordId: selected, resource: 'dm_message' }, content);
  await db.query('SELECT control.send_dm($1,$2,$3)',
    [thread, selected, encrypted]);
  await recordAssistantMutation(db, ticket, 'dm_message', selected);
}`, run: [0, 1, 3, 4, 6, 8], say: { 1: () => 'undefined', 3: (f) => q(f.row, 14), 6: () => '1 row', 8: () => 'receipt saved' } },
  photo: { file: 'image_validation.py', code: `candidate.verify()
…
for name, edge in [('thumbnail', 320), ('feed', 1080), ('expanded', 2048)]:
    scaled = image.copy()
    scaled.thumbnail((edge, edge), Image.Resampling.LANCZOS)
    # A fresh image prevents copied metadata
    # from being emitted by the encoder.
    clean = Image.new(scaled.mode, scaled.size); clean.paste(scaled)
    target = destination / (name + '.webp')
    clean.save(target, format='WEBP', quality=90, method=4)`, run: [0, 2, 4, 7, 9], say: {} },
  v: { file: 'v-about.ts', code: `{ topic: 'model',
  asked: /^(?:are you (?:chat ?gpt|gpt|gemini|claude|siri|alexa…))$/,
  says: ['I think with Google’s Gemini. The attitude is mine.'] },
{ topic: 'human',
  asked: /^(?:are you|r u|is v) (?:a |an )?(?:real|human|person|…)$/,
  says: ['I’m an AI, not a person. A small one, with good manners.'] },
{ topic: 'age',
  asked: /^(?:how old are you|what(?:'s| is) your age|…)$/,
  says: ['Old enough to run your calendar. Too young for coffee.'] },`, run: [0, 1, 2, 5, 8], say: {} },
  server: { file: 'host.ts', code: `const third = new ec2.PublicSubnet(this, 'ThirdZone', { …
const zones = [...vpc.publicSubnets, third];
this.group = new autoscaling.AutoScalingGroup(this, 'Group', { …
  // Any zone that has a machine; the Elastic IP works in all of them.
  vpcSubnets: { subnets: zones }, minCapacity: 1, maxCapacity: 1,
  // Old instance out, then the new one in. Two at once would
  // fight over the address and the routes …
  updatePolicy: autoscaling.UpdatePolicy.rollingUpdate(
    { minInstancesInService: 0, maxBatchSize: 1 }) });`, run: [0, 1, 2, 4, 7, 8], say: {} },
  up: { file: 'NoticeMessagingService.kt', code: `override fun onMessageReceived(remoteMessage: RemoteMessage) {
  val notice = Notice.of { data[names[it] ?: it] } ?: return
  // Another account's push has nothing to show here.
  if (store.installation != notice.installation) return
  val reply = NoticeClient(store)
    .send("/v1/push/notice", notice.body(), 8000)
  // The chat already on screen needs no notification.
  if (notice.message && NoticeBridge.viewing(…)) return
  NoticePresenter(this).show(notice, reply.body)
}`, run: [0, 1, 3, 4, 7, 8], say: { 4: () => '200', 8: (f) => q(f.message, 24) } },
  meno: { file: 'ranking.py', code: `half_life = HALF_LIVES.get(k_type, 14)
recency = math.exp(-0.693 * age_days / half_life)
…
score = (
    0.5 * r.similarity
    + 0.2 * recency
    + 0.15 * r.confidence
    + 0.1 * context_match
    + 0.05 * access
)`, run: [0, 1, 4, 5, 6, 7, 8], say: {} },
};

const KIND = ['', 'k', 's', 'c'];
function paint(line: string): DocumentFragment {
  const f = document.createDocumentFragment(), c = classes(line); for (let i = 0; i < line.length;) { let j = i; while (j < line.length && c[j] === c[i]) j++; const s = document.createElement('span'); s.className = KIND[c[i]]; s.textContent = line.slice(i, j); f.append(s); i = j; } return f;
}

/** One slip of paper with running code on it. */
export class CodeSlip {
  private rows: HTMLElement[] = []; private says: Record<number, HTMLElement> = {}; private now = -2;
  constructor(el: HTMLElement, private slip: Slip) {
    const h = document.createElement('p'); h.className = 'file'; h.textContent = slip.file; const pre = document.createElement('div'); pre.className = 'lines'; pre.setAttribute('role', 'img'); pre.setAttribute('aria-label', `Shortened excerpt from ${slip.file}`);
    slip.code.split('\n').forEach((l, i) => { const r = document.createElement('div'); r.className = 'l'; const c = document.createElement('code'); c.append(paint(l)); r.append(c); if (slip.say[i]) { const b = document.createElement('b'); r.append(b); this.says[i] = b; } this.rows.push(r); pre.append(r); });
    el.append(h, pre);
  }
  facts(f: Facts): void { for (const [i, b] of Object.entries(this.says)) b.textContent = this.slip.say[Number(i)](f); }
  /** k: 0 nothing has run yet, 1 all of it has. */
  at(k: number): void {
    const n = Math.min(this.slip.run.length - 1, Math.floor(k * this.slip.run.length)); if (n === this.now) return; this.now = n;
    this.rows.forEach((r, i) => { const o = this.slip.run.indexOf(i); r.classList.toggle('on', o === n && k > 0); r.classList.toggle('ran', o >= 0 && o < n || (o === n && k > 0)); });
  }
}
