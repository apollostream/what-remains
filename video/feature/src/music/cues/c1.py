"""c1: the first telling, the stop, the rewind.  S01 to S03 and the last D (0 to 120 s; bars 1 to 48).

In SCORE_PLAN.md this is c01 (the model cue, 0 to 32.5 s), c02 and c03. While cues/c01.py is on disk this file
leaves the first 32.5 s to it and begins at the seam; if c01.py is removed, this file writes the opening too
(the composer's own notes, unchanged), so there is never one viola too many.

 32.5  bar 14  Statement 1 ends in the violas: E4 over A7 (33.75), D4 (35.0 to 40.0). Under the long D the
               inner parts rock once, a third apart: second violins A3 B3 A3 over violas F#3 G3 F#3
               (D, G over D, D over F#).
 40.0  bar 17  First violins, for the first time in the film: A4, pianissimo, a bar-long upbeat.
 42.5  bar 18  Statement 2. Twelve first violins an octave above the violas' telling: D5 A4 F#5 E5 D5. Second
               violins answer underneath with a line of their own that comes down by step from the leap:
               A4 F#4 B4 A4 G4 F#4 (the seventh arrives late, in sixths with the tune, and resolves).
 57.5  bar 24  No tune for five bars: "The seller would rather you did not." The music does not notice. The
               violins walk in thirds, B A G# A over G F# E, on a bass that steps down G, F#, E to the
               dominant: IV, I6, V7 of V, V with the fourth suspended. There is no minor chord in the cue:
               where the plan allowed E minor seventh this is E major seventh, brighter exactly where it
               should not be. The upper violas hold D4 through all of it: the home note, as a thread.
 67.5  bar 28  The keys (67.5): nothing attacks from 66.9 to 68.1. Then the suspension resolves, the seventh
               comes in under it in the cellos, violins rise A B C# as the bass falls A G E: a wedge, crescendo.
 70.0  bar 29  Statement 3, mezzo forte, everyone (64): the tune in octaves, six players an octave above the
               twelve; pizzicato basses four to the bar; the cellos sing a tenor of their own in half notes.
               Under the words the violins stand back to mezzo piano and the tenor and bass carry the level;
               in the two gaps they lean.
 80.0  bar 33  The years. The tune reaches its D on a first inversion, so it is not yet home, and for one bar
               the cellos alone move, above the second violins: A3 F#4 E4 D4, the tune's own leap and fall,
               four times as fast, over I6, IV, V with the fourth and no seventh. Home is the root position
               at 82.5, under "It feels like a good car."
 85.5          The cadence (m-cadence). Both octaves of the tune rise a sixth, D to B: the leap of Q once
               more. IV with the sixth, divisi; then I six-four and V7 non divisi (double stops in seconds,
               violas and cellos), the basses' lower octave entering on the dominant: the crescendo is made
               of players and strings, not of a dynamic above the ceiling. The top falls B A G; the upper
               violas rise E F# G against it; the seventh stands in three octaves and is not allowed to
               fall. Written to 91.5; the runner cuts it at 90.0, mid-bow.
 90 - 107      Nothing (the runner's hard stop).
107 - 115      derive(): the strings' stem from 11.0 to 90.0 backwards in eight seconds, beginning on the cut
               dominant and running down to the one viola.
112.6 - 115.0  ... and over its end the film's first note (the viola's D, 11.0 to 13.4) backwards at its own
               speed: the rewind ends on the instant that note began.
115.0 - 119.6  The same D begun again, forwards, alone under Shot K, thinning to nothing.
"""
import math
import os

import numpy as np

from themes import (BREATH, HARM, Q, Q_MAJOR, SOLO_TRIM_DB, SR, UNIT_S, bar_to_s, ev, events, phrase, seq, snap,
                    spoken, walk)

ID = "c1"
RANGE = (0.0, 120.0)
HAS_MODEL = os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), "c01.py"))

q = UNIT_S["4/4"]                                               # 0.625 s
B14 = bar_to_s(14)                                              # 32.5
CEIL = 0.62
# pizzicato steps (index from bar 14) whose five-player draw measured flat; four players draw differently
FOUR = {17: 4}                                                  # F#2 at 43.125: -28 cents with five, +13 with four
D_BACK_S = 2.4                                                  # the first D sounds alone from 11.0 to 13.4

# The one dynamic curve of the first telling (inner strings; the tune sits a little above, the halo below).
BASE = [(32.5, 0.45), (40.0, 0.44), (42.5, 0.49), (51.0, 0.50), (57.5, 0.47), (62.5, 0.44), (65.0, 0.38),
        (67.4, 0.34), (68.1, 0.40), (69.0, 0.55), (70.0, 0.59), (79.3, 0.59), (80.6, 0.61), (82.5, 0.57),
        (84.6, 0.54), (85.5, 0.51), (87.5, 0.55), (88.75, 0.56), (89.9, 0.62), (91.5, 0.62)]
DIP, LEAN = 0.045, 0.035                                        # stand back under a sentence; lean in a gap


def _lin(pts, t):
    if t <= pts[0][0]:
        return pts[0][1]
    for (a, va), (b, vb) in zip(pts, pts[1:]):
        if t <= b:
            return va + (vb - va) * (t - a) / (b - a)
    return pts[-1][1]


def level(t, sp, dip=DIP, lean=LEAN):
    """The written dynamic at film time t: the curve, lower under the voice, leaning in the gaps."""
    v = _lin(BASE, t)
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


def _opening(orch):
    """S01 and bars 10 to 13, exactly as cues/c01.py (the composer's model) wrote them. Used only if c01.py is gone."""
    t_q = ev("m-theme-q-viola")[0]
    look = next(n for n in events()["narration"] if n["id"] == "N0102")["t0"]
    beat = UNIT_S["2/2"]
    a_len = (snap(look - 0.5) - (t_q + 2 * beat)) / beat
    line = [(Q[0][0], 2), (Q[1][0], a_len), (Q[2][0], 3 + (2 - a_len)), (Q[3][0], 1), (Q[4][0], 4.4)]
    f_at, said = 2 + a_len, (look - t_q) / beat
    phrase(orch, "solo_viola", line, t_q, beat, voice="q", tag="Q", vib=0, gain_db=SOLO_TRIM_DB,
           first_attack=0.14, last_release=1.6, lean=0.0, tight=True,
           dyn=[(0, 0.20), (0.9, 0.33), (2.0, 0.27), (2.6, 0.31), (f_at - 0.1, 0.27), (f_at + 0.35, 0.40),
                (said, 0.34), (said + 0.45, 0.29), (said + 1.0, 0.29), (said + 1.7, 0.36), (8.0, 0.30),
                (9.0, 0.27), (9.4, 0.30), (10.2, 0.25), (11.4, 0.16), (12.4, 0.08)])
    b10, b11 = bar_to_s(10), bar_to_s(11)
    h = HARM["first_telling"]
    said = [n for n in events()["narration"] if n["id"] == "N0202"][0]["sentences"]
    gap = ((said[0]["t1"] + said[1]["t0"]) / 2 - b10) / q
    w0 = (said[0]["t0"] - b10) / q
    swell = [(0, 0.16), (2.6, 0.34), (4, 0.40), (8, 0.45), (w0 - 0.8, 0.45), (w0, 0.40), (gap - 0.7, 0.40),
             (gap, 0.53), (gap + 1.2, 0.46), (18, 0.44)]
    low = [(b, v - (0.08 if b >= 12 else 0.0)) for b, v in swell]
    phrase(orch, "violins2", [(h[0][2][2], 8), (h[1][2][2], 10)], b10, q, dyn=swell, voice="s02.v2", tag="harm",
           players=16, first_attack=0.45, last_release=0.5, lean=0.0)
    phrase(orch, "violas", [(h[0][2][1], 8), (54, 4), (h[2][2][1], 6)], b10, q, dyn=swell, voice="s02.va", tag="harm",
           players=6, first_attack=0.45, last_release=0.5, lean=0.0)
    phrase(orch, "cellos", [(h[0][2][0], 12), (h[2][2][0], 6)], b10, q, dyn=low, voice="s02.vc", tag="harm",
           players=10, first_attack=0.45, last_release=0.5, lean=0.0)
    phrase(orch, "violas", Q_MAJOR[:3], b11, 2 * q, voice="s02.q", tag="Q_major", players=6, first_attack=0.5,
           dyn=[(0, 0.30), (1.2, 0.46), (2.0, 0.42), (2.9, 0.46), (w0 / 2 - 2, 0.40), (gap / 2 - 2.4, 0.41),
                (gap / 2 - 2, 0.57), (gap / 2 - 1.4, 0.47), (7.0, 0.45)])
    walk(orch, [h[0][1], None, 45, None, h[1][1], None, 45, None, h[2][1], None, 47, 50],
         b11, q, dyn=[(0, 0.36), (8, 0.44), (11, 0.46)], players=5, tag="walk")


def build(orch):
    if not HAS_MODEL:
        _opening(orch)
    sp = [s for s in spoken() if s[1] > 20 and s[0] < 95]
    assert seq("S02")[1] == bar_to_s(37) and abs(ev("m-cadence")[0] - 85.5) < 1e-9, "the cue is written to this grid"
    cad = (ev("m-cadence")[0] - B14) / q                          # the cadence, in beats from bar 14 (84.8)
    key = events()["key_sounds"][0]
    key = key["t"] if isinstance(key, dict) else key              # 67.5

    # For the violins the voice is one span wherever its sentences are less than a second apart: they stand
    # back once and stay back, instead of surging for a third of a second between two sentences.
    spv = []
    for a, b, i in sp:
        if spv and a - spv[-1][1] < 1.0:
            spv[-1] = (spv[-1][0], b, i)
        else:
            spv.append((a, b, i))

    def line(inst, voice, beat0, notes, off=0.0, top=CEIL, dip=DIP, lean=LEAN, said=None, **kw):
        """One slurred line from `beat0` (quarter notes from bar 14), following the cue's dynamic curve.
        off: this voice's place above or below the curve (a number, or a function of film time);
        dip, lean: how far it stands back under a sentence and leans in a gap."""
        t0 = B14 + beat0 * q
        n = sum(x[1] for x in notes if x != BREATH)
        f = off if callable(off) else (lambda t: off)
        pts = [(b * 0.5, round(min(top, max(0.08, level(t0 + b * 0.5 * q, said or sp, dip, lean) + f(t0 + b * 0.5 * q))), 3))
               for b in range(int(2 * n) + 2)]
        kw.setdefault("tag", "harm")
        return phrase(orch, inst, notes, t0, q, dyn=pts, voice=voice, lean=0.0, **kw)

    # Under the words the violins stand further back than the tenor and the bass (the 1 to 4 kHz band is
    # theirs), and they lean further in the gaps: the balance shifts, the section does not duck.
    # (Score supervisor, after the whole score was measured against the voice at the mix gain: statement 3 left
    # 9.4 to 12.0 dB in 1 to 4 kHz under four sentences, and the F sharp of statement 2 left 2.7 to 8.8 dB in
    # three windows of "Every service, every receipt, in order.". The violins now stand back further in exactly those
    # places; the tenor, the thread and the bass are as they were.)
    DEEP = {"N0204_2": 0.27, "N0207_4": 0.31}                       # by sentence id, so they follow the voice
    where = {i: (a, b) for a, b, i in sp}

    def vn_dip(t):
        for sid, d in DEEP.items():                                 # the sentences the tune's F sharp lies under
            if sid in where and where[sid][0] - 0.3 < t < where[sid][1] + 0.35:
                return d
        if t > 68.4:
            return 0.25                                             # statement 3: the tune in octaves, under speech
        if 46.5 < t < 57.4:
            return 0.20                                             # statement 2 from its F sharp to its last D
        return 0.10
    VN = dict(dip=vn_dip, lean=0.05, said=spv)

    # Pitches, for reading: D2 38  E2 40  F#2 42  G2 43  G#2 44  A2 45  B2 47  C#3 49  D3 50  E3 52  F#3 54  G3 55
    #   A3 57  B3 59  C#4 61  D4 62  E4 64  F#4 66  G4 67  G#4 68  A4 69  B4 71  C#5 73  D5 74  E5 76  F#5 78
    #   G5 79  A5 81  B5 83  D6 86  E6 88  F#6 90.     Lengths are quarter notes of 0.625 s; a bar is four.

    # ------------------------------------------------------------ bars 14 to 17: statement 1 ends (violas)
    # bar            14 (A7 from beat 3)   15  D        16  G/D      17  D/F#
    line("violas", "s02.q", 2, [(64, 2), (62, 8)], off=0.05, join=True, players=6, tag="Q_major", last_release=0.9)
    # the seconds' C#4 falls to A3 (the cellos have the same leading note an octave below and take it to D):
    # then A3 B3 A3 over the violas' F#3 G3 F#3, rocking in thirds
    line("violins2", "s02.v2", 2, [(61, 2), (57, 4), (59, 4), (57, 4)], join=True, players=16, last_release=0.6)
    line("violas", "s02.va", 2, [(55, 2), (54, 4), (55, 4), (54, 4)], join=True, players=6, last_release=0.6)
    line("cellos", "s02.vc", 2, [(49, 2), (50, 8), (50, 4)], off=-0.04, join=True, players=10, last_release=0.6)

    # ------------------------------------------------------------ first violins: bars 17 to the cut
    line("violins1", "s02.v1", 12,
         [(69, 4),                                                     # bar 17: A4, the upbeat
          (74, 4), (69, 4), (78, 6), (76, 2), (74, 8), BREATH,         # statement 2 (42.5): D5 A4 F#5 E5 D5
          (71, 4), (69, 4), (68, 4), (69, 6), (71, 1), (73, 1),        # bars 24 to 28: B A G# A, then A B C#
          (74, 4), (69, 4), (78, 6), (76, 2), (74, cad - 76),          # statement 3 (70.0): the lower octave
          (83, 88 - cad), (81, 2), (79, 4.4)],                         # the cadence's top line: B5 A5 G5, the seventh
         off=0.03, players=12, first_attack=0.6, tag="Q_major", **VN)
    # The six who sit out until the keys. They join the upbeat, then take the tune an octave above, as a halo:
    # they bloom on the F sharp in the gap before "You keep it for years", leave under that sentence, and
    # come back for the years themselves. Into the cadence both octaves rise a sixth, D to B: the leap of Q,
    # begun once more; the six carry the top line (B A G, the seventh) an octave above the twelve.
    halo = lambda t: -0.10 if t < 84.6 else min(0.0, -0.10 + 0.10 * (t - 84.6) / 0.9)         # noqa: E731
    line("violins1", "s02.v1h", 56, [(69, 2), (71, 1), (73, 1), (86, 4), (81, 4), (90, 4)],   # A B C#; D6 A5 F#6
         off=halo, players=6, first_attack=0.5, last_release=0.7, tag="Q_major", dip=0.20, lean=0.10, said=spv)
    line("violins1", "s02.v1h", 76, [(86, cad - 76), (95, 88 - cad), (93, 2), (91, 4.4)],     # D6; B6 A6 G6
         off=halo, players=6, first_attack=0.7, tag="Q_major", dip=0.20, lean=0.10, said=spv)

    # ------------------------------------------------------------ second violins: bars 18 to the cut
    line("violins2", "s02.v2", 16,
         [(69, 4), (66, 4), (71, 4), (69, 2), (67, 2), (66, 8), BREATH,      # A4 F#4 B4 A4 G4 F#4
          (67, 4), (66, 4), (64, 4), (64, 6), (67, 1), (69, 1)],             # G F# E in thirds under the firsts; E G A
         players=16, first_attack=0.35, **VN)
    # from the door they are two desks' halves in unison, so that they can part at the cadence
    for voice, tail, kw in (("s02.v2", [(74, 88 - cad)], dict(join=True)),                  # then D5
                            ("s02.v2a", [(79, 88 - cad)], dict(first_attack=0.2))):         # then G5
        line("violins2", voice, 60,
             [(69, 4), (66, 4), (71, 4), (69, 2), (67, 2),                   # statement 3: the same answer
              (66, 1), (62, 3), (66, 3.8), (69, cad - 83.8)] + tail,         # bar 33: F#4, then D4, under the cellos; home; A
             players=8, **kw, **VN)

    # ------------------------------------------------------------ violas, upper six: the thread of D
    line("violas", "s02.q", 16,
         [(66, 4), (62, 4), (62, 6), (61, 2), (62, 8),                       # statement 2: F#4 D4 D4 C#4 D4
          (62, 4), (62, 4), (62, 4), (62, 4), (62, 1), (61, 3),              # the thread; suspended, then C#4 at 68.125
          (57, 2), (62, 6), (62, 6), (61, 2),                                # statement 3: the leading note falls to A3
          #                                    (the firsts have it too, and theirs rises); the thread again at 71.25
          (62, 1), (59, 2), (62, 1), (62, cad - 80),                         # bar 33: B3 fills the IV; bar 34
          (64, 88 - cad)],                                                   # cadence: E4
         players=6, first_attack=0.35)
    # ------------------------------------------------------------ violas, lower six
    line("violas", "s02.va", 16,
         [(57, 4), (57, 4), (59, 6), (57, 2), (57, 8),                       # A3 A3 B3 A3 A3
          (55, 4), (57, 4), (59, 4), (57, 8),                                # G3 A3 B3 A3: against the firsts' B A G# A
          (57, 2), (54, 2), (57, 4), (55, 6), (57, 2),                       # statement 3: A/F# exchanged with the cellos
          (57, 1), (55, 2), (57, 1), (50, cad - 80), BREATH,                 # bar 33: A G A under the cellos; D3, home
          (62, 88 - cad)],                                                   # cadence: D4
         players=6, first_attack=0.35)

    # ------------------------------------------------------------ cellos
    line("cellos", "s02.vc", 16,
         [(50, 4), (50, 4), (50, 6), (52, 2), (54, 8),                       # D3 D3 D3 E3 F#3
          (50, 4), (50, 4), (52, 4), (52, 4), (52, 1), (55, 3)],             # D3 D3 E3 E3, then the seventh G3 (68.125)
         off=-0.03, players=10, first_attack=0.35)
    line("cellos", "s02.vc", 60,                                             # statement 3: the tenor, in half notes
         [(54, 2), (57, 2), (62, 2), (57, 2), (59, 2), (62, 2), (59, 2), (57, 2), BREATH],
         off=0.02, players=10, join=True)
    line("cellos", "s02.vc", 76,                                             # the years: Q's leap and fall, alone
         [(57, 1), (66, 2), (64, 1), (62, 2), (57, cad - 82)],               # A3 F#4 E4 | D4 A3
         off=0.06, players=10, first_attack=0.12, tag="Q_major", lean=0.06)

    # ------------------------------------------------------------ the cadence, 85.5: IV with the sixth, divisi
    #   G2 . D3 G3 . D4 E4 . D5 G5 . B5 B6         then, non divisi,
    #   A1 A2 . D3 F#3 . A3 F#4 . D5 F#5 . A5 A6   and   A1 A2 . A2 E3 . A3 G4 . C#5 E5 . E5 G5 G6
    # Four lines over the bass. The top falls B A G (first violins, in octaves). Under it in thirds G F# E
    # (half the seconds, the cellos two octaves below). The upper violas rise against them, E F# G, so that
    # the seventh is reached from both sides and stands in three octaves when the cut comes. The other
    # seconds have D D C#: the only leading note, and it never gets its D.
    line("cellos", "s02.vc", cad, [(55, 88 - cad)], players=5, join=True)                    # G3
    line("cellos", "s02.vcb", cad, [(50, 88 - cad)], players=5, first_attack=0.12)           # D3
    # 87.5: I six-four, then V7 (88.75). Non divisi: every desk of the seconds, the violas and the cellos
    # takes both notes of its pair as a double stop (thirds to sevenths across neighbouring strings), so the
    # three inner sections are twice as many voices on the same players. That, the basses' lower octave and
    # the hairpin are the crescendo; nobody is written above the ceiling.
    for inst, n, pairs in (("violins2", 8, (("s02.v2", [74, 73]), ("s02.v2a", [78, 76]))),
                           ("violas", 6, (("s02.q", [66, 67]), ("s02.va", [57, 57]))),
                           ("cellos", 5, (("s02.vc", [54, 52]), ("s02.vcb", [50, 45])))):
        for k, (voice, (p1, p2)) in enumerate(pairs):
            line(inst, voice, 88, [(p1, 2), (p2, 4.4)], players=n, join=True)
            other = pairs[1 - k][1]                                  # the same desks' second string
            line(inst, voice + ".ds", 88, [(other[0], 2), (other[1], 4.4)], players=n, first_attack=0.18)
    # and on the dominant the twelve firsts take E5 under their G5 (A string and E string), the last voices to enter
    line("violins1", "s02.v1.ds", 90, [(76, 4.4)], players=12, first_attack=0.3)

    # ------------------------------------------------------------ the walking bass (pizzicato), then arco
    R = None
    steps = [43, R, 45, R,      38, R, 45, R,      38, R, 47, R,      42, R, 45, R,        # bars 14 to 17
             38, 42, 45, 50,    42, R, 45, R,      43, R, 50, R,      47, 50, 45, R,       # 18 to 21 (statement 2)
             38, R, 45, R,      38, R, 42, R,      43, R, 50, R,      42, R, 45, R,        # 22 to 25
             40, R, 44, 47,     45, R, 40, R,      R, 45, 43, 40,                          # 26 to 28: E7; the keys; the wedge
             38, 42, 45, 43,    42, 45, 50, 45,    43, 47, 50, 47,    43, 47, 45, 40,      # 29 to 32 (statement 3)
             42, 43, 47, 45,    38, R, 45, R]                                              # 33, 34
    for i, p in enumerate(steps):
        if p is None:
            continue
        t = B14 + i * q
        assert not (key - 0.6 < t < key + 0.6), "nothing attacks round the keys"
        n = 8 if t >= 69.9 else 5
        orch.note("basses", p, t, 1.2, round(min(CEIL, level(t, sp) + (0.02 if t >= 70.0 else -0.02)), 3), "pizz",
                  players=FOUR.get(i, n), tag="walk")
    orch.note("basses", 42, B14 + 83.8 * q, 0.9, 0.50, "pizz", players=4, tag="walk")       # F#2: four pluck it, four
    #                                                                                         have their bows ready
    # arco: G2 under the subdominant; at the six-four the other four enter an octave below, and A stays to the cut
    line("basses", "s02.cb", cad, [(43, 88 - cad), (45, 6.4)], players=4, first_attack=0.1)
    line("basses", "s02.cb8", 88, [(33, 6.4)], players=4, first_attack=0.25)

    # ------------------------------------------------------------ after the rewind: the viola's first D, forwards
    # derive() ends the rewind on the first D of the film played backwards at its own speed, so that the last
    # thing heard at 115.0 is that note's beginning. Here the same player begins it again, forwards: the film
    # has gone back to the kerb and starts from there. It is the opening's D (same bow, same swell), left to
    # thin to nothing under Shot K instead of falling to A.
    t_k = ev("m-last-d")[0]                                                  # 115.0
    orch.note("solo_viola", Q[0][0], t_k, 4.6, [(0, 0.20), (1.1, 0.33), (2.4, 0.26), (3.6, 0.14), (4.6, 0.05)], "sus",
              voice="q.back", tag="Q", vib=0, gain_db=SOLO_TRIM_DB, attack=0.14, release=1.4, tight=True)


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
    """107.0 to 115.0: the strings of 11.0 to 90.0, backwards in eight seconds, 3 dB down, in the hall; and over
    its last two and a half seconds the viola's first D (11.0 to 13.5 as rendered) backwards at its own speed,
    so the rewind ends on the instant that note began."""
    t0, t1 = ev("m-reversed")
    t_q = ev("m-theme-q-viola")[0]
    src = ctx.read(t_q, ev("m-cut-off")[0])["strings"]
    y = rewind(src, t1 - t0) * 10 ** (-3.0 / 20)
    k = int(0.004 * SR)
    y[:k] *= np.linspace(0.0, 1.0, k, dtype=np.float32)[:, None]            # it starts as it was cut: at once
    a, b = int(5.6 * SR), int(6.85 * SR)                                    # 112.6 to 113.85: the first telling
    y[a:b] *= np.linspace(1.0, 0.0, b - a, dtype=np.float32)[:, None]       # runs out under the D; what is left
    y[b:] = 0.0                                                             # of the eight seconds is S01's
    d = src[:int(D_BACK_S * SR)][::-1].copy()                               # the first D, backwards
    k = int(0.8 * SR)
    d[:k] *= np.linspace(0.0, 1.0, k, dtype=np.float32)[:, None]
    y[-len(d):] += d
    ctx.add("strings", t0, y)
    ctx.add("strings", t0, ctx.hall(y) * 10 ** (-14.0 / 20))
