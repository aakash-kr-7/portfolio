"""Packs the baked light and the reflections for the page. Run it with the same Python as build.py: it reads Blender's pictures.
Light is stored as sqrt(light / scale), so the page undoes it with v * v * scale. The scales go into path.json."""
import bpy, json, os, sys
import numpy as np
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(H, 'out'); W = os.path.join(H, '../../public/world'); os.makedirs(W, exist_ok=True)
rng = np.random.default_rng(1); path = json.load(open(f'{O}/path.json')); path['scale'] = {}
from concurrent.futures import ThreadPoolExecutor
pool = ThreadPoolExecutor(4); jobs = []     # compressing the big maps is the slow part, so it runs side by side
def save(a, name, q, size=None):
    im = Image.fromarray(np.clip(a*255+rng.random(a.shape), 0, 255).astype('uint8'))
    if size: im = im.resize((size, size), Image.LANCZOS)
    jobs.append(pool.submit(im.save, f'{W}/{name}.webp', quality=q, method=6))
def soften(a, s):
    k = np.exp(-.5*(np.arange(-int(3*s), int(3*s)+1)/s)**2); k /= k.sum(); n = len(k)//2
    for ax in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, n, 'edge'), k, 'valid'), ax, a)
    return a
for tag in ('set',):
    path['scale'][tag] = []
    for w in ('key', 'sky', 'lamp'):
        a = np.load(f'{O}/{tag}_{w}.npy').astype(np.float32); s = float(np.percentile(a.max(2), 99.7)); path['scale'][tag].append(round(s, 4)); e = np.sqrt(np.clip(a/s, 0, 1)); print(tag, w, a.shape, 'scale %.3f' % s, 'median %.3f' % np.median(a[a > .001]))
        if tag == 'cove':       # the backdrop is smooth, so any grain in it is noise
            e = soften(e, 2.2 if w == 'key' else 5)
        save(e, f'{tag}_{w}', 84 if tag == 'set' else 94)
        if tag == 'set': save(e, f'{tag}_{w}_s', 80, 2048); save(e, f'{tag}_{w}_m', 82, 3072)
# the stone floor: how much sky reaches it. It's grey, so it's small
for w in ('sky',):
    a = np.clip(np.load(f'{O}/land_{w}.npy').astype(np.float32), 0, 1.6); s = float(np.percentile(a, 99.7)); path['scale'][f'land_{w}'] = round(s, 4); im = Image.fromarray(np.clip(np.sqrt(np.clip(a/s, 0, 1))*255+rng.random(a.shape), 0, 255).astype('uint8')); print('land', w, 'scale %.3f' % s, 'median %.3f' % np.median(a))
    for n, k in (('', None), ('_s', 512)): jobs.append(pool.submit((im.resize((k, k), Image.LANCZOS) if k else im).save, f'{W}/land_{w}{n}.webp', quality=82, method=6))
rows = []
for t in ('day', 'night'):
    for i in range(12):
        im = bpy.data.images.load(f'{O}/probe_{t}_{i}.exr'); w, h = im.size; a = np.empty(w*h*4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1]
        rows.append(np.concatenate([np.sqrt(np.clip(a[..., :3]/4, 0, 1)), np.repeat(1-np.clip(a[..., 3:], 0, 1), 3, 2)], 1)); print(t, i, 'mean %.3f' % a[..., :3].mean(), 'room %.2f' % (1-a[..., 3]).mean())
save(np.concatenate(rows, 0), 'probes', 86)
for j in jobs: j.result()
json.dump(path, open(f'{W}/path.json', 'w'), separators=(',', ':')); sys.stdout.flush(); os._exit(0)
