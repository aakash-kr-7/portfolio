"""Takes the lettering's own shadows out of the baked light. They're finer than the map can hold, so they read as smudges.
Run after pack.py: node tooling/machine/dump.mjs, then python tooling/machine/clean.py. Safe to run twice."""
import numpy as np, os, sys
from PIL import Image, ImageFilter
H = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(H, 'out'); W = os.path.join(H, '../../public/world')
rd = lambda n, t, k: np.fromfile(f'{O}/{n}', t).reshape(-1, k)
P, I, UV = rd('SET.pos', np.float32, 3), rd('SET.idx', np.uint32, 3), rd('SET.uv', np.float32, 2); LP, LI = rd('LABELS.pos', np.float32, 3), rd('LABELS.idx', np.uint32, 3)
# letters that sit close together on the same face are one label: grow boxes until nothing touches
T = LP[LI]; lo, hi = T.min(1), T.max(1); cell = {}
B = []
order = np.lexsort((lo[:, 0], np.round(lo[:, 1], 1), np.round(hi[:, 2], 2)))
for a, b in zip(lo[order], hi[order]):
    for q in B[-60:]:
        if abs(q[1][2]-b[2]) < .05 and a[0] < q[1][0]+.16 and b[0] > q[0][0]-.16 and a[1] < q[1][1]+.05 and b[1] > q[0][1]-.05: q[0][:] = np.minimum(q[0], a); q[1][:] = np.maximum(q[1], b); break
    else: B.append([a.copy(), b.copy()])
again = True
while again:
    again = False
    for i in range(len(B)):
        for j in range(len(B)-1, i, -1):
            a, b = B[i], B[j]
            if abs(a[1][2]-b[1][2]) < .05 and a[0][0] < b[1][0]+.16 and a[1][0] > b[0][0]-.16 and a[0][1] < b[1][1]+.05 and a[1][1] > b[0][1]-.05: a[0][:] = np.minimum(a[0], b[0]); a[1][:] = np.maximum(a[1], b[1]); B.pop(j); again = True
print(len(B), 'labels')
tri, nrm = P[I], None; nrm = np.cross(tri[:, 1]-tri[:, 0], tri[:, 2]-tri[:, 0]); nrm /= np.linalg.norm(nrm, axis=1, keepdims=True)+1e-12; front = nrm[:, 2] > .95; tuv = UV[I]
def specks(im):
    """Lone dark texels, darker than nearly everything around them, take the middle value of their neighbours."""
    I8 = Image.fromarray(im.astype('uint8')); m = np.asarray(I8.filter(ImageFilter.MedianFilter(7))).astype(np.float32); a, b = im.max(2), m.max(2); bad = (a < b*.6) & (b > 30); out = im.copy(); out[bad] = m[bad]; print('specks', int(bad.sum())); return out
def fill(im):
    """im: a map as floats. Every texel under a label takes the brighter of what's around it on the same face, then a little blur."""
    S = im.shape[0]; out = im.copy(); touched = 0
    for a, b in B:
        pad = max(.07, (b[1]-a[1])*.35); x0, x1, y0, y1, z = a[0]-pad, b[0]+pad, a[1]-pad, b[1]+pad, b[2]
        hit = np.where(front & (tri[:, :, 0].max(1) > x0) & (tri[:, :, 0].min(1) < x1) & (tri[:, :, 1].max(1) > y0) & (tri[:, :, 1].min(1) < y1) & (np.abs(tri[:, :, 2].mean(1)-z) < .16))[0]
        for t in hit:
            A = np.c_[tri[t][:, :2], np.ones(3)]
            if abs(np.linalg.det(A)) < 1e-9: continue
            M = np.linalg.solve(A, tuv[t]*S)      # world x, y to texels
            if abs(np.linalg.det(np.c_[M, [0, 0, 1]])) < 1e-9: continue      # a sliver with no room of its own on the map
            u0, v0 = np.floor(tuv[t].min(0)*S).astype(int)-1; u1, v1 = np.ceil(tuv[t].max(0)*S).astype(int)+1; u, v = np.meshgrid(np.arange(max(u0, 0), min(u1, S)), np.arange(max(v0, 0), min(v1, S))); inv = np.linalg.inv(np.c_[M, [0, 0, 1]]); w = np.c_[u.ravel()+.5, v.ravel()+.5, np.ones(u.size)]@inv
            lam = w@np.linalg.inv(np.c_[tri[t][:, :2], np.ones(3)]); ok = (lam.min(1) > -.02) & (w[:, 0] > x0) & (w[:, 0] < x1) & (w[:, 1] > y0) & (w[:, 1] < y1)
            if not ok.any(): continue
            uu, vv, ww = u.ravel()[ok], v.ravel()[ok], w[ok]; X0, Y0 = tri[t][:, 0].min(), tri[t][:, 1].min(); X1, Y1 = tri[t][:, 0].max(), tri[t][:, 1].max(); vals = []; far = max(1, (b[1]-a[1])/.2)
            for dx in (-.16*far, -.08*far, 0, .08*far, .16*far):
                for dy in (-.07*far, 0, .07*far):
                    q = np.c_[np.clip(ww[:, 0]+dx, X0, X1), np.clip(ww[:, 1]+dy, Y0, Y1), np.ones(len(ww))]; l = q@np.linalg.inv(np.c_[tri[t][:, :2], np.ones(3)]); g = l.min(1) > -.001; p = q@M; c = im[np.clip(p[:, 1].astype(int), 0, S-1), np.clip(p[:, 0].astype(int), 0, S-1)]; c = np.where(g[:, None], c, 0); vals.append(c)
            V = np.sort(np.array(vals), 0); best = V[-4:-1].mean(0); cur = im[vv, uu]; out[vv, uu] = np.maximum(best, cur); touched += len(uu)
    print(S, 'texels', touched); return out
for n in ('key', 'sky', 'lamp'):
    for s, q in (('', 84), ('_m', 82), ('_s', 80)):
        f = f'{W}/set_{n}{s}.webp'; im = np.asarray(Image.open(f).convert('RGB')).astype(np.float32); o = specks(fill(im)); Image.fromarray(np.clip(o, 0, 255).astype('uint8')).save(f, quality=q+4, method=6)
