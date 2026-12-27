#!/usr/bin/env python3
"""build.py : the FLIPBOOK cutter. Still pictures cut to the real narration with rough music. See README.md.

  python3 src/flipbook/build.py src/flipbook/reel1.json            writes out/flipbook/reel1.mp4 (+ reel1.cut.json)
  python3 src/flipbook/build.py src/flipbook/reel1.json --sheet     also writes out/flipbook/reel1_sheet.png, pulled
                                                                    back out of the finished mp4, one frame per panel
  python3 src/flipbook/build.py src/flipbook/reel1.json --check     reads the reel, prints the cut and its warnings, writes nothing

960x540, 24 fps, H.264 + AAC. Cuts and dissolves only, and an optional slow push-in. Run from video/feature/.
Voice lines are looked up by id in out/flipbook/voice/lines.json at every run, so a replaced take is picked up by re-running.
"""
import sys, os, json, subprocess, hashlib, re, textwrap
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
W, H, FPS = 960, 540, 24
OUT = os.path.join(ROOT, 'out', 'flipbook')
CACHE = os.path.join(OUT, 'cache')
LINES = os.path.join(OUT, 'voice', 'lines.json')
VOICE_LUFS = -18.0            # what the voice files are levelled to (lines.json: lufs)
MONO = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'
SANS = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'


def font(path, size):
    try: return ImageFont.truetype(path, size)
    except Exception: return ImageFont.load_default()


F_TC, F_CAP, F_CARD, F_SMALL = font(MONO, 15), font(SANS, 17), font(SANS, 26), font(MONO, 12)
rp = lambda p: p if os.path.isabs(p) else os.path.join(ROOT, p)
tc = lambda t: f'{int(t // 60)}:{int(t % 60):02d}:{int(round((t % 1) * FPS)) % FPS:02d}'
ms = lambda t: f'{int(t // 60)}:{t % 60:04.1f}'


def run(cmd, **kw):
    r = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, **kw)
    if r.returncode: sys.exit('FAILED: ' + ' '.join(map(str, cmd)) + '\n' + r.stderr.decode(errors='replace')[-2000:])
    return r


def grab(src, t):
    """One frame of a film file, cached."""
    os.makedirs(CACHE, exist_ok=True)
    st = os.stat(rp(src)); key = hashlib.sha1(f'{src}|{t}|{st.st_size}|{int(st.st_mtime)}'.encode()).hexdigest()[:14]
    f = os.path.join(CACHE, f'{os.path.splitext(os.path.basename(src))[0]}_{float(t):08.3f}_{key}.png')
    if not os.path.exists(f): run(['ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-i', rp(src), '-frames:v', '1', f])
    return f


def card(text, sub='CARD: no still yet'):
    im = Image.new('RGB', (W, H), (52, 52, 54)); d = ImageDraw.Draw(im)
    lines = textwrap.wrap(text, 46) or ['']; y = H / 2 - 18 * len(lines)
    for ln in lines:
        w = d.textlength(ln, font=F_CARD); d.text(((W - w) / 2, y), ln, font=F_CARD, fill=(255, 255, 255)); y += 36
    d.text((24, H - 100), sub, font=F_SMALL, fill=(170, 170, 170))
    return im


def fit(im, crop=None):
    """The picture, whole, inside 960x540 on black (the film's stills are 2.39:1, so there are bars for the labels)."""
    im = im.convert('RGB')
    if crop:
        x, y, w, h = crop; im = im.crop((int(x * im.width), int(y * im.height), int((x + w) * im.width), int((y + h) * im.height)))
    k = min(W / im.width, H / im.height); nw, nh = round(im.width * k), round(im.height * k)
    if (nw, nh) != im.size: im = im.resize((nw, nh), Image.LANCZOS)
    bg = Image.new('RGB', (W, H), (0, 0, 0)); bg.paste(im, ((W - nw) // 2, (H - nh) // 2))
    return bg, ((W - nw) // 2, (H - nh) // 2, nw, nh)


def load_reel(path):
    reel = json.load(open(path)); warn = []
    t0 = float(reel.get('start', 0)); ps = reel['panels']
    for i, p in enumerate(ps):
        p['start'] = float(p['start'])
        if i and p['start'] <= ps[i - 1]['start']: sys.exit(f'panel {i + 1} starts at or before panel {i}')
    lines = {l['id']: l for l in json.load(open(LINES))['lines']} if os.path.exists(LINES) else {}
    voice = []
    for v in reel.get('voice', []):
        l = lines.get(v['id']); wav = v.get('wav') or (l or {}).get('wav')
        if not wav or not os.path.exists(rp(wav)):
            warn.append(f"voice {v['id']}: no recording yet; left silent"); continue
        dur = float(run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', rp(wav)]).stdout.decode().strip())
        voice.append({'id': v['id'], 'start': float(v['start']), 'dur': dur, 'wav': wav, 'gain_db': float(v.get('gain_db', 0)),
                      'pause': float((l or {}).get('pause_after_at_least_s') or 0), 'text': (l or {}).get('text', '')})
    voice.sort(key=lambda v: v['start'])
    for a, b in zip(voice, voice[1:]):
        gap = b['start'] - (a['start'] + a['dur'])
        if gap < 0: warn.append(f"voice {a['id']} runs {-gap:.2f} s INTO {b['id']} (move {b['id']} to {a['start'] + a['dur'] + a['pause']:.1f} or later)")
        elif gap < a['pause'] - 0.05: warn.append(f"voice {a['id']} is followed after {gap:.2f} s; the script asks for {a['pause']:.1f} s at least")
    end = reel.get('end')
    need = max([v['start'] + v['dur'] for v in voice] + [ps[-1]['start'] + float(ps[-1].get('dur', 2))])
    if end is None: end = need + (0 if 'dur' in ps[-1] else 1.0)
    end = float(end)
    if end < need: warn.append(f'the reel ends at {ms(end)} but its last voice or panel needs {ms(need)}; extended'); end = need
    for i, p in enumerate(ps):
        nxt = ps[i + 1]['start'] if i + 1 < len(ps) else end
        p['end'] = min(nxt, p['start'] + float(p['dur'])) if 'dur' in p else nxt
        p['gap'] = nxt - p['end']                                   # black after a panel whose dur stops short
        d = nxt - p['start']
        if d > 6.05 or d < 1.95: warn.append(f"panel {i + 1} ({ms(p['start'])}) is held {d:.1f} s (the rule is 2 to 6)")
    if ps[0]['start'] > t0 + 1e-6: warn.append(f"black from {ms(t0)} to the first panel at {ms(ps[0]['start'])}")
    return reel, t0, end, voice, warn


def panel_image(p):
    if p.get('image'):
        if os.path.exists(rp(p['image'])): return fit(Image.open(rp(p['image'])), p.get('crop')), 'still'
        return (card(p.get('card') or p.get('note') or p['image'], 'CARD: missing ' + p['image']), (0, 0, W, H)), 'card'
    if p.get('frame'): return fit(Image.open(grab(p['frame'][0], p['frame'][1])), p.get('crop')), 'still'
    return (card(p.get('card', '')), (0, 0, W, H)), 'card'


def pushed(base, box, u, amount):
    """A slow push-in: the picture area grows by `amount` over the panel, about its middle (or p.push_to)."""
    if not amount: return base
    u = min(1.0, max(0.0, u)); x, y, w, h = box; z = 1 + amount * u; cw, ch = w / z, h / z
    cx, cy = x + w / 2, y + h / 2
    im = base.crop((x, y, x + w, y + h)).resize((w, h), Image.BILINEAR, box=(cx - x - cw / 2, cy - y - ch / 2, cx - x + cw / 2, cy - y + ch / 2))
    out = base.copy(); out.paste(im, (x, y)); return out


def overlay(im, label, t, cap):
    d = ImageDraw.Draw(im)
    d.text((10, 8), label, font=F_TC, fill=(200, 200, 200))
    s = tc(t); d.text((W - 10 - d.textlength(s, font=F_TC), 8), s, font=F_TC, fill=(255, 255, 255))
    if cap:
        w = d.textlength(cap, font=F_CAP); d.rectangle([(W - w) / 2 - 8, H - 40, (W + w) / 2 + 8, H - 12], fill=(0, 0, 0))
        d.text(((W - w) / 2, H - 37), cap, font=F_CAP, fill=(240, 240, 235))
    return im


def lufs(src, a, dur):
    r = subprocess.run(['ffmpeg', '-v', 'info', '-nostats', '-ss', str(a), '-t', str(dur), '-i', rp(src), '-af', 'ebur128', '-f', 'null', '-'], stderr=subprocess.PIPE, stdout=subprocess.PIPE)
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', r.stderr.decode(errors='replace'))
    return float(m[-1]) if m else None


def build_audio(reel, t0, end, voice, out_wav, notes):
    dur = end - t0; ins, fl, tags, n = [], [], [], 0
    for v in voice:
        k = n; n += 1; ins += ['-i', rp(v['wav'])]
        fl.append(f"[{k}:a]aresample=48000,aformat=channel_layouts=stereo,volume={v['gain_db']}dB,adelay={int(round((v['start'] - t0) * 1000))}:all=1[a{k}]"); tags.append(f'[a{k}]')
    for m in reel.get('music', []):
        k = n; n += 1; a, d, st = float(m.get('in', 0)), float(m['dur']), float(m['start'])
        if 'gain_db' in m: g = float(m['gain_db']); how = 'as written'
        else:
            under = float(m.get('under', 12)); L = lufs(m['src'], a, d); g = (VOICE_LUFS - under) - L if L is not None and L > -69 else 0.0
            how = f'measured {L} LUFS, set {under:g} LU under a {VOICE_LUFS:g} LUFS voice'
        m['_gain'] = round(g, 2); notes.append(f"music {m['src']} {ms(a)}+{d:g}s at film {ms(st)}: {g:+.1f} dB ({how})")
        ins += ['-ss', str(a), '-t', str(d), '-i', rp(m['src'])]
        f = f"[{k}:a]aresample=48000,aformat=channel_layouts=stereo,volume={g:.2f}dB"
        if m.get('fade_in'): f += f",afade=t=in:st=0:d={m['fade_in']}"
        if m.get('fade_out'): f += f",afade=t=out:st={d - float(m['fade_out'])}:d={m['fade_out']}"
        fl.append(f + f",adelay={int(round((st - t0) * 1000))}:all=1[a{k}]"); tags.append(f'[a{k}]')
    ins += ['-f', 'lavfi', '-t', str(dur), '-i', 'anullsrc=r=48000:cl=stereo']
    fl.append(f"[{n}:a]anull[sil]"); tags.append('[sil]')
    fl.append(''.join(tags) + f"amix=inputs={len(tags)}:normalize=0:duration=longest,atrim=0:{dur},alimiter=limit=0.89[out]")
    run(['ffmpeg', '-v', 'error', '-y'] + ins + ['-filter_complex', ';'.join(fl), '-map', '[out]', '-c:a', 'pcm_s16le', out_wav])


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]; flags = {a for a in sys.argv[1:] if a.startswith('--')}
    if not args: sys.exit(__doc__)
    os.chdir(ROOT); path = args[0]
    reel, t0, end, voice, warn = load_reel(path)
    name = os.path.splitext(os.path.basename(path))[0]; ps = reel['panels']; label = reel.get('label') or f"FLIPBOOK {name}"
    os.makedirs(OUT, exist_ok=True)
    imgs = [panel_image(p) for p in ps]
    print(f"{name}: film {ms(t0)} to {ms(end)} ({end - t0:.2f} s), {len(ps)} panels ({sum(k == 'still' for _, k in imgs)} stills, {sum(k == 'card' for _, k in imgs)} cards), {len(voice)} voice lines")
    for i, (p, (_, kind)) in enumerate(zip(ps, imgs)):
        src = p.get('image') or (p.get('frame') and f"{p['frame'][0]} @ {p['frame'][1]}") or 'card: ' + p.get('card', '')
        print(f"  {i + 1:2d}  {ms(p['start'])}  {p['end'] - p['start']:4.1f}s  {kind:5s} {'x' if p.get('dissolve') else ' '} {src}" + (f"   [{p['caption']}]" if p.get('caption') else ''))
    for v in voice: print(f"  voice {v['id']}  {ms(v['start'])} to {ms(v['start'] + v['dur'])}  ({v['dur']:.2f} s)")
    for w in warn: print('  WARNING:', w)
    if '--check' in flags: return
    mp4 = os.path.join(OUT, name + '.mp4'); wav = os.path.join(OUT, name + '.audio.wav'); notes = []
    build_audio(reel, t0, end, voice, wav, notes)
    for n in notes: print(' ', n)
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', wav,
                           '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-threads', '3', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', mp4], stdin=subprocess.PIPE)
    black = Image.new('RGB', (W, H), (0, 0, 0)); N = int(round((end - t0) * FPS)); k = 0
    def frame_of(i, t):
        p = ps[i]; (base, box), _ = imgs[i]; u = (t - p['start']) / max(1e-6, (ps[i + 1]['start'] if i + 1 < len(ps) else end) - p['start'])
        return black if t >= p['end'] else pushed(base, box, u, float(p.get('push', 0)))
    for n in range(N):
        t = t0 + n / FPS
        while k + 1 < len(ps) and t >= ps[k + 1]['start'] - 1e-9: k += 1
        if t < ps[0]['start']: im = black.copy(); cap = None
        else:
            p = ps[k]; im = frame_of(k, t); d = float(p.get('dissolve', 0)); cap = p.get('caption')
            if d and t - p['start'] < d:
                prev = frame_of(k - 1, t) if k else black
                im = Image.blend(prev, im, (t - p['start']) / d)
            elif im is black or not p.get('push'): im = im.copy()
        ff.stdin.write(overlay(im, label, t, cap).tobytes())
    ff.stdin.close()
    if ff.wait(): sys.exit('ffmpeg failed writing ' + mp4)
    cut = {'reel': name, 'film_start': t0, 'film_end': end, 'panels': [{'n': i + 1, 'start': p['start'], 'end': p['end'], 'kind': kind, 'source': p.get('image') or p.get('frame') or p.get('card'), 'caption': p.get('caption')} for i, (p, (_, kind)) in enumerate(zip(ps, imgs))],
           'voice': [{k2: v[k2] for k2 in ('id', 'start', 'dur', 'wav')} for v in voice], 'music': reel.get('music', []), 'warnings': warn}
    json.dump(cut, open(os.path.join(OUT, name + '.cut.json'), 'w'), indent=1)
    pr = run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=codec_name,width,height,r_frame_rate,duration', '-of', 'json', mp4]); print(' ', mp4, json.dumps(json.loads(pr.stdout), separators=(',', ':')))
    os.remove(wav)
    if '--sheet' in flags:
        cols = 6; tw, th = 320, 180; rows = -(-len(ps) // cols); S = Image.new('RGB', (cols * tw, rows * th), (20, 20, 20))
        for i, p in enumerate(ps):
            t = (p['start'] + p['end']) / 2 - t0; f = os.path.join(OUT, f'.{name}_sheet_tmp.png')
            run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t:.3f}', '-i', mp4, '-frames:v', '1', '-vf', f'scale={tw}:{th}', f])
            im = Image.open(f).convert('RGB'); d = ImageDraw.Draw(im); s = f"{i + 1} {ms(p['start'])} {imgs[i][1]}"
            d.rectangle([0, th - 16, d.textlength(s, font=F_SMALL) + 8, th], fill=(0, 0, 0)); d.text((4, th - 15), s, font=F_SMALL, fill=(255, 230, 120))
            S.paste(im, ((i % cols) * tw, (i // cols) * th)); os.remove(f)
        S.save(os.path.join(OUT, name + '_sheet.png')); print(' ', os.path.join(OUT, name + '_sheet.png'))


if __name__ == '__main__':
    main()
