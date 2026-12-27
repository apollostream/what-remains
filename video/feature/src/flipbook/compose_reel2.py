#!/usr/bin/env python3
"""compose_reel2.py : writes src/flipbook/reel2.json. The hundred curbs, then the price and the folder, each played in
the ONE GRAMMAR of ruling 57: (1) the event, (2) the rule as a four-number plate, (3) the lights that do not fit go
out, then a wordless hold, (4) the count spoken over what is left, (5) the table moves, after the count.
Earlier cuts are kept as reel2_street.json (the eight-curb street) and reel2_v2.json (the lot, before the one grammar).
Run from video/feature/:  python3 src/flipbook/plates.py; python3 src/flipbook/compose_reel2.py [start]; then compose_reel3.py
"""
import sys, subprocess, os
sys.path.insert(0, os.path.dirname(__file__))
from cuts import *
START = float(sys.argv[1]) if len(sys.argv) > 1 else 155.0
c = Cut(); fr, im, say = c.fr, c.im, c.say
at = lambda i, t0, phrase, guess, **k: t0 + (offset(i, phrase, **k) if offset(i, phrase, **k) is not None else guess)

# THE HUNDRED CURBS (Y0304). No table at the head: reel 1 has just held it.
t = START
fr(t, 150.0, note='the lift from the one curb to the lot (draft 3 S04.2)')
fr(t + 2.5, 152.0, note='the lot of a hundred curbs from the crane position, every lamp white', caption='[a hundred curbs]')
a = t + 3.5; say('Y0304', a)
fr(at('Y0304', a, 'Same car', 3.0), 152.0, crop=[0.15, 0.2, 0.6, 0.6], note='closer: the same car under every lamp')
fr(at('Y0304', a, 'In fifty-five', 5.5), 157.0, note='fifty-five take blue')
k = at('Y0304', a, 'a fault he knows', 10.0); fr(k, 160.5, note='a known fault: orange')
k = max(at('Y0304', a, 'hidden damage', 12.0), k + 2.0); fr(k, 162.5, note='hidden damage: green (held 2 s at least, so it may trail the word)')
k = max(at('Y0304', a, 'or something else', 13.0), k + 2.0); fr(k, 164.3, note='something else: amber')
k = max(at('Y0304', a, 'one of those curbs', 15.5), k + 2.0)
im(k, 'lot_white_framed.png', crop=[0.254, 0.283, 0.5, 0.5], note='one curb framed: a white lamp, no colour (the owner: not a blue one)')
e = a + dur('Y0304', 17.7)
k = max(k + 3.5, e + 0.5); fr(k, 168.5, note='the whole lot again, four colours, held')
# THE PRICE
tag = r1(max(k + 3.0, e + pause('Y0304')) - 1.0)
fr(tag, 191.0, note='PRICE 1, the event: the tag (draft 3 S05.1)')
b = tag + 1.0; say('Y0401', b)
im(at('Y0401', b, 'A good car turns up', 4.3), 'plate_price.png', note='PRICE 2, the rule: the plate over the lot', caption='the rule: how often each kind of car is this cheap')
e = b + dur('Y0401')
fr(e + 0.5, 204.0, note='the plate gone; the lot waits')
strike = r1(e + 2.0)
fr(strike, 205.9, crop=[0, 0, 1, 0.79], note='PRICE 3: the lamps that do not fit go out (counter cropped: it is mid-count)')
fr(strike + 1.0, 208.5, note='the wordless hold on what is left', caption='[no voice]')
v = r1(max(strike + 5.0, e + pause('Y0401'))); say('Y0402', v)
fr(v - 0.4, 214.0, note='PRICE 4, the count: sixty-three dark, thirty-seven lit')
fr(at('Y0402', v, 'Those are the afternoons', 3.0), 216.0, crop=[0.02, 0.3, 0.55, 0.55], note='closer on the dark curbs among the blue')
fr(at('Y0402', v, 'Thirty-seven are left', 8.0), 219.0, note='thirty-seven are left')
fr(at('Y0402', v, 'only eleven', 10.0), 222.0, note='the eleven blue lamps pulse')
fr(at('Y0402', v, 'About thirty', 12.5), 225.5, note='the figure 30 sets on the lot')
e = v + dur('Y0402')
back = r1(e + 1.5)
fr(back, 229.0, dissolve=0.6, note='the step back begins: in on one lamp')
fr(back + 2.5, 240.0, note='one lamp, close')
d = r1(max(back + 3.0, e + pause('Y0402'))); say('Y0403', d)
fr(at('Y0403', d, 'So make every lamp', 3.5), 245.0, note='every lamp becomes a hundred lights')
fr(at('Y0403', d, 'ten thousand afternoons', 6.5), 247.0, crop=[0, 0, 1, 0.79], note='ten thousand, from above (counter cropped: it is mid-count)')
fr(at('Y0403', d, 'and three thousand', 8.5), 250.7, note='they run downhill')
e = d + dur('Y0403')
k = max(e - 1.0, c.last() + 2.0); fr(k, 253.5, note='into the river')
fr(k + 2.4, 262.0, note='the river, levelled', caption='3,725 of 10,000 still lit')
t30 = r1(max(e + 1.0, k + 5.4))
im(t30, 'table_30.png', dissolve=0.6, push=0.03, note='PRICE 5: the table moves to 30, after the count', caption='the good car: about 30 in 100')
# THE FOLDER
f = r1(max(t30 + 5.0, e + pause('Y0403')))
fr(f, 266.5, note='FOLDER 1, the event: the folder shot, night print')
fr(f + 2.0, 269.4, note='it opens; the voice comes in')
va = f + 4.3
new = 'A good car comes with' in (L['Y0501'].get('text') or '')
g = offset('Y0501', 'One thousand', gap=True) if new else None
if g:                                                           # the line is cut at the pause before the count, so the hold can sit inside it
    os.makedirs('out/flipbook/cache', exist_ok=True); cutat = (g[0] + g[1]) / 2; pa, pb = 'out/flipbook/cache/Y0501_a.wav', 'out/flipbook/cache/Y0501_b.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', L['Y0501']['wav'], '-t', f'{cutat:.3f}', pa], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{cutat:.3f}', '-i', L['Y0501']['wav'], pb], check=True)
    say('Y0501a', va, wav=pa, note='Y0501 up to "So more lights go out."')
    fr(f + 4.0, 71.0, dissolve=0.6, note="overprinted: the first telling's folder, every receipt, in its own colour")
    im(at('Y0501', va, 'A good car comes with', 3.0), 'plate_folder.png', note='FOLDER 2, the rule: the plate over the river', caption='the rule: how often each kind of car comes with a full folder')
    im(at('Y0501', va, 'one with something wrong', 7.0), 'plate_folder.png', crop=[0.4, 0.22, 0.6, 0.6], note='the plate, closer on the three kinds of wrong')
    out = at('Y0501', va, 'So more lights go out', 9.5)
    fr(out, 290.0, crop=[0, 0, 1, 0.79], note='FOLDER 3: the river meets the paper gate; the lights that do not fit go out (counter cropped: mid-count)')
    ea = va + g[0]
    fr(max(out + 2.0, ea + 0.2), 296.0, note='below the gate: the wordless hold on what is left', caption='[no voice]')
    vb = r1(max(out + 2.0, ea + 0.2) + 4.0); say('Y0501', vb, wav=pb, note='Y0501 from "One thousand, six hundred and seventy left"')
    fr(vb - 0.3, 307.0, note='FOLDER 4, the count')
    k = offset('Y0501', 'and the good car climbs'); k = vb + (k - cutat if k else 3.0)
    fr(k, 318.9, note='wide for blue', caption='1,670 of 10,000 left')
    e = vb + dur('Y0501') - cutat
else:                                                           # the old take: no rule in it; kept only so the reel builds before the new line arrives
    print('  Y0501 is still the OLD take: the folder has no spoken rule yet')
    say('Y0501', va); out = va + 6.0
    fr(f + 6.0, 71.0, dissolve=0.8, note="the first telling's folder"); im(f + 8.0, 'plate_folder.png', note='FOLDER 2, the rule (not yet spoken)')
    fr(f + 10.0, 290.0, crop=[0, 0, 1, 0.79], note='FOLDER 3'); fr(f + 12.0, 296.0, note='the hold'); fr(f + 14.0, 318.9, note='FOLDER 4', caption='1,670 of 10,000 left')
    e = va + dur('Y0501')
t46 = r1(max(e + 0.5, c.last() + 2.5))
im(t46, 'table_46.png', dissolve=1.0, push=0.03, note='FOLDER 5: the table moves to 46, warm; the ten-second hold begins: no voice, no figure')
im(t46 + 5.0, 'table_46.png', crop=[0, 0, 0.56, 0.5], push=0.05, note='the lit house, close. Still the hold')
END = r1(max(t46 + 10.5, e + pause('Y0501', 10.0) + 0.5))
c.music(150.0, START, tag - START, fi=1.0, note="draft 3's S04, as it lay under the lot taking colour")
c.music(205.5 - (strike - tag), tag, back - tag, note="draft 3's price cue, laid so its strike (205.5 in the stem) is on the lamps going out")
c.music(229.0, back, f - back, note="draft 3's S06 from the move in on the lamp")
c.music(287.0 - (out - f), f, END - f, fi=0.8, fo=2.0, note="draft 3's folder waltz, laid so its gate (287.0 in the stem) is on the lights going out; carried through the hold")
c.write('src/flipbook/reel2.json', reel=2, label='FLIPBOOK reel 2 (rough)', start=START, end=END,
        about='The hundred curbs; the price and the folder in the one grammar of ruling 57. Written by compose_reel2.py.')
print(f'reel 2: {START} to {END} ({END - START:.2f} s)')
