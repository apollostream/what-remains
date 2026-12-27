#!/usr/bin/env python3
"""compose_reel2.py : writes src/flipbook/reel2.json (the LOT cut: the hundred curbs restored as the way the price is
counted; the earlier eight-curb street cut is kept as reel2_street.json) and shifts src/flipbook/reel3.json to start
where reel 2 ends. Panel changes are hung on words of the recorded lines: a word's time is estimated from its place in
the line's text and the line's recorded length (out/flipbook/voice/lines.json), so a re-recorded take moves the cut.
Run from video/feature/:  python3 src/flipbook/compose_reel2.py [start]     (start: film seconds, default 155.0)
"""
import json, sys, subprocess, re
START = float(sys.argv[1]) if len(sys.argv) > 1 else 155.0
L = {l['id']: l for l in json.load(open('out/flipbook/voice/lines.json'))['lines']}
EST = {'Y0304': 21.0, 'Y0402': 16.0, 'Y0403': 12.5}            # used only while a line has no recording
D, S = 'out/what-remains-draft3.mp4', 'out/flipbook/stills/'
M = 'out/music/stems/mix.wav'
r1 = lambda x: round(x * 24) / 24                               # on a frame
dur = lambda i: L.get(i, {}).get('seconds') or EST[i]
pause = lambda i: L.get(i, {}).get('pause_after_at_least_s', 3.0)
def cue(i, t0, phrase):
    txt = L.get(i, {}).get('text', '')
    k = txt.find(phrase)
    if k < 0: print(f'  (no "{phrase}" in {i}: using a guess)'); return None
    est = dur(i) * k / len(txt)
    if k and i not in GAPS:                                     # pauses in the take: a phrase that follows one starts where it ends
        o = subprocess.run(['ffmpeg', '-hide_banner', '-i', L[i]['wav'], '-af', 'silencedetect=n=-38dB:d=0.18', '-f', 'null', '-'], capture_output=True, text=True).stderr
        GAPS[i] = [float(x) for x in re.findall(r'silence_end: ([0-9.]+)', o)]
    near = [g for g in GAPS.get(i, []) if abs(g - est) < 0.9]
    if near and k: est = min(near, key=lambda g: abs(g - est)); GAPS[i].remove(est)
    return r1(t0 + est - 0.1)
P, V, Mu, GAPS = [], [], [], {}
def fr(t, at, **k): P.append(dict(start=r1(t), frame=[D, at], **k))
def im(t, p, **k): P.append(dict(start=r1(t), image=p, **k))

# 1. the table, then the hundred curbs (Y0304)
t = START
im(t, S + 'table_all55.png', push=0.03, note='the table at 55, as reel 1 left it')
fr(t + 2.5, 150.0, dissolve=0.8, note='the lift from the one curb to the lot (draft 3 S04.2)')
fr(t + 5.0, 152.0, note='the lot of a hundred curbs from the crane position, every lamp white', caption='[a hundred curbs]')
a = t + 6.0; V.append(dict(id='Y0304', start=r1(a)))
fr(cue('Y0304', a, 'Same car') or a + 3.0, 152.0, crop=[0.15, 0.2, 0.6, 0.6], note='closer: the same car under every lamp')
for phrase, at, note, guess in (('In fifty-five', 157.0, 'fifty-five take blue', 6.5), ('a fault he knows', 160.5, 'a known fault: orange', 12.0),
                                ('hidden damage', 162.5, 'hidden damage: green', 13.8), ('or something else', 164.3, 'something else: amber', 15.0)):
    fr(cue('Y0304', a, phrase) or a + guess, at, note=note)
fr(cue('Y0304', a, 'one of those curbs') or a + 18.0, 166.5, crop=[0.08, 0.3, 0.5, 0.5], note='one curb framed (draft 3 frames a blue one)')
e = a + dur('Y0304')
# 2. the tag and the rule (Y0401)
tag = r1(max(e + 2.0, P[-1]['start'] + 2.5))
fr(tag, 191.0, note='THE PRICE. The tag (draft 3 S05.1)')
b = tag + 1.0; V.append(dict(id='Y0401', start=r1(b)))
fr(cue('Y0401', b, 'A good car turns up') or b + 4.3, 196.0, note='the lot with the rule plate: how often the price is this low, by kind',
   caption='this cheap: 20 in 100 good cars; 60, 55, 60 in 100 with something wrong')
e = b + dur('Y0401')
fr(e + 0.5, 204.0, note='the plate gone; the lot waits')
# 3. the strike, wordless, then Y0402
strike = r1(e + 2.5)
fr(strike, 205.9, crop=[0, 0, 1, 0.79], note='the strike: the lamps go out (counter cropped: it is mid-count)')
fr(strike + 1.0, 208.5, note='nothing moves and nothing is said', caption='[no voice]')
c = r1(max(strike + 5.0, e + pause('Y0401'))); V.append(dict(id='Y0402', start=c))
fr(c - 0.5, 214.0, note='sixty-three dark; thirty-seven lit')
fr(cue('Y0402', c, 'Those are the afternoons') or c + 3.0, 216.0, crop=[0.02, 0.3, 0.55, 0.55], note='closer on the dark curbs among the blue')
fr(cue('Y0402', c, 'Thirty-seven are left') or c + 8.0, 219.0, note='thirty-seven are left')
fr(cue('Y0402', c, 'only eleven') or c + 10.0, 222.0, note='the eleven blue lamps pulse')
fr(cue('Y0402', c, 'About thirty') or c + 12.5, 225.5, note='the figure 30 sets')
e = c + dur('Y0402')
im(e + 0.3, S + 'table_30.png', dissolve=0.5, note='the table at 30 (after "So much for luck")', caption='the good car: about 30 in 100')
# 4. the step back: every lamp a hundred lights (Y0403)
back = r1(e + 4.3)
fr(back, 229.0, dissolve=0.6, note='THE STEP BACK. The camera goes in on one lamp')
fr(back + 2.5, 240.0, note='one lamp, close')
d = r1(max(back + 3.0, e + pause('Y0402'))); V.append(dict(id='Y0403', start=d))
fr(cue('Y0403', d, 'So make every lamp') or d + 3.5, 245.0, note='every lamp becomes a hundred lights')
fr(cue('Y0403', d, 'ten thousand afternoons') or d + 6.5, 247.0, crop=[0, 0, 1, 0.79], note='ten thousand, from above (counter cropped: it is mid-count)')
fr(cue('Y0403', d, 'and three thousand') or d + 8.5, 250.7, note='they run downhill')
e = d + dur('Y0403')
fr(max(e - 1.0, P[-1]['start'] + 2.0), 253.5, note='into the river: the first narrows, already passed')
fr(P[-1]['start'] + 2.4, 262.0, note='the river', caption='3,725 of 10,000 still lit')
# 5. the folder, as in the street cut
f = r1(max(e + pause('Y0403'), P[-1]['start'] + 3.0))
fr(f, 266.5, note='THE FOLDER. The folder shot, night print')
fr(f + 3.0, 269.4, note='it opens; the voice comes in')
V.append(dict(id='Y0501', start=r1(f + 3.5)))
fr(f + 6.0, 71.0, dissolve=0.8, note="overprinted: the first telling's folder, every receipt, in its own colour")
fr(f + 9.5, 275.0, note='the river comes to the second narrows')
fr(f + 11.5, 292.7, note='second narrows')
fr(f + 13.5, 318.9, note='wide for blue', caption='1,670 left')
im(f + 16.0, S + 'table_46.png', dissolve=1.0, push=0.03, note='the table at 46, warm; the ten-second hold begins: no voice, no figure')
im(f + 21.0, S + 'table_46.png', crop=[0, 0, 0.56, 0.5], push=0.05, note='the lit house, close. Still the hold')
END = r1(max(f + 26.5, f + 3.5 + dur('Y0501') + pause('Y0501')))
P.sort(key=lambda p: p['start'])
for q, p in zip(P, P[1:]): p['start'] = max(p['start'], r1(q['start'] + 1.0))   # never two changes inside a second
Mu = [dict(src=M, **{'in': 147.5}, start=START, dur=tag - START, under=12, fade_in=1.0, fade_out=1.0, note="draft 3's S04, as it lay under the lot taking colour"),
      dict(src=M, **{'in': 205.5 - (strike - tag)}, start=tag, dur=back - tag, under=12, fade_in=0.5, fade_out=1.0, note="draft 3's price cue, laid so its strike (205.5 in the stem) is on the lamps going out"),
      dict(src=M, **{'in': 229.0}, start=back, dur=f - back, under=12, fade_in=0.5, fade_out=1.0, note="draft 3's S06 from the move in on the lamp"),
      dict(src=M, **{'in': 268.0}, start=f, dur=END - f, under=12, fade_in=0.8, fade_out=2.0, note="draft 3's folder waltz, carried through the hold")]
json.dump(dict(reel=2, label='FLIPBOOK reel 2 (rough)', start=START, end=END,
               about='The hundred curbs, the price counted on them, the step back to ten thousand, the folder. Written by compose_reel2.py.',
               panels=P, voice=V, music=Mu), open('src/flipbook/reel2.json', 'w'), indent=1)
# reel 3 follows
r3 = json.load(open('src/flipbook/reel3.json')); dt = END - r3['start']
if abs(dt) > 1e-6:
    for k in ('start', 'end'): r3[k] = r1(r3[k] + dt)
    for x in r3['panels'] + r3['voice'] + r3['music']: x['start'] = r1(x['start'] + dt)
    json.dump(r3, open('src/flipbook/reel3.json', 'w'), indent=1)
print(f'reel 2: {START} to {END} ({END - START:.2f} s); reel 3: {r3["start"]} to {r3["end"]} (moved {dt:+.2f} s)')
print('not yet recorded:', [i for i in EST if not L.get(i, {}).get('wav') or (i == 'Y0402' and 'Sixty-three' not in L[i]['text'])])
