#include <flutter/runtime_effect.glsl>

// The day's page folds like paper: the right half over the left, then the bottom third up and
// the top third down, into a small letter that is then lifted to where it rests (owner,
// 2026-12-07). Everything is in logical pixels of the snapshot. Above the page's region the
// snapshot is drawn as it was.

uniform vec2 uSize;
uniform float uProgress;
uniform float uFlip;   // 1 when captured images arrive upside down
uniform vec4 uRegion; // the page that folds: x, y, width, height
uniform vec4 uLetter; // where the finished letter comes to rest
uniform vec3 uFront;  // the paper under the page's ink
uniform vec3 uBack;   // the paper's other side
uniform float uDark;  // 1 in Dark: shadows are deeper, light is softer
uniform sampler2D uPage;

out vec4 fragColor;

// Captured images may be stored upside down (Impeller on OpenGL ES); uFlip says so.
vec4 pick(vec2 uv) {
  uv.y = mix(uv.y, 1.0 - uv.y, uFlip);
  return texture(uPage, uv);
}

const float PI = 3.14159265;
// How much nearer edges grow as a flap lifts toward the eye.
const float LIFT = 0.0011;

float ease(float t) {
  t = clamp(t, 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

// The flat page at q (region coordinates): its ink on its paper, premultiplied.
vec4 page(vec2 q) {
  if (q.x < 0.0 || q.y < 0.0 || q.x > uRegion.z || q.y > uRegion.w) return vec4(0.0);
  vec4 ink = pick((uRegion.xy + q) / uSize);
  vec3 paper = ink.rgb + uFront * (1.0 - ink.a);
  // Once it moves, the sheet has an edge.
  float edge = min(min(q.x, q.y), min(uRegion.z - q.x, uRegion.w - q.y));
  float rim = clamp(uProgress * 12.0, 0.0, 1.0) * exp(-edge / 1.2);
  paper = mix(paper, vec3(0.5 + 0.5 * uDark), 0.22 * rim);
  return vec4(paper, 1.0);
}

// The underside: plain paper with the faintest show-through of what is printed on the front.
vec4 underside(vec2 q, float light) {
  vec4 front = page(q);
  vec3 paper = mix(uBack, front.rgb, 0.05);
  return vec4(paper * light, 1.0);
}

// The page after its right half has turned over by angle a (0 flat, PI folded).
vec4 halfFold(vec2 q, float a) {
  float w = uRegion.z, h = uRegion.w, cx = w * 0.5, cy = h * 0.5;
  float c = cos(a), s = sin(a);
  float d = q.x - cx;
  float den = c + LIFT * d * s;
  vec4 flap = vec4(0.0);
  if (abs(den) > 1e-4) {
    float u = d / den;
    float grow = 1.0 - LIFT * u * s;
    vec2 src = vec2(cx + u, cy + (q.y - cy) * grow);
    if (u >= 0.0 && u <= cx && src.y >= 0.0 && src.y <= h && grow > 0.0) {
      // Light falls from above the page: the flap dims as it stands up, the far edge more.
      float edge = u / cx;
      if (c >= 0.0) {
        flap = page(src);
        flap.rgb *= 1.0 - (0.10 + 0.12 * uDark) * s * (0.4 + 0.6 * edge);
      } else {
        vec2 mirrored = vec2(cx + u, src.y);
        flap = underside(mirrored, 0.94 + 0.06 * (-c) - 0.06 * s * edge);
      }
      // The fold's own crease, a soft line where the paper bends.
      flap.rgb *= 1.0 - 0.16 * s * exp(-u / 6.0);
    }
  }
  if (flap.a > 0.0) return flap;
  vec4 base = q.x <= cx ? page(q) : vec4(0.0);
  if (base.a > 0.0) {
    // The lifted flap shades the paper beside the crease.
    base.rgb *= 1.0 - (0.18 + 0.14 * uDark) * s * exp(-abs(d) / 42.0);
    // Once it lies flat, a crease line remains at the fold's edge.
    base.rgb *= 1.0 - 0.10 * ease(a / PI) * exp(-abs(d) / 1.5);
  }
  return base;
}

// The folded half, after its bottom third turned up by b and its top third down by t.
vec4 thirds(vec2 q, float b, float t) {
  float w = uRegion.z * 0.5, h = uRegion.w;
  float y1 = h / 3.0, y2 = h * 2.0 / 3.0, cx = w * 0.5;
  // The top third, last to fold, lies over everything.
  {
    float c = cos(t), s = sin(t), dy = q.y - y1;
    float den = LIFT * dy * s - c;
    if (abs(den) > 1e-4) {
      float v = dy / den;
      float grow = 1.0 - LIFT * v * s;
      vec2 src = vec2(cx + (q.x - cx) * grow, y1 - v);
      if (v >= 0.0 && v <= y1 && src.x >= 0.0 && src.x <= w && grow > 0.0) {
        vec4 face = c >= 0.0 ? halfFold(src, PI) : underside(vec2(src.x, src.y), 0.96);
        face.rgb *= 1.0 - (0.08 + 0.10 * uDark) * s;
        face.rgb *= 1.0 - 0.14 * s * exp(-v / 5.0);
        return face;
      }
    }
  }
  // Then the bottom third.
  {
    float c = cos(b), s = sin(b), dy = q.y - y2;
    float den = c + LIFT * dy * s;
    if (abs(den) > 1e-4) {
      float v = dy / den;
      float grow = 1.0 - LIFT * v * s;
      vec2 src = vec2(cx + (q.x - cx) * grow, y2 + v);
      if (v >= 0.0 && v <= h - y2 && src.x >= 0.0 && src.x <= w && grow > 0.0) {
        vec4 face = c >= 0.0 ? halfFold(src, PI) : underside(vec2(src.x, src.y), 0.95);
        face.rgb *= 1.0 - (0.08 + 0.10 * uDark) * s;
        face.rgb *= 1.0 - 0.14 * s * exp(-v / 5.0);
        // The top flap's shadow as it comes down over it.
        face.rgb *= 1.0 - 0.12 * sin(t) * exp(-abs(q.y - y1) / 36.0);
        return face;
      }
    }
  }
  if (q.y < y1 || q.y > y2) return vec4(0.0);
  vec4 middle = halfFold(q, PI);
  if (middle.a > 0.0) {
    float lifted = sin(b) * exp(-abs(q.y - y2) / 36.0) + sin(t) * exp(-abs(q.y - y1) / 36.0);
    middle.rgb *= 1.0 - (0.16 + 0.12 * uDark) * lifted;
    // Creases stay where the thirds were folded.
    float creased = ease(b / PI) * exp(-abs(q.y - y2) / 1.5) + ease(t / PI) * exp(-abs(q.y - y1) / 1.5);
    middle.rgb *= 1.0 - 0.09 * creased;
  }
  return middle;
}

void main() {
  vec2 at = FlutterFragCoord().xy;
  float p = clamp(uProgress, 0.0, 1.0);
  float a = PI * ease(p / 0.45);
  float b = PI * ease((p - 0.45) / 0.225);
  float t = PI * ease((p - 0.675) / 0.225);
  float m = ease((p - 0.9) / 0.1);

  // The finished letter, as it lies after the thirds, and where it is carried to.
  vec4 natural = vec4(uRegion.x, uRegion.y + uRegion.w / 3.0, uRegion.z * 0.5, uRegion.w / 3.0);
  vec4 now = mix(natural, uLetter, m);
  vec2 q = at;
  if (m > 0.0) q = natural.xy + (at - now.xy) * (natural.zw / max(now.zw, vec2(1.0)));

  // Until the half is down, the right half is still in play; then only the folded half is.
  vec4 paper = p < 0.45 ? halfFold(q - uRegion.xy, a) : thirds(q - uRegion.xy, b, t);
  if (paper.a > 0.0) {
    fragColor = paper;
    return;
  }
  // Lifted, the letter casts a soft shadow: it has weight.
  vec4 shadow = vec4(0.0);
  if (m > 0.0) {
    vec2 centre = now.xy + now.zw * 0.5 + vec2(0.0, 6.0 + 6.0 * m);
    vec2 d = max(abs(at - centre) - now.zw * 0.5, 0.0);
    float soft = exp(-dot(d, d) / 90.0);
    shadow = vec4(0.0, 0.0, 0.0, (0.10 + 0.12 * uDark) * m * soft);
  }
  // Outside the folding page the snapshot stays as it was. Where the page has lifted away, the
  // desk under it shows a little darker, so the paper reads against it; it clears as the
  // letter is carried off.
  vec4 rest = at.y < uRegion.y
      ? pick(at / uSize)
      : vec4(0.0, 0.0, 0.0, (0.06 + 0.20 * uDark) * ease(p / 0.15) * (1.0 - m));
  fragColor = shadow + rest * (1.0 - shadow.a);
}
