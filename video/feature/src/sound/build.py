"""build.py : place every designed sound in film time and write the two stems.

    python src/sound/build.py            (after: node src/sound/river_export.mjs)

  out/sound/fx.wav          spot effects, 605 s, stereo, 48 kHz, float
  out/sound/bg.wav          beds, the same
  out/sound/street_bed.wav  the stored street bed (laid twice, sample for sample)
  out/sound/cues.json, cues.md   every cue: time, stem, what it is, where it sits, how loud, and why

Times come from src/events.json (the clock, locked to the recorded voice). Positions, counts and the order of
the strike come from truth/lights.mjs (out/truth/lights.json). What the river does in each frame (light, strand
edges, exposure, every stop against paper and steel) comes from the picture's own state, src/river/state.js,
through river_export.mjs. Nothing is placed by hand that a file can place.
"""
import hashlib, inspect, json, os, sys, time
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import palette as P

EV = load_events(); LI = load_lights(); TR = load_track()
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
    tone_low=-62.0,        # LUFS, room tone where it only keeps the track from being empty (ruling 30): the opening, the rewind, the credits
    hum100=-36.0,          # LUFS, the hundred ballasts; the hiss and the water are derived from it by count
    lift_air=-43.0,        # LUFS, momentary maximum of the air of the lift
    lift_near=4.0,         # dB: the one lamp at the kerb, over what distance alone gives it, so that it starts where the street bed has it
    tag=-29.0,             # dBFS peak of the loudest tick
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


# ================================================================== S01, S11: the street
BED_IN = 1.5


def street():
    bed = P.street_bed(21.0)
    bed = set_loud(bed, LV['street'])
    m = n_of(BED_IN)                                                              # the bed fades in from nothing over 1.5 s: room tone holds under that, and is part of the stored bed
    bed[:m] += set_loud(P.room_tone(m, 'bed-in'), LV['tone_low']) * (0.5 + 0.5 * np.cos(np.pi * np.arange(m) / m))[:, None]
    sf.write(os.path.join(OUT, 'street_bed.wav'), bed.astype(np.float32), SR, subtype='FLOAT')
    a, b = SND['s-street-bed-1'], SND['s-street-bed-2']
    n1 = n_of(a['t1'] - a['t0'])
    e1 = np.ones(n1); k = n_of(PIC['drift-in']['t0'] - a['t0'])               # holds to 15.0, gone by 22.5 as the light warms
    e1[k:] = 0.5 + 0.5 * np.cos(np.pi * np.arange(n1 - k) / (n1 - k))
    put(bg, bed[:n1] * e1[:, None], a['t0'])
    n2 = n_of(b['t1'] - b['t0'])
    e2 = np.ones(n2); m = n_of(0.12); e2[-m:] = 0.5 + 0.5 * np.cos(np.pi * (np.arange(m) + 1) / m)
    put(bg, bed[:n2] * e2[:, None], b['t0'])
    for s, e, extra in ((a, 'fades from 15.0 to 22.5 as the dusk gives way to low sun', ''), (b, 'runs four seconds into the black and stops on the cut to the credits', ' The far car passes at %.1f, in the black.' % (b['t0'] + 17.5))):
        cue(s['id'], 'bg', s['t0'], 'the street bed: a lamp ballast (110 Hz, high and left), traffic a long way off, one drip; room tone under its first 1.5 s, as it comes in', t1=s['t1'], level=f"{LV['street']} LUFS",
            space='lot', source='palette.street_bed, stored as out/sound/street_bed.wav', note='the same samples in both places; ' + e + '.' + extra)
        cue(s['id'] + '-drip', 'bg', s['t0'] + 5.7, 'the one drip (inside the stored bed)', pan=0.28, space='lot')


# ================================================================== S02: the first telling
TAG_LOCAL = [0.90, 1.52, 2.76, 3.38, 4.62, 5.86, 6.48]       # a tag on a 10 cm string swings in 0.62 s; it reaches the glass on some swings
FOLDER_CUT_IN = 2.0                                           # S07 enters the folder shot 2.0 s in: the cover lifts on the cut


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
    env = sstep(t0, 22.5, tt) * (1 - sstep(PIC['season-4']['t0'], t1, tt))
    env *= np.where(tt >= rain1, amp(-4), 1.0)
    g = gate(n, t0, [(t0, rain0), (rain1, t1)])
    put(bg, air * (env * g)[:, None], t0)
    cue('s-day-air', 'bg', t0, 'late-day air: open air, a breeze that comes and goes', t1=t1, level=f"{LV['air']} LUFS", space='open air',
        note='fades in with the warm light 15.0 to 22.5; cut by the rain; returns 4 dB lower under the years and is gone by the end card')
    dens = lambda t: float(sstep(0, 9, t)) * (1.0 if t0 + t < PIC['keys-received']['t0'] else 0.45)
    b, log = P.birds(rain0 - t0, dens)
    nb = len(b)
    put(bg, peak_to(b, LV['birds']) * gate(nb, t0, [(t0, rain0)])[:, None], t0)
    cue('s-birds', 'bg', t0, f'birds late in the day: an evening songbird (left, far), sparrows (right, near), a two-note bird (centre, farthest); {len(log)} phrases',
        t1=rain0, space='open air, scattered', source='palette.birds', note='thinner from 64.5 (the keys, the door at dusk); cut by the rain')
    for t, which in log:
        cue('s-bird', 'bg', t0 + t, f'bird: {which}')
    # the tag against the glass
    s = SHOT['S02.3']
    ticks = [peak_to(P.tag_tick(i), LV['tag']) * (0.6 + 0.4 * ((i * 7) % 5) / 4) for i in range(len(TAG_LOCAL))]
    for use, start, end in (('1', s['t0'], s['t1']), ('2', SHOT['S05.1']['t0'], SHOT['S05.1']['t1'])):
        for i, lt in enumerate(TAG_LOCAL):
            if start + lt < end - 0.05:
                p = 0.12 + 0.05 * ((i * 3) % 4 - 1.5)
                put(fx, cabin(ticks[i], p), start + lt)
                cue(f's-tag-tick-{use}-{i + 1}', 'fx', start + lt, 'the tag ticks against the glass', pan=p, level=f"{LV['tag']} dBFS peak", space='inside glass',
                    source='palette.tag_tick', bound='tag shot local time %.2f s' % lt, note='the same recordings at the same local times in S02 and S05' if use == '2' else None)
    # the folder: lands, the cover lifts, three pages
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
                source='the S02 recording from 2.0 s in, 5 dB up', bound='folder shot local time %.2f s' % lt)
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
TONE_SPANS = [('s-nothing-open', 0.0, SND['s-street-bed-1']['t0'], 'tone_low', 0.5, 0.02, 0, 'ruling 30: the opening black and the first of Shot K are not empty; the street bed takes over at 5.0'),
              ('s-room-tone-1', PIC['season-4']['t0'], Z1['t0'], 'tone', PIC['end-card']['t'] - PIC['season-4']['t0'], 0.002, 0,
               'comes up under the last of the years as the air goes, lies under The End, and is all there is when the film stops (90.0 to 92.5, ruling 30); the voice is then dry over it; cut by the first digital zero'),
              ('s-room-tone-rewind', Z1['t1'], PIC['lift']['t0'] + 1.5, 'tone_low', 0.08, 1.5, 0, 'ruling 30: under the rewind and Shot K (no street sound); gives way to the lamp and the air of the lift'),
              ('s-room-tone-tag', SHOT['S05.1']['t0'], SHOT['S05.1']['t1'], 'tone', 0.02, 0.02, 0, 'under the tag, drained to grey (the hum is cut)'),
              ('s-room-tone-folder', SHOT['S07.1']['t0'], SHOT['S07.1']['t1'], 'tone', 0.02, 0.02, 0, 'under the folder, drained to grey (the water is cut)'),
              ('s-room-tone-card', SHOT['S07.7']['t0'], SHOT['S08.1']['t1'], 'tone', 0.02, 0.02, 0, 'under Shot K (no street sound) and the card'),
              ('s-room-tone-2', SHOT['S10.1']['t0'], SND['s-room-tone-2']['t1'], 'tone', 0.02, 0.02, 3.0, 'under the keys, the tiles, the footsteps, the black, the sentence and the title; sinks 4 dB in its last 3 s to meet the tone the street bed comes in over'),
              ('s-room-tone-credits', SND['s-street-bed-2']['t1'] - 0.12, FILM_S, 'tone_low', 0.12, PIC['final-fade']['t1'] - PIC['final-fade']['t0'], 0,
               'ruling 30: under the credits, so that the track is at zero twice only; goes with the picture\'s last twelve frames')]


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
LOT_T0, LOT_T1 = PIC['lift']['t0'], PIC['lights-let-go']['t0']                  # 120.0 .. 213.5
CTRL = 240
GROUPS = 10                                                                      # the hum breaks up in ten pan positions (column pairs)
KSTRAND = [(500, 1800), (900, 3400), (1700, 6200), (3200, 11000)]                # the four strands' bands, blue to amber (Hz)
KWHITE = (450, 11000)


def _ctrl(n_s, t0):
    tc = t0 + np.arange(int(n_s * CTRL) + 2) / CTRL
    return tc, {c: np.interp(tc, FRT, COL[c]) for c in ('zoom', 'cx', 'cy', 'resolve', 'flow', 'exposure', 'white1', 'white2', 'white3', 'edge1', 'edge2', 'edge3')}


def lamp_gains():
    """Per lamp, at control rate, 120.0 to 213.5: how loud it is and where it sits, from the picture's own state."""
    tc, c = _ctrl(LOT_T1 - LOT_T0, LOT_T0)
    strike_t0 = PIC['gate-1-strike']['t0']; f8 = 8 / FPS
    pb = tc - PIC['blue-pulse']['t']
    pulse = np.where((pb > 0) & (pb < 0.5), sstep(0, 0.125, pb) * (1 - sstep(0.125, 0.5, pb)), 0)
    halfw = 960 / c['zoom']; halfh = 402 / c['zoom']; m = LI['lot']['cellW']
    rq = rng('quarter-flicker')
    flick = slow_noise(rq, len(tc) * (SR // CTRL), 13)[::SR // CTRL][:len(tc)]
    G, PAN = [], []
    for l in LI['lamps']:
        vis = np.clip((halfw + m - np.abs(l['cx'] - c['cx'])) / m, 0, 1) * np.clip((halfh + m - np.abs(l['cy'] - c['cy'])) / m, 0, 1)
        d2 = (l['cx'] - c['cx']) ** 2 + (l['cy'] - c['cy']) ** 2
        near = np.clip((c['zoom'] - 1) / 3, 0, 1) * (tc >= PIC['lift']['t1'])     # close in on the quarter lamp, the lamp under the lens leads; from above, and all through the lift (which has its own near lamp), every lamp in frame counts as one
        vis = vis * (1 - near + near * c['zoom'] ** 0.75 / (1 + d2 / (0.35 * halfw) ** 2))
        u = np.clip((tc - (strike_t0 + l['strike'] * 12 / FPS)) / f8, 0, 1)
        light = 1 - (1 - l['lit']) * u ** 3                                      # the picture's own curve: 1 - strike(u)
        g = vis * np.sqrt(light)
        if l['kind'] == 0 and l['lit'] == 1:
            g = g * (1 + (np.sqrt(2) - 1) * pulse)                               # the blue pulse: one stop, up in 3 frames, gone in 12
        if l['quarter']:
            g = g * (1 + 0.32 * np.clip(flick, -2, 2) * (u >= 1))                # one lamp is not quite out: its arc is unsteady
        g = g * sstep(LOT_T0, LOT_T0 + 1.5, tc)
        G.append(g); PAN.append(np.clip((l['cx'] - c['cx']) / halfw, -1, 1) * PAN_LIMIT)
    return tc, c, np.array(G), np.array(PAN)


def lamp_coefs():
    """Each lamp's partials as complex numbers (level and phase), fundamental in the centre, the rest at the lamp's
    column. All hundred hum at exactly 110 Hz: one soft hum. Their phases are then set so that the hum's loudness
    IS the count, not merely on average: the hundred sum to a hundred lamps' power and the survivors of the price
    to 37.25 lamps' power, in every partial (the struck lamps are turned to stand at right angles to the rest)."""
    lamps = LI['lamps']; H = len(P.HUM_DB)
    kg = k_gain(P.F0 * np.arange(1, H + 1))
    fam = amp(P.HUM_DB); fam = fam / np.sqrt(np.sum(kg * fam ** 2 / 2))           # the family's partials, unit K-weighted power
    C = np.zeros((len(lamps), H), dtype=np.complex128)
    for l in lamps:
        a, ph, _ = P.lamp_partials(f"lot{l['lamp']}")
        C[l['lamp']] = a * np.exp(1j * ph)
    th = (np.array([xpan(l['cx']) for l in lamps]) + 1) * np.pi / 4
    w = np.sqrt(np.array([l['lit'] for l in lamps]))                               # amplitude after the price: 1, 0.5 or 0
    keep = w > 0; gone = ~keep
    for h in range(H):
        pl, pr = (np.full(len(lamps), 0.7071), np.full(len(lamps), 0.7071)) if h == 0 else (np.cos(th), np.sin(th))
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
    tc, c, G, PAN = lamp_gains()
    ta = LOT_T0 + np.arange(n) / SR
    C = lamp_coefs(); H = C.shape[1]
    keep = np.cos(np.pi / 2 * sstep(0.0, 0.3, c['resolve']))                      # the lamps' own hum gives way as they resolve into lights
    nc = len(tc)
    EL = np.zeros((H, nc), dtype=np.complex128); ER = np.zeros((H, nc), dtype=np.complex128)
    colg = np.zeros((LI['lot']['cols'], nc))
    for l in LI['lamps']:
        i = l['lamp']; r = rng(f'lamp-life:{i}')
        m = nc * (SR // CTRL)
        wander = (1 + 0.11 * slow_noise(r, m, 0.3)[::SR // CTRL][:nc]) * np.exp(0.22j * slow_noise(r, m, 0.25)[::SR // CTRL][:nc])   # each lamp breathes a little on its own
        g = G[i] * keep * wander
        colg[l['col']] += np.abs(g) ** 2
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
        p = float(np.clip(((col + 0.5) * LI['lot']['cellW'] / W * 2 - 1), -1, 1) * PAN_LIMIT)
        bz = P.lamp_buzz(f'col{col}', n, LOT_T0) * g * 0.09
        l_, r_ = pan_lr(p)
        out[:, 0] += bz * l_; out[:, 1] += bz * r_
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
    tcl, c, G, PAN = lamp_gains()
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
    edges = np.stack([np.zeros(len(tc)), c['edge1'], c['edge2'], c['edge3'], np.full(len(tc), float(W))])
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


def lot_and_river():
    hum = cached('lot_hum', lot_hum, (lamp_gains, lamp_coefs, P.lamp_buzz, P.lamp_partials))
    ref = unit = lamp_unit()
    n = len(hum)
    tag = SHOT['S05.1']
    g = gate(n, LOT_T0, [(LOT_T0, tag['t0']), (tag['t1'], LOT_T1)])
    put(bg, hum * (ref * g)[:, None], LOT_T0)
    tr = cached('hum_to_hiss', hum_to_hiss, (lamp_gains, hiss_shape, strand_filters))
    wat = cached('water', water, (strand_counts, strand_filters, _ctrl))
    t0 = PIC['pull-back']['t0']
    nt = len(tr); tt = t0 + np.arange(nt) / SR
    x = sstep(WAT_T0, LOT_T1, tt)                                                 # 212.5 to 213.5: the hiss hands over to the water at rest
    put(bg, tr * (unit * np.cos(np.pi / 2 * x))[:, None], t0)
    nw = len(wat); tw = WAT_T0 + np.arange(nw) / SR
    cuts = [(WAT_T0, SHOT['S07.1']['t0']), (SHOT['S07.2']['t0'], SHOT['S07.7']['t0']), (SHOT['S08.2']['t0'], ZEROS[1][0] / SR), (ZEROS[1][1] / SR, WAT_T1)]
    gw = gate(nw, WAT_T0, cuts) * np.sin(np.pi / 2 * sstep(WAT_T0, LOT_T1, tw)) * sstep(ZEROS[1][1] / SR, ZEROS[1][1] / SR + 0.75, np.where(tw >= ZEROS[1][1] / SR, tw, 1e9))
    put(bg, wat * (unit * WATER_TRIM * gw)[:, None], WAT_T0)
    cue('s-ballasts-100', 'bg', LOT_T0, 'a hundred lamp ballasts as one soft hum, each lamp at its own column across the stereo field; the fundamental (110 Hz) in the centre',
        t1=PIC['gate-1-strike']['t0'], level=f"{LV['hum100']} LUFS with all hundred in view", space='the lot, from above', source='palette.lamp_hum, one voice a lamp',
        bound='camera zoom and centre per frame (the lift: one kerb, then a hundred); truth/lights.mjs LAMPS',
        note='cut for the tag shot 160.0 to 163.5. Through the lift each lamp sounds as it comes into frame, so the count multiplies with the picture. All hundred hum at exactly 110 Hz, and their phases are arranged so that the loudness is the count exactly: 100 lamps, then 37.25')
    cue('s-ballasts-37', 'bg', PIC['gate-1-strike']['t1'], 'the hum of thirty-seven (and a quarter): 4.3 dB less power, with gaps across the field', t1=PIC['pull-back']['t0'],
        level='%.1f LUFS by count' % (LV['hum100'] + 10 * np.log10(0.3725)), bound='each voice follows its lamp\'s light, 1 - u^3 over 8 frames from its own strike time',
        note='the eleven blue voices swell once with the pulse at %.2f; the quarter lamp hums at half amplitude, unsteadily; the move-in (%.2f) brings it close' % (PIC['blue-pulse']['t'], PIC['move-in-quarter']['t0']))
    cue('s-hiss', 'bg', PIC['pull-back']['t0'], 'the hum breaks up into a fine, dry hiss: each partial broadens from a line to a band as its lamp becomes a hundred lights', t1=LOT_T1,
        source='build.hum_to_hiss', bound='the picture\'s resolve, 0 to 1, per frame', note='82 partials of 110 Hz, in ten positions; K-weighted power held constant through the change')
    cue('s-water', 'bg', LOT_T1, 'moving water made only of that hiss: four strands, each in its own band (blue lowest, amber highest), spread across its width on screen; a current that crosses each strand; drops, one for each lit light that catches', t1=WAT_T1,
        level='count of lit worlds as power: %.1f, %.1f, %.1f LUFS after the three clues' % tuple(LV['hum100'] + 10 * np.log10(x) for x in LI['exposure']['light'][1:]),
        source='build.water', bound='strand edges, lit count by kind (every stop from the picture), flow and exposure, per frame',
        note='not under the folder (%.2f to %.2f), Shot K and the card (%.0f to %.0f) or the two bars of zero;' % (SHOT['S07.1']['t0'], SHOT['S07.1']['t1'], SHOT['S07.7']['t0'], SHOT['S08.1']['t1']) + ' after the door it returns over 0.75 s, so nothing of ours has an onset at the door')
    cue('s-hiss-rises', 'bg', PIC['exposure-opens']['t0'], 'the water rises with the exposure by the factor it fell: 18.3 times in power, 12.6 dB, evenly in stops', t1=PIC['exposure-opens']['t1'],
        level=f"back to {LV['hum100']} LUFS, the level of the hundred", bound='exposure gain per frame')
    for k, nm in ((1, 'orange'), (2, 'green'), (3, 'amber')):
        e = PIC['walk-away-' + nm]
        cue('s-white-' + nm, 'bg', e['t0'], f'the {nm} strand\'s band opens to white as it gives up its hue (20 frames)', t1=e['t1'], bound='the picture\'s white[k] per frame',
            note='not a new sound: the bed\'s filter follows the hue. Three colours of noise become one white; the blue thread keeps its band, thin and left')
    lift(unit)
    return unit


# ================================================================== the lift: one lamp recedes and multiplies
LIFT_AIR = (0.0, 1.3, 2.3, 5.5)                                                  # the air, in seconds from the start of the lift: rises 0 to 1.3, holds, gone by 5.5


def lift(unit):
    """120.0 to 128.5, heard as one move. At the kerb there is one lamp, close: the street bed's own ballast with
    its flutter and its buzz. As the camera rises it falls away by distance (its level is the zoom: at five times
    the size it is 12 dB above one lamp of the hundred) and loses its upper partials to the air, while the lamps
    that come into frame are added one by one to the soft hum of the lot (lot_hum, by the picture's own zoom). By
    the top it is one of a hundred. Air moves past the ear for the first four seconds and thins with height."""
    ev = PIC['lift']; a, b = ev['t0'], ev['t1']
    n = n_of(b - a); ta = a + np.arange(n) / SR
    z = np.interp(ta, FRT, COL['zoom']); z0 = z[0]
    f, u = P.near_ballast(n)
    kf = np.sqrt(np.mean(k_weight(f) ** 2) + np.mean(k_weight(u) ** 2))            # the pair as one lamp of unit K-weighted power
    f, u = f / kf, u / kf
    far = lp(u, 450, 2)                                                           # the same lamp a long way down: the air has taken its top
    z = np.maximum(z, 1.0)
    w = ((z - 1) / (z0 - 1)) ** 0.7
    g = unit * amp(LV['lift_near']) * (z - 1) * sstep(a, a + 0.35, ta)
    up = (w * u + (1 - w) * far) * g
    p = -0.42 + (xpan(COL['cx'][0]) + 0.42) * (1 - w)          # from where Shot K has it (high and left) to its kerb on the lot
    th = (p + 1) * np.pi / 4
    y = np.stack([f * g * 0.7071 + up * np.cos(th), f * g * 0.7071 + up * np.sin(th)], axis=1)
    put(bg, y, a)
    cue('s-lift-ballast', 'bg', a, 'THE LIFT: the one lamp of Shot K, close (the street bed\'s own ballast, with its flutter and buzz), falls away as the camera rises and is lost among the hundred',
        t1=b, pan=-0.42, level='%.1f LUFS at the kerb, falling with the zoom to nothing at the top' % (LV['hum100'] - 20 + 20 * np.log10(z0 - 1) + LV['lift_near']), space='the lot, from the kerb upward',
        source='palette.near_ballast', bound='the picture\'s zoom per frame (src/river/state.js): amplitude (zoom - 1) lamps',
        note='begins on the cut at %.1f (nothing of the street sounds under Shot K before it); its upper partials darken with height' % a)
    _, t1, t2, t4 = (a + x for x in LIFT_AIR)
    na = n_of(t4 - a); tb = a + np.arange(na) / SR
    air = P.lift_air(na)
    high = sstep(a + 0.8, t4 - 0.5, tb)[:, None]
    air = air * (1 - high) + lp(air, 650, 2) * high * amp(3)                        # near the ground it has the street in it; high up it is thin and low
    env = sstep(a, t1, tb) * (1 - sstep(t2, t4, tb))
    air = air * env[:, None]
    air *= amp(LV['lift_air'] - momentary_max(air))
    put(bg, air, a)
    cue('s-lift-air', 'bg', a, 'THE LIFT: air moving past the ear as the camera rises; open, soft, no whoosh; thins and darkens with height', t1=t4, level=f"{LV['lift_air']} LUFS momentary maximum",
        space='open air', source='palette.lift_air', bound='the start of the lift; its shape is LIFT_AIR in build.py', note='the voice enters a second into it (N0401) and stays more than 20 LU clear')


# ================================================================== spot effects on the lot and the river
def stones():
    p = xpan(LI['stones']['x'])
    xs = [lot(P.stone(s['n']), p, ground_ms=1.2, wall_ms=80, ground_db=-12, wall_db=-24) for s in EV['stone_clicks']]
    ref = max(np.abs(x).max() for x in xs)                                        # the twenty keep their own differences
    for s, x in zip(EV['stone_clicks'], xs):
        put(fx, x * amp(LV['stone']) / ref, s['t'])
        cue(f"s-stone-{s['n']:02d}", 'fx', s['t'], f"stone click {s['n']} of 20, dry", pan=p, level=f"{LV['stone']} dBFS peak (the loudest)", space='lot, dry', source='palette.stone',
            bound='x 288, the bar of 85')


def releases():
    lag = 6 / FPS                                                                 # the relay lets go on the frame its lamp collapses (u = 0.75 of the 8 frames)
    for l in TR['lampsOut']:
        part = l['lit'] > 0
        x = peak_to(P.release(l['lamp'], partial=part), LV['release'] - (6 if part else 0)) * (1.0 if part else rng(f"rel-g:{l['lamp']}").uniform(0.6, 1.0))
        p = xpan(l['cx'])
        y = np.zeros((len(x) + 100, 2)); y[:len(x)] += to_stereo(x, p); y[60:60 + len(x)] += to_stereo(lp(x, 5000), p) * amp(-12)
        put(fx, y, l['t'] + lag)
        cue(f"s-release-{l['lamp']:02d}", 'fx', l['t'] + lag, ('the partial release: the lamp that falls to a quarter (armature only, half as hard)' if part else f"release: lamp {l['lamp']} (column {l['col']}, row {l['row']})"),
            pan=p, level=f"{LV['release'] - (6 if part else 0)} dBFS peak", space='lot, dry', source='palette.release', bound='LAMPS[l].strike and cx; 6 frames after its light starts to fall')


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


STEP_S = 0.80                                                                    # slow: the pace of someone leaving


def footsteps():
    a = SND['s-footsteps']; last = SND['s-last-footstep']['t']
    n = int((last - a['t0'] - 0.4) / STEP_S) + 1
    r = rng('walk')
    times = [round(last - (n - 1 - i) * STEP_S + (0 if i == n - 1 else r.uniform(-0.014, 0.014)), 3) for i in range(n)]
    pans = [PAN_LIMIT * (1 - 2 * i / (n - 1)) for i in range(n)]                  # right to left
    xs = [lot(P.footstep(i, i % 2), pans[i], ground_ms=0.8, wall_ms=58, ground_db=-20, wall_db=-15) for i in range(n)]
    ref = max(np.abs(x).max() for x in xs)
    for i, t in enumerate(times):
        u = i / (n - 1); p = pans[i]
        g = amp(LV['step'] - 2.5 * u) * (0.9 if i % 2 else 1.0)                   # a little less as it leaves
        put(fx, xs[i] / ref * g, t)
        cue(f's-footstep-{i + 1:02d}', 'fx', t, f'footstep {i + 1} of {n} on wet pavement' + (': THE LAST FOOTSTEP; cut to black 0.3 s after' if i == n - 1 else ''), pan=p,
            level='%.1f dBFS peak' % (LV['step'] - 2.5 * u), space='the street: one wall', source='palette.footstep', bound=('0.80 s a step, counted back from %.1f' % last) if i == 0 else None)
    return times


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
    street(); first_telling(); keys(); tones()
    lot_and_river()
    stones(); releases(); paper_stops(); steel_ticks(); footsteps()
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
               'levels': LV, 'publish': {'tag_tick_local_s': TAG_LOCAL, 'folder_local_s': dict(lands=0.42, cover_lifts=2.20, cover_open=3.38, pages=[4.35, 5.72, 7.05]),
                                         'folder_cut_in_s': FOLDER_CUT_IN, 'footstep_s': STEP_S}, 'cues': CUES}, open(os.path.join(OUT, 'cues.json'), 'w'), indent=1)
    write_md()
    print('fx peak %.1f dBFS, bg peak %.1f dBFS, %d cues, %.0f s' % (peak_db(fx), peak_db(bg), len(CUES), time.time() - t))


def tc(t):
    return '%d:%05.2f' % (int(t // 60), t % 60)


def write_md():
    skip = ('s-bird', 's-release-', 's-footstep-', 's-stone-', 's-tick-steel', 's-tag-tick-')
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
