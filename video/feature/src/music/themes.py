#!/usr/bin/env python3
"""themes.py: the material of the score, as data, and the few helpers every cue is written with.

    from themes import *          # inside src/music/cues/<id>.py

What is here
  1. The grid: bars of 2.5 s, the metres inside the bar, frames.
  2. The clock: src/events.json (sequences, music events, narration, the two digital zeros).
  3. The themes Q, W, R as lines [(midi, beats), ...] and their transformations.
  4. The harmonisations, bar by bar.
  5. The belief chord: four choirs voiced by register, player counts following the lit worlds, levels
     following the shares of truth/facts.mjs.
  6. Writing helpers: phrase() (a line with hairpins, slurs and breaths), sustain() (a held note that
     breathes), chord(), walk() (pizzicato bass).
  7. The convention for a cue (see CUE CONVENTION below) and the dynamic ceiling of every sequence.

Nothing here makes sound. Sound is src/music/orchestra.py; the runner is src/music/render_score.py; the plan
of the whole score is src/music/SCORE_PLAN.md. No probability is typed in this file: shares come from
`node truth/facts.mjs --json`.

CUE CONVENTION
  A cue is src/music/cues/<id>.py with
      ID = "c01"                       # the file name
      RANGE = (0.0, 32.5)              # film seconds; every note the cue adds STARTS inside [t0, t1)
      def build(orch): ...             # orch.note(...) in absolute film time, nothing else
  Tails ring past the range and are kept. A note held across a seam belongs to the cue it starts in; so does
  a held chord written with sustain() or belief_chord(), whose later breaths and strikes may fall past the
  range (they are marked cont=True and the lint lets them through). A line
  that crosses a seam keeps one `voice` name on both sides (SCORE_PLAN.md lists them), so the legato join is
  made by the runner, which always builds every cue into one note list before it renders any of them.
  A cue never renders, never reads another cue's audio and never normalises. Two exceptions are the runner's:
  the hard stops (music at digital zero from 90.0 to 107.0 and from 327.5 to 332.5: write through the stop,
  the runner cuts) and a derived cue (c03, made from rendered audio: it exposes derive(ctx) instead of notes).
"""
import json
import os
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
FEATURE = os.path.dirname(os.path.dirname(HERE))
SR = 48000
FPS = 24
SEED = 20261225
LOCK = os.environ.get("SCORE_LOCK")           # a folder with the timing the score was written to: kit/score_lock
FILM_S = 660.0                                # the final round 3 lock; checked against events.json below
BAR_S = 2.5                                   # one bar, the whole film: 60 frames

# ------------------------------------------------------------------------------------------------ 1. grid
# The length of one counting unit of each metre inside the 2.5 s bar. All are whole frames.
UNIT_S = {
    "2/2": 1.25,          # still: half note = 48, 30 frames. S01, S09 to 389, S11 under the voice
    "4/4": 0.625,         # walking: quarter = 96, 15 frames. S02, S04, S05, S08, S09 from 393, S10, S12
    "6/8": 2.5 / 6,       # flowing: the eighth, 10 frames; two dotted quarters to the bar. S06
    "3/4": 2.5 / 3,       # lyrical: quarter = 72, 20 frames. S07
    "5/4": 0.5,           # the title only (532.0 to 538.5): the script's times fall on a 12-frame unit
}
METRE = {"S00": "2/2", "S13": "2/2", "S01": "2/2", "S02": "4/4", "S03": None, "S04": "4/4", "S05": "4/4", "S06": "6/8", "S07": "3/4",
         "S08": "4/4", "S09": "2/2", "S10": "4/4", "S11": "2/2", "S12": "4/4"}


def bar_to_s(bar, beat=1.0, metre="4/4"):
    """Film seconds of a bar (1-based, as in the script) and a beat (1-based: beat 1 is the downbeat)."""
    return (bar - 1) * BAR_S + (beat - 1.0) * UNIT_S[metre]


def s_to_bar(t):
    """(bar, seconds into the bar)."""
    b = int(t // BAR_S)
    return b + 1, t - b * BAR_S


def frame(t):
    return int(round(t * FPS))


def on_frame(t, tol=1e-6):
    return abs(t * FPS - round(t * FPS)) < tol


def snap(t):
    """The nearest frame, in seconds."""
    return round(t * FPS) / FPS


# ------------------------------------------------------------------------------------------------ 2. clock
_EV = None


def events():
    global _EV
    if _EV is None:
        with open(os.path.join(LOCK, "events.json") if LOCK else os.path.join(FEATURE, "src", "events.json")) as f:
            _EV = json.load(f)
    return _EV


def seq(sid):
    """(t0, t1, first bar, last bar) of a sequence, from events.json."""
    s = next(s for s in events()["sequences"] if s["id"] == sid)
    return s["t0"], s["t1"], s["bar0"], s["bar1"]


def ev(eid):
    """A music event by id: (t0, t1 or None). Use this, never a typed time, for anything the script times."""
    for group in ("music", "sound", "picture", "text"):
        for m in events()[group]:
            if m["id"] == eid:
                return m.get("t0", m.get("t")), m.get("t1")
    raise KeyError(eid)


def spoken():
    """Every sentence as (t0, t1, id), in film order: where the voice is sounding."""
    out = []
    for n in events()["narration"]:
        for s in n.get("sentences") or [n]:
            out.append((s["t0"], s["t1"], s["id"]))
    return out


def speaking(t0, t1=None, pad=0.0):
    """True if the voice sounds anywhere in [t0, t1] (or at the instant t0)."""
    t1 = t0 if t1 is None else t1
    return any(a - pad < t1 and b + pad > t0 for a, b, _ in spoken())


def gaps(min_s=1.5):
    """Gaps between sentences of at least min_s: (t0, t1). The music's sentences go here."""
    sp = spoken()
    out = []
    edges = [(0.0, 0.0, "")] + sp + [(FILM_S, FILM_S, "")]
    for (a0, a1, _), (b0, b1, _) in zip(edges, edges[1:]):
        if b0 - a1 >= min_s:
            out.append((a1, b0))
    return out


def hard_stops():
    """Where the music stems are forced to digital zero by the runner: the stop of the first telling to the
    rewind, and the two bars before the door."""
    a = ev("m-tacet-stop")
    b = ev("m-zero-2")
    return [(a[0], a[1]), (b[0], b[1])]


# ------------------------------------------------------------------------------------------------ 3. themes
# A line is [(midi, beats), ...]. midi None is a rest. BREATH between two notes lifts the bow or takes air.
BREATH = ("'", 0)

# Theme Q, the question: down a fourth, up a minor sixth, two steps home. Beats are quarters at 96 (0.625 s).
Q = [(62, 2), (57, 2), (65, 3), (64, 1), (62, 4)]                 # D4 A3 F4 E4 D4: asked (viola S01, horn register)
Q_HIGH = [(p + 12, b) for p, b in Q]                               # D5 A4 F5 E5 D5: above the voice
Q_MAJOR = [(62, 2), (57, 2), (66, 3), (64, 1), (62, 4)]           # the third it has not earned (S02), earned (S11)
Q_UNFINISHED = Q[:4]                                               # the last note left out
Q_DARK = [(62, 2), (57, 2), (63, 4), (62, 4)]                      # S08: the leap shrunk to E flat, a tritone
Q_IN_F = [(72, 3), (67, 3), (76, 4), (74, 1), (72, 3)]            # S07: major, on the fifth of F; 3/4, 275.0 to 286.0
Q_EXTENSION = [(74, 1), (78, 1), (81, 1), (86, 4)]                 # S11 only: rising D F sharp A D after the last D
# The title, S11, 532.0 to 538.5, in units of 0.5 s ("5/4"): Q complete with the last D elided into the rise.
Q_COMPLETE = [(74, 2), (69, 2), (78, 3), (76, 1), (74, 1), (78, 1), (81, 1), (86, 6)]

# Theme W, the worlds: Q inverted about D. The inversion gives B natural (Dorian), a tritone from Q's F.
W = [(62, 3), (67, 3), (59, 4), (60, 2), (62, 6)]                  # D4 G4 B3 C4 D4, in eighths of 6/8 (S06)
W_MAJOR = [(50, 2), (55, 2), (47, 3), (49, 1), (50, 4)]            # D3 G3 B2 C sharp 3 D3: the bass of the answer (S11)

# Theme R, what remains: the descending tetrachord, one note to the bar. Three voices, checked for parallels.
R_MINOR = dict(bass=[(50, 4), (48, 4), (46, 4), (45, 4)],          # D3 C3 B flat 2 A2
               middle=[(57, 4), (57, 4), (57, 2), (55, 2), (57, 4)],
               top=[(65, 4), (64, 4), (62, 4), (62, 2), (61, 2)],  # the late C sharp: the only leading note before the door
               chords=["Dm", "Am/C", "Bbmaj7 > Gm/Bb", "Asus4 > A"])
R_MAJOR = dict(bass=[(50, 4), (49, 4), (47, 4), (45, 4)],          # D3 C sharp 3 B2 A2
               middle=[(57, 4), (57, 4), (57, 2), (55, 2), (57, 4)],
               top=[(66, 4), (64, 4), (62, 4), (62, 2), (61, 2)],
               chords=["D", "A/C#", "Bm7 > G/B", "Asus4 > A"])
R_RETRO = [(45, 1), (47, 1), (49, 1), (50, 1)]                     # S12 scherzo: rising A B C sharp D, twice the pace
# S12, the chaconne: one note of the major ground to each variation of half a bar (2 beats of 4/4). Thirteen
# variations are three closings of the ground (as there were three gates) and a thirteenth note, which is D.
R_CHACONNE = [(50, 2), (49, 2), (47, 2), (45, 2)] * 3 + [(50, 2)]

NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]


def name(m):
    return f"{NAMES[int(round(m)) % 12]}{int(round(m)) // 12 - 1}"


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


def transpose(line, semitones):
    return [x if x == BREATH or x[0] is None else (x[0] + semitones, x[1]) for x in line]


def augment(line, factor):
    """Every length times factor (2 = twice as slow; 0.5 = diminution)."""
    return [x if x == BREATH else (x[0], x[1] * factor) for x in line]


def invert(line, axis=62):
    """Mirror about a pitch. invert(Q) is W's pitches."""
    return [x if x == BREATH or x[0] is None else (2 * axis - x[0], x[1]) for x in line]


def retrograde(line):
    return list(reversed(line))


def to_mode(line, mode, tonic=62):
    """Move a D-minor line to another colour by its scale degrees.
    'major': flat 3, 6, 7 raised (F to F sharp, B flat to B, C to C sharp).  'minor': the reverse.
    'dorian': only the sixth raised (B flat to B).  'dark': the third lowered to the flat second's
    neighbour, E flat for F (the Neapolitan colour of S08)."""
    out = []
    for x in line:
        if x == BREATH or x[0] is None:
            out.append(x)
            continue
        p, b = x
        d = (p - tonic) % 12
        if mode == "major":
            p += 1 if d in (3, 8, 10) else 0
        elif mode == "minor":
            p -= 1 if d in (4, 9, 11) else 0
        elif mode == "dorian":
            p += 1 if d == 8 else 0
        elif mode == "dark":
            p -= 2 if d == 3 else 0
        else:
            raise ValueError(mode)
        out.append((p, b))
    return out


def beats(line):
    return sum(x[1] for x in line)


# ------------------------------------------------------------------------------------------------ 4. harmony
# Each harmonisation: one entry per melody note (or per bar): (chord name, bass midi, inner voices midi).
# Inner voices are the sustained notes under speech: they stay below 300 Hz (D4) or are single thin lines.
HARM = {
    # S01: none. The viola is alone.
    # S02, the first telling. The storybook progression, with no minor chord in it: one world has no shadow.
    # One melody note of Q_MAJOR to each entry; the melody is in the violas at pitch, later violins an octave up.
    "first_telling": [
        ("D", 38, [50, 57, 66]),            # D:        D2 | D3 A3 F#4
        ("D/F#", 42, [50, 57, 62]),         # A:        F#2 | D3 A3 D4      (melody A3)
        ("Gmaj7", 43, [47, 55, 62]),        # F sharp:  G2 | B2 G3 D4       (melody F#4, the major seventh)
        ("A7", 45, [49, 55, 61]),           # E:        A2 | C#3 G3 C#4     (melody E4, the fifth)
        ("D", 38, [50, 54, 57]),            # D:        D2 | D3 F#3 A3
    ],
    # S02, 85.5 to 90.0: the cadence that is cut. IV (add 6), I six-four, V7. The cut falls on V7, mid-bow.
    "first_cadence": [("G6", 43, [50, 59, 64, 67]), ("D/A", 45, [50, 57, 66, 69]), ("A7", 45, [49, 55, 64, 69])],
    # Q asked in the minor (bible 7): open fifth; Gm7 over D; A without third over D; B flat major seventh.
    "asked": [("D5", 38, [45]), ("D5", 38, [45]), ("Gm7/D", 38, [43, 46, 50]), ("A(no3)/D", 38, [45, 52]),
              ("Bbmaj7", 34, [53, 57, 62])],
    # S07, Q in F: on a six-four throughout; nothing under its feet.
    "in_f": [("F/C", 48, [53, 57]), ("C", 48, [52, 55]), ("Am", 45, [52, 57, 60]), ("Bb", 46, [53, 58]),
             ("F/C", 48, [53, 57])],
    # S08, Q darkened: D minor; E flat over G (Neapolitan sixth); A with the D suspended and never resolved.
    "dark": [("Dm", 38, [50, 53, 57]), ("Dm", 38, [50, 53, 57]), ("Eb/G", 43, [46, 51, 58]),
             ("Asus4", 45, [52, 57, 62])],
    # S11, the answer: W in the major is the bass. One entry per melody note of Q_COMPLETE.
    "answered": [("D", 50, [57, 62, 66]), ("Gadd9", 55, [57, 62, 67]), ("Bm", 47, [54, 59, 62]),
                 ("A/C#", 49, [57, 64]), ("D", 50, [57, 62, 66]), ("D", 50, [57, 62, 66]),
                 ("D", 50, [57, 62, 66]), ("G > D", 43, [50, 55, 59, 62])],     # plagal: G at 537.5, D at 538.5
}

# ------------------------------------------------------------------------------------------------ 5. belief chord
CHOIRS = ("strings", "brass", "woodwinds", "harp_keys_percussion")     # = sound, known fault, damage, something else
BELIEF_PITCH = {"strings": "D", "brass": "F", "woodwinds": "A", "harp_keys_percussion": "E"}
_FACTS = None


def facts():
    global _FACTS
    if _FACTS is None:
        out = subprocess.run(["node", os.path.join(FEATURE, "truth", "facts.mjs"), "--json"], check=True,
                             capture_output=True, text=True).stdout
        _FACTS = json.loads(out)
    return _FACTS


def shares(stage):
    """The four shares after `stage` clues (0 = the priors, 3 = after the door), in choir order, unrounded."""
    return list(facts()["STAGE"][stage])


def lit(stage):
    """Share of the worlds still lit: 1, 0.3725, 0.167, 0.0546. The number of players follows it."""
    return facts()["SURVIVAL"][stage]


def players_for(stage):
    """Players sounding in a held chord after `stage` clues: 100, 37, 17, 6 (never fewer than the script's three)."""
    return max(3, int(round(100 * lit(stage))))


# Voicings by register (orchestrator's ruling 3: F never below F3; the lowest strong note after the door is
# the bassoon's A). Each row: (choir, instrument, midi, players, kwargs). A section row is `players` of that
# section; rows of single winds are individuals with their own voice and seat.
# `players` nominal: 100 is the whole roster on the chord's notes; then 37, 17, 6 and the script's 3.
VOICING = {
    100: [("strings", "basses", 38, 8, {}), ("strings", "cellos", 50, 10, {}), ("strings", "violas", 62, 12, {}),
          ("strings", "violins2", 62, 16, {}), ("strings", "violins1", 74, 18, {}),
          ("brass", "horn", 65, 1, dict(voice="h1")), ("brass", "horn", 65, 1, dict(voice="h2", pan=-0.28)),
          ("brass", "horn", 65, 1, dict(voice="h3", pan=-0.42)), ("brass", "horn", 53, 1, dict(voice="h4", pan=-0.38)),
          ("brass", "trombone", 53, 1, dict(voice="t1")), ("brass", "trombone", 53, 1, dict(voice="t2", pan=0.46)),
          ("woodwinds", "bassoon", 45, 1, dict(voice="b1")), ("woodwinds", "bassoon", 45, 1, dict(voice="b2", pan=0.19)),
          ("woodwinds", "clarinet", 69, 1, dict(voice="c1")), ("woodwinds", "clarinet", 69, 1, dict(voice="c2", pan=-0.2)),
          ("woodwinds", "oboe", 69, 1, dict(voice="o1")), ("woodwinds", "oboe", 81, 1, dict(voice="o2", pan=0.16)),
          ("woodwinds", "flute", 69, 1, dict(voice="f1", pan=-0.08)), ("woodwinds", "flute", 81, 1, dict(voice="f2")),
          ("harp_keys_percussion", "harp", 76, 1, dict(voice="hp")), ("harp_keys_percussion", "harp", 88, 1, dict(voice="hp8")),
          ("harp_keys_percussion", "vibraphone", 76, 1, dict(voice="vb")),
          ("harp_keys_percussion", "celesta", 88, 1, dict(voice="ce")),
          ("harp_keys_percussion", "glockenspiel", 88, 1, dict(voice="gl"))],
    37: [("strings", "basses", 38, 3, {}), ("strings", "cellos", 50, 4, {}), ("strings", "violas", 62, 4, {}),
         ("strings", "violins2", 62, 6, {}), ("strings", "violins1", 74, 7, {}),
         ("brass", "horn", 65, 1, dict(voice="h1")), ("brass", "horn", 65, 1, dict(voice="h2", pan=-0.28)),
         ("brass", "horn", 53, 1, dict(voice="h4", pan=-0.38)), ("brass", "trombone", 53, 1, dict(voice="t1")),
         ("woodwinds", "bassoon", 45, 1, dict(voice="b1")), ("woodwinds", "bassoon", 45, 1, dict(voice="b2", pan=0.19)),
         ("woodwinds", "clarinet", 69, 1, dict(voice="c1")), ("woodwinds", "clarinet", 69, 1, dict(voice="c2", pan=-0.2)),
         ("woodwinds", "oboe", 69, 1, dict(voice="o1")), ("woodwinds", "flute", 81, 1, dict(voice="f2")),
         ("harp_keys_percussion", "harp", 76, 1, dict(voice="hp")), ("harp_keys_percussion", "vibraphone", 76, 1, dict(voice="vb")),
         ("harp_keys_percussion", "celesta", 88, 1, dict(voice="ce"))],
    17: [("strings", "basses", 38, 1, {}), ("strings", "cellos", 50, 2, {}), ("strings", "violas", 62, 2, {}),
         ("strings", "violins2", 62, 2, {}), ("strings", "violins1", 74, 3, {}),
         ("brass", "horn", 65, 1, dict(voice="h1")), ("brass", "horn", 53, 1, dict(voice="h4", pan=-0.38)),
         ("woodwinds", "bassoon", 45, 1, dict(voice="b1")), ("woodwinds", "clarinet", 69, 1, dict(voice="c1")),
         ("woodwinds", "flute", 81, 1, dict(voice="f2")),
         ("harp_keys_percussion", "harp", 76, 1, dict(voice="hp")), ("harp_keys_percussion", "vibraphone", 76, 1, dict(voice="vb"))],
    6: [("strings", "solo_cello", 50, 1, dict(vib=0.4)), ("strings", "solo_viola", 62, 1, dict(vib=0.3)),
        ("brass", "horn", 65, 1, dict(voice="h1")),
        ("woodwinds", "bassoon", 45, 1, dict(voice="b1")), ("woodwinds", "clarinet", 69, 1, dict(voice="c1")),
        ("harp_keys_percussion", "harp", 76, 1, dict(voice="hp"))],
    # The script's three after the door: one cello, one horn, one harp. The cello holds D and A as a double
    # stop on its two upper open strings, so the A is present without a fourth player (it is the woodwinds'
    # note; when the ensemble grows in S09 the woodwinds take it and no new pitch has entered).
    3: [("strings", "solo_cello", 50, 1, dict(vib=0.3, voice="d")),
        ("woodwinds", "solo_cello", 57, 1, dict(vib=0.3, voice="a", gain_db=-3.0)),
        ("brass", "horn", 65, 1, dict(voice="h1")), ("harp_keys_percussion", "harp", 76, 1, dict(voice="hp"))],
}
FLOOR_DB = -18.0                              # no choir falls further than this below the loudest (M22)
_TRIMS = None


def belief_targets(share):
    """Target level of each choir in dB relative to the loudest: amplitude follows share, floored."""
    import math
    top = max(share)
    return [max(FLOOR_DB, 20 * math.log10(max(s, 1e-9) / top)) for s in share]


def _belief_notes(o, t0, dur, n, dyn, trims, major, strike_s, tag, damp_end=None):
    for choir, inst, pitch, players, kw in VOICING[n]:
        kw = dict(kw)
        if major and pitch % 12 == 5:
            pitch += 1                                         # F to F sharp: the one note that changes
        g = trims[CHOIRS.index(choir)] + kw.pop("gain_db", 0.0)
        common = dict(gain_db=g, tag=tag)
        if choir == "harp_keys_percussion":
            k = 0
            while k * strike_s < dur - 0.2:                    # the E choir strikes once a bar; the vibraphone holds
                rest = dur - k * strike_s
                extra = dict(damp=0.5) if damp_end and rest <= strike_s else {}
                if k:
                    extra["cont"] = True                       # a later strike of a chord that began in range
                o.note(inst, pitch, t0 + k * strike_s + (0.012 if kw.get("voice") == "hp8" else 0.0),
                       min(strike_s, rest), _slice(dyn, k * strike_s, min(strike_s, rest)), "sus",
                       **common, **kw, **extra)
                k += 1
        elif inst in ("horn", "trombone", "trumpet", "tuba", "flute", "oboe", "clarinet", "bassoon", "bass_clarinet"):
            sustain(o, inst, pitch, t0, dur, dyn, **common, **kw)
        else:
            if players > 1 or not inst.startswith("solo"):
                kw["players"] = players
            o.note(inst, pitch, t0, dur, _slice(dyn, 0.0, dur), "sus", attack=0.35, release=0.6, **common, **kw)


def belief_trims(stage_or_shares, n, dyn=0.35, major=False, dur=7.5, strike_s=BAR_S):
    """gain_db for each choir so that the rendered stems stand in the ratio of the shares (as amplitude,
    floored at -18 dB). Found by rendering the very chord that is asked for (same length up to 20 s, same
    dynamic curve) and measuring it from its second bar to half a second before its end; up to four passes;
    cached in out/music/cache/belief_trims.json. Level is trimmed, not dynamic, so tone does not change with
    belief. The voicing of three (cello, horn, harp) cannot be measured by stem, because the cello plays two
    choirs' notes: its trims are the targets themselves, unmeasured."""
    global _TRIMS
    import numpy as np
    share = shares(stage_or_shares) if isinstance(stage_or_shares, int) else list(stage_or_shares)
    want = belief_targets(share)
    if n == 3:
        return [round(w, 2) for w in want]
    path = os.path.join(FEATURE, "out", "music", "cache", "belief_trims.json")
    if _TRIMS is None:
        _TRIMS = json.load(open(path)) if os.path.exists(path) else {}
    dur_c = min(20.0, max(5.0, dur))
    key = json.dumps([[round(s, 6) for s in share], n, dyn, bool(major), round(dur_c, 3), strike_s])
    if key in _TRIMS:
        return _TRIMS[key]
    from orchestra import Orchestra
    trims = [0.0, 0.0, 0.0, 0.0]
    a, b = int(min(BAR_S, 0.3 * dur_c) * SR), int((dur_c - 0.5) * SR)
    for _ in range(4):
        o = Orchestra(sr=SR, seed=SEED)
        _belief_notes(o, 0.0, dur_c, n, dyn, trims, major, strike_s, "belief")
        st = o.render(length_s=dur_c, start_s=0.0)
        lv = [10 * np.log10(np.mean(np.square(st[c][a:b], dtype=np.float64)) + 1e-30) for c in CHOIRS]
        ref = lv[int(np.argmax(want))]
        err = [(lv[i] - ref) - want[i] for i in range(4)]
        if max(abs(e) for e in err) < 0.3:
            break
        trims = [round(min(12.0, max(-24.0, trims[i] - err[i])), 2) for i in range(4)]
    _TRIMS[key] = trims
    os.makedirs(os.path.dirname(path), exist_ok=True)
    json.dump(_TRIMS, open(path, "w"), indent=0)
    return trims


def belief_chord(orch, t0, dur, stage, n=None, dyn="p", major=False, share=None, strike_s=BAR_S, tag="belief",
                 damp_end=True):
    """The belief chord, held from t0 for dur seconds: D strings, F brass, A woodwinds, E harp and keys.
    stage 0..3 picks the shares (55/20/15/10, then after each clue) and, unless n is given, the number of
    players (100, 37, 17, 6); n must be a key of VOICING (100, 37, 17, 6, 3). dyn is a level or a curve
    [(seconds from t0, level), ...] for the whole chord. major=True raises F to F sharp."""
    n = n or min(VOICING, key=lambda k: abs(k - players_for(stage)))
    share = share or shares(stage)
    d = _dyn(dyn)
    trims = belief_trims(share, n, d, major, dur, strike_s)
    _belief_notes(orch, t0, dur, n, d, trims, major, strike_s, tag, damp_end)
    return trims


# ------------------------------------------------------------------------------------------------ 6. writing
DYN = {"ppp": 0.1, "pp": 0.2, "p": 0.35, "mp": 0.5, "mf": 0.6, "f": 0.75, "ff": 0.9, "fff": 1.0}


def _dyn(d):
    if isinstance(d, str):
        return DYN[d]
    if isinstance(d, (list, tuple)):
        return [(float(t), DYN[v] if isinstance(v, str) else float(v)) for t, v in d]
    return float(d)


def _at(curve, t):
    if not isinstance(curve, list):
        return curve
    if t <= curve[0][0]:
        return curve[0][1]
    for (a, va), (b, vb) in zip(curve, curve[1:]):
        if t <= b:
            return va + (vb - va) * (t - a) / max(b - a, 1e-9)
    return curve[-1][1]


def _slice(curve, a, length):
    """The part of a phrase-long curve that falls on a note starting at `a` (seconds into the phrase) and
    lasting `length`: breakpoints local to the note, as orchestra.note wants them."""
    if not isinstance(curve, list):
        return curve
    pts = [(0.0, _at(curve, a))]
    pts += [(t - a, v) for t, v in curve if a + 1e-6 < t < a + length - 1e-6]
    pts.append((length, _at(curve, a + length)))
    return [(round(t, 4), round(v, 4)) for t, v in pts]


def phrase(orch, inst, line, t0, unit, dyn="p", art="sus", slur=True, breath=0.3, voice=None, join=False,
           first_attack=0.06, last_release=None, lean=0.03, tag=None, anticipate=None, **kw):
    """Write one melodic line.

    line   [(midi, beats), ...]; midi None is a rest; BREATH between two notes lifts (the note before gives
           up `breath` seconds, at most a quarter of its length, and the next note speaks afresh).
    t0     film seconds of the first note; unit: seconds to a beat (UNIT_S[metre]).
    dyn    one level for the phrase, or hairpins [(beats from the phrase start, level), ...]: levels are names
           or 0..1 and are joined by straight lines, so (0,'pp'),(6,'mp'),(12,'p') is < then >.
    slur   True: every note is joined to the one before (legato) until a rest or a BREATH.
    join   True: the first note is joined to the previous note of the same instrument and voice, which may
           belong to another cue (the seam notes of SCORE_PLAN.md).
    lean   each note of two seconds or more leans this much (0..1 of dynamic) into its first third and falls
           away, so no long note is flat. 0 for none.
    anticipate  a slurred note is a crossfade and its pitch arrives late (measured: 55 to 65 ms on strings).
           Each slurred note inside the phrase therefore starts this many seconds early, so the new pitch is
           heard on its written time. Default 0.05 for strings, 0.03 for winds. The times returned are the
           written ones.
    Returns [(midi, start, duration), ...] as written."""
    voice = voice or f"{inst}:{tag or 'line'}"
    curve = _dyn(dyn)
    if isinstance(curve, list):
        curve = [(b * unit, v) for b, v in curve]
    items = []
    t = 0.0
    for x in line:
        if x == BREATH:
            if items:
                items[-1]["lift"] = True
            continue
        p, b = x
        if p is not None:
            items.append(dict(p=p, a=t, d=b * unit, lift=False, after_rest=False))
        elif items:
            items[-1]["rest_next"] = True
        t += b * unit
    out = []
    if anticipate is None:
        anticipate = 0.05 if inst in ("violins1", "violins2", "violas", "cellos", "basses") or inst.startswith("solo") else 0.03
    for i, it in enumerate(items):
        first = i == 0 or items[i - 1].get("lift") or items[i - 1].get("rest_next")
        last = i == len(items) - 1 or it["lift"] or it.get("rest_next")
        d = it["d"]
        if it["lift"]:
            d -= min(breath, 0.25 * d)
        elif not slur and i < len(items) - 1:
            d *= 0.94
        dn = _slice(curve, it["a"], d)
        if lean and d >= 2.0:
            pts = dn if isinstance(dn, list) else [(0.0, dn), (d, dn)]
            v = _at(pts, 0.33 * d) + lean
            dn = sorted([q for q in pts if abs(q[0] - 0.33 * d) > 0.05] + [(round(0.33 * d, 4), round(v, 4))])
        x = dict(kw)
        x["voice"] = voice
        if tag:
            x["tag"] = tag
        if (slur and not first) or (i == 0 and join):
            x["legato"] = True
        elif "attack" not in x:
            x["attack"] = first_attack
        if last and last_release is not None and i == len(items) - 1:
            x["release"] = last_release
        early = anticipate if (slur and not first) else 0.0
        if early and isinstance(dn, list):
            dn = [(0.0, dn[0][1])] + [(t + early, v) for t, v in dn[1:]]
        x["written"] = round(t0 + it["a"], 4)                   # the beat the pitch is meant to be heard on
        orch.note(inst, it["p"], t0 + it["a"] - early, d + early, dn, art, **x)
        out.append((it["p"], t0 + it["a"], d))
    return out


def sustain(orch, inst, pitch, t0, dur, dyn="p", breath_every=6.5, breath=0.45, voice="1", art="sus", **kw):
    """A held wind or brass note that a player could hold: it is broken every `breath_every` seconds by a
    breath of `breath` seconds, placed so that two players with different `voice` names never breathe together
    (the gap moves with the voice name). One player alone therefore has small holes; two cover each other."""
    curve = _dyn(dyn)
    if dur <= breath_every + 1.0:
        orch.note(inst, pitch, t0, dur, _slice(curve, 0.0, dur), art, voice=voice, attack=0.25, release=0.45, **kw)
        return
    k = sum(ord(c) for c in str(voice)) % 5
    first = breath_every * (0.55 + 0.1 * k)                     # 0.55 .. 0.95 of a breath: staggered by voice
    a = 0.0
    seg = first
    while a < dur - 0.05:
        b = min(dur, a + seg)
        if dur - b < 1.5:
            b = dur
        length = b - a - (breath if b < dur else 0.0)
        more = dict(cont=True) if a > 0 else {}                 # a breath inside one held note is not a new entry
        orch.note(inst, pitch, t0 + a, length, _slice(curve, a, length), art, voice=voice, attack=0.25,
                  release=0.4, **kw, **more)
        a = b
        seg = breath_every


def chord(orch, inst_pitches, t0, dur, dyn="p", art="sus", **kw):
    """Several held notes at once: inst_pitches is [(instrument, midi), ...] or [(instrument, midi, kwargs)]."""
    curve = _dyn(dyn)
    for row in inst_pitches:
        inst, p = row[0], row[1]
        x = dict(kw)
        x.update(row[2] if len(row) > 2 else {})
        orch.note(inst, p, t0, dur, _slice(curve, 0.0, dur), art, **x)


def walk(orch, pitches, t0, unit, dyn="p", inst="basses", art="pizz", ring=1.2, **kw):
    """A walking pizzicato bass: pitches is one midi per step of `unit` seconds (None rests)."""
    curve = _dyn(dyn)
    if isinstance(curve, list):
        curve = [(b * unit, v) for b, v in curve]
    for i, p in enumerate(pitches):
        if p is not None:
            orch.note(inst, p, t0 + i * unit, ring, _at(curve, i * unit), art, **kw)


# ------------------------------------------------------------------------------------------------ 7. the arc
# The highest written dynamic allowed in each sequence (0..1, the orchestra's scale). One curve for the film:
# the door is the only fff; the tutti of S09 is the largest sustained sound and stays at f; the title is p.
# The runner lists every note above its ceiling. A note tagged hit=True at a gate is judged by GATE.
CEILING = {"S00": 0.40, "S13": 0.60, "S01": 0.40, "S02": 0.62, "S03": 0.0, "S04": 0.50, "S05": 0.50, "S06": 0.50, "S07": 0.50,
           "S08": 0.50, "S09": 0.75, "S10": 0.36, "S11": 0.50, "S12": 0.60}
GATE = {"m-strike": 0.75, "m-gate-2": 0.40, "m-door": 1.00}        # forte; a harp chord, not a blow; the only fff
# Exposed soloists are recorded close: a trim in dB (gain_db), not a louder dynamic, so the tone stays soft.
SOLO_TRIM_DB = 9.0
# The gain the mixer is expected to put on the music master (the door, fff, then peaks near -1.6 dBTP). The
# checks report the voice margins at this gain as well as at the stems' own level.
MIX_GAIN_DB = 6.0


def stand_back(orch, k0, spans, ramp=0.4):
    """The supervisor's balance, written into a cue's own notes (score supervisor, third pass). spans:
    [(t0, t1, dB, why), ...] in film seconds. Every note from index k0 on is moved by dB while it sounds inside
    a span, coming and going over `ramp` seconds either side: a held note gets a level curve (x["trim"]: level
    only, so its tone, its sample and its tuning are what the cue's writer chose), a plucked or struck note
    that begins inside the span gets the same number on its gain. A cue calls this last in build(), with its
    own list, so its tools and the runner perform the same notes."""
    from orchestra import INSTRUMENTS

    def w(t, a, b):
        return max(0.0, min(1.0, (t - (a - ramp)) / ramp, ((b + ramp) - t) / ramp))
    for n in orch.notes[k0:]:
        t0, t1 = n["start"], n["start"] + n["dur"]
        hits = [(a, b, d) for a, b, d, *_ in spans if a - ramp < t1 and b + ramp > t0]
        if not hits:
            continue
        short = n["art"] in ("pizz", "spic", "stac") or INSTRUMENTS[n["inst"]]["family"] == "struck"
        if short:
            g = sum(d * w(t0, a, b) for a, b, d in hits)
            if abs(g) > 1e-6:
                n["x"]["gain_db"] = float(n["x"].get("gain_db", 0.0)) + round(g, 3)
            continue
        ts = {0.0, n["dur"]}
        for a, b, _ in hits:
            ts |= {min(n["dur"], max(0.0, x - t0)) for x in (a - ramp, a, b, b + ramp)}
        pts = [(round(t, 4), round(sum(d * w(t0 + t, a, b) for a, b, d in hits), 3)) for t in sorted(ts)]
        if any(abs(v) > 1e-6 for _, v in pts):
            old = n["x"].get("trim")
            if old:                                          # a second list on the same note adds to the first
                ts2 = sorted({t for t, _ in pts} | {t for t, _ in old})
                f = lambda c, t: _at([tuple(p) for p in c], t)    # noqa: E731
                pts = [(t, round(f(old, t) + f(pts, t), 3)) for t in ts2]
            n["x"]["trim"] = pts


def sequence_of(t):
    for s in events()["sequences"]:
        if s["t0"] <= t < s["t1"]:
            return s["id"]
    return events()["sequences"][-1]["id"]


assert abs(FILM_S - float(events()["meta"]["seconds"])) < 1e-9, "themes.FILM_S is not the lock's length (events.json meta.seconds)"


if __name__ == "__main__":
    # The claims of music.md section 7, checked on the data above.
    assert [p for p, _ in invert(Q)] == [p for p, _ in W], "W is Q inverted about D"
    assert (Q_HIGH[2][0] - W[2][0]) % 12 == 6, "minor: tritone on the third note"
    assert (Q_MAJOR[2][0] + 12 - 59) % 12 == 7, "major: a fifth on the third note"
    assert [p for p, _ in to_mode(Q, "major")] == [p for p, _ in Q_MAJOR]
    assert [p for p, _ in to_mode(R_MINOR["bass"], "major")] == [p for p, _ in R_MAJOR["bass"]]
    assert [p for p, _ in to_mode(Q, "dark")][:3] == [62, 57, 63]
    for m, u in UNIT_S.items():
        assert on_frame(u), m
    for k in ("bass", "middle", "top"):
        assert beats(R_MINOR[k]) == 16 and beats(R_MAJOR[k]) == 16
    for form in (R_MINOR, R_MAJOR):                             # no parallel fifths or octaves between any two voices
        grid = {}
        for k in ("bass", "middle", "top"):
            seqn = []
            for p, b in form[k]:
                seqn += [p] * int(b)
            grid[k] = seqn
        for a, b in (("bass", "middle"), ("bass", "top"), ("middle", "top")):
            for i in range(15):
                i0, i1 = (grid[b][i] - grid[a][i]) % 12, (grid[b][i + 1] - grid[a][i + 1]) % 12
                moved = grid[a][i] != grid[a][i + 1] and grid[b][i] != grid[b][i + 1]
                assert not (moved and i0 == i1 and i0 in (0, 7)), (a, b, i)
    assert abs(beats(Q_COMPLETE) * UNIT_S["5/4"] - 8.5) < 1e-9          # 532.0 to 540.5 with the last D held
    print("themes: ok")
    print("gaps of 1.5 s or more:", len(gaps()), " hard stops:", hard_stops())
    for st in range(4):
        print("stage", st, "shares", [round(s, 4) for s in shares(st)], "players", players_for(st),
              "targets dB", [round(x, 1) for x in belief_targets(shares(st))])
