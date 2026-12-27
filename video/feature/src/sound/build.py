"""build.py : place every designed sound in film time and write the two stems.

    python src/sound/build.py            (after: node src/sound/river_export.mjs; node src/sound/picture_export.mjs)

  out/sound/fx.wav          spot effects, the film's length (660 s from round three), stereo, 48 kHz, float
  out/sound/bg.wav          beds, the same
  out/sound/street_bed.wav  the stored street bed (laid twice, sample for sample)
  out/sound/cues.json, cues.md   every cue: time, stem, what it is, where it sits, how loud, and why

Times come from src/events.json (the clock, locked to the recorded voice). Positions, counts and the order of
the strike come from truth/lights.mjs (out/truth/lights.json). What the river does in each frame (light, strand
edges, exposure, every stop against paper and steel) comes from the picture's own state, src/river/state.js,
through river_export.mjs. Where the lens stands over the lot, where each lamp is, when each ending stops and when
each foot falls come from the lot unit and the picture book through picture_export.mjs (ruling 32: the sound
stands where the lens stands). Nothing is placed by hand that a file can place.
"""
import hashlib, inspect, json, os, sys, time
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import palette as P

EV = load_events(); LI = load_lights(); TR = load_track(); PT = load_picture()
BOOKB = {x['id']: x for x in json.load(open(os.path.join(ROOT, 'src', 'timeline.d', 'bookB.json')))['shots']}        # the drawn objects' own clocks (read-only)
PIC = {e['id']: e for e in EV['picture']}; SND = {e['id']: e for e in EV['sound']}; SHOT = {e['id']: e for e in EV['shots']}
COLS = TR['columns']; FRT = np.array([r[0] for r in TR['frames']]) / FPS
COL = {c: np.array([r[i] for r in TR['frames']], dtype=np.float64) for i, c in enumerate(COLS)}
W = LI['frame']['W']

# ------------------------------------------------------------------ levels (the whole balance, in one place)
LV = dict(
    street=-38.0,          # LUFS, the street bed (ungated K-weighted loudness of the whole bed)
    # the first telling is a picture book (ruling 27): its foley sits about 2 dB lighter than in round one
    air=-52.0,             # late-day air
    birds=-32.5,           # dBFS, peak of the bird layer (the near sparrow; the songbird sits about 8 dB under)
    rain=-32.0,            # LUFS: the voice names the rain 0.4 s into it and must stay 12 LU clear
    tone=-58.0,            # LUFS, room tone where the room is the subject (the stop, the returns of the three objects, the black)
    tone_low=-62.0,        # LUFS, room tone where it only keeps the track from being empty (ruling 30): the rewind, the page, the credits
    room_open=-58.0,       # LUFS, the room of the prologue: near silence, but a room
    lot_air=-51.0,         # LUFS, the air over the lot: the town a long way off, open air
    lot_drip=-41.0,        # dBFS peak of the nearest of the far drips on the wet ground
    weir_paper=-35.0,      # LUFS at the weir itself: the paper drumming in the current (it is 17 dB under this at first sight)
    tile=-27.0,            # dBFS peak of the loudest of the eighty-nine endings stopping
    spared_rain=-42.0,     # LUFS, the opened tile: rain on a raised bonnet
    spared_chain=-20.0,    # dBFS peak, the opened tile: the tow chain coming taut
    wiper=-33.0,           # dBFS peak, the wiper's one sweep in the rain shot
    echo=-9.0,             # dB re its level in the story: the three objects heard again beside the page (None: none)
    hum100=-36.0,          # LUFS, the hundred ballasts; the hiss and the water are derived from it by count
    lift_air=-43.0,        # LUFS, momentary maximum of the air of the lift
    lift_near=4.0,         # dB: the one lamp at the kerb, over what distance alone gives it, so that it starts where the street bed has it
    tag=-29.0,             # dBFS peak of the tick
    folder=-26.0, folder_close=-21.0,
    card=-27.0, slide=-39.0,
    key1=-14.5, key2=-21.0, key3=-11.0,
    stone=-17.0, release=-21.0, tap=-40.0,   # tap: momentary maximum of the whole flurry, LUFS
    steel=-27.0, step=-17.0,
)
ZEROS = [(z['sample0_48k'], z['sample1_48k']) for z in EV['digital_zero']]

fx = np.zeros((N_FILM, 2), dtype=np.float32)
bg = np.zeros((N_FILM, 2), dtype=np.float32)
CUES = []


def put(buf, x, t, gain=1.0):
    """Add stereo x to a stem with its first sample at film time t (whole samples)."""
    k = int(round(t * SR))
    x = np.asarray(x)
    if x.ndim == 1:
        x = np.stack([x, x], axis=1) * 0.7071
    m = min(len(x), N_FILM - k)
    buf[k:k + m] += (x[:m] * gain).astype(np.float32)
    return k


def cue(id, stem, t, what, t1=None, pan=None, level=None, space=None, source=None, bound=None, note=None):
    CUES.append({k: v for k, v in dict(id=id, stem=stem, t=round(t, 3), t1=None if t1 is None else round(t1, 3), f=int(round(t * FPS)),
                 what=what, pan=None if pan is None else round(float(pan), 2), level=level, space=space, source=source, bound=bound, note=note).items() if v is not None})


def peak_to(x, dbfs):
    return x * amp(dbfs) / np.abs(x).max()


def xpan(x):
    """Screen x (0..1920) to a pan position."""
    return float(np.clip((x / W * 2 - 1) * PAN_LIMIT, -PAN_LIMIT, PAN_LIMIT))


def gate(n, t0, cuts, edge_s=0.003):
    """A gain of 1 inside the intervals `cuts` [(a, b)] (film seconds) and 0 outside, for a layer that starts at t0."""
    g = np.zeros(n)
    e = n_of(edge_s)
    for a, b in cuts:
        i, j = max(0, int(round((a - t0) * SR))), min(n, int(round((b - t0) * SR)))
        if j <= i:
            continue
        g[i:j] = 1
        w = 0.5 - 0.5 * np.cos(np.pi * (np.arange(e) + 0.5) / e)
        g[i:i + e] *= w[:j - i][:e]
        g[j - e:j] *= w[::-1]
    return g


def cached(name, fn, deps=()):
    """Heavy layers are kept between runs, keyed by the source of what makes them."""
    src = ''.join(inspect.getsource(f) for f in (fn,) + tuple(deps)) + json.dumps(LV, sort_keys=True) + open(os.path.join(OUT, 'river_track.json')).read()[:200000]
    key = hashlib.sha256(src.encode()).hexdigest()[:16]
    os.makedirs(os.path.join(TMP, 'cache'), exist_ok=True)
    path = os.path.join(TMP, 'cache', f'{name}_{key}.npy')
    if os.path.exists(path):
        return np.load(path)
    for f in os.listdir(os.path.join(TMP, 'cache')):
        if f.startswith(name + '_'):
            os.remove(os.path.join(TMP, 'cache', f))
    t = time.time(); x = fn(); np.save(path, x)
    print(f'  rendered {name} in {time.time() - t:.0f} s')
    return x


def sstep(a, b, x):
    u = np.clip((x - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


# ================================================================== S00, S01, S11: a room, the street arriving, the street
BED_IN = 1.5


def street():
    bed = P.street_bed(21.0)
    bed = set_loud(bed, LV['street'])
    m = n_of(BED_IN)                                                              # the bed fades in from nothing over 1.5 s: room tone holds under that, and is part of the stored bed
    bed[:m] += set_loud(P.room_tone(m, 'bed-in'), LV['tone_low']) * (0.5 + 0.5 * np.cos(np.pi * np.arange(m) / m))[:, None]
    sf.write(os.path.join(OUT, 'street_bed.wav'), bed.astype(np.float32), SR, subtype='FLOAT')
    a, b = SND['s-street-bed-1'], SND['s-street-bed-2']
    n1 = n_of(a['t1'] - a['t0'])
    e1 = np.ones(n1); k = n_of(PIC['drift-in']['t0'] - a['t0'])               # holds to the drift-in, gone by the hand-over as the dusk opens to paper
    e1[k:] = 0.5 + 0.5 * np.cos(np.pi * np.arange(n1 - k) / (n1 - k))
    put(bg, bed[:n1] * e1[:, None], a['t0'])
    n2 = n_of(b['t1'] - b['t0'])
    e2 = np.ones(n2); m = n_of(BED_OUT); e2[-m:] = 0.5 + 0.5 * np.cos(np.pi * (np.arange(m) + 1) / m)
    put(bg, bed[:n2] * e2[:, None], b['t0'])
    car = b['t0'] + P.CAR_AT
    for s, e, extra in ((a, 'fades from %.1f to %.1f as the dusk gives way to the drawing' % (PIC['drift-in']['t0'], a['t1']), ' The far car would pass at %.1f: the bed has gone by then.' % (a['t0'] + P.CAR_AT)),
                        (b, 'held under the night and the one pool of light (ruling 39), and let go over its last %.1f s as the river comes out of the pool' % BED_OUT,
                         ' The one far car is nearest at %.1f, in the hold after the last line of the story (%.2f).' % (car, [n for n in EV['narration'] if n['t1'] < car][-1]['t1']))):
        cue(s['id'], 'bg', s['t0'], 'the street bed: a lamp ballast (110 Hz, high and left), traffic a long way off, one drip; room tone under its first 1.5 s, as it comes in', t1=s['t1'], level=f"{LV['street']} LUFS",
            space='lot', source='palette.street_bed, stored as out/sound/street_bed.wav', note='the same samples in both places; ' + e + '.' + extra)
        cue(s['id'] + '-drip', 'bg', s['t0'] + 5.7, 'the one drip (inside the stored bed)', pan=0.28, space='lot')
    cue('s-far-car', 'bg', car - 3.0, 'one car, a street away, passes (inside the stored bed): tyre wash on a wet road, right to left', t1=car + 3.0, space='lot, far',
        note='under the end of the last line and the two seconds of the pool that follow it; the only thing that moves in the last picture of the story')


BED_OUT = 1.2


def prologue():
    """S00 (ruling 42). Near silence: a room, from the first frame of black. Then, under the pool of light that
    opens behind the sentence, the street arrives: the ballast of Shot K's lamp and the town a long way off, from
    nothing, so slowly that it is there before it is noticed, and at the bed's own level by the cut to Shot K, so
    that the cut is a cut in picture only. Its hum is the stored bed's own lamp at the stored bed's own phase, so
    the hand-over to the stored bed (its first 1.5 s) is one lamp and not two."""
    ro, ar, b1 = SND['s-room-open'], SND['s-street-bed-0'], SND['s-street-bed-1']
    # the room
    t_out = PIC['prologue-type-goes']['t0']                                        # it has given way to the street by the time the type goes
    n = n_of(t_out - ro['t0'])
    t = ro['t0'] + np.arange(n) / SR
    e = np.sin(np.pi / 2 * np.clip(t / 0.5, 0, 1)) ** 2 * np.cos(np.pi / 2 * sstep(ar['t0'], t_out, t)) ** 2
    put(bg, set_loud(P.room_tone(n, 's-room-open'), LV['room_open']) * e[:, None], ro['t0'])
    cue('s-room-open', 'bg', ro['t0'], 'A ROOM: room tone, from the first frame of black; it is all there is under the sentence and the first of the voice', t1=t_out, level=f"{LV['room_open']} LUFS",
        space='a quiet room', source='palette.room_tone', note='rulings 30 and 42. Comes up over the first half second; from %.2f, as the pool of light opens, it gives way to the street and is gone by %.1f' % (ar['t0'], t_out))
    # the street arriving
    a0, cut, x0, x1 = ar['t0'], PIC['prologue-cut']['t'], b1['t0'], b1['t0'] + BED_IN
    n = n_of(x1 - a0); t = a0 + np.arange(n) / SR
    r = rng('street-arrives')
    f, u = P.lamp_hum('street', n, t0=a0 - x0)                                     # the stored bed's lamp, in step with the stored bed
    flut = 1 + 0.05 * slow_noise(r, n, 0.7) + 0.02 * slow_noise(r, n, 9)
    hum_c = f.astype(np.float64) * flut
    hum_u = (u.astype(np.float64) + 0.10 * P.lamp_buzz('street', n, a0 - x0)) * flut
    ballast = set_loud(np.stack([hum_c, hum_c], axis=1) * 0.7071 + to_stereo(hum_u, -0.42), -42.5)
    wash = set_loud(P.far_traffic(n, name='traffic-arrives', car_at=None), -41.5)
    k = amp(LV['street'] - loud(ballast + wash))
    rise = sstep(a0, cut - 0.5, t) ** 2                                            # from nothing, slowly; at the bed's level half a second before the cut
    w = 0.5 - 0.5 * np.cos(np.pi * np.clip((t - x0) / BED_IN, 0, 1))              # the stored bed's own fade-in
    y = k * (ballast * (rise * (1 - w))[:, None] + wash * (rise * np.sqrt(1 - w ** 2))[:, None])    # the lamp is one lamp: its two halves add as amplitudes; the wash as powers
    put(bg, y, a0)
    cue('s-street-bed-0', 'bg', a0, 'THE STREET ARRIVES: the ballast of Shot K\'s lamp and the town a long way off come up from nothing under the pool of light', t1=x1, level=f"reaches {LV['street']} LUFS at {cut - 0.5:.1f}",
        space='lot', source='palette.lamp_hum (the stored bed\'s lamp, in phase with it), palette.far_traffic', bound='prologue-pool, prologue-cut, s-street-bed-1',
        note='the cut to Shot K at %.1f is a cut in picture only; from %.1f to %.1f it hands over to the stored bed, lamp to the same lamp' % (cut, x0, x1))


# ================================================================== S02: the first telling
TAG_LOCAL = [PT['tagTickLocal']]                              # the drawn tag meets the glass once (src/scenes/bB_tag.js T_TICK)
TAG_CUT_IN = BOOKB['S05-tag']['offset']                       # S05 enters the tag shot here (src/timeline.d/bookB.json)
FOLDER_CUT_IN = BOOKB['S07-folder']['offset']                 # S07 enters the folder shot here: the cover lifts on the cut


def cabin(x, p):
    """Close, inside glass: two small reflections and nothing else."""
    y = np.zeros((len(x) + 400, 2))
    y[:len(x)] += to_stereo(x, p)
    y[144:144 + len(x)] += to_stereo(lp(x, 6000), -p) * amp(-13)
    y[330:330 + len(x)] += to_stereo(lp(x, 4000), p * 0.3) * amp(-18)
    return y


def first_telling():
    # late-day air and birds, from the moment the light starts to warm (15.0), cut by the rain, back under the years
    t0, rain0, rain1, t1 = PIC['drift-in']['t0'], SND['s-rain']['t0'], SND['s-rain']['t1'], PIC['end-card']['t']
    n = n_of(t1 - t0)
    air = set_loud(P.day_air(n), LV['air'])
    tt = t0 + np.arange(n) / SR
    env = sstep(t0, t0 + 7.5, tt) * (1 - sstep(PIC['season-4']['t0'], t1, tt))
    env *= np.where(tt >= rain1, amp(-4), 1.0)
    g = gate(n, t0, [(t0, rain0), (rain1, t1)])
    put(bg, air * (env * g)[:, None], t0)
    cue('s-day-air', 'bg', t0, 'late-day air: open air, a breeze that comes and goes', t1=t1, level=f"{LV['air']} LUFS", space='open air',
        note='fades in with the warm light %.1f to %.1f; cut by the rain; returns 4 dB lower under the years and is gone by the end card' % (t0, t0 + 7.5))
    dens = lambda t: float(sstep(0, 9, t)) * (1.0 if t0 + t < PIC['keys-received']['t0'] else 0.45)
    b, log = P.birds(rain0 - t0, dens)
    nb = len(b)
    put(bg, peak_to(b, LV['birds']) * gate(nb, t0, [(t0, rain0)])[:, None], t0)
    cue('s-birds', 'bg', t0, f'birds late in the day: an evening songbird (left, far), sparrows (right, near), a two-note bird (centre, farthest); {len(log)} phrases',
        t1=rain0, space='open air, scattered', source='palette.birds', note='thinner from %.1f (the keys, the door at dusk); cut by the rain' % PIC['keys-received']['t0'])
    for t, which in log:
        cue('s-bird', 'bg', t0 + t, f'bird: {which}')
    # the tag against the glass: once, where the drawn tag meets it, and the card shivering on its string after
    s = SHOT['S02.3']
    tick = peak_to(P.tag_tick(0), LV['tag'])
    shiver = P.paper_move('tag-shiver', 0.34, weight=0.8, bright=1.1, skew=0.25)
    shiver = shiver * amp(LV['tag'] - 15) / np.abs(shiver).max()
    one = np.zeros(n_of(0.45)); one[:len(tick)] += tick; k = n_of(0.03); one[k:k + len(shiver)] += shiver
    for use, start, end, off in (('1', s['t0'], s['t1'], 0.0), ('2', SHOT['S05.1']['t0'], SHOT['S05.1']['t1'], TAG_CUT_IN)):
        for i, lt in enumerate(TAG_LOCAL):
            t = round(start + lt - off, 3)                                         # (to the millisecond, so that the cue list's time is the sample it starts on)
            if start <= t < end - 0.05:
                p = 0.12
                put(fx, cabin(one, p), t)
                cue(f's-tag-tick-{use}-{i + 1}', 'fx', t, 'the tag ticks against the glass, once; the card shivers on its string', pan=p, level=f"{LV['tag']} dBFS peak", space='inside glass',
                    source='palette.tag_tick', bound='tag shot local time %.3f s (bB_tag.js T_TICK)' % lt, note='the same recording at the same local time in S02 and S05' if use == '2' else None)
    # the folder: lands, the cover lifts and falls open, two leaves turn, the air tries the last
    pages, marks = P.folder_pages()
    wet = lot(pages, 0.0, ground_ms=2.5, wall_ms=68, ground_db=-14, wall_db=-22)
    wet = wet * amp(LV['folder']) / np.abs(wet).max()
    s = SHOT['S02.4']
    put(fx, wet, s['t0'])
    for lt, what in marks:
        cue('s-paper-1', 'fx', s['t0'] + lt, 'paper: ' + what, pan=0.0, level=f"{LV['folder']} dBFS peak (whole recording)", space='lot, close', source='palette.folder_pages',
            bound='folder shot local time %.2f s' % lt)
    s7 = SHOT['S07.1']
    k0 = n_of(FOLDER_CUT_IN); seg = wet[k0:k0 + n_of(s7['t1'] - s7['t0'])] * amp(LV['folder_close'] - LV['folder'])
    put(fx, fade(seg, n_in=n_of(0.004), n_out=n_of(0.004)), s7['t0'])
    for lt, what in marks:
        if FOLDER_CUT_IN <= lt < FOLDER_CUT_IN + s7['t1'] - s7['t0']:
            cue('s-paper-close', 'fx', s7['t0'] + lt - FOLDER_CUT_IN, 'paper, close: ' + what, pan=0.0, level=f"{LV['folder_close']} dBFS peak", space='lot, close',
                source='the S02 recording from %.1f s in, 5 dB up' % FOLDER_CUT_IN, bound='folder shot local time %.2f s' % lt)
    # the card: one recording, laid twice; and its slide
    card = lot(P.card_on_paper(), 0.05, ground_ms=2.5, wall_ms=68, ground_db=-15, wall_db=-24)
    card = card * amp(LV['card']) / np.abs(card).max()
    slide = to_stereo(P.card_slides(PIC['card-slides']['t1'] - PIC['card-slides']['t0']), 0.05) * amp(LV['slide'])
    for use, lay, sl in (('1', SND['s-card-on-paper-1']['t'], PIC['card-slides']['t0']), ('2', SND['s-card-on-paper-2']['t'], PIC['card-slides-again']['t0'])):
        put(fx, card, lay); put(fx, slide, sl)
        cue(f's-card-on-paper-{use}', 'fx', lay, 'the card on paper, soft' + ('' if use == '1' else ': the same recording, now heard alone'), pan=0.05, level=f"{LV['card']} dBFS peak",
            space='lot, close', source='palette.card_on_paper')
        cue(f's-card-slides-{use}', 'fx', sl, 'the card slides back a hand\'s width: dry friction, very soft', t1=sl + 2.0, pan=0.05, level=f"{LV['slide']} dBFS peak",
            source='palette.card_slides', note='not named in the script; it is the card on paper still. Mute by LV["slide"] if unwanted')
    # the rain
    r = set_loud(P.rain(rain1 - rain0), LV['rain'])
    put(bg, r, rain0)
    cue('s-rain', 'bg', rain0, 'rain on glass, from inside the car, light: single drops on the roof and on the windscreen, the road far off', t1=rain1, level=f"{LV['rain']} LUFS", space='cabin',
        source='palette.rain', note='cut dry at each end (2 ms), no tail')
    wp = cabin(peak_to(P.wiper(WIPER[1] - WIPER[0]), LV['wiper']), 0.0)
    put(fx, wp, rain0 + WIPER[0])
    cue('s-wiper', 'fx', rain0 + WIPER[0], 'the wiper\'s one sweep: rubber on wet glass, up and back, and it parks', t1=rain0 + WIPER[1], pan=0.0, level=f"{LV['wiper']} dBFS peak", space='cabin',
        source='palette.wiper', bound='rain shot local 0.55 to 1.63 s (bC_rain.js)', note='not named in the script: the picture has one sweep, and a sweep with no sound is a drawing of a wiper. One level: LV["wiper"]')


WIPER = (0.55, 1.63)                                           # the one sweep, in the rain shot's own seconds (src/scenes/bC_rain.js)


# ================================================================== the keys: one object, three times
def keys():
    dry = P.key_touch()
    k1 = lot(dry, 0.06, ground_ms=4.0, wall_ms=70, ground_db=-13, wall_db=-21)
    put(fx, peak_to(k1, LV['key1']), EV['key_sounds'][0]['t'])
    cue('s-key-1', 'fx', EV['key_sounds'][0]['t'], 'KEY SOUND 1 OF 3: the keys touch each other once, hanging in the sun', pan=0.06, level=f"{LV['key1']} dBFS peak", space='lot, close, dry',
        source='palette.key_touch')
    far = lp(dry, 7500)                                                           # the same touch, a long way off: air has taken a little of the top
    k2 = hall(to_stereo(far, -0.1), wet_db=-3.0, dry_db=-7.0, predelay_ms=0.0, lowcut=1200.0)
    put(fx, peak_to(k2, LV['key2']), EV['key_sounds'][1]['t'])
    cue('s-key-2', 'fx', EV['key_sounds'][1]['t'], 'KEY SOUND 2 OF 3: the same touch, unseen, over the water', pan=-0.1, level=f"{LV['key2']} dBFS peak", space='the hall: more room than source',
        source='palette.key_touch, the same samples through distance and the hall', note='its tail (about 2 s) is the only effect in the film that rings in the hall')
    k3 = lot(P.keys_on_metal(), 0.04, ground_ms=1.5, wall_ms=70, ground_db=-16, wall_db=-22)
    put(fx, peak_to(k3, LV['key3']), EV['key_sounds'][2]['t'])
    cue('s-key-3', 'fx', EV['key_sounds'][2]['t'], 'KEY SOUND 3 OF 3: the same keys let go onto the bonnet; the last time they are heard', pan=0.04, level=f"{LV['key3']} dBFS peak", space='lot, close, dry',
        source='palette.keys_on_metal', note='the same partials as key 1, damped to a quarter by the steel they lie on, over the bonnet\'s own low knock')


# ================================================================== room tone
Z1 = EV['digital_zero'][0]
# id, from, to, level, fade in s, fade out s, glide to tone_low over the last s (or 0), why
TONE_SPANS = [('s-room-tone-1', PIC['season-4']['t0'], Z1['t0'], 'tone', PIC['end-card']['t'] - PIC['season-4']['t0'], 0.002, 0,
               'comes up under the last of the years as the air goes, lies under The End, and is all there is when the film stops (ruling 30); the voice is then dry over it; cut by the first digital zero'),
              ('s-room-tone-rewind', Z1['t1'], PIC['lift']['t0'] + 1.5, 'tone_low', 0.08, 1.5, 0, 'ruling 30: under the rewind and Shot K (no street sound); gives way to the lamp and the air of the lift'),
              ('s-room-tone-tag', SHOT['S05.1']['t0'], SHOT['S05.1']['t1'], 'tone', 0.02, 0.02, 0, 'under the tag, drained to grey (the hum and the air of the lot are cut)'),
              ('s-room-tone-folder', SHOT['S07.1']['t0'], SHOT['S07.1']['t1'], 'tone', 0.02, 0.02, 0, 'under the folder, drained to grey (the water is cut)'),
              ('s-room-tone-card', SHOT['S07.7']['t0'], SHOT['S08.1']['t1'], 'tone', 0.02, 0.02, 0, 'under Shot K (no street sound) and the card'),
              ('s-room-tone-2', SHOT['S10.1']['t0'], SND['s-room-tone-2']['t1'], 'tone', 0.02, 0.02, 3.0, 'under the keys, the tiles, the footsteps, the black, the sentence and the title; sinks 4 dB in its last 3 s to meet the tone the street bed comes in over'),
              ('s-room-tone-page', SND['s-street-bed-2']['t1'] - BED_OUT, FILM_S, 'tone_low', BED_OUT, PIC['final-fade']['t1'] - PIC['final-fade']['t0'], 0,
               'rulings 30 and 45: under the page and the credits, so that the track is at zero twice only; comes up as the street bed is let go and goes with the picture\'s last twelve frames')]


def tones():
    for id, a, b, lev, fi, fo, glide, why in TONE_SPANS:
        n = n_of(b - a)
        x = set_loud(P.room_tone(n, id), LV[lev])
        t = np.arange(n) / SR
        e = np.sin(np.pi / 2 * np.clip(t / fi, 0, 1)) ** 2 * np.sin(np.pi / 2 * np.clip((b - a - t) / fo, 0, 1)) ** 2
        if glide:
            e = e * amp((LV['tone_low'] - LV[lev]) * sstep(b - a - glide, b - a, t))
        put(bg, x * e[:, None], a)
        cue(id, 'bg', a, 'room tone' + (', very low' if lev == 'tone_low' else ''), t1=b, level=f"{LV[lev]} LUFS", space='a quiet room', source='palette.room_tone', note=why)
    st = SND['s-nothing-stop']
    cue('s-nothing-stop', 'bg', st['t0'], 'THE FILM STOPS: nothing sounds but the room tone already lying under The End', t1=st['t1'], level=f"{LV['tone']} LUFS", space='a quiet room',
        source='the samples of s-room-tone-1', note='not one of the two digital zeros')


# ================================================================== S04 to S06: a hundred ballasts, the strike, hum into hiss
LOT_T0, LOT_T1 = PIC['lift']['t0'], PIC['lights-let-go']['t0']
CTRL = 240
GROUPS = 10                                                                      # the hum breaks up in ten pan positions (column pairs)
KSTRAND = [(500, 1800), (900, 3400), (1700, 6200), (3200, 11000)]                # the four strands' bands, blue to amber (Hz)
KWHITE = (450, 11000)
# THE LOT IS A PLACE (ruling 32). The sound stands where the lens stands. A lamp's hum falls with its distance from
# the lens as distance to the power D_POW. 0.6 and not 1: Shot K stands 21 m from its lamp and the crane about 270 m
# from the lot, and at 0.6 the nearest lamp heard from Shot K's place is 13 dB over one lamp of the hundred heard
# from the crane, which is what the street bed's own ballast is. One law, and the two ends of the lift agree.
# From the crane the near row is 243 m off and the far row 301 m: near lamps are 1.1 dB over far ones.
D_POW = 0.6
RIDE = 0.55                                                                      # share (in dB) of the lot's overall rise among the lamps that is ridden back
BUZZ_AIR = 0.024                                                                 # dB a metre: the air takes the lamination buzz (1.4 to 5 kHz) long before it takes the hum
LAMP_WARM = 1.3                                                                  # seconds a lamp takes to come on in the lift (src/scenes/kA_lift.js WARM)
_PF = np.array(PT['frames']); PFT = _PF[:, 0] / FPS
HEADS = np.array([l['head'] for l in PT['lamps']]); CRANE_EYE = np.array(PT['crane']['eye'])
D_CRANE = np.linalg.norm(HEADS - CRANE_EYE, axis=1)
D_REF = np.mean(D_CRANE ** (-2 * D_POW)) ** (-1 / (2 * D_POW))                   # the distance at which a lamp counts as exactly one: the hundred, from the crane, are a hundred


def _ctrl(n_s, t0):
    tc = t0 + np.arange(int(n_s * CTRL) + 2) / CTRL
    return tc, {c: np.interp(tc, FRT, COL[c]) for c in ('resolve', 'flow', 'exposure', 'white1', 'white2', 'white3', 'sx0', 'sx1', 'sx2', 'sx3', 'sx4', 'sxBar', 'height', 'markY')}


def lens(tc):
    """The lens over the lot at control times: eye, forward, right (unit), and how far the lamps have resolved into lights."""
    I = lambda j: np.interp(tc, PFT, _PF[:, j])
    unit = lambda v: v / np.linalg.norm(v, axis=1)[:, None]
    return np.stack([I(1), I(2), I(3)], 1), unit(np.stack([I(4), I(5), I(6)], 1)), unit(np.stack([I(7), I(8), I(9)], 1)), I(10)


def place(eye, fwd, right, p):
    """A point of the lot as the lens has it: distance (m) and pan (where it stands across the frame; held at the
    frame's edge when it is out of frame or behind the lens)."""
    q = p[None, :] - eye
    d = np.linalg.norm(q, axis=1); z = (q * fwd).sum(1); x = (q * right).sum(1)
    return d, np.clip(x / np.maximum(z, 0.15 * d) / PT['tan'][0], -1, 1) * PAN_LIMIT


def crane_place(p):
    d, pan = place(CRANE_EYE[None, :], np.array(PT['crane']['fwd'])[None, :], np.array(PT['crane']['right'])[None, :], np.asarray(p, dtype=np.float64))
    return float(d[0]), float(pan[0])


def lamp_gains():
    """Per lamp, at control rate, from the lift to the lights letting go: how loud it is and where it sits, from where
    the lens stands (src/lot/geom.js, src/scenes/kA_lift.js) and the picture's own strike. Also each lamp's distance."""
    tc = LOT_T0 + np.arange(int((LOT_T1 - LOT_T0) * CTRL) + 2) / CTRL
    eye, fwd, right, res = lens(tc)
    strike_t0 = PIC['gate-1-strike']['t0']; f8 = 8 / FPS
    pb = tc - PIC['blue-pulse']['t']
    pulse = np.where((pb > 0) & (pb < 0.5), sstep(0, 0.125, pb) * (1 - sstep(0.125, 0.5, pb)), 0)
    rq = rng('quarter-flicker')
    flick = slow_noise(rq, len(tc) * (SR // CTRL), 13)[::SR // CTRL][:len(tc)]
    lift1 = PIC['lift']['t1']
    G, PAN, D = [], [], []
    for l, pl in zip(LI['lamps'], PT['lamps']):
        d, pan = place(eye, fwd, right, HEADS[l['lamp']])
        g = (D_REF / d) ** D_POW
        if l['lamp'] == PT['you']:
            g = np.where(tc < lift1, np.minimum(g, 1.0), g)                       # through the lift this kerb's lamp is the near ballast (lift()), over its one voice of the hundred
            g = g * sstep(LOT_T0, LOT_T0 + 0.35, tc)
        else:
            g = g * sstep(pl['on'], pl['on'] + LAMP_WARM, tc)                    # the others come on one by one as the lot is found (the picture's own moments)
        u = np.clip((tc - (strike_t0 + l['strike'] * 12 / FPS)) / f8, 0, 1)
        light = 1 - (1 - l['lit']) * u ** 3                                      # the picture's own curve: 1 - strike(u)
        g = g * np.sqrt(light)
        if l['kind'] == 0 and l['lit'] == 1:
            g = g * (1 + (np.sqrt(2) - 1) * pulse)                               # the blue pulse: one stop, up in 3 frames, gone in 12
        if l['quarter']:
            g = g * (1 + 0.32 * np.clip(flick, -2, 2) * (u >= 1))                # one lamp is not quite out: its arc is unsteady
        G.append(g); PAN.append(pan); D.append(d)
    G = np.array(G); PAN = np.array(PAN); D = np.array(D)
    # As the lamps give way to their lights (the step back), where the lens stands stops counting: ten thousand
    # lights are the count and nothing else. The distance law is let go in proportion, so the hiss ends as 37.25.
    # THE RIDE. Between lamp and lamp the distance law is kept whole; the level of the whole lot is ridden as a
    # recordist rides it, by RIDE of what the law would add (in dB), so that standing among the lamps is closer
    # and fuller but not twice as loud. From the crane the ride is nothing: there the level is the count.
    rms = np.sqrt(np.mean(((D_REF / D) ** D_POW) ** 2, axis=0))
    G = G * rms[None, :] ** (-np.maximum(RIDE, sstep(0.0, 1.0, res)))
    return tc, {'resolve': res}, G, PAN, D


def lamp_coefs():
    """Each lamp's partials as complex numbers (level and phase), fundamental in the centre, the rest where the lamp
    stands in the crane's frame. All hundred hum at exactly 110 Hz: one soft hum. Their phases are then set so that,
    from the crane, the hum's loudness IS the count, not merely on average: the hundred sum to a hundred lamps' power
    and the survivors of the price to 37.25 lamps' power, in every partial (the struck lamps are turned to stand at
    right angles to the rest). The crane is where the strike is seen from."""
    lamps = LI['lamps']; H = len(P.HUM_DB)
    kg = k_gain(P.F0 * np.arange(1, H + 1))
    fam = amp(P.HUM_DB); fam = fam / np.sqrt(np.sum(kg * fam ** 2 / 2))           # the family's partials, unit K-weighted power
    C = np.zeros((len(lamps), H), dtype=np.complex128)
    for l in lamps:
        a, ph, _ = P.lamp_partials(f"lot{l['lamp']}")
        C[l['lamp']] = a * np.exp(1j * ph)
    gc = (D_REF / D_CRANE) ** D_POW                                                # each lamp's gain from the crane (mean square 1)
    th = (np.array([crane_place(h)[1] for h in HEADS]) + 1) * np.pi / 4
    w = np.sqrt(np.array([l['lit'] for l in lamps]))                               # amplitude after the price: 1, 0.5 or 0
    keep = w > 0; gone = ~keep
    for h in range(H):
        pl, pr = (gc * 0.7071, gc * 0.7071) if h == 0 else (gc * np.cos(th), gc * np.sin(th))
        power = lambda c: abs(np.sum(c * pl)) ** 2 + abs(np.sum(c * pr)) ** 2
        C[keep, h] *= np.sqrt(np.sum(w ** 2) * fam[h] ** 2 / power(C[:, h] * w))   # the survivors: 37.25 lamps' power
        A = C[:, h] * w; B = C[:, h] * (1 - w)                                     # what stays, what the price removes
        X = np.conj(np.sum(A * pl)) * np.sum(B * pl) + np.conj(np.sum(A * pr)) * np.sum(B * pr)
        rot = np.exp(1j * (np.pi / 2 - np.angle(X)))                              # no cross term: the two parts add as powers
        s2 = np.sqrt((len(lamps) - np.sum(w ** 2)) * fam[h] ** 2 / power(B))
        C[gone, h] *= s2 * rot
        # the quarter lamp keeps its own phase; what is left of the cross term is closed by one more scaling of the struck
        for _ in range(20):
            C[gone, h] *= np.sqrt(len(lamps) * fam[h] ** 2 / power(C[:, h])) ** 0.5
        assert abs(power(C[:, h]) / (len(lamps) * fam[h] ** 2) - 1) < 0.02 and abs(power(C[:, h] * w) / (np.sum(w ** 2) * fam[h] ** 2) - 1) < 1e-6
    return C


def lot_hum():
    """A hundred ballasts as one soft hum, each lamp at its column, each going out on its own frame of the strike.
    The sum over lamps is taken at control rate, partial by partial, and each partial is then one oscillator."""
    n = n_of(LOT_T1 - LOT_T0)
    tc, c, G, PAN, D = lamp_gains()
    ta = LOT_T0 + np.arange(n) / SR
    C = lamp_coefs(); H = C.shape[1]
    ba = amp(np.clip(-BUZZ_AIR * (D - D_CRANE.mean()), -12, 8))                   # the buzz of a near lamp is heard; a far lamp is only its hum
    keep = np.cos(np.pi / 2 * sstep(0.0, 0.3, c['resolve']))                      # the lamps' own hum gives way as they resolve into lights
    nc = len(tc)
    EL = np.zeros((H, nc), dtype=np.complex128); ER = np.zeros((H, nc), dtype=np.complex128)
    colg = np.zeros((LI['lot']['cols'], nc)); colp = np.zeros((LI['lot']['cols'], nc))
    for l in LI['lamps']:
        i = l['lamp']; r = rng(f'lamp-life:{i}')
        m = nc * (SR // CTRL)
        wander = (1 + 0.11 * slow_noise(r, m, 0.3)[::SR // CTRL][:nc]) * np.exp(0.22j * slow_noise(r, m, 0.25)[::SR // CTRL][:nc])   # each lamp breathes a little on its own
        g = G[i] * keep * wander
        colg[l['col']] += np.abs(g * ba[i]) ** 2; colp[l['col']] += np.abs(g * ba[i]) ** 2 * PAN[i]
        th = (PAN[i] + 1) * np.pi / 4
        EL[0] += C[i, 0] * g * 0.7071; ER[0] += C[i, 0] * g * 0.7071
        EL[1:] += C[i, 1:, None] * (g * np.cos(th))[None, :]; ER[1:] += C[i, 1:, None] * (g * np.sin(th))[None, :]
    out = np.zeros((n, 2), dtype=np.float32)
    z = np.exp(2j * np.pi * P.F0 * ta); zh = np.ones(n, dtype=np.complex128)
    for h in range(H):
        zh = zh * z
        for ch, E in ((0, EL), (1, ER)):
            e = np.interp(ta, tc, E[h].real) + 1j * np.interp(ta, tc, E[h].imag)
            out[:, ch] += (e * zh).imag.astype(np.float32)
    for col in range(LI['lot']['cols']):                                          # lamination buzz, one voice a column
        g = np.interp(ta, tc, np.sqrt(colg[col])).astype(np.float32)
        th = ((np.interp(ta, tc, colp[col] / np.maximum(colg[col], 1e-12)) + 1) * np.pi / 4).astype(np.float32)     # the street's place in the frame, as the lens moves
        bz = P.lamp_buzz(f'col{col}', n, LOT_T0) * g * 0.09
        out[:, 0] += bz * np.cos(th); out[:, 1] += bz * np.sin(th)
    return out


def lamp_unit():
    """The amplitude that gives one lamp its share of LV['hum100']. Every lamp voice, every group of the breaking hum
    and every source of the water is made with unit K-weighted power, so a hundred independent lamps at this
    amplitude are the hundred's loudness by construction, and every later level is a count."""
    return amp(LV['hum100'] + 0.691) / np.sqrt(100.0)


def strand_filters():
    """The four strand bands and the white band as (sos, gain), each scaled to unit K-weighted power for white noise in."""
    from scipy import signal as sg
    r = rng('strand-cal'); x = r.standard_normal(SR * 4)
    out = []
    for lo, hi in KSTRAND + [KWHITE]:
        sos = sg.butter(2, [lo, hi], 'bandpass', fs=SR, output='sos')
        y = sg.sosfilt(sos, x)
        out.append((sos, 1 / np.sqrt(np.mean(k_weight(y)[SR:] ** 2))))
    return out


def hiss_shape(f):
    """Amplitude spectrum of the levelled-lot water at rest: the four strand bands in the proportions of the lit lights."""
    from scipy import signal as sg
    cnt = np.array(LI['count'][1], dtype=np.float64)
    p = np.zeros(len(f))
    for (sos, g), c in zip(strand_filters()[:4], cnt):
        w, h = sg.sosfreqz(sos, worN=f, fs=SR)
        p += c * (g * np.abs(h)) ** 2
    return np.sqrt(p / cnt.sum())


def hum_to_hiss():
    """206.5 to 213.5: the hum breaks up. Each partial of the hum is one line while a lamp is one thing; as the
    lamp resolves into a hundred lights the line broadens into a band of noise (a hundred sources no longer in
    step), and the bands rise through the spectrum until they meet as a fine dry hiss. Driven by the picture's
    `resolve`. Returned with unit K-weighted power per lamp, like the hum."""
    t0, t1 = PIC['pull-back']['t0'], PIC['lights-let-go']['t0']
    n = n_of(t1 - t0)
    ta = t0 + np.arange(n) / SR
    tcl, c, G, PAN, _ = lamp_gains()
    r = np.interp(ta, tcl, c['resolve'])
    H = int(16000 / P.F0)
    fh = P.F0 * np.arange(1, H + 1)
    a_hum = amp(np.concatenate([P.HUM_DB, P.HUM_DB[-1] - 3.5 * np.arange(1, H - len(P.HUM_DB) + 1)]))
    a_his = hiss_shape(fh) * np.sqrt(2 * P.F0 / (SR / 2))                         # a band 110 Hz wide of white noise of unit variance
    K = k_gain(fh)
    a_hum = a_hum / np.sqrt(np.sum(K * a_hum ** 2 / 2)); a_his = a_his / np.sqrt(np.sum(K * a_his ** 2 / 2))
    rr = np.linspace(0, 1, 41)
    A = np.sqrt(np.outer(1 - rr, a_hum ** 2) + np.outer(rr, a_his ** 2))          # the hiss comes up everywhere at once as the hum's partials go: no sweep, no riser
    A /= np.sqrt(np.sum(K * A ** 2 / 2, axis=1))[:, None]                         # and keeps its K-weighted power all the way
    mix = sstep(0.0, 0.6, r)                                                      # share of each line that has become noise: first the lines fatten
    coh = np.sqrt(1 - mix ** 2)
    wide = sstep(0.3, 1.0, r)                                                     # then the bands widen until they meet
    climb = sstep(0.1, 0.9, r)                                                    # and the energy climbs from the hum's partials to the hiss
    from scipy import signal as sg
    nc = int((t1 - t0) * 480) + 8; tn = t0 + np.arange(nc) / 480
    lp6 = sg.butter(2, 6, fs=480, output='sos'); lp55 = sg.butter(4, 55, fs=480, output='sos')
    z = np.exp(2j * np.pi * P.F0 * ta)
    lamps = LI['lamps']; out = np.zeros((n, 2))
    grp = lambda col: col * GROUPS // LI['lot']['cols']
    for g in range(GROUPS):
        mine = [l for l in lamps if grp(l['col']) == g]
        g2 = np.sum([G[l['lamp']] ** 2 for l in mine], axis=0)
        if g2.max() <= 0:
            continue
        w = np.maximum(g2, 1e-12)
        pan_c = np.sum([G[l['lamp']] ** 2 * PAN[l['lamp']] for l in mine], axis=0) / w
        ga = np.sqrt(np.interp(ta, tcl, g2)); p = np.interp(ta, tcl, pan_c)
        rg = rng(f'hiss:{g}')
        sig = np.zeros(n); zh = np.ones(n, dtype=np.complex128)
        for h in range(H):
            zh = zh * z
            x = rg.standard_normal((2, nc)) + 1j * rg.standard_normal((2, nc))
            n6 = sg.sosfiltfilt(lp6, x[0]); n55 = sg.sosfiltfilt(lp55, x[1])
            n6 /= np.sqrt(np.mean(np.abs(n6) ** 2)); n55 /= np.sqrt(np.mean(np.abs(n55) ** 2))
            n6a = np.interp(ta, tn, n6.real) + 1j * np.interp(ta, tn, n6.imag)
            n55a = np.interp(ta, tn, n55.real) + 1j * np.interp(ta, tn, n55.imag)
            nz = (1 - wide) * n6a + wide * n55a
            nz /= np.sqrt((1 - wide) ** 2 + wide ** 2)
            e = coh * np.exp(1j * rg.uniform(0, 2 * np.pi)) + mix * nz
            ah = np.interp(climb, rr, A[:, h])
            sig += ah * (e * zh).imag
        th = (p + 1) * np.pi / 4
        out[:, 0] += sig * ga * np.cos(th); out[:, 1] += sig * ga * np.sin(th)
    s = sstep(0.0, 0.3, r)
    return hp(out * np.sin(np.pi / 2 * s)[:, None], 75, 4).astype(np.float32)


# ================================================================== S06 to S09: water made only of that hiss
WAT_T0, WAT_T1 = PIC['lights-let-go']['t0'] - 1.0, SHOT['S09.6']['t1']          # 212.5 .. 442.5
SUBS = 5                                                                         # sources across each strand


def strand_counts(tc):
    """Lit lights of each kind at control times, from the picture's own stops (each takes 8 frames to go to an ember)."""
    cnt = np.tile(np.array(LI['count'][1], dtype=np.float64)[:, None], (1, len(tc)))
    stops = [(s['kind'], s['t']) for s in TR['paper'] + TR['steel']]             # the few that tick against the steel pass in the end: they are never lost
    f8 = 8 / FPS
    for k in range(4):
        ts = np.sort([t for kk, t in stops if kk == k])
        # each stop removes a light linearly over 8 frames: the sum of ramps, by two cumulative counts
        grid = np.linspace(0, f8, 9)[1:]
        lost = np.mean([np.searchsorted(ts, tc - d, side='right') for d in grid], axis=0)
        cnt[k] -= lost
    return cnt


WATER_TRIM = amp(0.6)  # measured: the water as built sat 0.6 dB under its count (qc.py), and is trimmed to it
RHO = 0.45            # share of a strand's power carried by its drops when the water runs at full flow
KAPPA = 0.012         # drops a second for each lit light at full flow: 45 a second for 3,725, 6.5 for 546


def water():
    """Moving water made only of the hiss. Each strand is five sources of noise spread across its width on screen,
    in the strand's own band. When the water runs, three things move it, all of them the hiss and nothing else:
      the current   each source swells and sinks a few dB, and the swell crosses the strand from source to source;
      the drops     short pieces of the hiss heard through a narrow resonance that rises as it sounds (a cavity
                    closing): one drop is one lit light catching, so their number is the count of lit worlds;
      the count     the level is the number of lit worlds times the exposure, as power.
    A strand that gives up its hue to white has its band opened to white. At rest (before the run, and once the
    exposure opens and no light moves) it is the still hiss again, with a few drops."""
    from scipy import signal as sg
    n = n_of(WAT_T1 - WAT_T0)
    ta = WAT_T0 + np.arange(n) / SR
    tc, c = _ctrl(WAT_T1 - WAT_T0, WAT_T0)
    cnt = strand_counts(tc)
    move_c = np.maximum(c['flow'], 0.2 * sstep(PIC['exposure-opens']['t0'] - 3, PIC['exposure-opens']['t0'], tc))
    move = np.interp(ta, tc, move_c)
    expo = c['exposure']
    edges = np.stack([c['sx0'], c['sx1'], c['sx2'], c['sx3'], c['sx4']])       # the banks and the strand boundaries where the lens has them, on its marked row: a narrows is narrow in the ear too
    white = [np.zeros(len(tc)), c['white1'], c['white2'], c['white3']]
    filt = strand_filters()
    out = np.zeros((n, 2), dtype=np.float32)
    i_w0 = n_of(PIC['walk-away-orange']['t0'] - 1.0 - WAT_T0)
    still = np.sqrt(1 - RHO * move)
    CUR = 4.5 / 8.686                                                             # the current: about 4.5 dB of swell (one sigma)
    for k in range(4):
        (sos, gk), (wsos, gw) = filt[k], filt[4]
        lo, hi = KSTRAND[k]
        rk = rng(f'water:{k}')
        cur = slow_noise(rk, n, 1.3)
        for j in range(SUBS):
            r = rng(f'water:{k}:{j}')
            x = r.standard_normal(n)
            col = sg.sosfilt(sos, x) * gk
            if k > 0:                                                             # the turn to white: the same noise through the open band
                wv = sg.sosfilt(wsos, x[i_w0:]) * gw
                w = np.interp(ta[i_w0:], tc, white[k])
                col[i_w0:] = (1 - w) * col[i_w0:] + w * wv
                col[i_w0:] /= np.sqrt((1 - w) ** 2 + w ** 2 + 2 * w * (1 - w) * 0.6)   # the two are partly the same signal
            s = 0.75 * np.roll(cur, n_of(0.11 * j)) + 0.55 * slow_noise(r, n, 3.2)
            cm = CUR * move
            env = np.exp(cm * s - cm ** 2 * (0.75 ** 2 + 0.55 ** 2))              # mean square stays 1 whatever the depth
            xs = edges[k] + (j + 0.5) / SUBS * (edges[k + 1] - edges[k])
            p = np.interp(ta, tc, np.clip((xs / W * 2 - 1) * PAN_LIMIT, -PAN_LIMIT, PAN_LIMIT))
            a = np.interp(ta, tc, np.sqrt(np.maximum(cnt[k], 0) / 100.0 / SUBS * expo))     # in lamps: a hundred lights are one lamp
            sig = col * env * still * a
            th = (p + 1) * np.pi / 4
            out[:, 0] += (sig * np.cos(th)).astype(np.float32); out[:, 1] += (sig * np.sin(th)).astype(np.float32)
        # the drops of this strand
        rate = KAPPA * np.maximum(cnt[k], 0) * move_c
        lam = np.concatenate([[0], np.cumsum(rate[:-1]) / CTRL])
        m = rk.poisson(lam[-1])
        times = np.interp(np.sort(rk.uniform(0, lam[-1], m)), lam, tc)
        ag = np.sqrt(RHO * SR / (100.0 * KAPPA))
        for t in times:
            dur = rk.uniform(0.018, 0.060); g = int(dur * SR)
            f0 = lo * (hi / lo) ** rk.uniform(0.05, 0.95)
            u = np.arange(g) / g
            f = f0 * (1 + rk.uniform(0.08, 0.32) * u ** 1.5)
            # a piece of hiss through a resonance of Q about 20: noise 1/20 of f0 wide, riding the rising centre
            nb = max(4, int(g * f0 / 20 / SR * 2) + 2)
            z = rk.standard_normal(nb) + 1j * rk.standard_normal(nb)
            zz = np.interp(u * (nb - 1), np.arange(nb), z.real) + 1j * np.interp(u * (nb - 1), np.arange(nb), z.imag)
            ea = max(8, int(0.1 * g))                                             # a bubble speaks at once and dies away: a tenth of its length to rise, the rest an exponential (40 dB)
            en = np.exp(-4.6 * u); en[:ea] *= np.sin(np.pi / 2 * np.arange(ea) / ea) ** 2; en[-ea:] *= np.cos(np.pi / 2 * (np.arange(ea) + 1) / ea) ** 2
            gr = (zz * np.exp(2j * np.pi * np.cumsum(f) / SR)).real * en
            gr /= np.sqrt(k_gain(f0 * 1.1)[0] * np.sum(gr ** 2))                  # unit K-weighted energy
            b = min(1.8, np.exp(rk.normal(0, 0.5) - 0.25))                        # E[b^2] = 1, less the few it would make too loud
            i = int((t - WAT_T0) * SR)
            if i + g >= n:
                continue
            ex = np.sqrt(np.interp(t, tc, expo))
            xg = np.interp(t, tc, edges[k]) + rk.uniform(0.04, 0.96) * (np.interp(t, tc, edges[k + 1]) - np.interp(t, tc, edges[k]))
            l_, r_ = pan_lr(xpan(xg))
            out[i:i + g, 0] += (gr * (ag * b * ex * l_)).astype(np.float32); out[i:i + g, 1] += (gr * (ag * b * ex * r_)).astype(np.float32)
    return hp(out, 220, 4).astype(np.float32)                                     # a fine, dry hiss has no rumble in it


def water_cuts():
    return [(WAT_T0, SHOT['S07.1']['t0']), (SHOT['S07.2']['t0'], SHOT['S07.7']['t0']), (SHOT['S08.2']['t0'], ZEROS[1][0] / SR), (ZEROS[1][1] / SR, WAT_T1)]


def lot_and_river():
    hum = cached('lot_hum', lot_hum, (lamp_gains, lamp_coefs, lens, place, P.lamp_buzz, P.lamp_partials))
    ref = unit = lamp_unit()
    n = len(hum)
    tag = SHOT['S05.1']
    g = gate(n, LOT_T0, [(LOT_T0, tag['t0']), (tag['t1'], LOT_T1)])
    put(bg, hum * (ref * g)[:, None], LOT_T0)
    tr = cached('hum_to_hiss', hum_to_hiss, (lamp_gains, lens, place, hiss_shape, strand_filters))
    wat = cached('water', water, (strand_counts, strand_filters, _ctrl))
    t0 = PIC['pull-back']['t0']
    nt = len(tr); tt = t0 + np.arange(nt) / SR
    x = sstep(WAT_T0, LOT_T1, tt)                                                 # the last second before they run: the hiss hands over to the water at rest
    put(bg, tr * (unit * np.cos(np.pi / 2 * x))[:, None], t0)
    nw = len(wat); tw = WAT_T0 + np.arange(nw) / SR
    z1 = ZEROS[1][1] / SR
    gw = gate(nw, WAT_T0, water_cuts()) * np.sin(np.pi / 2 * sstep(WAT_T0, LOT_T1, tw)) * sstep(z1, z1 + 0.75, np.where(tw >= z1, tw, 1e9))
    put(bg, wat * (unit * WATER_TRIM * gw)[:, None], WAT_T0)
    near = cached('river_place', river_place, (strand_counts, _ctrl, closeness, P.lap, P.stone_lap, P.weir_paper, P.weir_pour))
    put(bg, near * (unit * gw)[:, None], WAT_T0)
    strike = PIC['gate-1-strike']
    cue('s-ballasts-100', 'bg', LOT_T0, 'a hundred lamp ballasts as one soft hum, each lamp where it stands in the frame and as far off as it stands from the lens; the fundamental (110 Hz) in the centre',
        t1=strike['t0'], level=f"{LV['hum100']} LUFS from the crane position", space='the lot, from a crane: about 150 m up and 200 m back', source='palette.lamp_hum, one voice a lamp',
        bound='the lens (src/lot/geom.js cameraAt, src/scenes/kA_lift.js) and each lamp\'s head, per frame; truth/lights.mjs LAMPS',
        note='cut for the tag shot %.1f to %.1f. Each lamp is as loud as it is near: distance to the power %.1f, so the near row stands %.1f dB over the far row from the crane and a lamp at Shot K\'s distance 13 dB over one of the hundred. In the lift each lamp sounds from the moment it comes on in the picture. All hundred hum at exactly 110 Hz, and their phases are arranged so that from the crane the loudness is the count exactly: 100 lamps, then 37.25'
        % (tag['t0'], tag['t1'], D_POW, 20 * D_POW * np.log10(D_CRANE.max() / D_CRANE.min())))
    cue('s-ballasts-37', 'bg', strike['t1'], 'the hum of thirty-seven (and a quarter): 4.3 dB less power, with gaps across the field', t1=PIC['pull-back']['t0'],
        level='%.1f LUFS by count, from the crane' % (LV['hum100'] + 10 * np.log10(0.3725)), bound='each voice follows its lamp\'s light, 1 - u^3 over 8 frames from its own strike time',
        note='the eleven blue voices swell once with the pulse at %.2f; the quarter lamp hums at half amplitude, unsteadily. The approach (%.2f to %.2f) brings the lens down among the green group at one rate: the lamps it passes grow and go by, the quarter lamp ends %.0f m off with its buzz heard, and the far rows fall behind'
        % (PIC['blue-pulse']['t'], PIC['move-in-quarter']['t0'], PIC['move-in-quarter']['t1'], np.interp(PIC['move-in-quarter']['t1'], PFT, np.linalg.norm(HEADS[PT['quarter']][None, :] - _PF[:, 1:4], axis=1))))
    cue('s-hiss', 'bg', PIC['pull-back']['t0'], 'the hum breaks up into a fine, dry hiss: each partial broadens from a line to a band as its lamp becomes a hundred lights', t1=LOT_T1,
        source='build.hum_to_hiss', bound='the lot unit\'s resolved(T), 0 to 1, per frame', note='82 partials of 110 Hz, in ten positions; K-weighted power held constant through the change; as the lamps resolve the distance law is let go, so the hiss ends as the count: 37.25')
    cue('s-water', 'bg', LOT_T1, 'moving water made only of that hiss: four strands, each in its own band (blue lowest, amber highest), spread across its width in the frame; a current that crosses each strand; drops, one for each lit light that catches', t1=WAT_T1,
        level='count of lit worlds as power: %.1f, %.1f, %.1f LUFS after the three clues (at the reading height)' % tuple(LV['hum100'] + 10 * np.log10(x) for x in LI['exposure']['light'][1:]),
        source='build.water', bound='the banks and strand boundaries on the lens\'s marked row, lit count by kind (every stop from the picture), flow and exposure, per frame',
        note='not under the folder (%.2f to %.2f), Shot K and the card (%.0f to %.0f) or the two bars of zero;' % (SHOT['S07.1']['t0'], SHOT['S07.1']['t1'], SHOT['S07.7']['t0'], SHOT['S08.1']['t1']) + ' after the door it returns over 0.75 s, so nothing of ours has an onset at the door. In a narrows the banks close in the ear as in the eye')
    cue('s-hiss-rises', 'bg', PIC['exposure-opens']['t0'], 'the water rises with the exposure by the factor it fell: 18.3 times in power, 12.6 dB, evenly in stops', t1=PIC['exposure-opens']['t1'],
        level=f"back to {LV['hum100']} LUFS, the level of the hundred", bound='exposure gain per frame')
    for k, nm in ((1, 'orange'), (2, 'green'), (3, 'amber')):
        e = PIC['walk-away-' + nm]
        cue('s-white-' + nm, 'bg', e['t0'], f'the {nm} strand\'s band opens to white as it gives up its hue (20 frames)', t1=e['t1'], bound='the picture\'s white[k] per frame',
            note='not a new sound: the bed\'s filter follows the hue. Three colours of noise become one white; the blue thread keeps its band, thin and left')
    river_cues()
    lift(unit)
    lot_air(tag)
    return unit


# ================================================================== the river travelled at water level (ruling 32)
NEAR_LAP, NEAR_DROP, NEAR_RIFFLE = 1.3, 0.5, 0.4      # power of each close layer against the count's own water, when the lens is at its lowest (closeness 1)
WEIR_D0 = 400.0                                       # valley px: the weir's sound is 1 / (distance / WEIR_D0 + 1): the rate of the approach
WEIR_POUR = 4.0                                       # power of the pour through the openings against the water arriving, at the weir itself
H_READ = float(COL['height'][FRT > PIC['gate-2-contact']['t1']].max())           # the reading height: the lens at 30 degrees, where the levellings are read


def closeness(h):
    """0 at the reading height and above it; 1 when the lens is a third of that height over the water."""
    return np.where(h > 0, np.clip(np.log2(H_READ / np.maximum(h, 1.0)) / np.log2(3.0), 0, 1), 0.0)


def river_place():
    """What the travelling lens adds to the water (ruling 32), all of it the water's own noise, in lamp units:
      water close     when the lens comes down, the body of the water comes up under the hiss (170 to 900 Hz, in
                      slow swells) and the drops near the lens are large and low. At the reading height (30
                      degrees, where each levelling is read) there is none of it: there the level is the count.
      the stones      the water breaks over each group of stones as the lens passes it: one small lap a group, at
                      the rate the lens travels (three to five a second), on the left where the stones stand.
      the paper weir  from first sight it is heard growing at the rate of the approach, 1 / distance: paper
                      drumming in the current. When the lights reach it the water pours through its openings, and
                      the pour is loudest as the lens crosses the weir, then falls behind and is gone.
    The door has no sound of its own before it is struck: it is approached in silence."""
    n = n_of(WAT_T1 - WAT_T0)
    ta = WAT_T0 + np.arange(n) / SR
    tc, c = _ctrl(WAT_T1 - WAT_T0, WAT_T0)
    cnt = strand_counts(tc)
    tot = np.maximum(cnt.sum(axis=0), 0)
    a_cnt = np.sqrt(tot / 100.0 * c['exposure'])                                  # the count's own amplitude, in lamps
    cl = closeness(c['height']) * c['flow']                                       # no flow, no surface moving past: at rest it is the still hiss
    A = lambda v: np.interp(ta, tc, v)
    out = np.zeros((n, 2), dtype=np.float32)
    kp = lambda x: np.sqrt(np.sum(np.mean(k_weight(x[SR:SR * 9]) ** 2, axis=0)))  # K-weighted amplitude of a stereo layer (from its own first seconds)
    # ---- water close: the body
    # RULING 47 IN THE EAR. Everything close is as wide as the bed is on the lens's marked row: in a narrows the
    # water is between two walls, and is heard between them.
    wf_c = np.clip((c['sx4'] - c['sx0']) / W, 0.12, 1.0); wf = A(wf_c)
    pc_c = np.clip(((c['sx0'] + c['sx4']) / 2 / W * 2 - 1) * PAN_LIMIT, -PAN_LIMIT, PAN_LIMIT)       # and stands where the bed's middle stands
    lapx = P.lap(n); lapx /= kp(lapx)
    mid = (lapx[:, 0] + lapx[:, 1]) / 2; sid = (lapx[:, 0] - lapx[:, 1]) / 2 * wf
    lapx = np.stack([mid + sid, mid - sid], axis=1) / np.sqrt((1 + wf ** 2) / 2)[:, None]
    out += (lapx * A(a_cnt * np.sqrt(NEAR_LAP * cl))[:, None]).astype(np.float32)
    # ---- water close: large drops near the lens
    r = rng('near-drops')
    DROPS = 11.0                                                                  # a second, with the whole river close; fewer as the lights thin
    rate = DROPS * np.sqrt(tot / sum(LI['count'][1])) * cl
    lam = np.concatenate([[0], np.cumsum(rate[:-1]) / CTRL])
    times = np.interp(np.sort(r.uniform(0, lam[-1], r.poisson(lam[-1]))), lam, tc)
    ag = np.sqrt(NEAR_DROP / DROPS * SR)                                          # so that at full rate they carry NEAR_DROP of the count's power
    for t in times:
        dur = r.uniform(0.045, 0.11); g = int(dur * SR); u = np.arange(g) / g
        f0 = 330 * (1300 / 330) ** r.random()
        f = f0 * (1 + r.uniform(0.1, 0.35) * u ** 1.5)
        nb = max(4, int(g * f0 / 14 / SR * 2) + 2)
        z = r.standard_normal(nb) + 1j * r.standard_normal(nb)
        zz = np.interp(u * (nb - 1), np.arange(nb), z.real) + 1j * np.interp(u * (nb - 1), np.arange(nb), z.imag)
        ea = max(8, int(0.08 * g))
        en = np.exp(-4.6 * u); en[:ea] *= np.sin(np.pi / 2 * np.arange(ea) / ea) ** 2; en[-ea:] *= np.cos(np.pi / 2 * (np.arange(ea) + 1) / ea) ** 2
        gr = (zz * np.exp(2j * np.pi * np.cumsum(f) / SR)).real * en
        gr /= np.sqrt(k_gain(f0 * 1.1)[0] * np.sum(gr ** 2))
        b = min(1.8, np.exp(r.normal(0, 0.5) - 0.25))
        i = int((t - WAT_T0) * SR)
        if i + g >= n:
            continue
        a = float(np.interp(t, tc, a_cnt))
        x0, x4 = np.interp(t, tc, c['sx0']), np.interp(t, tc, c['sx4'])
        l_, r_ = pan_lr(xpan(x0 + r.uniform(0.05, 0.95) * (x4 - x0)))
        out[i:i + g, 0] += (gr * (ag * b * a * l_)).astype(np.float32); out[i:i + g, 1] += (gr * (ag * b * a * r_)).astype(np.float32)
    # ---- the stones: one lap a group, as the lens's marked row passes it
    my = np.maximum.accumulate(c['markY']) + 1e-6 * np.arange(len(tc))
    pitch = TR['stonePitch']
    ks = np.arange(int(np.ceil(my[0] / pitch)), int(my[-1] / pitch) + 1)
    ts = np.interp(ks * pitch, my, tc)
    rs = rng('stone-laps')
    gap = np.diff(ts, prepend=ts[0] - 0.3)
    for k, t, dt in zip(ks, ts, gap):
        clk = float(np.interp(t, tc, cl))
        if clk <= 0.01 or dt <= 0:
            continue
        x = P.stone_lap(int(k))
        x = x / np.sqrt(np.sum(k_weight(np.concatenate([x, np.zeros(SR // 4)])) ** 2))          # unit K-weighted energy
        a = float(np.interp(t, tc, a_cnt)) * np.sqrt(NEAR_RIFFLE * clk * min(dt, 0.6) * SR) * min(1.6, np.exp(rs.normal(0, 0.35) - 0.06))
        i = int((t - WAT_T0) * SR + rs.uniform(-0.02, 0.02) * SR)
        if i < 0 or i + len(x) >= n:
            continue
        l_, r_ = pan_lr(xpan(float(np.interp(t, tc, c['sxBar']))))
        out[i:i + len(x), 0] += (x * a * l_).astype(np.float32); out[i:i + len(x), 1] += (x * a * r_).astype(np.float32)
    # ---- the paper weir
    GY = TR['gateY'][2]; c2 = PIC['gate-2-contact']; first = SHOT['S07.2']['t0']
    d = GY - c['markY']
    gain = 1 / (np.abs(d) / WEIR_D0 + 1) * np.where(d < 0, np.exp(d / 450.0), 1.0) * (tc >= first)      # behind the lens it falls away quickly
    behind = sstep(0, 600, -d)
    i0, i1 = int((first - WAT_T0) * SR), min(n, int((c2['t1'] + 14 - WAT_T0) * SR))
    m = i1 - i0; tb = ta[i0:i1]
    gA = np.interp(tb, tc, gain); bh = np.interp(tb, tc, behind)
    pap = np.clip(P.weir_paper(m), -6, 6)
    pap = pap * amp(LV['weir_paper'] + 0.691) / np.sqrt(np.mean(k_weight(pap[SR:]) ** 2)) / lamp_unit()   # in lamp units, like everything here (the caller multiplies by the unit)
    pap = pap * gA
    pap = pap * (1 - bh) + lp(pap, 900, 2) * bh
    wfb = wf[i0:i1]
    wide = np.stack([pap, pap * (1 - 0.6 * wfb) + np.roll(pap, n_of(0.011)) * 0.6 * wfb], axis=1) * 0.7071    # a sheet across the whole bed: as wide as the bed is
    out[i0:i1] += wide.astype(np.float32)
    src = P.weir_pour(m); pour = np.zeros((m, 2))
    pcb = np.interp(tb, tc, pc_c)
    for j, p0 in enumerate((-0.55, -0.1, 0.3, 0.6)):                                                       # the four openings, where the narrows has them in the frame
        th = (np.clip(pcb + p0 * wfb, -PAN_LIMIT, PAN_LIMIT) + 1) * np.pi / 4
        pour[:, 0] += src[:, j] * np.cos(th); pour[:, 1] += src[:, j] * np.sin(th)
    pour /= kp(pour)
    arriving = np.sqrt(sum(LI['count'][1]) / 100.0)                                                        # the water that reaches it, in lamps
    env = sstep(c2['t0'], c2['t0'] + 1.2, tb) * (1 - sstep(c2['t1'], c2['t1'] + 2.5, tb))                 # it pours while the lights are going through
    pg = arriving * np.sqrt(WEIR_POUR) * np.sqrt(gA) * env                                                 # the pour comes to meet the lens: it falls with the root of the distance law
    pour = pour * pg[:, None]
    pour = pour * (1 - bh)[:, None] + lp(pour, 900, 2) * bh[:, None]
    out[i0:i1] += pour.astype(np.float32)
    return hp(out, 110, 4).astype(np.float32)


def river_cues():
    tc, c = _ctrl(WAT_T1 - WAT_T0, WAT_T0)
    cl = closeness(c['height']) * c['flow']
    at = lambda t: float(np.interp(t, tc, cl))
    c2, c3 = PIC['gate-2-contact'], PIC['gate-3-contact']; first = SHOT['S07.2']['t0']; z = EV['digital_zero'][1]
    tot = lambda x: 10 * np.log10(1 + (NEAR_LAP + NEAR_DROP + NEAR_RIFFLE) * x)
    cue('s-water-close', 'bg', LOT_T1, 'WATER CLOSE: when the lens comes down over the water its body comes up under the hiss (170 to 900 Hz, slow swells) and the drops near the lens are large and low', t1=PIC['exposure-opens']['t0'],
        level='over the count\'s own level: +%.1f dB on the approach to the paper, +%.1f dB at the last frame before the silence, +%.1f dB as the lights strike the door, 0 at the reading height' % (tot(at(first + 5)), tot(at(z['t0'] - 0.1)), tot(at(c3['t0'] + 0.8))),
        space='at water level', source='build.river_place, palette.lap', bound='the travelling camera\'s height over the water per frame (src/river/state.js view.height), against its height at 30 degrees',
        note='nothing is added where a levelling is read, so there the level is the count; none once the exposure opens and no light moves')
    my = np.maximum.accumulate(c['markY']); sp = lambda a, b: (np.interp(b, tc, my) - np.interp(a, tc, my)) / (b - a) / TR['stonePitch']
    cue('s-stones-pass', 'bg', LOT_T1 + 3, 'THE STONES PASS: the water breaks over each group of stones as the lens goes by it, one small lap a group, where the line of eighty-five stands in the frame', t1=PIC['exposure-opens']['t0'] - 3,
        level='%.0f%% of the count\'s power at the lowest' % (100 * NEAR_RIFFLE), space='at water level, left', source='palette.stone_lap',
        bound='the valley Y on the lens\'s marked row per frame; a group of stones every %.1f valley px; pan from where the line crosses that row' % TR['stonePitch'],
        note='%.1f groups a second on the approach to the paper, %.1f on the approach to the door: the travel is heard as well as seen' % (sp(first + 1, c2['t0']), sp(SHOT['S08.2']['t0'] + 1, z['t0'])))
    GY = TR['gateY'][2]; t_at = float(np.interp(GY, my, tc)); g0 = 1 / ((GY - float(np.interp(first, tc, my))) / WEIR_D0 + 1); gc = 1 / ((GY - float(np.interp(c2['t0'], tc, my))) / WEIR_D0 + 1)
    cue('s-weir-approach', 'bg', first, 'THE PAPER WEIR, APPROACHED: a sheet of heavy paper standing in the current, drumming and now and then buckling; it grows at the rate of the approach', t1=t_at + 6,
        level='%.1f LUFS at first sight, %.1f when the lights reach it, %.1f LUFS as the lens crosses it at %.2f' % (LV['weir_paper'] + 20 * np.log10(g0), LV['weir_paper'] + 20 * np.log10(gc), LV['weir_paper'], t_at),
        space='the valley, ahead; then behind', source='palette.weir_paper', bound='distance from the lens\'s marked row to the weir, per frame: 1 / (distance / %.0f px + 1)' % WEIR_D0,
        note='once behind the lens it loses its top and is gone in about six seconds')
    cue('s-weir-pour', 'bg', c2['t0'], 'THE WATER GOES THROUGH THE PAPER: the hiss forced through the four openings and falling on the far side, lower and fuller than the open water; a body of sound for the gate', t1=c2['t1'] + 2.5,
        level='%.1f dB over the water that arrives, at the weir itself' % (10 * np.log10(WEIR_POUR)), space='the valley, across its width', source='palette.weir_pour',
        bound='gate-2-contact; the root of the paper\'s distance law', note='the jury\'s editor and programmer: the gate was a dip in the mix. With the 2,055 knocks on the fx stem')
    cue('s-door-approach', 'bg', SHOT['S08.2']['t0'], 'THE DOOR, APPROACHED: no sound of its own. The lens comes down to under half its height, so the water comes close; then everything stops', t1=z['t0'],
        space='at water level', bound='approach-door (src/events.json shot_plan)', note='the door is not heard until %.1f, and then it is the orchestra' % c3['t0'])


# ================================================================== the lift: one lamp recedes and multiplies
LIFT_AIR = (0.0, 1.3, 2.3, 5.5)                                                  # the air, in seconds of an 8.5 s lift (scaled to the lift's own length): rises 0 to 1.3, holds, gone by 5.5


def lift(unit):
    """The lift, heard as one move. At the kerb there is one lamp, 21 m from the lens: the street bed's own ballast
    with its flutter and its buzz. As the lens rises it falls away by distance (the lot's own law) and loses its
    upper partials to the air, while the other lamps come on one by one and join the soft hum of the lot
    (lot_hum, from the same lens). By the top it is one of a hundred. Air moves past the ear for the first
    seconds and thins with height."""
    ev = PIC['lift']; a, b = ev['t0'], ev['t1']
    n = n_of(b - a); ta = a + np.arange(n) / SR
    eye, fwd, right, _ = lens(ta[::200])
    d, pan = place(eye, fwd, right, HEADS[PT['you']])
    d = np.interp(ta, ta[::200], d); pan = np.interp(ta, ta[::200], pan)
    ex = np.maximum((D_REF / d) ** D_POW - 1, 0)                                  # what the near lamp has over its one voice of the hundred
    f, u = P.near_ballast(n)
    kf = np.sqrt(np.mean(k_weight(f) ** 2) + np.mean(k_weight(u) ** 2))            # the pair as one lamp of unit K-weighted power
    f, u = f / kf, u / kf
    far = lp(u, 450, 2)                                                           # the same lamp a long way down: the air has taken its top
    w = np.clip(ex / ex[0], 0, 1) ** 0.7
    g = unit * amp(LV['lift_near']) * ex * sstep(a, a + 0.35, ta)
    up = (w * u + (1 - w) * far) * g
    p = -0.42 * w + pan * (1 - w)                                                # from where Shot K has it (high and left) to its kerb on the lot
    th = (p + 1) * np.pi / 4
    y = np.stack([f * g * 0.7071 + up * np.cos(th), f * g * 0.7071 + up * np.sin(th)], axis=1)
    put(bg, y, a)
    cue('s-lift-ballast', 'bg', a, 'THE LIFT: the one lamp of Shot K, close (the street bed\'s own ballast, with its flutter and buzz), falls away as the lens rises and is lost among the hundred',
        t1=b, pan=-0.42, level='%.1f LUFS at the kerb, falling with the distance to nothing at the top' % (LV['hum100'] - 20 + 20 * np.log10(ex[0]) + LV['lift_near']), space='the lot, from the kerb upward',
        source='palette.near_ballast', bound='the lens of the lift per frame (src/scenes/kA_lift.js): %.0f m from its lamp at the kerb, %.0f m at the top' % (d[0], d[-1]),
        note='begins on the cut at %.1f (nothing of the street sounds under Shot K before it); its upper partials darken with height; the other lamps come on between %.1f and %.1f, as in the picture' % (
            a, min(l['on'] for l in PT['lamps'] if l['lamp'] != PT['you']), max(l['on'] for l in PT['lamps']) + LAMP_WARM))
    _, t1, t2, t4 = (a + x * (b - a) / 8.5 for x in LIFT_AIR)
    na = n_of(t4 - a); tb = a + np.arange(na) / SR
    air = P.lift_air(na)
    high = sstep(a + 0.8, t4 - 0.5, tb)[:, None]
    air = air * (1 - high) + lp(air, 650, 2) * high * amp(3)                        # near the ground it has the street in it; high up it is thin and low
    env = sstep(a, t1, tb) * (1 - sstep(t2, t4, tb))
    air = air * env[:, None]
    air *= amp(LV['lift_air'] - momentary_max(air))
    put(bg, air, a)
    cue('s-lift-air', 'bg', a, 'THE LIFT: air moving past the ear as the lens rises; open, soft, no whoosh; thins and darkens with height, and leaves the air of the lot', t1=t4, level=f"{LV['lift_air']} LUFS momentary maximum",
        space='open air', source='palette.lift_air', bound='the start of the lift; its shape is LIFT_AIR in build.py, scaled to the lift\'s length')


LOT_DRIPS = (3.2, 7.5)                                                            # seconds between two drips on the wet ground, least and most


def lot_air(tag):
    """The lot is a place: under the hum, the air over a hundred wet streets (the town a long way off, open air),
    and now and then one drop falling from a lamp arm somewhere on the wet ground, as far off and as dull as its
    lamp is far. From the top of the lift to the lights letting go; it leaves with the lot, by the top of frame."""
    a, b = PIC['lift']['t0'] + 2.0, PIC['lights-let-go']['t1']
    n = n_of(b - a); t = a + np.arange(n) / SR
    env = sstep(a, PIC['lift']['t1'], t) * (1 - sstep(PIC['lights-let-go']['t0'], b, t))
    g = gate(n, a, [(a, tag['t0']), (tag['t1'], b)])
    put(bg, set_loud(P.lot_air(n), LV['lot_air']) * (env * g)[:, None], a)
    cue('s-lot-air', 'bg', a, 'THE AIR OVER THE LOT: the town a long way off and open air; no hum in it', t1=b, level=f"{LV['lot_air']} LUFS", space='open air, from a crane', source='palette.lot_air',
        note='comes in as the air of the lift thins; cut with the hum for the tag; leaves with the lot as the lights run (%.1f to %.1f)' % (PIC['lights-let-go']['t0'], b))
    r = rng('lot-drips'); t = PIC['lift']['t1'] + r.uniform(1.0, 3.0); k = 0
    tc = np.arange(LOT_T0, LOT_T1, 0.25); eye, fwd, right, _ = lens(tc)
    while t < PIC['pull-back']['t0']:
        lamp = int(r.integers(0, 100))
        spot = HEADS[lamp] * np.array([1, 0, 1]) + np.array([r.uniform(-2, 2), 0, r.uniform(-2, 2)])
        d, pan = place(eye, fwd, right, spot); i = int(np.clip(np.searchsorted(tc, t), 0, len(tc) - 1))
        d, pan = float(d[i]), float(pan[i])
        in_tag = tag['t0'] - 0.3 <= t < tag['t1']
        in_strike = PIC['gate-1-strike']['t0'] - 0.5 <= t < PIC['after-strike']['t1']    # nothing else for five seconds
        if not in_tag and not in_strike:
            x = P.far_drip(k, d) * amp(LV['lot_drip']) * min(D_CRANE.min() / d, amp(12.0)) * r.uniform(0.6, 1.0)      # as near as it is; never more than 12 dB over a drip heard from the crane
            put(fx, lot(x, pan, ground_ms=4.0, wall_ms=95.0, ground_db=-8, wall_db=-15), t)
            cue(f's-lot-drip-{k + 1:02d}', 'fx', t, 'wet ground: one drop from a lamp arm onto the tarmac, %.0f m off' % d, pan=pan, level='%.1f dBFS peak' % db(np.abs(x).max()), space='the lot, far', source='palette.far_drip',
                bound='a lamp of the lot (truth/lights.mjs) and the lens' if k == 0 else None)
            k += 1
        t += r.uniform(*LOT_DRIPS)


# ================================================================== spot effects on the lot and the river
REL_POW = 3.0            # the strike in a space: a release falls with its distance from the crane as distance cubed (5.6 dB from the near row to the far row; in air alone it would be 1.9)
SOUND_MS = 343.0         # metres a second: a far lamp's release arrives later than a near one's, by what the extra distance takes


def stones():
    """Twenty stones laid down the lot from the far row to the near one, on the line of 85: each a little nearer
    than the last, so each a little louder and brighter, and each where it stands in the crane's frame."""
    pl = [crane_place(p) for p in PT['stones']]; dmin = min(d for d, _ in pl)
    xs = []
    for s, (d, pan) in zip(EV['stone_clicks'], pl):
        x = lp(P.stone(s['n']), float(np.clip(15000 * (dmin / d) ** 3, 6000, 15000)), 1) * (dmin / d) ** REL_POW
        xs.append(lot(x, pan, ground_ms=1.2 + 4.0 * (d - dmin) / dmin, wall_ms=80, ground_db=-12, wall_db=-24))
    ref = max(np.abs(x).max() for x in xs)                                        # the twenty keep their own differences
    for s, x, (d, pan) in zip(EV['stone_clicks'], xs, pl):
        put(fx, x * amp(LV['stone']) / ref, s['t'])
        cue(f"s-stone-{s['n']:02d}", 'fx', s['t'], f"stone click {s['n']} of 20, dry, {d:.0f} m off", pan=pan, level='%.1f dBFS peak' % (LV['stone'] + db(np.abs(x).max() / ref)), space='lot, dry', source='palette.stone',
            bound='src/lot/geom.js stoneAt: the line of 85, from the far row to the near one, in the crane\'s frame')


POST_DB = -8.0           # the nearest lamp's post against its own relay's click
POST_POW = 7.0           # and how fast the post is lost with distance: the far row has none to speak of


def releases():
    """THE STRIKE, IN A SPACE. Sixty-two lamps and a quarter go out across a place a hundred metres deep. Each
    relay lets go where its lamp stands in the crane's frame. The near rows are closer: louder, brighter, first
    to arrive, and with the knock of their own posts under the click; the far rows are a tick: smaller, duller
    (the air has their top) and a few frames late, because sound takes that long to cross the lot. The ground
    under each answers a few milliseconds on, and the whole strike is heard in the open: a short scatter of
    small returns from the hedges and the cars, no room."""
    lag = 6 / FPS                                                                 # the relay lets go on the frame its lamp collapses (u = 0.75 of the 8 frames)
    dmin = D_CRANE.min(); late = []
    t00 = PIC['gate-1-strike']['t0']; buf = np.zeros((n_of(PIC['gate-1-strike']['t1'] - t00 + 1.2), 2))
    for l in TR['lampsOut']:
        part = l['lit'] > 0
        d, p = crane_place(HEADS[l['lamp']])
        x = peak_to(P.release(l['lamp'], partial=part), LV['release'] - (6 if part else 0)) * (1.0 if part else rng(f"rel-g:{l['lamp']}").uniform(0.75, 1.0))
        pk = np.abs(x).max()
        x = lp(x, float(np.clip(13000 * (dmin / d) ** 4, 4500, 13000)), 1) * (dmin / d) ** REL_POW
        post = P.lamp_post(l['lamp']) * pk * amp(POST_DB) * (dmin / d) ** POST_POW * (0.5 if part else 1.0)
        x = np.concatenate([x, np.zeros(len(post) - len(x))]) + post
        dt = (d - dmin) / SOUND_MS; late.append(dt)
        y = hp(lot(x, p, ground_ms=3.0 + 9.0 * (d - dmin) / dmin, wall_ms=110, ground_db=-10, wall_db=-19), 180, 4)
        k = int(round((l['t'] + lag + dt - t00) * SR)); buf[k:k + len(y)] += y[:len(buf) - k]
        cue(f"s-release-{l['lamp']:02d}", 'fx', l['t'] + lag + dt, ('the partial release: the lamp that falls to a quarter (armature only, half as hard)' if part else f"release: lamp {l['lamp']} (column {l['col']}, row {l['row']}), {d:.0f} m off"),
            pan=p, level='%.1f dBFS peak' % db(np.abs(x).max()), space='the lot, from the crane', source='palette.release, palette.lamp_post',
            bound='LAMPS[l].strike; where its head stands in the crane\'s frame; 6 frames after its light starts to fall, and %.0f ms for the distance' % (dt * 1000))
    put(fx, convolve_st(buf, scatter_ir('strike', length_s=0.5, density=150, tail_db=-13.0))[:len(buf)], t00)
    return max(late)


def paper_stops():
    """Lights stopping against the paper weir: 2,055 of them, each a soft knock at the place and the instant the picture stops it."""
    c2 = PIC['gate-2-contact']
    t0 = c2['t0'] - 0.5
    n = n_of(c2['t1'] + 1.5 - t0)
    y = np.zeros((n, 2))
    taps = [P.paper_tap(i) for i in range(40)]
    r = rng('paper-stops')
    for s in TR['paper']:
        x = taps[r.integers(0, 40)] * min(6.0, r.lognormal(-0.5, 0.95))            # most are barely there; a few are heard singly
        l_, r_ = pan_lr(xpan(s['x']))
        k = n_of(s['t'] - t0 + r.uniform(0, 1 / 240))
        m = min(len(x), n - k)
        y[k:k + m, 0] += x[:m] * l_; y[k:k + m, 1] += x[:m] * r_
    y *= amp(LV['tap'] - momentary_max(y))
    put(fx, y, t0)
    ts = np.array([s['t'] for s in TR['paper']])
    cue('s-lights-on-paper', 'fx', float(ts.min()), f'lights stopping against paper: {len(ts)} soft knocks, each panned to where its light stops', t1=float(ts.max()),
        level=f"{LV['tap']} LUFS momentary maximum", space='dry', source='palette.paper_tap, 40 variants', bound='every stop time and x from src/river/state.js',
        note='densest %.0f a second' % np.histogram(ts, bins=np.arange(ts.min(), ts.max() + 0.25, 0.25))[0].max().__mul__(4))


def steel_ticks():
    t_from = SND['s-ticking']['t0']
    lights = sorted({t['i'] for t in TR['ticks']})
    n_t = {i: 0 for i in lights}
    for t in TR['ticks']:
        n_t[t['i']] += 1
        if t['t'] < t_from:
            continue                                                              # during the door itself the orchestra is the only sound
        p = xpan(t['x'])
        x = to_stereo(peak_to(P.steel_tick(t['i'], n_t[t['i']]), LV['steel']), p)
        y = hall(x, wet_db=-16.0, dry_db=0.0, lowcut=900.0)
        put(fx, y, t['t'])
        cue('s-tick-steel', 'fx', t['t'], f"a light ticks against the steel beside the slit (light {t['i']}, its touch {n_t[t['i']]}); it finds the slit in the end", pan=p, level=f"{LV['steel']} dBFS peak",
            space='dry, a trace of the hall', source='palette.steel_tick', bound='the instant its light touches the door in src/river/state.js')


STEP_S = PT['stepT']                                                             # the walker's own pace: the drawn shadow's footfalls (src/scenes/bC_endings.js)
STEP_OFF = 2                                                                     # the first heels fall before the feet are in frame (the head enters on the first)


def footsteps():
    """The walker's steps: one heel for each footfall of the drawn shadow (FOOTFALLS), right to left across the
    foot of the frame. The first two fall outside the frame's right edge and are heard arriving; the last is the
    heel that leaves the left edge, and the film cuts to black on it."""
    times = PT['footfalls']; n = len(times)
    assert abs(times[-1] - SND['s-last-footstep']['t']) < 1e-3 and abs(times[0] - SND['s-footsteps']['t0']) < 1e-3
    frac = np.arange(n) / (n - 1)
    pans = [float(np.clip(1.12 - 2.12 * f, -1, 1) * PAN_LIMIT) for f in frac]     # where the feet are; held at the edge while they are outside it
    xs = [lot(P.footstep(i, i % 2), pans[i], ground_ms=0.8, wall_ms=58, ground_db=-20, wall_db=-15) for i in range(n)]
    ref = max(np.abs(x).max() for x in xs)
    for i, t in enumerate(times):
        u = frac[i]; p = pans[i]
        off = amp(-5.0 * (1 - i / STEP_OFF)) if i < STEP_OFF else 1.0             # arriving
        g = amp(LV['step'] - 2.5 * u) * (0.9 if i % 2 else 1.0) * off              # a little less as it leaves
        x = xs[i] if i >= STEP_OFF else lp(xs[i], 3500, 1)
        put(fx, x / ref * g, t)
        cue(f's-footstep-{i + 1:02d}', 'fx', t, f'footstep {i + 1} of {n} on wet pavement' + (': THE LAST FOOTSTEP; cut to black 0.3 s after' if i == n - 1 else ', not yet in frame' if i < STEP_OFF else ''), pan=p,
            level='%.1f dBFS peak' % (LV['step'] - 2.5 * u + db(off)), space='the street: one wall', source='palette.footstep', bound=('the drawn shadow\'s footfalls: one every %.3f s (bC_endings.js FOOTFALLS)' % STEP_S) if i == 0 else None)
    return times


# ================================================================== S10: the eighty-nine stop; what was spared
def endings():
    """THE EIGHTY-NINE STOP. Each ending stops at its own instant and where it stands on the wall: a leaf of the
    book let fall shut, with the lamp's release small inside it. Then three seconds in which nothing changes.
    WHAT WAS SPARED. One stopped tile opens for two seconds: the same car, bonnet up, in the rain. Rain on a
    raised bonnet, and a tow chain taken up and coming taut; small, from inside a tile, and shut off with it."""
    tiles = [t for t in PT['tiles'] if not t['warm']]
    xs = []
    for t in tiles:
        p = xpan((t['col'] + 0.5) * PT['tileW'])
        x = P.tile_stop(t['tile'], t['kind']) * (0.75 + 0.25 * t['row'] / 9)       # the lower rows are a little nearer
        y = np.zeros((len(x) + n_of(0.04), 2)); y[:len(x)] += to_stereo(x, p)
        k = n_of(0.019 + 0.002 * (t['tile'] % 5)); y[k:k + len(x)] += to_stereo(lp(x, 3000), -0.5 * p) * amp(-17)      # a room: one soft return
        xs.append((t, p, y))
    ref = max(np.abs(y).max() for _, _, y in xs)
    for t, p, y in xs:
        put(fx, y * amp(LV['tile']) / ref, t['t'])
        cue(f"s-tile-stop-{t['tile']:02d}", 'fx', t['t'], f"an ending stops: tile {t['tile']} (column {t['col']}, row {t['row']}; {('', 'a known fault', 'hidden damage', 'something else')[t['kind']]})", pan=p,
            level='%.1f dBFS peak' % (LV['tile'] + db(np.abs(y).max() / ref)), space='a quiet room', source='palette.tile_stop', bound='truth/lights.mjs ENDINGS.tiles[i].stop as the picture times it (bC_endings.js stopFrame)')
    ev = PIC['tile-opens']; a, b = ev['t0'], ev['t1']; od = 10 / FPS
    tl = PT['tiles'][PT['openTile']]; p = xpan((tl['col'] + 0.5) * PT['tileW'])
    n = n_of(b - a); t = a + np.arange(n) / SR
    env = sstep(a, a + od, t) * (1 - sstep(b - od, b, t))                           # it opens and shuts with the tile
    small = lambda x: lp(hp(x, 260, 2), 6500, 2)                                   # from inside a tile on a wall: small
    rn = small(set_loud(P.rain_on_bonnet(b - a), LV['spared_rain'])) * env[:, None]
    l_, r_ = pan_lr(p)
    rn = np.stack([rn[:, 0] * (0.5 + 0.7071 * l_), rn[:, 1] * (0.5 + 0.7071 * r_)], axis=1)      # narrow, and where the tile is
    put(bg, rn, a)
    cue('s-spared-rain', 'bg', a, 'WHAT WAS SPARED: rain on a raised bonnet, in the street, heard small through the opened tile', t1=b, pan=p, level=f"{LV['spared_rain']} LUFS", space='inside a tile', source='palette.rain_on_bonnet',
        bound='tile-opens; the tile opens and shuts over 10 frames', note='the bonnet is the bonnet the keys find: the same modes')
    ch, taut = P.tow_chain()
    t_ch = b - od - 0.12 - taut                                                    # it comes taut just as the tile begins to shut
    ch = small(peak_to(ch, LV['spared_chain']))
    k0 = int(round((t_ch - a) * SR)); e2 = np.interp(np.arange(len(ch)) + k0, np.arange(n), env, left=0, right=0)
    put(fx, lot(ch * e2, p, ground_ms=2.0, wall_ms=48, ground_db=-14, wall_db=-20), t_ch)
    cue('s-spared-chain', 'fx', t_ch, 'WHAT WAS SPARED: a tow chain drawn through the towing eye; seven links, then it comes taut', t1=t_ch + taut + 0.2, pan=p, level=f"{LV['spared_chain']} dBFS peak (the taut knock, at {t_ch + taut:.2f})",
        space='inside a tile', source='palette.tow_chain', bound='tile-opens', note='steel, like the keys and the door, but heavy and dead. The afternoon you did not have')


# ================================================================== S12: the page (ruling 45)
def page():
    """The page has no interface sounds: no clicks, no scroll (src/events.json s-none). What it has is the three
    clues heard once more, each beside its inset of the story and at a distance: the tag's tick, a leaf of the
    folder, the card slid back. They are the story's own recordings, in the hall (the only effects besides key 2
    that ring there): a memory, not an event. LV['echo'] = None removes them."""
    ev = SND['s-none']
    cue('s-none', 'bg', ev['t0'], 'THE PAGE: no interface sounds. Very low room tone, the three clues remembered, and nothing else', t1=FILM_S, level=f"{LV['tone_low']} LUFS", space='a quiet room',
        note='ruling 45; the beauty of this passage is the page, the voice and the score')
    if LV['echo'] is None:
        return
    import re
    wet = lambda x, p, lowcut: hall(to_stereo(x, p), wet_db=-5.0, dry_db=-4.0, lowcut=lowcut)
    t1 = PIC['page-pinch']['t0']
    put(fx, wet(peak_to(P.tag_tick(0), LV['tag'] + LV['echo']), -0.25, 1200.0), t1)
    cue('s-echo-tag', 'fx', t1, 'REMEMBERED: the tag\'s tick, far off, as the page pinches at the price', pan=-0.25, level='%.1f dBFS peak' % (LV['tag'] + LV['echo']), space='the hall', source='palette.tag_tick (the S02 recording)', bound='page-pinch, beside inset-tag')
    t2 = PIC['page-widen']['t0']
    pg = P.paper_move('page0', 0.70, weight=1.0, bright=1.0, skew=0.45)
    put(fx, wet(peak_to(pg, LV['folder'] + LV['echo'] - 3), 0.0, 500.0), t2)
    cue('s-echo-paper', 'fx', t2, 'REMEMBERED: a leaf of the folder turns, far off, as the blue band opens to 46', pan=0.0, level='%.1f dBFS peak' % (LV['folder'] + LV['echo'] - 3), space='the hall', source='palette.paper_move (the first leaf of S02)', bound='page-widen, beside inset-folder')
    m = re.search(r'runs ([\d.]+) to ([\d.]+)', PIC['inset-card']['what'])
    t3, t3b = (float(m.group(1)), float(m.group(2))) if m else (PIC['inset-card']['t0'] + 0.5, PIC['inset-card']['t0'] + 2.5)
    sl = P.card_slides(t3b - t3) * amp(LV['slide'] + LV['echo'] + 3)
    put(fx, wet(sl, 0.2, 700.0), t3)
    cue('s-echo-card', 'fx', t3, 'REMEMBERED: the card slid back, far off', t1=t3b, pan=0.2, level='%.1f dBFS peak' % (LV['slide'] + LV['echo'] + 3), space='the hall', source='palette.card_slides (the S02 recording)', bound='inset-card: the slide itself')


# ================================================================== assemble
def digital_zero():
    """The two true silences: both stems at exactly zero, with a 2 ms taper into each."""
    e = n_of(0.002)
    w = 0.5 + 0.5 * np.cos(np.pi * (np.arange(e) + 1) / e)
    for buf in (fx, bg):
        for a, b in ZEROS:
            buf[a - e:a] *= w[:, None].astype(np.float32)
            buf[a:b] = 0.0
    for z in EV['digital_zero']:
        cue(z['id'], 'both', z['t0'], 'TRUE SILENCE: both stems at digital zero', t1=z['t1'], note='samples %d to %d' % (z['sample0_48k'], z['sample1_48k']))


def narration_over(t):
    for nline in EV['narration']:
        for s in nline['sentences']:
            if s['t0'] - 0.05 <= t <= s['t1'] + 0.05:
                return s['id']
    return None


def main():
    t = time.time()
    prologue(); street(); first_telling(); keys(); tones()
    lot_and_river()
    stones(); late = releases(); paper_stops(); steel_ticks(); footsteps(); endings(); page()
    digital_zero()
    # the first and the last sample are at zero; nothing below 28 Hz is ours
    for buf in (fx, bg):
        buf[0] = 0; buf[-1] = 0
        assert np.isfinite(buf).all()
    for c in CUES:
        v = narration_over(c['t'])
        if v and c['stem'] == 'fx':
            c['under_voice'] = v
    CUES.sort(key=lambda c: (c['t'], c['id']))
    sf.write(os.path.join(OUT, 'fx.wav'), fx, SR, subtype='FLOAT')
    sf.write(os.path.join(OUT, 'bg.wav'), bg, SR, subtype='FLOAT')
    json.dump({'about': 'Every designed sound of the film, in film time. Written by src/sound/build.py; do not edit. t in seconds, f = the frame it starts on. '
               'pan: -0.7 hard left of our field .. +0.7. Levels are what was set, in LUFS (beds) or dBFS peak (spot effects).',
               'levels': LV, 'publish': {'tag_tick_local_s': TAG_LOCAL, 'folder_local_s': P.FOLDER,
                                         'folder_cut_in_s': FOLDER_CUT_IN, 'footstep_s': STEP_S, 'strike_last_arrival_s': round(PIC['gate-1-strike']['t1'] + late, 3)},
               'read_from_picture': {'tag_tick_local_s': TAG_LOCAL, 'tag_cut_in_s': TAG_CUT_IN, 'folder_local_s': P.FOLDER, 'folder_cut_in_s': FOLDER_CUT_IN, 'footfalls': PT['footfalls'], 'wiper_local_s': WIPER},
               'cues': CUES}, open(os.path.join(OUT, 'cues.json'), 'w'), indent=1)
    write_md()
    print('fx peak %.1f dBFS, bg peak %.1f dBFS, %d cues, %.0f s' % (peak_db(fx), peak_db(bg), len(CUES), time.time() - t))


def tc(t):
    return '%d:%05.2f' % (int(t // 60), t % 60)


def write_md():
    skip = ('s-bird', 's-release-', 's-footstep-', 's-stone-', 's-tick-steel', 's-tile-stop-', 's-lot-drip-')
    with open(os.path.join(OUT, 'cues.md'), 'w') as fh:
        fh.write('# Sound cue list\n\nWritten by `src/sound/build.py` from `src/events.json` (locked to the recorded voice), `truth/lights.mjs` and the picture\'s own river state. '
                 '%d cues. The complete list, with every bird, stone, release, tick and footstep, is `cues.json`.\n\n' % len(CUES))
        fh.write('| time | s | frame | stem | cue | what | pan | level | space |\n|---|---|---|---|---|---|---|---|---|\n')
        groups = {}
        for c in CUES:
            pre = next((p for p in skip if c['id'].startswith(p)), None)
            if pre and not (c['id'].endswith('-01') or 'LAST' in c['what'] or 'partial' in c['what']):
                groups.setdefault(pre, []).append(c)
                if len(groups[pre]) > 1:
                    continue
            end = '' if 't1' not in c else ' to ' + tc(c['t1'])
            fh.write(f"| {tc(c['t'])}{end} | {c['t']:.3f} | {c['f']} | {c['stem']} | `{c['id']}` | {c['what']} | {c.get('pan', '')} | {c.get('level', '')} | {c.get('space', '')} |\n")
        fh.write('\nGrouped above, listed singly in `cues.json`: ' + ', '.join(f'{len(v)} x `{k}*`' for k, v in groups.items()) + '.\n')
        fh.write('\n## Notes on single cues\n\n')
        for c in CUES:
            if 'note' in c and not c['id'].startswith(skip):
                fh.write(f"- `{c['id']}` ({tc(c['t'])}): {c['note']}\n")
        fh.write('\n## Bound to data\n\n')
        seen = set()
        for c in CUES:
            if 'bound' in c and c['id'].rstrip('0123456789-') not in seen:
                seen.add(c['id'].rstrip('0123456789-'))
                fh.write(f"- `{c['id']}`: {c['bound']}\n")


if __name__ == '__main__':
    main()
