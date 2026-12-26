"""c1: the kerb, the first telling as a picture book, the stop, the rewind.  S01 to S03 and the last D (0 to 120 s).

Second pass (round 2; director's rulings 27 to 29). This file now writes the whole of 0 to 120 s. cues/c01.py (the
composer's model of round 1) is superseded: it reads two sentences in N0202 and the line is now one, so it no
longer builds. If c01.py is still built before this cue, this cue leaves the first 32.5 s to it and says so.

What the second pass changed
  The edit       Every time is read from events.json (the conversational voice). The cuts of S02 now fall on bar
                 lines: tag 35.0, folder 42.5, card 52.5; the shadows' arms meet at 33.0; the seasons turn at
                 76.5, 78.75, 81.0, 83.25; the end card is 85.5.
  The picture    S02 is drawn (a picture book). The music is a small complete piece for strings, light on its
                 feet: a plucked bass and an off-beat pluck from the first bar to the last, the tune three times,
                 and between the narrator's lines the violins answer him.
  Under speech   The tune never stops for the voice. Under a sentence it is in the violas' and cellos' octave
                 (D4, 294 Hz), with a tenor that moves in half notes and the plucked bass; the violins, whose
                 notes lie in the voice's band, stand back and come forward in the gaps. More players, lower,
                 not louder.

Strings only, D major, no minor chord (one world has no shadow). One bar is 2.5 s, four beats of 0.625 s.

 11.0  bar 5   S01. Theme Q on one viola, alone, no vibrato: D4 A3 F4 E4 D4, the F leaning in before "Look at it."
 22.5  bar 10  S02. D major under the viola's hanging D: cellos D3, violas A3, second violins F#4 (the third it
               has not earned). The picture becomes a drawing on "You've already decided".
 25.0  bar 11  The pluck begins: basses on one and three, half the second violins on two and four. Six violas
               take the soloist's D4, and six first violins with them on the G string: STATEMENT 1 of Q in the
               major, D4 A3 F#4 E4 D4, a bar and a half to a note. Cellos under it in half notes.
 27.5  bar 12  The book opens: the second violins pluck A4 D5 F#5 A5, up to the cut at 28.5.
 33.0  bar 14  The two shadows' arms meet: twelve first violins, their first bowed notes, leap the tune's sixth
               A4 to F#5 on that frame, and come down E5 C#5 to D5 as the tune comes home below them, on the
               cut to the tag (35.0).
 40.0  bar 17  The tune in small, plucked, four times as fast: D5 A4 F#5 E5, a chord to each note
               (D, D/F#, Gmaj7, A7), the bass walking up under it. Its last note is ...
 42.5  bar 18  ... the first note of STATEMENT 2, bowed, on the cut to the folder: twelve first violins
               D5 A4 F#5 E5 D5, the twelve of statement 1 still singing it an octave below, so that when the
               violins stand back under a sentence the tune is still there. Second violins answer by step
               (A4 F#4 B4 A4 G4 F#4). The pluck changes its step: after the beat, twice a bar.
 50.0  bar 21  The page turns: the book's plucked figure falling (B5 G5 D5 B4) and rising (A4 C#5 E5 G5) into ...
 52.5  bar 22  ... the tune's last D on the cut to the card.
 57.5  bar 24  "The seller would rather you didn't." The music does not notice. G, D over F#, E major seventh
               (brighter exactly where it should not be), A with the fourth held. The upper violas keep D4.
 61.9  bar 25  In the gap the first violins dance: the tune's leap and step twice, a tone higher the second
               time: A4 F#5 E5, B4 G#5 F#5 E5. Bass four to the bar.
 67.5  bar 28  The keys: nothing attacks from 66.9 to 68.1. Then the fourth resolves, the seventh comes in
               under it, violins rise A B C# as the bass falls: a wedge into the door (69.0).
 70.0  bar 29  STATEMENT 3, everyone: the tune in three octaves (six violins, twelve violins, six violas);
               the cellos' tenor; the bass four to the bar.
 73.0          The rain: eight second violins pluck falling drops, three notes against the two of the bar
               (A5 F#5 D5, then B5 G5 D5), until the cut at 76.5.
 76.5          The years. A plucked third on the frame each season turns, climbing: B4 D5, C#5 E5, D5 F#5, F#5 A5.
 80.0  bar 33  The tune reaches D on a first inversion, and for one bar the cellos alone move: A3 F#4 E4 D4,
               the tune's leap and fall. Home is the root position at 82.5, under "It feels like a good car."
 85.5          The cadence. Both octaves of the tune rise a sixth, D to B. IV with the sixth, divisi; I six-four
               and V7 non divisi (double stops), the basses' lower octave entering on the dominant. The top
               falls B A G; the seventh stands in three octaves and is not allowed to fall. Cut at 90.0.
 90 - 107      Nothing (the runner's hard stop).
107 - 115      derive(): the strings' stem from 11.0 to 90.0 backwards in eight seconds, beginning on the cut
               dominant; over its end the film's first note (the viola's D) backwards at its own speed.
115.0 - 119.6  The same D begun again, forwards, alone under Shot K, thinning to nothing.
"""
import json
import math
import os

import numpy as np

from themes import (BREATH, Q, SOLO_TRIM_DB, SR, UNIT_S, bar_to_s, ev, events, phrase, seq, snap, spoken)

ID = "c1"
RANGE = (0.0, 120.0)

q = UNIT_S["4/4"]                                               # 0.625 s
B10 = bar_to_s(10)                                              # 22.5: beat 0 of this file's S02
CEIL = 0.62
SOLO_DB = SOLO_TRIM_DB + 6.0                                    # the one viola, closer still: heard under "Look at it."
D_BACK_S = 2.4                                                  # the first D sounds alone from 11.0 to 13.4

# The one dynamic curve of the first telling (inner strings; the tune sits a little above it).
BASE = [(22.5, 0.44), (23.2, 0.57), (25.0, 0.55), (32.5, 0.55), (40.0, 0.55), (42.5, 0.57), (51.0, 0.58),
        (57.5, 0.56), (62.5, 0.56), (65.0, 0.55), (67.4, 0.51), (68.1, 0.55), (69.0, 0.56), (70.0, 0.58),
        (79.3, 0.58), (80.6, 0.60), (82.5, 0.57), (84.6, 0.55), (85.5, 0.57), (87.5, 0.60), (88.75, 0.62),
        (89.9, 0.62), (91.5, 0.62)]
# (Score supervisor, second pass.) The opening chord stood 14.8 LU under "You've already decided." (now 0.44 to
# 0.57 for its first bar), and the cadence that is cut off measured 3.8 LU under the title that answers it: it
# now begins at 0.57 and is at the ceiling from the dominant (88.75), not only in its last tenth of a second.
CADENCE_DB = (1.5, 2.5, 3.0)                                    # see the end of build()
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


# Plucked notes whose draw of samples measured out of tune are trimmed in cents (c1_tools.py --tune writes the
# table from the pitch check; the draw itself does not change).
_TUNE_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "c1_tune.json")
TUNE = json.load(open(_TUNE_PATH)) if os.path.exists(_TUNE_PATH) else {}


def tuned(inst, pitch, t):
    c = TUNE.get(f"{inst}|{int(pitch)}|{t:.3f}")
    return dict(cents=c) if c else {}


DRAW = {42.5: "c"}                                              # a plucked bass note whose draw of samples sounds two pitches: another draw

QUIET = {"N0207_4": 0.07}                                       # a sentence said softly: everyone gives it more room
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


def _s01(orch):
    """S01: the question, alone (the composer's notes, unchanged; the viola a little closer)."""
    t_q = ev("m-theme-q-viola")[0]                                   # 11.0
    look = next(n for n in events()["narration"] if n["id"] == "N0102")["t0"]     # "Look at it." 16.0
    beat = UNIT_S["2/2"]                                              # 1.25 s
    a_len = (snap(look - 0.5) - (t_q + 2 * beat)) / beat             # the leap is heard half a second before the words
    line = [(Q[0][0], 2), (Q[1][0], a_len), (Q[2][0], 3 + (2 - a_len)), (Q[3][0], 1), (Q[4][0], 4.4)]
    f_at, said = 2 + a_len, (look - t_q) / beat
    phrase(orch, "solo_viola", line, t_q, beat, voice="q", tag="Q", vib=0, gain_db=SOLO_DB,
           first_attack=0.14, last_release=1.6, lean=0.0, tight=True,
           dyn=[(0, 0.20), (0.9, 0.33), (2.0, 0.27),                  # D: a small swell, as a bow does
                (2.6, 0.31), (f_at - 0.1, 0.27),                      # A: lower, waiting
                (f_at + 0.35, 0.40),                                  # F: the leap, the loudest moment of S01
                (said, 0.36), (said + 0.45, 0.33), (said + 1.0, 0.33),    # under "Look at it.": it hardly gives way
                (said + 1.7, 0.37), (8.0, 0.30),                      # it leans once more, after the words
                (9.0, 0.27),                                          # E
                (9.4, 0.30), (10.2, 0.25), (11.4, 0.16), (12.4, 0.08)])   # D, left hanging, al niente



def on_the_frame(notes, times, struck_only=True):
    """(Score supervisor, second pass.) A plucked or struck note written on a cut or a lit frame is a hit: the
    sampler's ordinary spread of a section's entries put some of them 6 to 21 ms BEFORE the frame."""
    for n in notes:
        if any(abs(n["start"] - t) < 1e-4 for t in times) and (not struck_only or n["art"] in ("pizz", "spic", "stac")
                                                               or n["inst"] in STRUCK) and not n["x"].get("legato"):
            n["x"]["hit"] = True


STRUCK = ("harp", "piano", "celesta", "glockenspiel", "vibraphone", "marimba", "timpani", "woodblock", "snare", "bass_drum", "tam_tam")


def build(orch):
    theirs = any(n["start"] < 32.5 for n in orch.notes)              # cues/c01.py was built first (see the header)
    mine = len(orch.notes)
    _s01(orch)
    sp = [s for s in spoken() if s[1] > 20 and s[0] < 95]
    _QUIET[:] = [(a, b, QUIET[i]) for a, b, i in sp if i in QUIET]
    assert seq("S02")[0] == B10 and seq("S02")[1] == bar_to_s(37) and abs(ev("m-cadence")[0] - 85.5) < 1e-9, \
        "the cue is written to this grid"
    cad_t = ev("m-cadence")[0]
    cad = (ev("m-cadence")[0] - B10) / q                             # the cadence, in beats from bar 10 (100.8)
    SIX = 104.0                                                      # beat of the six-four (87.5); the dominant is 106, the cut 108
    key = events()["key_sounds"][0]
    key = key["t"] if isinstance(key, dict) else key                 # 67.5
    arms = ev("shadows-meet")[0]                                     # 33.0
    rain0, rain1 = ev("s-rain")                                      # 73.0 to 76.5
    seasons = [ev(f"season-{k}")[0] for k in (1, 2, 3, 4)]           # 76.5, 78.75, 81.0, 83.25

    # For the violins the voice is one span wherever its sentences are less than a second apart: they stand
    # back once and stay back, instead of surging for a third of a second between two sentences.
    spv = []
    for a, b, i in sp:
        if spv and a - spv[-1][1] < 1.0:
            spv[-1] = (spv[-1][0], b, i)
        else:
            spv.append((a, b, i))

    def tb(beat):
        return B10 + beat * q

    def line(inst, voice, beat0, notes, off=0.0, top=CEIL, dip=DIP, lean=LEAN, said=None, **kw):
        """One slurred line from `beat0` (quarter notes from bar 10), following the cue's dynamic curve.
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
                      players=max(2, players // len(pitches)), tag=tag, voice=f"pz{k}", **tuned(inst, p, t), **kw)

    # The violins' notes lie where the voice is (their fundamentals from 440 Hz, their brightness in 1 to 4 kHz).
    # Under a sentence they stand well back and the tune is carried an octave below; in a gap they lean.
    DEEP = {"N0204_1": 0.24, "N0204_2": 0.30, "N0207_3": 0.30, "N0207_4": 0.36, "N0208_1": 0.33}     # by sentence id
    where = {i: (a, b) for a, b, i in sp}

    def vn_dip(t):
        for sid, d in DEEP.items():
            if sid in where and where[sid][0] - 0.3 < t < where[sid][1] + 0.35:
                return d
        if t > 68.4:
            return 0.28                                             # statement 3: the tune in octaves, under speech
        return 0.22
    VN = dict(dip=vn_dip, lean=0.06, said=spv)

    # Pitches, for reading: D2 38  E2 40  F#2 42  G2 43  G#2 44  A2 45  B2 47  C#3 49  D3 50  E3 52  F#3 54  G3 55
    #   G#3 56  A3 57  B3 59  C#4 61  D4 62  E4 64  F#4 66  G4 67  G#4 68  A4 69  B4 71  C#5 73  D5 74  E5 76
    #   F#5 78  G5 79  G#5 80  A5 81  B5 83  D6 86  F#6 90.      Lengths are quarter notes of 0.625 s; a bar is four.
    # Beats count from bar 10 (22.5): bar 11 is 4, bar 14 is 16, bar 18 is 32, bar 24 is 56, bar 29 is 76, bar 34 is 96.

    # ------------------------------------------------------------ violas, upper six: the tune, three times, and the thread of D
    line("violas", "s02.q", 4,
         [(62, 4), (57, 4), (66, 6), (64, 2), (62, 11), (61, 1),             # STATEMENT 1 (25.0); bar 17 ends on C#4
          (62, 4), (57, 4), (66, 6), (64, 2), (62, 8),                       # statement 2, under the violins (42.5)
          (62, 4), (62, 4), (62, 4), (62, 4), (62, 1), (61, 3),              # the thread; the fourth held, then C#4 at 68.125
          (62, 4), (57, 4), (66, 6), (64, 2),                                # statement 3: the tune again, under the octaves
          (62, 1), (59, 2), (62, 1), (62, cad - 96),                         # bar 33: B3 fills the IV; bar 34
          (64, SIX - cad)],                                                  # cadence: E4
         off=0.05, dip=TUNE_DIP, players=6, first_attack=0.5, tag="Q_major")
    # ------------------------------------------------------------ violas, lower six: a third above the cellos
    line("violas", "s02.va", 0,
         [(57, 4), (57, 4), (57, 4), (55, 8),                                # bars 10 to 14: A3, bowed again each bar; G3
          (54, 2), (57, 2), (59, 2), (57, 2), (54, 1), (57, 1), (59, 1), (57, 1),      # bars 15 to 17
          (57, 4), (57, 4), (59, 4), (62, 2), (61, 2), (62, 4), (59, 2), (57, 2),      # statement 2: A3 A3 B3 . D4 C#4 . D4 . B3 A3
          (55, 4), (57, 4), (59, 2), (64, 2), (57, 8),                       # bars 24 to 28: G3 A3 B3 E4 A3
          (57, 2), (54, 2), (57, 4), (55, 6), (57, 2),                       # statement 3: A/F# exchanged with the cellos
          (57, 1), (55, 2), (57, 1), (50, cad - 96), BREATH,                 # bar 33: A G A under the cellos; D3, home
          (62, SIX - cad)],                                                  # cadence: D4
         players=6, first_attack=0.45)

    # ------------------------------------------------------------ cellos: the tenor, in half notes
    line("cellos", "s02.vc", 0,
         [(50, 10), (54, 2), (47, 2), (50, 4), (45, 2),                                # bars 10 to 14: D3 ... F#3 . B2 D3 . D3 A2
          (50, 2), (54, 2), (50, 2), (57, 2), (50, 3), (52, 1),                        # bars 15 to 17: D3 F#3 . D3 A3 . D3 E3
          (54, 2), (50, 2), (54, 2), (50, 2), (55, 2), (50, 2), (55, 2), (57, 2),      # statement 2: F#3 D3 . F#3 D3 . G3 D3 . G3 A3
          (54, 2), (57, 2), (54, 2), (50, 2),                                          # bars 22, 23
          (50, 2), (47, 2), (50, 2), (57, 2), (52, 2), (59, 2), (52, 5), (55, 3)],     # bars 24 to 28; the seventh G3 at 68.125
         off=0.03, players=10, first_attack=0.45)
    line("cellos", "s02.vc", 76,                                             # statement 3: the tenor
         [(54, 2), (57, 2), (62, 2), (57, 2), (59, 2), (62, 2), (59, 2), (61, 2), BREATH],     # ... B3 C#4, against the tune's fall
         off=0.04, players=10, join=True)
    line("cellos", "s02.vc", 92,                                             # the years: Q's leap and fall, alone
         [(57, 1), (66, 2), (64, 1), (62, 2), (57, cad - 98)],               # A3 F#4 E4 | D4 A3
         off=0.06, players=10, first_attack=0.12, tag="Q_major", lean=0.06)

    # ------------------------------------------------------------ second violins, the eight who bow
    line("violins2", "s02.v2", 0,
         [(66, 8), (62, 10), (64, 2), (66, 4), (67, 2), (66, 2), (66, 2), (67, 2),      # bars 10 to 17: F#4 . D4 . E4 . F#4 G4 F#4 . F#4 G4
          (69, 4), (66, 4), (71, 4), (69, 2), (67, 2), (66, 8), BREATH,                 # statement 2: A4 F#4 B4 A4 G4 F#4
          (67, 4), (66, 4), (68, 4), (69, 5), (64, 1), (67, 1), (69, 1),                # bars 24 to 28: G F# G# A; E G A
          (69, 4), (66, 4), (71, 4), (69, 2), (67, 2),                                  # statement 3: the same answer
          (66, 1), (62, 3), (66, 3.8), (69, cad - 99.8),                                # bar 33: F#4, D4, under the cellos; home; A
          (74, SIX - cad)],                                                             # cadence: D5
         players=8, first_attack=0.45, dip=0.12, lean=0.05, said=spv)

    # ------------------------------------------------------------ first violins, twelve
    line("violins1", "s02.v1", 16.25,                                        # the arms meet (33.0): A4 to F#5; E5 C#5 D5
         [(69, (arms - tb(16.25)) / q), (78, 18 - (arms - B10) / q), (76, 1), (73, 1), (74, 2.2)],
         off=0.03, players=12, first_attack=0.3, last_release=0.9, tag="Q_major", **VN)
    line("violins1", "s02.v1", 28,
         [(69, 4),                                                     # bar 17: A4, under the plucked tune
          (74, 4), (69, 4), (78, 6), (76, 2), (74, 8), BREATH,         # STATEMENT 2 (42.5): D5 A4 F#5 E5 D5
          (71, 4), (69, 3), (78, 1), (76, 1), (71, 1), (80, 1), (78, 1),     # bars 24 to 26: B4 A4; the dance
          (76, 5), (69, 1), (71, 1), (73, 1),                          # E5 over the keys; then A B C#
          (74, 4), (69, 4), (78, 6), (76, 2), (74, cad - 92),          # STATEMENT 3 (70.0): the lower octave
          (83, SIX - cad), (81, 2), (79, 4.4)],                        # the cadence's top line: B5 A5 G5, the seventh
         off=0.03, players=12, first_attack=0.6, tag="Q_major", **VN)
    # The other six. Through statements 1 and 2 they bow the tune with the violas, on the G string, at the
    # violas' pitch: twelve players on the tune where the voice is not (more players, lower, not louder).
    line("violins1", "s02.v1h", 4, [(62, 4), (57, 4), (66, 6), (64, 2), (62, 11), (61, 1),
                                    (62, 4), (57, 4), (66, 6), (64, 2), (62, 8)],
         off=0.03, dip=TUNE_DIP, players=6, first_attack=0.5, last_release=0.8, tag="Q_major")
    # From the keys they take the tune an octave above, as a halo: they bloom on the F sharp in the gap,
    # leave under "And you keep it for years", and come back for the years themselves.
    halo = lambda t: -0.10 if t < 84.6 else min(0.0, -0.10 + 0.10 * (t - 84.6) / 0.9)         # noqa: E731
    line("violins1", "s02.v1h", 73, [(69, 1), (71, 1), (73, 1), (86, 4), (81, 4), (90, 4)],   # A B C#; D6 A5 F#6
         off=halo, players=6, first_attack=0.3, last_release=0.7, tag="Q_major", dip=0.32, lean=0.10, said=spv)
    line("violins1", "s02.v1h", 92, [(86, cad - 92), (95, SIX - cad), (93, 2), (91, 4.4)],    # D6; B6 A6 G6
         off=halo, players=6, first_attack=0.7, tag="Q_major", dip=0.32, lean=0.10, said=spv)

    # ------------------------------------------------------------ the pluck
    # the book opens (27.5): A4 D5 F#5 A5, in eighths, up to the cut at 28.5
    for k, p in enumerate((69, 74, 78, 81)):
        pluck("violins2", p, 8 + 0.5 * k, off=-0.06 + 0.02 * k, players=8, tag="book")
    # the tune in small (40.0): D5 A4 F#5 E5 in eighths 2, 2, 3, 1; its fifth note is the violins' bowed D5 at 42.5
    for b, p in ((28, 74), (29, 69), (30, 78), (31.5, 76)):
        pluck("violins2", p, b, off=0.04, players=8, tag="Q_major")
    # The eight second violins who do not bow, two notes to a chord. Three ways of being light, so that the
    # narrator's even lines (one to a picture) are not ticked off by an even accompaniment:
    #   statements 1 and 3   on two and four
    #   statement 2          after the beat, twice a bar, in eighths: (bass) pa-pa, (bass) pa-pa
    #   bars 24 to 27        a rising figure of three plucked eighths in the middle of the bar
    CH = [(4, 8, (66, 69)), (8, 12, (62, 69)), (12, 18, (59, 62)), (18, 20, (61, 67)), (20, 24, (66, 69)),
          (24, 26, (67, 71)), (26, 28, (66, 69)),
          (32, 36, (66, 69)), (36, 40, (62, 69)), (40, 46, (59, 62)), (46, 48, (61, 67)), (48, 56, (66, 69)),
          (75, 76, (61, 67)), (76, 80, (66, 69)),
          (88, 90, (59, 62)), (90, 92, (61, 67)), (92, 94, (62, 67)), (94, 96, (62, 64)), (98, 100, (66, 69))]

    def chord_at(b):
        return next((ch for b0, b1, ch in CH if b0 <= b < b1), None)
    for b in range(5, 100, 2):
        ch = chord_at(b)
        if ch is None or b == 9:                                     # (9: the book is opening)
            continue
        if 32 <= b < 44 or 48 <= b < 56:                             # statement 2: pa-pa (bar 21 turns the page instead)
            pluck("violins2", ch, b - 0.5, off=-0.10, players=8, tag="pah")
            pluck("violins2", ch, b, off=-0.07, players=8, tag="pah")
        elif not 44 <= b < 48:
            pluck("violins2", ch, b, off=-0.07, players=8, tag="pah")
    # the page turns (50.0): the book's opening figure falling, B5 G5 D5 B4, then rising A4 C#5 E5 G5 into the
    # tune's last D on the cut to the card (52.5)
    for k, p in enumerate((83, 79, 74, 71, 69, 73, 76, 79)):
        pluck("violins2", p, 44 + 0.5 * k, off=-0.05 + 0.01 * k, players=8, tag="book")
    # bars 24 to 27: three rising eighths from the second beat (G; D over F#; E7; A with the fourth)
    for bar0, fig in ((56, (62, 67, 71)), (60, (62, 66, 69)), (64, (64, 68, 71)), (68, (64, 69, 74))):
        for k, p in enumerate(fig):
            pluck("violins2", p, bar0 + 1 + 0.5 * k, off=-0.08 + 0.02 * k, players=8, tag="pah")
    # the rain (73.0 to 76.5): drops in eighths, falling in threes against the bar's twos
    drops = [81, 78, 74] * 2 + [83, 79, 74, 83, 79]
    for k, p in enumerate(drops):
        t = snap(rain0) + 0.125 + k * q / 2
        if t < rain1 - 0.2:
            pluck("violins2", p, None, off=-0.10, players=4, tag="rain", t=t)
    # the years: a plucked third on the frame each season turns, climbing
    for t, ch in zip(seasons, ((71, 74), (73, 76), (74, 78), (78, 81))):
        pluck("violins2", ch, None, off=-0.08, players=8, tag="season", t=t, hit=True)
    # ... and at the cadence those eight take their bows: G5, then the double stops
    line("violins2", "s02.v2a", cad, [(79, SIX - cad)], players=8, first_attack=0.2, **VN)

    # ------------------------------------------------------------ the cadence, 85.5: IV with the sixth, divisi
    #   G2 . D3 G3 . D4 E4 . D5 G5 . B5 B6         then, non divisi,
    #   A1 A2 . D3 F#3 . A3 F#4 . D5 F#5 . A5 A6   and   A1 A2 . A2 E3 . A3 G4 . C#5 E5 . E5 G5 G6
    # Four lines over the bass. The top falls B A G (first violins, in octaves). Under it in thirds G F# E
    # (half the seconds, the cellos two octaves below). The upper violas rise against them, E F# G, so that
    # the seventh is reached from both sides and stands in three octaves when the cut comes. The other
    # seconds have D D C#: the only leading note, and it never gets its D.
    line("cellos", "s02.vc", cad, [(55, SIX - cad - 2), (57, 1), (59, 1)], players=5, join=True)      # G3, then A3 B3 rising
    line("cellos", "s02.vcb", cad, [(50, SIX - cad)], players=5, first_attack=0.12)          # D3
    # 87.5: I six-four, then V7 (88.75). Non divisi: every desk of the seconds, the violas and the cellos
    # takes both notes of its pair as a double stop, so the three inner sections are twice as many voices on
    # the same players. That, the basses' lower octave and the hairpin are the crescendo.
    for inst, n, pairs in (("violins2", 8, (("s02.v2", [74, 73]), ("s02.v2a", [78, 76]))),
                           ("violas", 6, (("s02.q", [66, 67]), ("s02.va", [57, 57]))),
                           ("cellos", 5, (("s02.vc", [54, 52]), ("s02.vcb", [50, 45])))):
        for k, (voice, (p1, p2)) in enumerate(pairs):
            line(inst, voice, SIX, [(p1, 2), (p2, 4.4)], players=n, join=True)
            other = pairs[1 - k][1]                                  # the same desks' second string
            line(inst, voice + ".ds", SIX, [(other[0], 2), (other[1], 4.4)], players=n, first_attack=0.18)
    # and on the dominant the twelve firsts take E5 under their G5 (A string and E string), the last voices to enter
    line("violins1", "s02.v1.ds", SIX + 2, [(76, 4.4)], players=12, first_attack=0.3)

    # ------------------------------------------------------------ the walking bass (pizzicato), then arco
    R = None
    steps = [38, R, 45, R,      42, R, 45, R,      43, R, 47, R,      43, R, 45, 49,       # bars 11 to 14 (statement 1)
             38, R, 45, R,      38, R, 47, R,      38, 42, 43, 45,                         # 15 to 17: the tune in small
             38, 42, 45, 50,    42, R, 45, R,      43, R, 50, R,      47, 50, 45, R,       # 18 to 21 (statement 2)
             38, R, 45, R,      38, R, 42, R,      43, R, 50, R,      42, R, 45, 50,       # 22 to 25
             40, 44, 47, 52,    45, R, 40, R,      R, 45, 43, 40,                          # 26 to 28: E7; the keys; the wedge
             38, 42, 45, 43,    42, 45, 50, 45,    43, 47, 50, 47,    43, 47, 45, 40,      # 29 to 32 (statement 3)
             42, 43, 47, 45,    38, R, 45, R]                                              # 33, 34
    for i, p in enumerate(steps):
        if p is None:
            continue
        t = tb(4 + i)
        assert not (key - 0.6 < t < key + 0.6), "nothing attacks round the keys"
        n = 8 if t >= 69.9 else 6
        draw = dict(voice=DRAW[round(t, 3)]) if round(t, 3) in DRAW else {}
        orch.note("basses", p, t, 1.2, round(min(CEIL, level(t, sp) + (0.02 if t >= 70.0 else 0.05)), 3), "pizz",
                  players=n, tag="walk", **draw, **tuned("basses", p, t))
    orch.note("basses", 42, tb(99.8), 0.9, 0.50, "pizz", players=4, tag="walk", **tuned("basses", 42, tb(99.8)))             # F#2: four pluck it, four
    #                                                                                         have their bows ready
    # arco: G2 under the subdominant; at the six-four the other four enter an octave below, and A stays to the cut
    line("basses", "s02.cb", cad, [(43, SIX - cad), (45, 6.4)], players=4, first_attack=0.1)
    line("basses", "s02.cb8", SIX, [(33, 6.4)], players=4, first_attack=0.25)

    # ------------------------------------------------------------ after the rewind: the viola's first D, forwards
    # derive() ends the rewind on the first D of the film played backwards at its own speed, so that the last
    # thing heard at 115.0 is that note's beginning. Here the same player begins it again, forwards: the film
    # has gone back to the kerb and starts from there. It is the opening's D (same bow, same swell), left to
    # thin to nothing under Shot K instead of falling to A.
    t_k = ev("m-last-d")[0]                                                  # 115.0
    orch.note("solo_viola", Q[0][0], t_k, 4.6, [(0, 0.20), (1.1, 0.33), (2.4, 0.26), (3.6, 0.14), (4.6, 0.05)], "sus",
              voice="q.back", tag="Q", vib=0, gain_db=SOLO_DB, attack=0.14, release=1.4, tight=True)

    on_the_frame(orch.notes[mine:], (35.0, 42.5, 52.5, 70.0, 78.75))        # the cuts of S02, and the second season
    # (Score supervisor.) The cadence is already at the ceiling in dynamic, so it grows as a section does that plays
    # out: every note that begins on the subdominant (85.5), the six-four (87.5) or the dominant (88.75) is nearer.
    for n in orch.notes[mine:]:
        w = n["x"].get("written", n["start"])
        add = CADENCE_DB[2] if 88.69 <= w < 90.0 else CADENCE_DB[1] if 87.44 <= w < 90.0 else CADENCE_DB[0] if cad_t - 0.06 <= w < 90.0 else 0.0
        if add:
            n["x"]["gain_db"] = n["x"].get("gain_db", 0.0) + add
    if theirs:                                                               # never one viola too many
        print("c1: cues/c01.py is still being built; c1 leaves 0 to 32.5 s to it. Remove c01.py: c1 writes the opening.")
        orch.notes[mine:] = [n for n in orch.notes[mine:] if n["start"] >= 32.5]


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


def derive(ctx):
    """107.0 to 115.0: the strings of 11.0 to 90.0, backwards in eight seconds, 2 dB down, in the hall; and over
    its last two and a half seconds the viola's first D (11.0 to 13.4 as rendered) backwards at its own speed,
    so the rewind ends on the instant that note began. "Now go back to the curb." is spoken over that D."""
    t0, t1 = ev("m-reversed")
    t_q = ev("m-theme-q-viola")[0]
    src = ctx.read(t_q, ev("m-cut-off")[0])["strings"]
    y = rewind(src, t1 - t0) * 10 ** (-2.0 / 20)
    k = int(0.004 * SR)
    y[:k] *= np.linspace(0.0, 1.0, k, dtype=np.float32)[:, None]            # it starts as it was cut: at once
    a, b, c = int(5.6 * SR), int(6.85 * SR), int(7.3 * SR)                  # 112.6 to 113.85: the first telling
    y[a:b] *= np.linspace(1.0, 0.5, b - a, dtype=np.float32)[:, None]       # thins under the D and under the voice;
    y[b:c] *= np.linspace(0.5, 0.0, c - b, dtype=np.float32)[:, None]       # what is left of the eight seconds
    y[c:] = 0.0                                                             # is S01's, and gives way to its first note
    d = src[:int(D_BACK_S * SR)][::-1].copy()                               # the first D, backwards
    k = int(0.8 * SR)
    d[:k] *= np.linspace(0.0, 1.0, k, dtype=np.float32)[:, None]
    y[-len(d):] += d
    ctx.add("strings", t0, y)
    ctx.add("strings", t0, ctx.hall(y) * 10 ** (-14.0 / 20))
