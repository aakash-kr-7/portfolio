import * as THREE from 'three';

/** Turns one step of a journey into a smooth rail and says where a chase camera should be at progress p. */
export class Rail {
  private curve: THREE.CatmullRomCurve3;
  /** Where along the rail (0 to 1) each part of the path sits, in travel order. */
  readonly stops: number[] = [0];
  private tangent = new THREE.Vector3(); private side = new THREE.Vector3();
  private static UP = new THREE.Vector3(0, 1, 0);

  /** `legs` are the wires' own curves in travel order, each with a flag for running it backwards. */
  constructor(legs: Array<{ curve: THREE.Curve<THREE.Vector3>; reverse: boolean }>) {
    const pts: THREE.Vector3[] = [];
    legs.forEach(({ curve, reverse }, i) => {
      // Skip the first sample of later legs, so the join is not a doubled point. Fewer samples = rounder corners.
      for (let k = i ? 1 : 0; k <= 8; k++) pts.push(curve.getPoint(reverse ? 1 - k / 8 : k / 8));
    });
    this.curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    this.curve.arcLengthDivisions = 200;
    const lengths = this.curve.getLengths(), total = lengths[lengths.length - 1];
    for (let leg = 1; leg <= legs.length; leg++) this.stops.push(lengths[Math.round((leg / legs.length) * 200)] / total);
  }

  point(p: number, out: THREE.Vector3): THREE.Vector3 { return this.curve.getPointAt(THREE.MathUtils.clamp(p, 0, 1), out); }

  /** Behind, above and to one side of the packet, looking past it to where it is going. */
  chase(p: number, pos: THREE.Vector3, look: THREE.Vector3, back = 4.2, up = 1.15, side = 1.1): void {
    const t = THREE.MathUtils.clamp(p, 0, 1);
    this.curve.getPointAt(t, pos);
    this.curve.getTangentAt(t, this.tangent);
    // Keep the horizon level: flatten the direction before stepping back, or the camera rolls on steep wires.
    this.tangent.y *= 0.35; this.tangent.normalize();
    this.side.crossVectors(this.tangent, Rail.UP).normalize();
    look.copy(pos).addScaledVector(this.tangent, 3.2);
    pos.addScaledVector(this.tangent, -back).addScaledVector(Rail.UP, up).addScaledVector(this.side, side);
  }
}
