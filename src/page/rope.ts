export interface Spot { x: number; y: number }
const N = 13, STEP = 1 / 120, GRAVITY = 2100;

/**
 * A wire between a line of code and the memory that quotes it. One end is always held by the memory. The other is held by
 * the line, until the line goes: then it drops and swings. Points joined by short stiff links, moved in fixed steps so
 * it behaves the same on every screen.
 */
export class Rope {
  private p: Array<Spot & { ox: number; oy: number }> = []; private owed = 0; private quiet = 0; private now = 100;
  line: Spot | null = null; memory: Spot = { x: 0, y: 0 };
  /** How long it should be. It gets there over a few frames, so a wire that's let go falls and swings instead of snapping back. */
  length = 100;
  /** Puts the wire where it belongs, at rest, with nothing swinging. */
  settle(): void {
    this.now = this.length; const from = this.line ?? { x: this.memory.x, y: this.memory.y + this.length };
    this.p = Array.from({ length: N }, (_, i) => { const k = i / (N - 1), x = from.x + (this.memory.x - from.x) * k, y = from.y + (this.memory.y - from.y) * k; return { x, y, ox: x, oy: y }; });
    for (let i = 0; i < 500; i++) this.step(0.9); this.quiet = 0;
  }
  private step(keep: number): void {
    const p = this.p; this.now += (this.length - this.now) * 0.03; const link = this.now / (N - 1);
    for (const q of p) { const x = q.x, y = q.y; q.x += (x - q.ox) * keep; q.y += (y - q.oy) * keep + GRAVITY * STEP * STEP; q.ox = x; q.oy = y; }
    for (let k = 0; k < 14; k++) {
      const a = p[0], z = p[N - 1]; z.x = this.memory.x; z.y = this.memory.y;
      // the line takes hold again quickly, but not in a single frame, so the wire is pulled tight and not teleported
      if (this.line) { const d = Math.hypot(this.line.x - a.x, this.line.y - a.y); if (d < 2 || k === 0) { const g = d < 2 ? 1 : 0.22; a.x += (this.line.x - a.x) * g; a.y += (this.line.y - a.y) * g; } }
      for (let i = 1; i < N; i++) { const u = p[i - 1], v = p[i], dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy) || 1, off = (d - link) / d / 2, hu = i === 1 && this.line ? 0 : 1, hv = i === N - 1 ? 0 : 1; if (d < link) continue; const s = 2 / Math.max(1, hu + hv); u.x += dx * off * hu * s; u.y += dy * off * hu * s; v.x -= dx * off * hv * s; v.y -= dy * off * hv * s; }
    }
  }
  /** Moves it on by dt seconds. False once it has come to rest. */
  tick(dt: number): boolean {
    this.owed = Math.min(this.owed + dt, 0.05); let most = 0;
    while (this.owed >= STEP) { this.owed -= STEP; this.step(this.line ? 0.972 : 0.982); }
    for (const q of this.p) most = Math.max(most, Math.abs(q.x - q.ox) + Math.abs(q.y - q.oy)); this.quiet = most < 0.045 ? this.quiet + 1 : 0; return this.quiet < 12;
  }
  /** A pointer brushing past. True if it touched the wire. */
  brush(at: Spot, dx: number, dy: number): boolean { let hit = false; for (const q of this.p.slice(1, -1)) if (Math.hypot(q.x - at.x, q.y - at.y) < 20) { q.ox -= Math.max(-5, Math.min(5, dx * 0.2)); q.oy -= Math.max(-5, Math.min(5, dy * 0.2)); hit = true; } if (hit) this.quiet = 0; return hit; }
  wake(): void { this.quiet = 0; }
  get end(): Spot { return this.p[0] ?? this.memory; }
  get path(): string { const p = this.p; if (!p.length) return ''; let d = `M${p[0].x.toFixed(1)} ${p[0].y.toFixed(1)}`; for (let i = 1; i < N - 1; i++) d += `Q${p[i].x.toFixed(1)} ${p[i].y.toFixed(1)} ${((p[i].x + p[i + 1].x) / 2).toFixed(1)} ${((p[i].y + p[i + 1].y) / 2).toFixed(1)}`; return `${d}L${p[N - 1].x.toFixed(1)} ${p[N - 1].y.toFixed(1)}`; }
}
