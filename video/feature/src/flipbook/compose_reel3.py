#!/usr/bin/env python3
"""compose_reel3.py : writes src/flipbook/reel3.json, starting where reel2.json ends. The refusal in the ONE GRAMMAR of
ruling 57 ((1) the no acted out, (2) the rule plate under Y0801, (3) the door: the lights that do not fit go out, and
a wordless hold, (4) the count, Y0901, (5) the table steps down to 11, after the count); then What remains; then the
keys not taken, with the buyer's hands at their sides throughout. The earlier cut is kept as reel3_v1.json.
Run from video/feature/, after compose_reel2.py:  python3 src/flipbook/compose_reel3.py
"""
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from cuts import *
START = json.load(open('src/flipbook/reel2.json'))['end']
c = Cut(); fr, im, say = c.fr, c.im, c.say
def at(i, t0, phrase, guess, **k):
    o = offset(i, phrase, **k); return t0 + (o if o is not None else guess)

# THE NO
t = START
im(t, 'no_0.000.png', note='NO 1, the event, acted and wordless. Daylight pavement, close and high: the casters stand below the frame (as in the picture book\'s handshake)', caption='[no voice: the buyer asks]')
im(t + 2.5, 'no_1.400.png', note="the buyer holds out the mechanic's card")
im(t + 5.0, 'no_3.400.png', note='the hat does not move (five seconds over two panels; only a leaf moves)', caption='[the hat does not move: five seconds]')
im(t + 7.5, 'no_5.000.png', note='still it does not move; the arm tires and is put out again')
im(t + 10.0, 'no_6.750.png', note='the hat turns')
im(t + 11.2, 'no_7.250.png', note='and back: one shake', caption='[then it shakes, once]')
im(t + 12.4, 'no_7.900.png', note='the card comes down a little')
card = t + 15.5
fr(card, 338.1, note='the MECHANIC card (draft 3 at 5:38); the voice comes in')
a = card + 0.5; say('Y0801', a)
im(at('Y0801', a, 'A seller with a good car', 2.5), 'plate_mechanic.png', note='NO 2, the rule: the plate over the river', caption='the rule: how often each kind of seller minds a mechanic')
im(at('Y0801', a, 'One with something to hide', 6.5), 'plate_mechanic.png', crop=[0.4, 0.3, 0.6, 0.6], note='the plate, closer on the three kinds of wrong')
e = a + dur('Y0801', 10.5)
appr = r1(e + 0.5); door = appr + 4.5
fr(appr, 358.9, note='NO 3: the river comes to the workshop door. Nothing sounds (the score\'s own five seconds of digital zero)', caption='[no voice, no music]')
fr(door, 363.0, crop=[0, 0, 1, 0.79], note='the door: the lights that do not fit stop against it (counter cropped: mid-count)')
fr(door + 2.0, 366.0, crop=[0, 0, 1, 0.79], note='through the slit')
fr(door + 4.0, 388.0, note='the wordless hold on what is left')
v = r1(door + 8.0); say('Y0901', v)
fr(v - 0.3, 380.0, note='NO 4, the count: 546 lights', caption='546 of 10,000 left')
fr(at('Y0901', v, 'In eleven', 2.6), 383.0, note='in eleven of every hundred, a good car: the thin blue edge')
e = v + dur('Y0901')
k = r1(e + 0.8)
im(k, 'table_46.png', dissolve=0.6, note='NO 5: the table, as the folder left it, after the count')
im(k + 2.0, 'table_step12.png', note='pulled down'); im(k + 3.5, 'table_step14.png', note='pulled down', caption='[the table is pulled down]'); im(k + 5.0, 'table_step16.png', note='pulled down')
im(k + 6.5, 'table_11.png', push=0.03, note='the table at 11: the tow in the rain, and a lit window you have to look for', caption='the good car: 11 in 100')
# WHAT REMAINS
dark = r1(k + 11.5)
fr(dark, 393.0, crop=[0, 0, 1, 0.79], dissolve=1.0, note='true dark begins: 14.5 s, a held texture', caption='[true dark: a held note, no voice]')
fr(dark + 5.0, 399.0, crop=[0, 0, 1, 0.79], note='dark'); fr(dark + 10.0, 403.5, crop=[0, 0, 1, 0.79], note='dark')
lamp = r1(max(dark + 14.5, e + pause('Y0901', 17.0) - 4.5))
fr(lamp, 405.9, note='the street lamp comes on', caption='[the street lamp comes on]')
fr(lamp + 2.0, 409.0, note='the exposure opens'); fr(lamp + 4.0, 412.4, note='opened; the voice comes in')
y = lamp + 4.5; say('Y0902', y)
fr(y + 3.0, 420.0, push=0.03, note='which of those afternoons was mine')
fr(y + 6.5, 432.0, note="I only had to ask what I'd do in each one")
G = [g[1] for g in gaps('Y0902')] if (L.get('Y0902') or {}).get('wav') else []   # the take's pauses: the last six part the three questions and answers
W = [G[-5] - 0.1, G[-3] - 0.1, G[-1] - 0.1] if len(G) >= 6 else [9.8, 12.8, 15.7]
for o, src, note in zip(W, (438.2, 441.5, 445.0), ('a known fault? Walk away: the first strand turns white', 'hidden damage? Walk away: the second', 'something else? Walk away: the third; all three pass the line of stones')):
    fr(y + o, src, note=note)
e = y + dur('Y0902')
z = r1(e + pause('Y0902')); say('Y0903', z)
fr(z - 1.0, 455.0, crop=[0.1, 0.1, 0.8, 0.69], note="the white river, close (the draft's readout cropped off)")
fr(z + 2.0, 445.0, push=0.04, note='by how much')
im(at('Y0903', z, 'Eighty-nine', 5.5) - 0.5, 'table_11bars.png', dissolve=0.6, note='the table at 11 with the bar on both rows: walking clears it', caption='walk away: 89 in 100   ·   the bar: 85')
e = z + dur('Y0903')
im(e - 0.1, 'table_11bars.png', crop=[0, 0.5, 1, 0.5], note='the walk row and its bar, close')
# THE KEYS NOT TAKEN (wordless; hands at their sides)
h = r1(e + pause('Y0903', 4.0)); C = [0.08, 0.24, 0.6, 0.6]
im(h, 'curbC_stand.png', dissolve=1.0, note='THE KEYS. Shot K at night. Figures as back-lit silhouettes with their shadows. The buyer stands by the car, hands at their sides', caption='[night, at the curb]')
im(h + 3.5, 'curbC_keys.png', crop=C, note='the seller holds the keys out', caption='[the keys are held out]')
fr(h + 7.0, 463.9, note='the keys, close (draft 3 at 7:44)')
im(h + 10.0, 'curbC_keys.png', crop=C, push=0.04, note='held out, and not taken', caption='[and not taken]')
im(h + 14.0, 'curbC_step.png', crop=C, note='the buyer takes a step back from the car', caption='[a step back from the car]')
im(h + 17.5, 'curbC_walk.png', note='turns, and walks')
im(h + 20.5, 'curbC_rim.png', note='to the rim of the light', caption='[to the rim of the light]')
im(h + 24.0, 'curbC_rim.png', push=0.04, note='held at the rim; no music', caption='[air brakes]')
END = r1(h + 28.0)
c.music(362.5 - (door - START), START, v - START, note="draft 3's S08, laid so its five seconds of digital zero end on the door (362.5 in the stem)")
c.music(372.0, v, dark - v, fo=1.5, note='S08/S09: three players under the 546 line and the table')
c.music(388.0, dark, lamp - dark, under=20, fi=1.5, fo=0.5, note='the held texture for the dark, 20 LU under the voice level')
c.music(405.5, lamp, h - lamp, fi=0.3, fo=2.0, note='S09 from the lamp: the opening and its forte')
c.music(462.5, h, 20.5, under=16, fi=1.0, fo=4.0, note="S10's chord tail under the keys; nothing for the last 7.5 s, for the air brakes")
c.write('src/flipbook/reel3.json', reel=3, label='FLIPBOOK reel 3 (rough)', start=START, end=END,
        about='The no in the one grammar of ruling 57, What remains, the keys not taken. Written by compose_reel3.py.')
print(f'reel 3: {START} to {END} ({END - START:.2f} s)')
