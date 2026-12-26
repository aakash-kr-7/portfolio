import * as THREE from 'three';
import { glass, screen, solid } from './light';

const PW = 2.0, PH = 4.3, PR = 0.3, PD = 0.2;
function round(w: number, h: number, r: number): THREE.Shape { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y).lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false).lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false).lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false).lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false); return s; }
/** A flat plate with round corners and soft edges, its middle at the origin. */
export function slab(w: number, h: number, r: number, d: number, bevel: number): THREE.ExtrudeGeometry { const g = new THREE.ExtrudeGeometry(round(w - bevel * 2, h - bevel * 2, Math.max(0.01, r - bevel)), { depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: bevel > 0.1 ? 14 : 4, curveSegments: 14 }); g.translate(0, 0, -d / 2 + bevel); return g; }
function face(w: number, h: number, r: number): THREE.ShapeGeometry { const g = new THREE.ShapeGeometry(round(w, h, r), 14), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, 0.5 - p.getY(i) / h); return g; }

const F = (w: number, s: number): string => `${w} ${s}px "Hubot Sans Variable", system-ui, sans-serif`;
function wrap(g: CanvasRenderingContext2D, t: string, max: number): string[] { const out: string[] = []; let cur = ''; for (let w of t.split(/\s+/)) { while (g.measureText(w).width > max) { let k = w.length; while (g.measureText(w.slice(0, k)).width > max) k--; if (cur) out.push(cur); cur = ''; out.push(w.slice(0, k)); w = w.slice(k); } const n = cur ? `${cur} ${w}` : w; if (g.measureText(n).width > max) { out.push(cur); cur = w; } else cur = n; } if (cur) out.push(cur); return out; }

/** What's on a phone, drawn in 2D: the visitor's message leaves one and turns up on the other. */
export class Chat {
  readonly canvas = document.createElement('canvas'); readonly texture: THREE.CanvasTexture; private g: CanvasRenderingContext2D; private last = '';
  constructor(private side: 'you' | 'friend') { this.canvas.width = 640; this.canvas.height = 1376; this.g = this.canvas.getContext('2d')!; this.texture = new THREE.CanvasTexture(this.canvas); this.texture.flipY = false; this.texture.colorSpace = THREE.SRGBColorSpace; this.texture.anisotropy = 8; this.draw('', 0); }
  /** you: 0 typing, 1 about to go, 2 sent. friend: 0 asleep, 1 woken with no words, 2 the notification. */
  draw(text: string, state: number): void {
    const key = `${text}|${state}`; if (key === this.last) return; this.last = key; const g = this.g, W = 640, H = 1376; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    const box = (x: number, y: number, w: number, h: number, r: number, c: string): void => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
    if (this.side === 'friend') {
      const s = g.createLinearGradient(0, 0, W * 0.4, H); s.addColorStop(0, '#241a35'); s.addColorStop(0.55, '#5a2a45'); s.addColorStop(1, '#c9643c'); g.fillStyle = s; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.fillStyle = '#fff4ea'; g.font = F(600, 38); g.fillText('Friday 25 December', W / 2, 224); g.font = F(620, 168); g.fillText('9:41', W / 2, 384); g.textAlign = 'left';
      if (state) { const lines = state > 1 ? (g.font = F(500, 34), wrap(g, text, 440)).slice(0, 4) : ['']; box(32, 500, W - 64, 132 + lines.length * 46, 46, '#fbf6f0'); box(62, 532, 76, 76, 38, '#ff5416'); g.fillStyle = '#fff'; g.font = F(800, 42); g.textAlign = 'center'; g.fillText('w', 100, 583); g.textAlign = 'left'; g.fillStyle = '#17181d'; g.font = F(700, 35); g.fillText(state > 1 ? 'You' : 'asweare', 164, 562); g.font = F(500, 34); if (state > 1) lines.forEach((l, i) => g.fillText(l, 164, 612 + i * 46)); else { box(164, 590, 330, 20, 10, '#e4dcd4'); box(164, 624, 210, 20, 10, '#e4dcd4'); } if (state > 1) { g.fillStyle = '#b3400f'; g.font = F(700, 31); g.fillText('Reply', 164, 612 + lines.length * 46 + 4); } }
      this.texture.needsUpdate = true; return;
    }
    g.fillStyle = '#f6eef1'; g.fillRect(0, 0, W, H); g.fillStyle = '#17181d'; g.font = F(640, 32); g.fillText('9:41', 52, 70); box(W / 2 - 16, 40, 32, 32, 16, '#0c0c10');
    box(36, 122, 84, 84, 42, '#1c5244'); g.fillStyle = '#fff'; g.font = F(700, 40); g.textAlign = 'center'; g.fillText('R', 78, 178); g.textAlign = 'left'; g.fillStyle = '#17181d'; g.font = F(700, 42); g.fillText('Riya', 144, 180); g.fillStyle = 'rgba(23,24,29,.1)'; g.fillRect(0, 236, W, 2);
    let y = 300; for (const l of ['lab is finally over', 'I need a break']) { box(36, y, 6, 54, 3, '#d889ac'); g.fillStyle = '#17181d'; g.font = F(500, 41); g.fillText(l, 64, y + 41); y += 84; } y += 8;
    if (text && state < 2) { g.font = F(560, 41); const lines = wrap(g, text, 410), w = Math.max(...lines.map((l) => g.measureText(l).width)) + 64, h = lines.length * 52 + 42; box(W - 36 - w, y, w, h, 38, state ? '#ff5416' : '#17181d'); g.fillStyle = '#fff'; lines.forEach((l, i) => g.fillText(l, W - 4 - w, y + 60 + i * 52)); y += h; if (state) { g.textAlign = 'right'; g.fillStyle = '#7b7076'; g.font = F(500, 29); g.fillText('Saved on this phone', W - 42, y + 44); g.textAlign = 'left'; } }
    else if (state === 2) { g.textAlign = 'right'; g.fillStyle = '#7b7076'; g.font = F(500, 29); g.fillText('On its way', W - 42, y + 30); g.textAlign = 'left'; }
    box(34, H - 176, W - 186, 108, 54, '#fff'); g.strokeStyle = '#ff5416'; g.lineWidth = 3; g.beginPath(); g.roundRect(34, H - 176, W - 186, 108, 54); g.stroke(); g.fillStyle = '#9a9096'; g.font = F(500, 38); g.fillText('Message', 76, H - 108); box(W - 136, H - 176, 108, 108, 54, '#ff5416'); g.strokeStyle = '#17181d'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(W - 82, H - 96); g.lineTo(W - 82, H - 148); g.moveTo(W - 104, H - 126); g.lineTo(W - 82, H - 148); g.lineTo(W - 60, H - 126); g.stroke();
    this.texture.needsUpdate = true;
  }
}

/** The page of saved drafts: what the phone's own database holds while a message waits to go. */
function ledger(): { t: THREE.CanvasTexture; draw(m: string): void } {
  const c = document.createElement('canvas'); c.width = 640; c.height = 1376; const g = c.getContext('2d')!, t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; let last = '\n';
  return { t, draw(m) { if (m === last) return; last = m; g.fillStyle = '#ece5d6'; g.fillRect(0, 0, 640, 1376); g.fillStyle = '#1c5244'; g.fillRect(0, 0, 640, 190); g.fillStyle = '#fff'; g.font = F(700, 54); g.fillText('Saved here first', 48, 118); const rows = [['today', 'badminton 6:30', 0], ['today', 'lab record', 0], ['draft', m, 1], ['week', 'call mum', 0], ['week', 'fix the bike', 0], ['pulse', 'on Riya’s Post', 0], ['task', 'groceries', 0]] as const; rows.forEach(([k, v, hot], i) => { const y = 190 + i * 169; g.fillStyle = hot ? '#ff5416' : i % 2 ? '#e2d9c6' : '#ece5d6'; g.fillRect(0, y, 640, 169); g.fillStyle = hot ? '#2a0d02' : '#4d5a53'; g.font = F(560, 34); g.fillText(k, 48, y + 64); g.fillStyle = hot ? '#fff' : '#17181d'; g.font = F(660, 44); let s: string = v; while (g.measureText(s).width > 540) s = `${s.replace(/…$/, '').slice(0, -1)}…`; g.fillText(s, 48, y + 124); }); t.needsUpdate = true; } };
}

export class Phone {
  readonly root = new THREE.Group(); readonly glassy: THREE.Mesh[] = []; readonly display: THREE.ShaderMaterial; readonly saved = ledger();
  private layers: Record<string, THREE.Object3D> = {}; private bar!: THREE.Mesh;
  constructor(readonly chat: Chat, video: THREE.Texture, at: [number, number, number], private turn: number, private full: boolean) {
    const add = (n: string, o: THREE.Object3D): THREE.Object3D => { this.layers[n] = o; this.root.add(o); return o; };
    const body = new THREE.Group(); body.add(new THREE.Mesh(slab(PW, PH, PR, PD, 0.045), solid(6, { gloss: 0.06 }))); const rim = new THREE.Mesh(slab(PW + 0.03, PH + 0.03, PR + 0.015, 0.1, 0.03), solid(11)); body.add(rim); add('body', body);
    this.display = screen(chat.texture, video); const lit = new THREE.Mesh(face(PW - 0.1, PH - 0.1, PR - 0.05), this.display); lit.position.z = PD / 2 + 0.004; add('screen', lit);
    if (full) {
      const board = new THREE.Group(), part = (w: number, h: number, d: number, x: number, y: number, id: number, r = 0.05): void => { const m = new THREE.Mesh(slab(w, h, r, d, 0.018), solid(id)); m.position.set(x, y, 0.06 + d / 2); board.add(m); }; board.add(new THREE.Mesh(slab(PW - 0.16, PH - 0.16, PR - 0.08, 0.05, 0.015), solid(3)));
      part(1.0, 1.9, 0.12, -0.3, -0.75, 8, 0.1); part(0.62, 0.62, 0.1, -0.42, 0.75, 6); part(0.4, 0.4, 0.08, 0.2, 0.86, 1); part(0.5, 0.26, 0.07, 0.24, 0.42, 4); part(0.24, 1.5, 0.06, 0.6, -0.6, 2); part(0.7, 0.7, 0.16, -0.42, 1.55, 6, 0.2); part(0.34, 0.34, 0.2, -0.42, 1.55, 11, 0.16); part(0.5, 0.18, 0.06, 0.4, 1.65, 1); for (let i = 0; i < 6; i++) part(0.09, 0.09, 0.05, -0.05 + i * 0.14, 0.12, 12, 0.02); add('board', board);
      const store = new THREE.Mesh(face(PW - 0.16, PH - 0.16, PR - 0.08), screen(this.saved.t, this.saved.t)); const sm = store.material as THREE.ShaderMaterial; sm.uniforms.uOn.value = 0.94; const plate = new THREE.Group(); const b = new THREE.Mesh(slab(PW - 0.14, PH - 0.14, PR - 0.07, 0.06, 0.02), solid(0)); b.position.z = -0.034; plate.add(b, store); add('store', plate);
      const under = new THREE.Mesh(slab(PW - 0.08, PH - 0.08, PR - 0.04, 0.05, 0.015), solid(6)); under.position.z = -0.03; lit.add(under);
      const pill = new THREE.Mesh(slab(1.72, 0.52, 0.26, 0.3, 0.13), glass(0.16, '#ffffff', 0.035, 0.16)); pill.position.set(0, -1.62, 0.16); add('pill', pill); this.glassy.push(pill); this.bar = pill;
    }
    const cover = new THREE.Mesh(slab(PW - 0.04, PH - 0.04, PR - 0.02, 0.035, 0.014), glass(0, '#ffffff', 0, 0, true)); cover.position.z = PD / 2 + 0.03; add('cover', cover); this.glassy.push(cover);
    this.root.position.set(...at); this.root.rotation.y = turn; this.home = this.root.position.clone(); this.pose(0, 0, 0);
  }
  private home: THREE.Vector3;
  /** lift: how far it has been picked up off its stand. open: how far apart the layers are. look: how much the glass bar has come forward. slide: the bar's place along the screen. */
  pose(open: number, look: number, slide: number, lift = 0): void {
    const L = this.layers; if (!this.full) return; const o = open;
    L.body.position.z = -o * 1.15; L.board.position.z = -0.02 - o * 0.55; L.store.position.z = o * 0.12; L.screen.position.z = PD / 2 + 0.004 + o * 0.75; L.cover.position.z = PD / 2 + 0.03 + o * 1.75; const inside = o > 0.004; L.board.visible = L.store.visible = inside; L.cover.visible = look < 0.5 || o > 0.1;
    this.bar.visible = o > 0.02 || look > 0.01; this.bar.position.z = PD / 2 + 0.1 + o * 1.2 + look * 0.32; this.bar.position.y = -1.62 + look * (0.75 + slide * 1.5); this.bar.scale.setScalar(1 + look * 0.12);
    this.root.rotation.set(o * 0.1 - lift * 0.05, this.turn - o * 0.95 - lift * 0.42, lift * 0.035); this.root.position.set(this.home.x + o * 0.7 + lift * 1.5, this.home.y + o * 0.5 + lift * 0.75, this.home.z + o * 0.6 + lift * 4.6);
  }
  /** Which way the glass faces. */
  facing(): THREE.Vector3 { return new THREE.Vector3(0, 0, 1).applyQuaternion(this.root.quaternion); }
  /** A point on the glass, in the room. x and y are from the middle of the screen. */
  point(x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 { this.root.updateMatrixWorld(); return out.set(x, y, z).applyMatrix4(this.root.matrixWorld); }
}
