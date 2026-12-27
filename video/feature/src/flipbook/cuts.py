"""cuts.py : shared by compose_reel2.py and compose_reel3.py. Panels are hung on words of the recorded lines: a word's
time is estimated from its place in the line's text and the line's recorded length (out/flipbook/voice/lines.json),
then moved to the nearest pause in the take, so a re-recorded take moves the cut."""
import json, subprocess, re, os
L = {l['id']: l for l in json.load(open('out/flipbook/voice/lines.json'))['lines']}
D, S, M = 'out/what-remains-draft3.mp4', 'out/flipbook/stills/', 'out/music/stems/mix.wav'
r1 = lambda x: round(x * 24) / 24                               # on a frame
_G = {}
def gaps(i):
    if i not in _G:
        o = subprocess.run(['ffmpeg', '-hide_banner', '-i', L[i]['wav'], '-af', 'silencedetect=n=-38dB:d=0.18', '-f', 'null', '-'], capture_output=True, text=True).stderr
        _G[i] = list(zip([float(x) for x in re.findall(r'silence_start: ([0-9.]+)', o)], [float(x) for x in re.findall(r'silence_end: ([0-9.]+)', o)]))
    return _G[i]
def dur(i, est=12.0): return (L.get(i) or {}).get('seconds') or est
def pause(i, d=3.0): return (L.get(i) or {}).get('pause_after_at_least_s', d)
def offset(i, phrase, nth=0, gap=False):
    """seconds into line i at which `phrase` (its nth occurrence) starts; None if the line does not have it. gap=True: the (start, end) of the pause before it."""
    l = L.get(i) or {}; txt = l.get('text', ''); k = -1
    for _ in range(nth + 1): k = txt.find(phrase, k + 1)
    if k < 0 or not l.get('wav'): print(f'  (no "{phrase}" in recorded {i}: using a guess)'); return None
    est = dur(i) * k / len(txt)
    near = [g for g in gaps(i) if abs(g[1] - est) < 1.0] if k else []
    if near: g = min(near, key=lambda g: abs(g[1] - est)); return g if gap else g[1] - 0.1
    return None if gap else est - 0.1
class Cut:
    def __init__(self): self.P, self.V, self.Mu = [], [], []
    def fr(self, t, at, **k): self.P.append(dict(start=r1(t), frame=[D, at], **k))
    def im(self, t, p, **k): self.P.append(dict(start=r1(t), image=S + p, **k))
    def say(self, i, t, **k): self.V.append(dict(id=i, start=r1(t), **k))
    def music(self, src_in, start, d, under=12, fi=0.5, fo=1.0, note=''): self.Mu.append(dict(src=M, **{'in': round(src_in, 3)}, start=r1(start), dur=round(d, 3), under=under, fade_in=fi, fade_out=fo, note=note))
    def last(self): return max(p['start'] for p in self.P)
    def write(self, path, **head):
        self.P.sort(key=lambda p: p['start'])
        for q, p in zip(self.P, self.P[1:]): p['start'] = max(p['start'], r1(q['start'] + 1.0))   # never two changes inside a second
        json.dump(dict(**head, panels=self.P, voice=self.V, music=self.Mu), open(path, 'w'), indent=1)
