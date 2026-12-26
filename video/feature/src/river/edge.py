# edge.py DIR (run from video/feature: out/venv/bin/python src/river/edge.py DIR 229 290 356; stills by: node tools/still.cjs --scene river --half --out DIR --t 229,290,356 --opts '{"type":false}')
# edge.py DIR t1 t2 ... : the blue|orange boundary measured in rendered pixels (half-size stills river_t<sec>_s0.5.png, type off)
# against truth/lights.mjs (through state.blueEdge). Light cores are found as connected bright pixels of one kind's hue; each core's
# centre is its brightness-weighted centroid, in design px. Estimate: midpoint of the rightmost blue and leftmost orange core.
import sys, json, subprocess, numpy as np
from PIL import Image
from scipy import ndimage
d = sys.argv[1]; ts = sys.argv[2:]
st = json.loads(subprocess.check_output(['node', 'src/river/edge_state.mjs'] + ts))
worst = 0
for t in ts:
    im = np.asarray(Image.open(f'{d}/river_t{float(t):08.3f}_s0.5.png').convert('RGB')).astype(float); h, w, _ = im.shape; k = 1920 / w
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    S = st[t]; want = S['edge']
    def cores(mask, val):
        lab, n = ndimage.label(mask); c = ndimage.center_of_mass(val, lab, range(1, n + 1)); return [((x + 0.5) * k, (y + 0.5) * k) for y, x in c]
    xs = np.arange(w)[None, :] * k
    stones = np.abs(xs - 288) < 12
    ycut = np.zeros((h, w), bool); ycut[int(h * 0.04):int(h * 0.96)] = True
    bm = (b > 140) & (b > 1.5 * r) & ~stones & ycut; om = (r > 140) & (r > 1.6 * b) & (r > 1.25 * g) & ~stones & ycut
    B = [c for c in cores(bm, b) if abs(c[0] - want) < 150]; O = cores(om, r)
    if not B or not O: print(t, 'not found'); continue
    xb = max(c[0] for c in B); O2 = [c[0] for c in O if c[0] > xb - 30]; xo = min(O2)
    mid = (xb + xo) / 2
    # every lit light of the two kinds beside the edge: the picture's core against the state's place
    stray_b = sum(1 for c in B if c[0] > want + 2); stray_o = sum(1 for c in O if abs(c[0] - want) < 150 and c[0] < want - 2)
    err = mid - want; worst = max(worst, abs(err))
    print(f"t {t}: truth edge {want:7.2f} | picture: rightmost blue core {xb:7.2f}, leftmost orange core {xo:7.2f}, midpoint {mid:7.2f} ({err:+.2f} px) | state: blue {S['xb']:7.2f}, orange {S['xo']:7.2f}, midpoint {S['mid']:7.2f} ({S['mid']-want:+.2f}) | picture - state {mid - S['mid']:+.2f} | cores across the edge by more than 2 px: blue {stray_b}, orange {stray_o} | {'within 2 px' if abs(err) <= 2 else 'OUT'}")
print(f'worst |picture - truth| {worst:.2f} px')
