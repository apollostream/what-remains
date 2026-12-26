# sheets.py : contact sheets of a rendered draft, read from its lossless chunks (no re-render).
#   python sheets.py seq      one sheet per sequence, 24 frames, timecoded      -> out/dailies/draft1/S01.png ...
#   python sheets.py film     the whole film in 60 frames                        -> out/dailies/draft1/film60.png
#   python sheets.py cuts     every cut as a pair: last frame before | first after -> out/dailies/draft1/cuts_N.png
#   python sheets.py frames 100,200 name   named frames at full draft size
import sys, os, json, subprocess, io
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
DIR = os.path.join(ROOT, 'out/render/draft1'); OUT = os.path.join(ROOT, 'out/dailies/draft1'); FPS = 24; PER = 48
TL = json.load(open(os.path.join(ROOT, 'out/render/draft1.timeline.json'))); EV = json.load(open(os.path.join(ROOT, 'src/events.json')))
FONT = os.path.join(ROOT, 'src/type/fonts/SplineSansMono[wght].ttf')
os.makedirs(OUT, exist_ok=True)
def tc(i): return '%d:%02d:%02d' % (i // FPS // 60, i // FPS % 60, i % FPS)
def grab(frames):
    """frames -> {frame: Image}, one ffmpeg call per chunk"""
    by = {}
    for f in set(frames): by.setdefault(f // PER * PER, []).append(f)
    got = {}
    for c, fs in sorted(by.items()):
        p = os.path.join(DIR, 'c%06d.mkv' % c)
        if not os.path.exists(p): continue
        fs.sort(); sel = '+'.join('eq(n\\,%d)' % (f - c) for f in fs)
        raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-vf', "select='%s'" % sel, '-vsync', '0', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
        n = 960 * 402 * 3
        for k, f in enumerate(fs):
            if len(raw) >= (k + 1) * n: got[f] = Image.frombytes('RGB', (960, 402), raw[k * n:(k + 1) * n])
    return got
def sheet(frames, cols, cw, file, labels=None, pair=False):
    got = grab(frames); ch = round(cw * 402 / 960); rows = -(-len(frames) // cols)
    im = Image.new('RGB', (cw * cols, ch * rows), (0, 0, 0)); d = ImageDraw.Draw(im); fs = max(10, cw // 24); font = ImageFont.truetype(FONT, fs)
    for k, f in enumerate(frames):
        x, y = (k % cols) * cw, (k // cols) * ch
        if f in got: im.paste(got[f].resize((cw, ch), Image.LANCZOS), (x, y))
        else: d.text((x + 8, y + 8), 'not rendered', font=font, fill=(200, 60, 60))
        lab = labels[k] if labels else tc(f); w = d.textlength(lab, font=font)
        d.rectangle([x, y + ch - fs - 7, x + w + 10, y + ch], fill=(0, 0, 0)); d.text((x + 5, y + ch - fs - 5), lab, font=font, fill=(238, 241, 236))
        if pair and k % 2 == 1: d.line([x, y, x, y + ch], fill=(255, 255, 255), width=1)
        if pair and k % 2 == 0 and x > 0: d.line([x, y, x, y + ch], fill=(0, 0, 0), width=6)
    im.save(file); print(file, im.size, '%d of %d frames' % (len(got), len(set(frames))))
mode = sys.argv[1]
if mode == 'seq':
    for s in EV['sequences']:
        if len(sys.argv) > 2 and s['id'] not in sys.argv[2].split(','): continue
        fr = [int(s['f0'] + (s['f1'] - s['f0']) * (k + 0.5) / 24) for k in range(24)]
        sheet(fr, 6, 320, os.path.join(OUT, s['id'] + '.png'))
elif mode == 'film':
    fr = [int(14520 * (k + 0.5) / 60) for k in range(60)]; sheet(fr, 10, 192, os.path.join(OUT, 'film60.png'))
elif mode == 'cuts':
    sh = TL['shots']; pairs = []
    for a, b in zip(sh, sh[1:]):
        f = round(b['start'] * FPS); tr = (b.get('transition') or {}).get('type', 'cut')
        pairs.append((f - 1, f, a['id'], b['id'], tr))
    per = 16
    for n in range(0, len(pairs), per):
        part = pairs[n:n + per]; fr = []; lab = []
        for a, b, ia, ib, tr in part: fr += [a, b]; lab += ['%s %s' % (tc(a), ia), '%s %s%s' % (tc(b), ib, '' if tr == 'cut' else ' (' + tr + ')')]
        sheet(fr, 4, 480, os.path.join(OUT, 'cuts_%d.png' % (n // per + 1)), lab, pair=True)
elif mode == 'frames':
    fr = [int(x) for x in sys.argv[2].split(',')]; got = grab(fr)
    for f in fr:
        if f in got: p = os.path.join(OUT, '%s_%06d.png' % (sys.argv[3] if len(sys.argv) > 3 else 'f', f)); got[f].save(p); print(p)
