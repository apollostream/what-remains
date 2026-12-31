"""c1: the prologue, the kerb, the first telling as a picture book, the stop, the rewind, the last D.
S00 to S03 and the first three seconds of Shot K's second use (0 to 143 s; the last D rings to 147.8).

Third pass (round 3; the owner's notes, rulings 42 to 47; the film is 660 s and the voice is out/vo4).
Every time is read from src/events.json. The asserts at the head of build() say which grid the cue is written to.

What the third pass changed
  The prologue   New (ruling 42). From the first frame of type (1.5) one viola holds D4, the first note of the
                 question, without asking it: no vibrato, bowed through, the bow changed between the narrator's
                 sentences and never inside a word. From his second line (14.1) a second desk holds A3 under it:
                 the question's first two notes standing as one sound. The A leaves over the cut to the kerb
                 (30.0); the D carries across it. The D lifts once, at 38.2, and the question is asked (38.5).
  Ruling 44      Outside the named silences (src/edit/silences.json) something of this cue is always sounding.
                 The viola's last D of S01 hangs until the six violas have taken it (50.0). After the rewind the
                 same D, begun again forwards at 140.0, is bowed on past the seam with c2 (143.0) and thins only
                 from 145.5, under c2's violas and cellos, which take it over (it used to thin to nothing).
  The edit       S02 is 47.5 to 115.0. The tune comes home a beat late, on the cut to the tag (60.625): its E is
                 held over the bar line as a suspension under "And the price?" and resolves on the cut. The page
                 turns on the cut to the card (76.5) and the tune's last D is the card laid on the folder (77.5).
                 One bar of that D is gone (the editor's trim), so the keys, the door, the rain, the years and
                 The End all stand a bar earlier in the piece than they did.
  The ending     The End stands three seconds alone, then the credits roll four seconds and halt. So the
                 cadence now CLOSES: subdominant on the card (108.0), six-four, dominant, and the tonic on the
                 frame the first credit rises (111.0). Over the roll the picture book's tune starts up again as
                 credit music, quicker (a note to a second, plucked bass on every half second, the tune in three
                 octaves): D, A, F sharp, E ... and the film stops on the half second where its last D is due
                 (115.0). The E is half a second old, mid-bow, over the dominant seventh. The reprise is in the
                 rhythm and tempo of the title in S11 (Q_COMPLETE, 0.5 s units), where the D is at last given.

Strings only, D major, no minor chord (one world has no shadow). One bar is 2.5 s, four beats of 0.625 s.
Beats below count from the start of S02 (47.5).

  1.5          S00. One viola, D4, from nothing, with the sentence. Bow changes at 5.2, 8.9, 13.75, 17.2, 21.85,
               23.75, 25.7, 29.3, 32.6, 35.2: each in a pause of the voice.
 13.85         The second desk, A3, pianissimo. Leaves 28.6 to 30.3, across the cut to Shot K.
 38.5          S01. Theme Q on the one viola: D4 A3 F4 E4 D4. The F leans in at 41.0, half a second before
               "Go on, look at it."; the last D (45.5) hangs into S02.
 47.5  beat 0  S02. D major under the viola's hanging D: cellos D3, violas A3, second violins F#4 (the third it
               has not earned). The picture becomes a drawing on "You've already decided".
 50.0  b 4     The pluck begins: basses on one and three, half the second violins on two and four. Six violas
               take the soloist's D4, and six first violins with them on the G string: STATEMENT 1 of Q in the
               major, D4 A3 F#4 E4 D4. Cellos under it in half notes.
 52.5  b 8     The book opens: the second violins pluck A4 D5 F#5 A5 between two sentences.
 59.08 b 18.5  The two shadows' arms meet: twelve first violins, their first bowed notes, leap the tune's sixth
               A4 to F#5 on that frame, a beat and a half after the tune's own E, and follow it down: E5 over
               the bar line (60.0), D5 with the tune on the cut to the tag (60.625). The bass plucks F#2 there.
 65.0  b 28    The tune in small, plucked, four times as fast: D5 A4 F#5 E5, a chord to each note
               (D, D/F#, Gmaj7, A7), the bass walking up under it. Its last note is ...
 67.5  b 32    ... the first note of STATEMENT 2, bowed, on the cut to the folder: twelve first violins
               D5 A4 F#5 E5 D5, the twelve of statement 1 still singing it an octave below. Second violins
               answer by step (A4 F#4 B4 A4 G4 F#4). The pluck changes its step: after the beat, twice a bar.
 75.0  b 44    The page turns: the book's plucked figure falling in eighths (B5 G5 D5 B4); then, from the cut to
               the card (76.5), rising five to the half bar (A4 C#5 E5 G5) into ...
 77.5  b 48    ... the tune's last D as the card is laid.
 80.0  b 52    "The seller would rather you didn't." The music does not notice. G, D over F#, E major seventh
               (brighter exactly where it should not be), A with the fourth held. The upper violas keep D4.
 84.4  b 59    The first violins dance: the tune's leap and step twice, a tone higher the second time
               (A4 F#5 E5, B4 G#5 F#5 E5). The first time is under his last words; the second is in the gap.
 90.0  b 68    The keys: nothing attacks from 89.4 to 90.6. Then the fourth resolves, the seventh comes in
               under it, violins rise A B C# as the bass falls: a wedge through the door (91.5).
 92.5  b 72    STATEMENT 3, everyone: the tune in three octaves (six violins, twelve violins, six violas);
               the cellos' tenor; the bass four to the bar.
 95.5          The rain: eight second violins pluck falling drops, three notes against the two of the bar,
               until the cut at 99.0.
 99.0          The years. A plucked third on the frame each season turns, climbing: B4 D5, C#5 E5, D5 F#5, F#5 A5.
               The halo of six violins sings the tune's F#6 E6 D6 over them: the years have the gap to themselves.
102.5  b 88    The tune reaches D on a first inversion, and for one bar the cellos alone move: A3 F#4 E4 D4,
               the tune's leap and fall. Home is the root position at 105.0, under "and a good decision."
108.0          THE END. IV with the sixth, divisi (108.0); I six-four (109.25) and V7 (110.125), non divisi
               (double stops), the basses' lower octave entering; the top falls B A G.
111.0          The tonic, on the frame the credit rises, and the tune again: one note to a second.
115.0          Cut (the runner's hard stop), one eighth before the tune's last D.
115 - 132      Nothing.
132 - 140      derive(): the strings' stem from 38.5 to 115.0 backwards in eight seconds, beginning on the cut
               dominant; over its end the viola's D of 140.0 backwards at its own speed, so the rewind ends on
               the instant that note begins: one sound, mirrored about the cut to Shot K.
140.0 - 147.8  The D, forwards, alone under Shot K (the film's first note again), until c2's violas have it.
"""
import json
import math
import os

import numpy as np

import themes as _T
from themes import (BREATH, Q, SOLO_TRIM_DB, SR, UNIT_S, ev, events, phrase, seq)

ID = "c1"
RANGE = (0.0, 143.0)                                            # c2 begins at 143.0: four violas take the D under Shot K

# The prologue is a new sequence (ruling 42) and themes.CEILING, which is the composer's, may not know it yet:
# it is the kerb's dynamic. setdefault, so the composer's own figure rules as soon as there is one.
_T.CEILING.setdefault("S00", _T.CEILING.get("S01", 0.40))

q = UNIT_S["4/4"]                                               # 0.625 s
U = 0.5 / q                                                     # the credit roll's beat: half a second (0.8 of a beat)
CEIL = 0.62
SOLO_DB = SOLO_TRIM_DB + 6.0                                    # the one viola, close: heard under the narrator
HELD_DB = SOLO_DB + 2.0                                         # the held D of the prologue: nearer, not louder in tone
DESK2_DB = HELD_DB - 3.5                                        # the second desk stands behind the first
D_BACK_S = 2.4                                                  # the D of 140.0 is mirrored for this long before it

# The one dynamic curve of the first telling (inner strings; the tune sits a little above it).
BASE = [(47.5, 0.48), (48.2, 0.59), (50.0, 0.57), (53.0, 0.55), (59.4, 0.55), (59.8, 0.57), (60.6, 0.57), (61.2, 0.55),
        (65.0, 0.55), (67.5, 0.57), (76.0, 0.58),
        (80.0, 0.58), (82.0, 0.58), (85.0, 0.56), (87.5, 0.56), (89.9, 0.53), (90.4, 0.58), (91.5, 0.58), (92.5, 0.58),
        (101.8, 0.58), (103.1, 0.60), (105.0, 0.57), (107.1, 0.55), (108.0, 0.57), (109.25, 0.60), (110.125, 0.62),
        (111.0, 0.62), (116.5, 0.62)]
CADENCE_DB = (1.5, 2.5, 3.0, 4.5)                               # see the end of build(): IV, six-four, V7, the credits
DIP, LEAN = 0.02, 0.03                                          # the low strings hardly move for the voice
TUNE_DIP = 0.07                                                 # the tune under a sentence: softer is darker; it is
#                                                                 twelve players, and the cellos and basses carry the level


def _lin(pts, t):
    if t <= pts[0][0]:
        return pts[0][1]
    for (a, va), (b, vb) in zip(pts, pts[1:]):
        if t <= b:
            return va + (vb - va) * (t - a) / (b - a)
    return pts[-1][1]


def shot(sid):
    """(t0, t1) of a shot of the cut list."""
    s = next(s for s in events()["shots"] if s["id"] == sid)
    return s["t0"], s["t1"]


# Plucked notes whose draw of samples measured out of tune are trimmed in cents (c1_tools.py --tune writes the
# table from the pitch check; the draw itself does not change).
_TUNE_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "c1_tune.json")
TUNE = json.load(open(_TUNE_PATH)) if os.path.exists(_TUNE_PATH) else {}


def tuned(inst, pitch, t):
    c = TUNE.get(f"{inst}|{int(pitch)}|{t:.3f}")
    return dict(cents=c) if c else {}


DRAW = {}                                                       # {time: voice}: another draw of samples for a plucked bass note
# A plucked violin note whose desks' draw measured as two pitches (the pitch check jumped 50 cents between trims):
# another draw, by voice name. {(pitch, time): voice}
PLUCK_DRAW = {(73, 76.75): "pzc"}

QUIET = {"N0207_4": 0.05}                                       # a sentence said softly: everyone gives it more room
_QUIET = []


def level(t, sp, dip=DIP, lean=LEAN):
    """The written dynamic at film time t: the curve, lower under the voice, leaning in the gaps."""
    v = _lin(BASE, t)
    for a, b, d in _QUIET:
        if a - 0.3 < t < b + 0.35:
            v -= d * min(1.0, (t - (a - 0.3)) / 0.3, ((b + 0.35) - t) / 0.35)
    shade = 0.0
    for a, b, _ in sp:
        if a - 0.3 < t < b + 0.35:
            shade = max(shade, min(1.0, (t - (a - 0.3)) / 0.3, ((b + 0.35) - t) / 0.35))
    v -= (dip(t) if callable(dip) else dip) * shade
    for (_, b, _), (a2, _, _) in zip(sp, sp[1:]):
        gap = a2 - b
        if gap >= 0.9 and b < t < a2:
            v += lean * min(1.0, gap / 2.0) * math.sin(math.pi * (t - b) / gap) ** 2
    return v


# ---------------------------------------------------------------------------------------- S00 and S01: one viola
# The held D. Written as it is bowed: a new bow in each pause of the voice (never inside a word), no stroke
# longer than five seconds (SAMPLER.md, weakness 1), each stroke shaped. Film seconds.
BOWS = (5.2, 8.9, 13.75, 17.2, 21.85, 23.75, 25.7, 29.3, 32.6, 35.2)
HELD = 0.25                                                     # the held D under the voice
HELD_PTS = [(1.5, 0.10), (2.9, 0.27), (4.4, 0.31), (5.4, 0.26)]      # from nothing, with the type; four seconds to read by


def _held_level(t, sp):
    """The viola's D of the prologue: it gives the voice a little room and leans, like a breath, where he pauses."""
    if t <= HELD_PTS[-1][0]:
        return _lin(HELD_PTS, t)
    v = HELD
    for (_, b, _), (a2, _, _) in zip(sp, sp[1:]):
        gap = a2 - b
        if b < t < a2 and gap > 0.3:
            v += min(0.07, 0.035 + 0.02 * gap) * math.sin(math.pi * (t - b) / gap) ** 2
    if 29.0 < t < 35.5:                                         # "... with a used car." The cut to the kerb: the note opens
        v = max(v, HELD + 0.03 + 0.05 * math.sin(math.pi * (t - 29.0) / 6.5) ** 0.7)
    elif t >= 35.5:                                             # "Here it is. You've found the car.": it stays open
        v = max(v, HELD + 0.03)
    return v


def _s00_s01(orch):
    """S00: the first note of the question, held and not asked. S01: the question, alone."""
    t_p, t_q = ev("m-prologue-viola")[0], ev("m-theme-q-viola")[0]            # 1.5, 38.5
    t_s02 = seq("S02")[0]                                                      # 47.5
    look = next(n for n in events()["narration"] if n["id"] == "N0102")["t0"]  # "Go on, look at it." 41.5
    assert abs(t_p - 1.5) < 1e-9 and abs(t_q - 38.5) < 1e-9 and abs(look - 41.5) < 1e-6 and t_s02 == 47.5, \
        "S00 and S01 are written to this lock"
    sp = [(0.0, t_p, "")] + [s for s in _T.spoken() if s[0] < t_q] + [(t_q, t_q, "")]
    wpath = os.path.join(_T.LOCK, "voice.words.json") if _T.LOCK else os.path.join(_T.FEATURE, "src", "edit", "voice.words.json")
    if os.path.exists(wpath):                                                 # no bow changes inside a word
        words = [w for v in json.load(open(wpath))["sentences"].values() for w in v["words"]]
        for b in BOWS:
            assert not any(w0 - 0.02 < b < w1 + 0.02 for _, w0, w1 in words), f"the bow change at {b} is inside a word"
    edges = (t_p,) + BOWS + (t_q,)
    held = [(62, b - a) for a, b in zip(edges, edges[1:])]
    # the question: D, A, the leap to F half a second before the words, E, and the D that S02 is built under
    f_t = look - 0.5                                                          # 41.0
    quest = [(Q[0][0], 1.25), (Q[1][0], f_t - t_q - 1.25), (Q[2][0], 3.25), (Q[3][0], 1.25), (Q[4][0], 4.5)]
    said, done = look - t_q, 43.16 - t_q
    pts = [(0.01 * k, round(_held_level(t_p + 0.01 * k, sp), 3)) for k in range(0, int((t_q - 0.45 - t_p) * 100), 25)]
    pts += [(t_q - 0.42 - t_p, 0.21), (t_q - 0.3 - t_p, 0.14)]               # the D lifts: the one breath before the question
    r = t_q - t_p
    pts += [(r, 0.22), (r + 0.6, 0.33), (r + 1.2, 0.27),                      # D: asked, a small swell, as a bow does
            (r + 1.5, 0.31), (r + 2.4, 0.27),                                 # A: lower, waiting
            (r + 2.85, 0.40),                                                 # F: the leap, the loudest moment of S01
            (r + said, 0.37), (r + said + 0.5, 0.34), (r + done, 0.34),       # under "Go on, look at it.": it hardly gives way
            (r + done + 0.55, 0.38), (r + 5.75, 0.31),                        # it leans once more, after the words
            (r + 6.4, 0.28),                                                  # E
            (r + 7.4, 0.31), (r + 8.2, 0.27), (r + 9.0, 0.24),                # D: S02's chord comes in under it (47.5)
            (r + 10.3, 0.17), (r + 11.5, 0.08)]                               # and the six violas take it (50.0): al niente
    cutp = t_q - 0.3 - t_p                                                    # the D lifts three tenths before the question
    held[-1] = (62, held[-1][1] - 0.3)
    phrase(orch, "solo_viola", held, t_p, 1.0, voice="q", tag="Q", vib=0, gain_db=HELD_DB,
           first_attack=1.3, last_release=0.45, lean=0.0, tight=True, dyn=[x for x in pts if x[0] <= cutp + 1e-6])
    phrase(orch, "solo_viola", quest, t_q, 1.0, voice="q", tag="Q", vib=0, gain_db=SOLO_DB,
           first_attack=0.14, last_release=1.6, lean=0.0, tight=True, dyn=[(x - r, v) for x, v in pts if x >= r - 1e-6])
    # the second desk: A3 under the D, from the narrator's second line; it leaves across the cut to the kerb
    n2 = next(n for n in events()["narration"] if n["id"] == "N0002")["t0"]   # 14.1
    cut = seq("S01")[0]                                                       # 30.0
    b2 = (n2 - 0.25, 18.45, 22.0, 25.75, cut + 0.3)                           # its bow changes, never with the first desk's
    phrase(orch, "solo_viola", [(57, b - a) for a, b in zip(b2, b2[1:])], b2[0], 1.0, voice="q2", tag="Q", vib=0,
           gain_db=DESK2_DB, pan=0.34, first_attack=1.1, last_release=1.4, lean=0.0, tight=True,
           dyn=[(0, 0.08), (1.6, 0.19), (7.9, 0.19), (8.6, 0.23), (9.7, 0.19), (14.0, 0.20), (15.0, 0.17), (16.45, 0.05)])


def on_the_frame(notes, times, struck_only=True):
    """(Score supervisor, second pass.) A plucked or struck note written on a cut or a lit frame is a hit: the
    sampler's ordinary spread of a section's entries put some of them 6 to 21 ms BEFORE the frame."""
    for n in notes:
        if any(abs(n["start"] - t) < 1e-4 for t in times) and (not struck_only or n["art"] in ("pizz", "spic", "stac")
                                                               or n["inst"] in STRUCK) and not n["x"].get("legato"):
            n["x"]["hit"] = True


STRUCK = ("harp", "piano", "celesta", "glockenspiel", "vibraphone", "marimba", "timpani", "woodblock", "snare", "bass_drum", "tam_tam")


def build(orch):
    mine = len(orch.notes)
    _s00_s01(orch)
    B0, s02_end = seq("S02")[0], seq("S02")[1]                       # 47.5, 115.0
    sp = [s for s in _T.spoken() if s[1] > B0 - 2.5 and s[0] < s02_end + 5]
    _QUIET[:] = [(a, b, QUIET[i]) for a, b, i in sp if i in QUIET]

    def tb(beat):
        return B0 + beat * q
    cad_t = ev("m-cadence")[0]                                       # 108.0: The End
    roll_t = ev("credit-rises")[0]                                   # 111.0: the credits roll
    cut_t = ev("m-cut-off")[0]                                       # 115.0
    key = events()["key_sounds"][0]
    key = key["t"] if isinstance(key, dict) else key                 # 90.0
    arms = ev("shadows-meet")[0]                                     # 59.083
    rain0, rain1 = ev("s-rain")                                      # 95.5 to 99.0
    seasons = [ev(f"season-{k}")[0] for k in (1, 2, 3, 4)]           # 99.0, 101.25, 103.5, 105.75
    t_tag, t_folder, t_card = shot("S02.3")[0], shot("S02.4")[0], shot("S02.5")[0]     # 60.625, 67.5, 76.5
    t_laid = ev("card-laid")[0]                                      # 77.5
    grid = dict(B0=(B0, 47.5), tag=(t_tag, tb(21)), folder=(t_folder, tb(32)), card=(t_card, 76.5), laid=(t_laid, tb(48)),
                key=(key, tb(68)), door=(shot("S02.7a")[0], 91.5), rain=(rain0, 95.5), years=(seasons[0], 99.0),
                end=(cad_t, 108.0), roll=(roll_t, 111.0), cut=(cut_t, 115.0), s02=(s02_end, 115.0))
    for k, (a, b) in grid.items():
        assert abs(a - b) < 1e-6, f"the cue is written to this grid: {k} is at {a}, written for {b}"
    assert tb(17.5) < arms < tb(19.6), "the arms meet between the tune's E and the bar line"
    cad = (cad_t - B0) / q                                           # 96.8: the cadence, in beats from the start of S02
    SIX, DOM, TON = (109.25 - B0) / q, (110.125 - B0) / q, (roll_t - B0) / q        # 98.8, 100.2, 101.6
    d_iv, d_64, d_v = SIX - cad, DOM - SIX, TON - DOM               # 2.0, 1.4, 1.4 beats

    # For the violins the voice is one span wherever its sentences are less than a second apart: they stand
    # back once and stay back, instead of surging for a third of a second between two sentences.
    spv = []
    for a, b, i in sp:
        if spv and a - spv[-1][1] < 1.0:
            spv[-1] = (spv[-1][0], b, i)
        else:
            spv.append((a, b, i))

    def line(inst, voice, beat0, notes, off=0.0, top=CEIL, dip=DIP, lean=LEAN, said=None, **kw):
        """One slurred line from `beat0` (quarter notes from the start of S02), following the cue's dynamic curve.
        off: this voice's place above or below the curve (a number, or a function of film time);
        dip, lean: how far it stands back under a sentence and leans in a gap."""
        t0 = tb(beat0)
        n = sum(x[1] for x in notes if x != BREATH)
        f = off if callable(off) else (lambda t: off)
        pts = [(b * 0.5, round(min(top, max(0.08, level(t0 + b * 0.5 * q, said or sp, dip, lean) + f(t0 + b * 0.5 * q))), 3))
               for b in range(int(2 * n) + 2)]
        kw.setdefault("tag", "harm")
        return phrase(orch, inst, notes, t0, q, dyn=pts, voice=voice, lean=0.0, **kw)

    def pluck(inst, pitches, beat, off=0.0, players=8, tag="pluck", t=None, **kw):
        """One plucked note or chord (the players divide) at a beat, or at film time t."""
        t = tb(beat) if t is None else t
        assert not (key - 0.6 < t < key + 0.6), "nothing attacks round the keys"
        pitches = pitches if isinstance(pitches, (list, tuple)) else [pitches]
        for k, p in enumerate(pitches):
            orch.note(inst, p, t, 1.0, round(min(CEIL, max(0.1, level(t, sp) + off)), 3), "pizz",
                      players=max(2, players // len(pitches)), tag=tag, voice=PLUCK_DRAW.get((p, round(t, 3)), f"pz{k}"),
                      **tuned(inst, p, t), **kw)

    # The violins' notes lie where the voice is (their fundamentals from 440 Hz, their brightness in 1 to 4 kHz).
    # Under a sentence they stand well back and the tune is carried an octave below; in a gap they lean.
    DEEP = {"N0204_1": 0.30, "N0205_1": 0.26, "N0207_3": 0.30, "N0207_4": 0.36, "N0208_1": 0.33}     # by sentence id
    where = {i: (a, b) for a, b, i in sp}

    def vn_dip(t):
        for sid, d in DEEP.items():
            if sid in where and where[sid][0] - 0.3 < t < where[sid][1] + 0.35:
                return d
        if t > key + 0.9:
            return 0.28                                             # statement 3: the tune in octaves, under speech
        return 0.22
    VN = dict(dip=vn_dip, lean=0.06, said=spv)

    # Pitches, for reading: D2 38  E2 40  F#2 42  G2 43  G#2 44  A2 45  B2 47  C#3 49  D3 50  E3 52  F#3 54  G3 55
    #   G#3 56  A3 57  B3 59  C#4 61  D4 62  E4 64  F#4 66  G4 67  G#4 68  A4 69  B4 71  C#5 73  D5 74  E5 76
    #   F#5 78  G5 79  G#5 80  A5 81  B5 83  D6 86  F#6 90.      Lengths are quarter notes of 0.625 s; a bar is four.
    # Beats count from 47.5: statement 1 is 4, the tag 21, statement 2 (the folder) 32, the card laid 48, the keys 68,
    # statement 3 is 72, home 92, The End 96.8, the six-four 98.8, the dominant 100.2, the tonic and the credits 101.6,
    # the cut 108. Over the credits a note of U (0.8 of a beat) is half a second.

    # ------------------------------------------------------------ violas, upper six: the tune, three times, and the thread of D
    line("violas", "s02.q", 4,
         [(62, 4), (57, 4), (66, 6), (64, 3), (62, 10), (61, 1),             # STATEMENT 1 (50.0); the E held over the bar; home on the tag
          (62, 4), (57, 4), (66, 6), (64, 2), (62, 4),                       # statement 2, under the violins (67.5)
          (62, 4), (62, 4), (62, 4), (62, 4), (62, 1), (61, 3),              # the thread; the fourth held, then C#4 at 90.625
          (62, 4), (57, 4), (66, 6), (64, 2),                                # statement 3: the tune again, under the octaves
          (62, 1), (59, 2), (62, 1), (62, cad - 92),                         # bar of the cellos: B3 fills the IV; home
          (64, d_iv), (66, d_64), (67, d_v),                                 # The End: E4; F#4; G4, the seventh
          (62, 2 * U), (57, 2 * U), (66, 3 * U), (64, 2 * U)],               # the credits: D4 A3 F#4 E4 and no more
         off=0.05, dip=TUNE_DIP, players=6, first_attack=0.5, tag="Q_major")
    # ------------------------------------------------------------ violas, lower six: a third above the cellos
    line("violas", "s02.va", 0,
         [(57, 4), (57, 4), (57, 4), (55, 8),                                # to the tag: A3, bowed again each bar; G3
          (54, 2), (57, 2), (59, 2), (57, 2), (54, 1), (57, 1), (59, 1), (57, 1),
          (57, 4), (57, 4), (59, 4), (62, 2), (61, 2), (62, 2), (57, 2),     # statement 2: A3 A3 B3 . D4 C#4 . D4 A3
          (55, 4), (57, 4), (59, 2), (64, 2), (57, 8),                       # the seller: G3 A3 B3 E4 A3
          (57, 2), (54, 2), (57, 4), (55, 6), (57, 2),                       # statement 3: A/F# exchanged with the cellos
          (57, 1), (55, 2), (57, 1), (50, cad - 92), BREATH,                 # A G A under the cellos; D3, home
          (62, d_iv), (57, d_64), (57, d_v),                                 # The End: D4; A3
          (57, 4 * U), (59, 3 * U), (55, 2 * U)],                            # the credits: A3 . B3 G3 (the seventh)
         players=6, first_attack=0.45)

    # ------------------------------------------------------------ cellos: the tenor, in half notes
    line("cellos", "s02.vc", 0,
         [(50, 10), (54, 2), (47, 2), (50, 4), (45, 2),                                # D3 ... F#3 . B2 D3 . D3 A2
          (50, 2), (54, 2), (50, 2), (57, 2), (50, 3), (52, 1),                        # to the folder: D3 F#3 . D3 A3 . D3 E3
          (54, 2), (50, 2), (54, 2), (50, 2), (55, 2), (50, 2), (55, 2), (57, 2),      # statement 2: F#3 D3 . F#3 D3 . G3 D3 . G3 A3
          (54, 2), (57, 2),                                                            # the card laid
          (50, 2), (47, 2), (50, 2), (57, 2), (52, 2), (59, 2), (52, 5), (55, 3)],     # the seller; the seventh G3 at 90.625
         off=0.03, players=10, first_attack=0.45)
    line("cellos", "s02.vc", 72,                                             # statement 3: the tenor
         [(54, 2), (57, 2), (62, 2), (57, 2), (59, 2), (62, 2), (59, 2), (61, 2), BREATH],     # ... B3 C#4, against the tune's fall
         off=0.04, players=10, join=True)
    line("cellos", "s02.vc", 88,                                             # the years: Q's leap and fall, alone
         [(57, 1), (66, 2), (64, 1), (62, 2), (57, cad - 94)],               # A3 F#4 E4 | D4 A3
         off=0.06, players=10, first_attack=0.12, tag="Q_major", lean=0.06)

    # ------------------------------------------------------------ second violins, the eight who bow
    line("violins2", "s02.v2", 0,
         [(66, 8), (62, 10), (64, 2), (66, 4), (67, 2), (66, 2), (66, 2), (67, 2),      # to the folder: F#4 . D4 . E4 . F#4 G4 F#4 . F#4 G4
          (69, 4), (66, 4), (71, 4), (69, 2), (67, 2), (66, 4), BREATH,                 # statement 2: A4 F#4 B4 A4 G4 F#4
          (67, 4), (66, 4), (68, 4), (69, 5), (64, 1), (67, 1), (69, 1),                # the seller: G F# G# A; E G A
          (69, 4), (66, 4), (71, 4), (69, 2), (67, 2),                                  # statement 3: the same answer
          (66, 1), (62, 3), (66, 3.8), (69, cad - 95.8),                                # F#4, D4, under the cellos; home; A
          (74, d_iv), (74, d_64), (73, d_v),                                            # The End: D5 . C#5, the leading note,
          (74, 7 * U), (73, 2 * U)],                                                    # which gets its D on the credits, and is led away again
         players=8, first_attack=0.45, dip=0.12, lean=0.05, said=spv)

    # ------------------------------------------------------------ first violins, twelve
    line("violins1", "s02.v1", 17.5,                                         # the arms meet (59.083): A4 to F#5; E5 over the bar; D5 on the tag
         [(69, (arms - tb(17.5)) / q), (78, 20 - (arms - B0) / q), (76, 1), (74, 2.2)],
         off=0.03, players=12, first_attack=0.3, last_release=0.9, tag="Q_major", **VN)
    line("violins1", "s02.v1", 28,
         [(69, 4),                                                     # A4, under the plucked tune
          (74, 4), (69, 4), (78, 6), (76, 2), (74, 4), BREATH,         # STATEMENT 2 (67.5): D5 A4 F#5 E5 D5
          (71, 4), (69, 3), (78, 1), (76, 1), (71, 1), (80, 1), (78, 1),     # B4 A4; the dance
          (76, 5), (69, 1), (71, 1), (73, 1),                          # E5 over the keys; then A B C#
          (74, 4), (69, 4), (78, 6), (76, 2), (74, cad - 88),          # STATEMENT 3 (92.5): the lower octave
          (83, d_iv), (81, d_64), (79, d_v),                           # The End: B5 A5 G5
          (74, 2 * U), (69, 2 * U), (78, 3 * U), (76, 2 * U)],         # the credits: D5 A4 F#5 E5
         off=0.03, players=12, first_attack=0.6, tag="Q_major", **VN)
    # The other six. Through statements 1 and 2 they bow the tune with the violas, on the G string, at the
    # violas' pitch: twelve players on the tune where the voice is not (more players, lower, not louder).
    line("violins1", "s02.v1h", 4, [(62, 4), (57, 4), (66, 6), (64, 3), (62, 10), (61, 1),
                                    (62, 4), (57, 4), (66, 6), (64, 2), (62, 4)],
         off=0.03, dip=TUNE_DIP, players=6, first_attack=0.5, last_release=0.8, tag="Q_major")
    # From the keys they take the tune an octave above, as a halo. It stands back under "and the years go by"
    # and blooms as the years begin (99.0): F#6, E6, D6 over the seasons, which have that gap to themselves.
    halo = lambda t: -0.10 if t < cad_t - 0.9 else min(0.0, -0.10 + 0.10 * (t - (cad_t - 0.9)) / 0.9)     # noqa: E731
    line("violins1", "s02.v1h", 69, [(69, 1), (71, 1), (73, 1), (86, 4), (81, 4), (90, 6), (88, 2), (86, cad - 88),   # A B C#; D6 A5 F#6 E6 D6
                                     (95, d_iv), (93, d_64), (91, d_v),                                               # B6 A6 G6
                                     (86, 2 * U), (81, 2 * U), (90, 3 * U), (88, 2 * U)],                             # D6 A5 F#6 E6
         off=halo, players=6, first_attack=0.3, tag="Q_major", dip=0.32, lean=0.10, said=spv)

    # ------------------------------------------------------------ the pluck
    # the book opens (52.5): A4 D5 F#5 A5, in eighths, between "make sure." and "Well,"
    for k, p in enumerate((69, 74, 78, 81)):
        pluck("violins2", p, 8 + 0.5 * k, off=-0.06 + 0.02 * k, players=8, tag="book")
    # the tune in small (65.0): D5 A4 F#5 E5 in eighths 2, 2, 3, 1; its fifth note is the violins' bowed D5 at 67.5
    for b, p in ((28, 74), (29, 69), (30, 78), (31.5, 76)):
        pluck("violins2", p, b, off=0.04, players=8, tag="Q_major")
    # The eight second violins who do not bow, two notes to a chord. Three ways of being light, so that the
    # narrator's lines are not ticked off by an even accompaniment:
    #   statements 1 and 3   on two and four
    #   statement 2          after the beat, twice a bar, in eighths: (bass) pa-pa, (bass) pa-pa
    #   the seller's bars    a rising figure of three plucked eighths in the middle of the bar
    CH = [(4, 8, (66, 69)), (8, 12, (62, 69)), (12, 18, (59, 62)), (18, 20, (61, 67)), (20, 24, (66, 69)),
          (24, 26, (67, 71)), (26, 28, (66, 69)),
          (32, 36, (66, 69)), (36, 40, (62, 69)), (40, 46, (59, 62)), (46, 48, (61, 67)), (48, 52, (66, 69)),
          (71, 72, (61, 67)), (72, 76, (66, 69)),
          (84, 86, (59, 62)), (86, 88, (61, 67)), (88, 90, (62, 67)), (90, 92, (62, 64)), (94, 96, (66, 69))]

    def chord_at(b):
        return next((ch for b0, b1, ch in CH if b0 <= b < b1), None)
    for b in range(5, 96, 2):
        ch = chord_at(b)
        if ch is None or b == 9:                                     # (9: the book is opening)
            continue
        if 32 <= b < 44 or 48 <= b < 52:                             # statement 2: pa-pa (the page turns instead at 44)
            pluck("violins2", ch, b - 0.5, off=-0.10, players=8, tag="pah")
            pluck("violins2", ch, b, off=-0.07, players=8, tag="pah")
        elif not 44 <= b < 48:
            pluck("violins2", ch, b, off=-0.07, players=8, tag="pah")
    # the page turns (75.0): the book's opening figure falling in eighths, B5 G5 D5 B4; the bass plucks A2 (76.25);
    # then from the cut to the card (76.5) it rises, five to the half bar with the bass's A: A4 C#5 E5 G5, into the
    # tune's last D as the card is laid (77.5)
    for k, p in enumerate((83, 79, 74, 71)):
        pluck("violins2", p, 44 + 0.5 * k, off=-0.05 + 0.01 * k, players=8, tag="book")
    for k, p in enumerate((69, 73, 76, 79)):
        pluck("violins2", p, None, off=-0.01 + 0.01 * k, players=8, tag="book", t=t_card + 0.25 * k)
    # the seller's bars: three rising eighths from the second beat (G; D over F#; E7; A with the fourth)
    for bar0, fig in ((52, (62, 67, 71)), (56, (62, 66, 69)), (60, (64, 68, 71)), (64, (64, 69, 74))):
        for k, p in enumerate(fig):
            pluck("violins2", p, bar0 + 1 + 0.5 * k, off=-0.08 + 0.02 * k, players=8, tag="pah")
    # the rain (95.5 to 99.0): drops in eighths, falling in threes against the bar's twos
    drops = [81, 78, 74] * 2 + [83, 79, 74, 83, 79]
    for k, p in enumerate(drops):
        t = _T.snap(rain0) + 0.125 + k * q / 2
        if t < rain1 - 0.2:
            pluck("violins2", p, None, off=-0.10, players=4, tag="rain", t=t)
    # the years: a plucked third on the frame each season turns, climbing
    for t, ch in zip(seasons, ((71, 74), (73, 76), (74, 78), (78, 81))):
        pluck("violins2", ch, None, off=-0.08, players=8, tag="season", t=t, hit=True)
    # ... and at The End those eight take their bows: G5, F#5, E5; on the credits F#5, B4, A4
    line("violins2", "s02.v2a", cad, [(79, d_iv), (78, d_64), (76, d_v), (78, 4 * U), (71, 3 * U), (69, 2 * U)],
         players=8, first_attack=0.2, **VN)

    # ------------------------------------------------------------ The End, 108.0: IV with the sixth, divisi
    #   G2 . D3 G3 . D4 E4 . D5 G5 . B5 B6         then, non divisi,
    #   A1 A2 . D3 F#3 . A3 F#4 . D5 F#5 . A5 A6   and   A1 A2 . A2 E3 . A3 G4 . C#5 E5 . E5 G5 G6
    # Four lines over the bass. The top falls B A G (first violins, in octaves). Under it in thirds G F# E
    # (half the seconds, the cellos two octaves below). The upper violas rise against them, E F# G, so that
    # the seventh is reached from both sides and stands in three octaves. The other seconds have D D C#.
    # This time it closes: the dominant is 110.125 and the tonic is the frame the credit rises (111.0).
    line("cellos", "s02.vc", cad, [(55, d_iv - 1), (57, 0.5), (59, 0.5),                    # G3, then A3 B3 rising
                                   (54, d_64), (52, d_v),                                     # F#3 E3
                                   (54, 2 * U), (57, 2 * U), (55, 3 * U), (52, 2 * U)],       # the credits: F#3 A3 G3 E3
         players=5, join=True)
    line("cellos", "s02.vcb", cad, [(50, d_iv), (50, d_64), (45, d_v), (50, 7 * U), (45, 2 * U)],      # D3 . A2; D3 . A2
         players=5, first_attack=0.12)
    # What each half plays over the credits (as written in its own line above); the other half doubles it.
    ROLL = {"s02.v2": [(74, 7 * U), (73, 2 * U)], "s02.v2a": [(78, 4 * U), (71, 3 * U), (69, 2 * U)],
            "s02.q": [(62, 2 * U), (57, 2 * U), (66, 3 * U), (64, 2 * U)], "s02.va": [(57, 4 * U), (59, 3 * U), (55, 2 * U)],
            "s02.vc": [(54, 2 * U), (57, 2 * U), (55, 3 * U), (52, 2 * U)], "s02.vcb": [(50, 7 * U), (45, 2 * U)]}
    # 109.25: I six-four, then V7 (110.125). Non divisi: every desk of the seconds, the violas and the cellos
    # takes the other half's note as well, as a double stop, so the three inner sections are twice as many voices
    # on the same players. That, the basses' lower octave and the hairpin are the crescendo. They stay
    # non divisi over the credits: the tune is in three octaves on twenty-four players and six more violas.
    for inst, n, pairs in (("violins2", 8, (("s02.v2", [74, 73]), ("s02.v2a", [78, 76]))),
                           ("violas", 6, (("s02.q", [66, 67]), ("s02.va", [57, 57]))),
                           ("cellos", 5, (("s02.vc", [54, 52]), ("s02.vcb", [50, 45])))):
        for k, (voice, _) in enumerate(pairs):
            other = pairs[1 - k][1]                                  # the same desks' second string
            line(inst, voice + ".ds", SIX, [(other[0], d_64), (other[1], d_v)] + ROLL[pairs[1 - k][0]], players=n, first_attack=0.18)
    # and on the dominant the twelve firsts take E5 under their G5 (A string and E string), the last voices to enter
    line("violins1", "s02.v1.ds", DOM, [(76, d_v)], players=12, first_attack=0.3, last_release=0.35)

    # ------------------------------------------------------------ the walking bass (pizzicato), then arco
    R = None
    steps = [38, R, 45, R,      42, R, 45, R,      43, R, 47, R,      43, R, 45, 49,       # statement 1 (from beat 4)
             38, 42, 45, R,     38, R, 47, R,      38, 42, 43, 45,                         # F#2 on the cut to the tag (21); the tune in small
             38, 42, 45, 50,    42, R, 45, R,      43, R, 50, R,      47, 50, 45, R,       # statement 2 (32)
             38, R, 42, R,                                                                 # the card laid (48)
             43, R, 50, R,      42, R, 45, 50,                                             # the seller (52)
             40, 44, 47, 52,    45, R, 40, R,      R, 45, 43, 40,                          # E7; the fourth; the keys (68) and the wedge
             38, 42, 45, 43,    42, 45, 50, 45,    43, 47, 50, 47,    43, 47, 45, 40,      # statement 3 (72)
             42, 43, 47, 45,    38, R, 45, R]                                              # the cellos' bar (88); home (92)
    for i, p in enumerate(steps):
        if p is None:
            continue
        t = tb(4 + i)
        assert not (key - 0.6 < t < key + 0.6), "nothing attacks round the keys"
        n = 8 if t >= tb(72) - 0.1 else 6
        draw = dict(voice=DRAW[round(t, 3)]) if round(t, 3) in DRAW else {}
        orch.note("basses", p, t, 1.2, round(min(CEIL, level(t, sp) + (0.02 if t >= tb(72) else 0.05)), 3), "pizz",
                  players=n, tag="walk", **draw, **tuned("basses", p, t))
    orch.note("basses", 42, tb(cad - 1), 0.9, 0.50, "pizz", players=4, tag="walk", **tuned("basses", 42, tb(cad - 1)))      # F#2: four pluck it,
    #                                                                                         four have their bows ready
    # arco: G2 under the subdominant; at the six-four the other four enter an octave below; A to the tonic, and
    # under the credits four hold the roots (D2, G2, A2) while the other four put their bows down and walk
    line("basses", "s02.cb", cad, [(43, d_iv), (45, d_64 + d_v), (38, 4 * U), (43, 3 * U), (45, 2 * U)], players=4, first_attack=0.1)
    line("basses", "s02.cb8", SIX, [(33, d_64 + d_v - 0.5)], players=4, first_attack=0.25, last_release=0.3)
    for k, p in enumerate((38, 45, 42, 50, 43, 47, 50, 45)):                 # D2 A2 | F#2 D3 | G2 B2 D3 | A2
        t = roll_t + 0.5 * k
        orch.note("basses", p, t, 1.0, CEIL, "pizz", players=4, tag="walk", voice="roll", **tuned("basses", p, t))

    # ------------------------------------------------------------ after the rewind: the film's first D, forwards
    # derive() ends the rewind on this D played backwards at its own speed, so that the last thing heard at
    # 140.0 is the note's beginning. Here it begins, forwards: the film has gone back to the kerb and starts
    # from there, on the note it started on. Ruling 44: it does not thin to nothing. It is bowed on
    # (one bow change, 142.9) past the seam, and leaves (145.5 to 147.8) only under c2's four violas, which
    # take the same D from nothing at 143.0, and its cellos, which enter with the lift (145.0).
    t_k = ev("m-last-d")[0]                                                  # 140.0
    assert abs(t_k - 140.0) < 1e-9 and t_k + 2.9 < RANGE[1] <= ev("m-last-d")[1], "the last D and the seam"
    phrase(orch, "solo_viola", [(Q[0][0], 2.9), (Q[0][0], 4.9)], t_k, 1.0, voice="q.back", tag="Q", vib=0,
           gain_db=SOLO_DB, first_attack=0.14, last_release=1.5, lean=0.0, tight=True,
           dyn=[(0, 0.20), (1.1, 0.33), (2.4, 0.28), (2.9, 0.27), (4.2, 0.28), (5.5, 0.26), (6.6, 0.18), (7.8, 0.06)])

    on_the_frame(orch.notes[mine:], (t_tag, t_folder, t_card, t_laid, tb(72), seasons[1], roll_t))    # the cuts of S02
    # (Score supervisor.) The cadence is already at the ceiling in dynamic, so it grows as a section does that plays
    # out: every note that begins on the subdominant, the six-four or the dominant is nearer; the credits stay there.
    for n in orch.notes[mine:]:
        w = n["x"].get("written", n["start"])
        add = CADENCE_DB[3] if roll_t - 0.06 <= w < cut_t else CADENCE_DB[2] if tb(DOM) - 0.06 <= w < cut_t else CADENCE_DB[1] if tb(SIX) - 0.06 <= w < cut_t \
            else CADENCE_DB[0] if cad_t - 0.06 <= w < cut_t else 0.0
        if add:
            n["x"]["gain_db"] = n["x"].get("gain_db", 0.0) + add
    # (Score supervisor, third pass.) The whole score against the voice; level only (themes.stand_back).
    _T.stand_back(orch, mine, [
        (5.4, 13.6, 1.5, "N0001: the viola stood 16.0 and 15.3 LU under the film's first two sentences; it is the "
                         "only music there and must be heard (ruling 44: thin, never nothing)"),
    ], ramp=1.0)


D_BACK_DB = 0.0                                                 # the backwards D against the D of 1.5 as rendered


def rewind(x, seconds, grain_s=0.18, hop_s=0.03, seed=20261225):
    """x backwards in `seconds`, at pitch: windowed grains of the reversed sound laid closer together than they
    were taken. As ctx.reverse_compress, with two changes that the spectrogram asked for: each grain's source
    position is jittered by up to a third of a step, so the step rate (33 a second) is not heard as a buzz, and
    grains are longer (0.18 s), so a held chord stays a chord. Grains that overlap are
    different moments of the music, so they add as power: the sum is divided by the root of the summed squares
    of the windows and the rewind keeps the level of what it rewinds."""
    y = x[::-1]
    n_out, g, hop = int(round(seconds * SR)), int(grain_s * SR), int(hop_s * SR)
    win = np.hanning(g).astype(np.float32)[:, None]
    out = np.zeros((n_out + g, x.shape[1]), np.float32)
    norm = np.zeros((n_out + g, 1), np.float32)
    ratio = (len(y) - g) / max(1, n_out - g)
    rng = np.random.default_rng(seed)
    for i in range(0, n_out, hop):
        src = int(i * ratio + rng.uniform(-1, 1) * hop * ratio / 3)
        src = min(max(src, 0), len(y) - g)
        j = max(0, i + int(rng.uniform(-0.5, 0.5) * hop))                   # and so is where it is laid
        out[j:j + g] += y[src:src + g] * win
        norm[j:j + g] += win ** 2
    return (out / np.sqrt(np.maximum(norm, 1e-3)))[:n_out]


REWIND_DB = -2.0                                                # the rewind against what it rewinds
REWIND_THIN = [(0.0, 1.0), (3.6, 1.0), (4.4, 0.85), (7.0, 0.8), (7.7, 0.0)]     # seconds into the rewind: gain


def derive(ctx):
    """132.0 to 140.0: the strings of 38.5 to 115.0, backwards in eight seconds, 2 dB down, in the hall. It
    thins as "Now let's go back to the curb, and take that afternoon again." is spoken (from 135.9); and over
    its last two and a half seconds the viola's D that begins at 140.0 (as rendered, 140.0 to 142.4), backwards
    at its own speed: the rewind ends on the instant that note begins, and the note begins. The two halves are
    one sound mirrored about the cut to Shot K."""
    t0, t1 = ev("m-reversed")
    t_q = ev("m-theme-q-viola")[0]
    src = ctx.read(t_q, ev("m-cut-off")[0])["strings"]
    y = rewind(src, t1 - t0) * 10 ** (REWIND_DB / 20)
    k = int(0.004 * SR)
    y[:k] *= np.linspace(0.0, 1.0, k, dtype=np.float32)[:, None]            # it starts as it was cut: at once
    g = np.interp(np.arange(len(y)) / SR, [p[0] for p in REWIND_THIN], [p[1] for p in REWIND_THIN]).astype(np.float32)
    y *= g[:, None]                                                         # what is left of the eight seconds is S01's
    t_k = ev("m-last-d")[0]
    d = ctx.read(t_k, t_k + D_BACK_S)["strings"][::-1].copy()               # the D of 140.0, backwards
    k = int(0.8 * SR)
    d[:k] *= np.linspace(0.0, 1.0, k, dtype=np.float32)[:, None]
    d *= 10 ** (D_BACK_DB / 20)
    y[-len(d):] += d
    ctx.add("strings", t0, y)
    ctx.add("strings", t0, ctx.hall(y) * 10 ** (-14.0 / 20))
