"""c4: the cost, the answer, the page.  S10, S11, S12 (442.5 to 605 s; bars 178 to 242).  Second pass.

In SCORE_PLAN.md this is c10, c11 and c12. Read it as a score: every pitch is a note name, every time is film
seconds, and the times that belong to the script or the voice are read from events.json.

What the second pass changed (director's rulings 28 and 29)
  The edit       Every time is read from events.json as re-timed to the conversational voice. "You were right
                 to walk" is now at 488.0, so the two players have fifteen seconds alone, not thirteen and a
                 half. The horn enters on "whatever remains" at 511.5 and falls to A as "must be the truth."
                 sets (514.5). The one line's leap is at 543.5, in the clear, as the dusk begins to go.
  Under speech   The music stands 11 to 14 LU under each sentence at the mix gain (two sentences are 15 and
                 16: see c4_tools.py --check). The script gives S10 and S11 one or two players, so there it is
                 done by register and by level: the viola has the tune under the voice, in its own octave
                 and then on its lowest string, and the violin plucks; the violin takes the bow when nobody
                 is speaking. In S12 it is done by writing: the piano's left hand runs under the page, and
                 one desk of cellos bows the ground under the chaconne.
  A brisk voice  S10 is in three: a beat is half a second and a bar a second and a half, which is the
                 picture's own pace there (the tiles divide a bar apart). The years are a tune, not a chain
                 of held notes. The one line is a tune. The pizzicato has the tune on top.
  Unchanged      Q complete at the title, the plagal close, both glockenspiel Ds, the scherzo, the thirteen
                 colours, the last chord and its balance. Nothing sounds where the script names silence:
                 442.5 to 452.5, 470 to 473 (the hall), from "Both are true." to the horn, 550 to 559.5.

S10  A hundred endings.  Two players, and nobody else.  In three; bar lines every 1.5 s from 453.5.
 442.5          Nothing starts. The tail of the D major chord; the keys fall into it (449.5).
 452.5          The viola alone, A3: two beats of upbeat.
 453.5          THE FIRST TELLING, AS MUCH OF IT AS ELEVEN IN A HUNDRED ARE OWED. The viola has the tune's first
                fall under "You kept an answer. This is what leaving costs.", walked down by step: D4, C#4 B3,
                A3. The violin plucks the picture book's off-beats, two notes on beats two and three.
 456.5          The door divides in four, and nobody is speaking: the violin takes the bow and finishes the
                tune an octave above, a note to each division: A4 (456.5), F#5 (458.0, twenty-five; over the
                viola's G3 it is a major seventh, all that is left of the first telling's G major seventh),
                E5, and D5 on the hundred (459.5), where it stands back for the voice.
 459.5          Under "Here are a hundred afternoons ...": the viola on its lowest string, an arch in the
                bass: D3, F#3 G3, B3 A3, G3 F#3, E3, and D3 as "stays good" ends (467.0). The violin plucks.
 467.5          THE EIGHTY-NINE STOP, and the violin begins the tune again, bowed, on that frame: D5, A4 ...
 470.0          ... and both stop before the leap, a ninth apart (A4 over G3). Three seconds: the hall only.
 473.0          THEY BEGIN AGAIN, on the note they were going to: F#5 over A3. Ten bars alone. The violin:
                the leap's fall (F#5 E5 D5), then the leap asked again a step higher (B4 G5 F#5 E5), and
                again (C#5 A5 G5); down in quarters, F#5 E5 D5; C#5. The viola walks under it in quarters,
                a chord to a bar (D, D over F#, G, A over C#, D over F#, G, A7): tenths, sixths, and at
                483.0 a tritone, G4 under C#5, which closes inward to F#4 under D5: a first inversion, not a
                cadence (483.5).
 485.0          The violin falls a fourth, D5 to A4 (the tune's first two notes); the viola gives up its F
                sharp and rocks D3 A3 D4. Under "You were right to walk, and you may have walked away from
                a good car." the open fifth still moves; under "Both are true." it stands, with no third
                in it, and is gone by 495.3.

S11  Whatever remains.
 511.5          ONE HORN, on "whatever remains": D4, then A3 from 514.5, held to the title. One player, so
                one breath, taken in the gap after "But none of the four was ever ruled out." The A leans
                a little as each line of the sentence goes grey (521.375, 524.208, 526.542). In its last
                second it leans into the title: it is the dominant, and the orchestra gives it its D.
 532.0  bar 213 THEME Q COMPLETE, the only time. Unit 0.5 s. First violins D5 A4 F#5 E5 D5 and on upward
                F#5 A5 D6; the horn that asked plays the first five notes an octave below. The bass is W in
                the major (D G B C# D: the worlds carry the answer), then F sharp, G. Inner parts: the
                violas answer the tune's F# E D with D E F# (the voice exchange of S10), the seconds have
                F# G A and rise with the tune. Everyone plays and nobody is above piano but the last bar.
 537.5          Plagal close: G under the top D (537.5), D (538.5). Trumpets and trombones enter for this and
                nothing else: A B A over F# G F#.
 538.5          One glockenspiel D, one soft drum (m-glock-1, on the frame). The chord lets go before "You
                came to make sure" and one violin is left holding the D it was hiding.
 538.5 - 550.0  THE ONE STRING LINE. D5; A4 between the two sentences (541.1). Then alone, from 543.5, a
                tune in half-second beats: the leap and its fall, F#5 (three beats) E5 D5; the leap asked a
                step higher, B4 G5 (three beats) F#5; and E5, thinning to nothing at 550.0. It never gets
                its last D.

S12  Credits: the page.
 559.5          Pizzicato strings alone: the walking bass of the first telling, ten steps (D A F# A, G B D
                B, E G#) into the dominant, violas and cellos on the off-beats. On top the first violins
                pluck the tune in small (D5 A4 F#5 E5 D5), its answer over the subdominant (B4 D5 G5 F#5 E5
                D5 B4) and a question on the dominant of the dominant (E5 G#5 B5 D6). One step is 0.65 s,
                so that ten of them fill the 6.5 s the picture gives; the scherzo is then at 0.625.
 566.0  bar 227 SCHERZO, three bars in 6/8. Theme R backwards and twice as fast, plucked, with a bassoon: A,
                B, C sharp, D, the violins dancing in tenths above it. Third bar, in three: the bass climbs
                A B C sharp again while flute and clarinet come down G F# E against it ...
 573.5          ... and the two lines meet on D as the two ink lines meet. THE PAGE: its tune on the piano
                over W as a plucked bass (D G B C#), the piano's left hand running in eighths between them
                and the clarinet under it in half notes; then the clarinet takes the tune an octave lower,
                under the voice, and the piano keeps running and only answers.
 583.5  bar 234 THE CHACONNE. Thirteen variations of half a bar on the major ground (D C# B A three times,
                and D). Each is one colour: plucked strings and woodblock; two clarinets; oboe; celesta over
                two high violins; a distant horn (W's first three notes, D G B); two trumpets and a snare;
                one muted trumpet, with rests; bassoon; one viola (W's last three notes, B C# D: the horn's
                question finished, under "A friend who has gone quiet"); trombones; marimba; piano; harp,
                a glissando to D6. The ground is plucked, and bowed by one desk of cellos. Over it the
                strings hold the chord of each bar, two players at first and a desk more each time until
                everyone is playing. Their top line is Q in the major, a note to a variation (D A F# E D),
                then E F# E, then the scherzo's climb in the treble, F# A B C# D, against the falling
                ground: the lines that met now part.
 601.0          The belief chord at its last balance, in the major: horns' F sharp strongest, woodwinds' A,
                the E struck once, and the strings' D the faintest thing in it. It decays.
 602.5          The glockenspiel D once more (m-glock-2, on the frame). The hall has the rest.

Levels are set by trims in dB (LEVEL), not by louder dynamics: the tone stays soft. The balance of the last
chord (FINAL_TRIM) was found by rendering that chord and measuring its four stems (c4_tools.py --balance).
"""
import json
import os

from themes import (CHOIRS, Q_COMPLETE, R_CHACONNE, R_RETRO, UNIT_S, VOICING, W_MAJOR, _at, ev, name, shares, snap,
                    spoken)

ID = "c4"
RANGE = (442.5, 605.0)

WINDS = ("horn", "trombone", "trumpet", "tuba", "flute", "oboe", "clarinet", "bassoon", "bass_clarinet")
_PC = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}

# gain in dB, by passage: found by measuring the rendered cue against the voice (ruling 29: 10 to 14 LU under each
# sentence at the mix gain) and, where nobody speaks, against the passages either side
LEVEL = dict(two_vn=14.0, two_va=18.5, two_pizz=10.5, years=3.0, horn=21.0, title=7.5, line=17.0, pizz=14.0, scherzo=12.5, page=16.0,
             chaconne=5.0, final=8.3)
HORN_HOLD = [(4.5, 0.30)]                                       # the dynamic that holds this horn's A3 level
# gain in dB per choir (strings, brass, woodwinds, E choir) for the last chord, 11.28 / 46.15 / 30.21 / 12.36
FINAL_TRIM = [-17.54, 0.0, -8.35, -3.56]                      # was [-18.74, 0.0, -4.85, -1.76], measured on a chord that stood still
# (Score supervisor.) The last chord decays, and as first written it kept its balance only while it stood
# still: measured alone from 0.5 to 2.0 s it was 8.0 / 37.6 / 39.4 / 15.0, the woodwinds over the horns. Each
# wind choir now follows the strings' fall in dB, not in dynamic steps (see s12), and the trims are measured
# on the chord as the film plays it.
FINAL_PIVOT = 0.49
FINAL_SCALE = dict(brass=0.77, woodwinds=1.25)


# Tuning. A plucked or tongued note is drawn from a few recordings, and some draws sit 15 to 35 cents off.
# The draw belongs to the note (instrument, pitch, time), so the correction does too: c4_tools.py --tune
# measures every short note alone and writes the cents each player must correct to c4_tune.json, which is read
# here. If a note moves in time its draw changes and its correction is dropped until --tune is run again.
_TUNE_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "c4_tune.json")
TUNE = json.load(open(_TUNE_PATH)) if os.path.exists(_TUNE_PATH) else {}


def tune_key(n):
    return f"{n['inst']}|{n['art']}|{n['pitch']:.0f}|{n['start']:.3f}"


def P(s):
    """A note name as MIDI: P("F#4") = 66."""
    if s is None or isinstance(s, (int, float)):
        return s
    acc = s.count("#") - s.count("b")
    return 12 * (int(s[-1]) + 1) + _PC[s[0]] + acc


def shaded(base, dip=0.0, lean=0.0):
    """A dynamic in film time: the curve `base`, standing back by `dip` under every sentence and leaning by
    `lean` in the middle of every gap shorter than four seconds."""
    sp = spoken()

    def f(t):
        v = _at(base, t)
        for a, b, _ in sp:
            if a - 0.3 < t < b + 0.3:
                edge = min(1.0, (t - (a - 0.3)) / 0.5, ((b + 0.3) - t) / 0.5)
                v -= dip * max(0.0, edge)
        if lean:
            for (_, a1, _), (b0, _, _) in zip(sp, sp[1:]):
                if 0.6 < b0 - a1 < 4.0 and a1 < t < b0:
                    v += lean * min(1.0, (t - a1) / 0.4, (b0 - t) / 0.4)
        return v
    return f


def cut(level, t0, dur, add=0.0, top=0.60, step=0.25):
    """The part of a film-time dynamic (a function, or breakpoints) under one note, as note-local breakpoints."""
    f = level if callable(level) else (lambda t: _at(level, t))
    k = max(1, int(round(dur / step)))
    return [(round(i * dur / k, 4), round(min(top, max(0.02, f(t0 + i * dur / k) + add)), 4)) for i in range(k + 1)]


def sing(o, inst, voice, notes, level, add=0.0, top=0.60, first_attack=0.08, last_release=0.4, tag="harm",
         early=None, hit_first=False, gain_at=None, **kw):
    """One line. notes: [(name, start, end), ...] in film seconds; a note that begins where the last ended is
    slurred to it (and starts `early` so that its pitch arrives on its written time); (name, start, end, "bow")
    takes a new bow; None is a rest."""
    if early is None:
        early = 0.03 if inst in WINDS else 0.05
    prev_end = None
    last = len(notes) - 1
    for i, row in enumerate(notes):
        nm, a, b = row[0], row[1], row[2]
        if nm is None:
            prev_end = None
            continue
        x = dict(kw, voice=voice, tag=tag, written=round(a, 4))
        if gain_at is not None:
            x["gain_db"] = round(gain_at(a), 2)                      # a trim that changes along one slurred line
        joined = prev_end is not None and abs(prev_end - a) < 1e-6 and "bow" not in row[3:]
        e = early if joined else 0.0
        if joined:
            x["legato"] = True
        else:
            x["attack"] = first_attack
        if hit_first and i == 0:
            x["hit"] = True                                          # the first note sounds after its frame, never before
        nxt = notes[i + 1] if i < last else None
        if nxt is None or nxt[0] is None or abs(nxt[1] - b) > 1e-6 or "bow" in nxt[3:]:
            x["release"] = last_release if i == last else min(last_release, 0.3)
        o.note(inst, P(nm), a - e, b - a + e, cut(level, a - e, b - a + e, add, top), "sus", **x)
        prev_end = b


def part(o, inst, voice, names, times, level, **kw):
    """A part written against a row of chord times: names[i] sounds from times[i] to times[i + 1]. Equal
    neighbours are tied; None rests."""
    notes = []
    for i, nm in enumerate(names):
        if nm is None:
            notes.append((None, times[i], times[i + 1]))
        elif notes and notes[-1][0] == nm and abs(notes[-1][2] - times[i]) < 1e-6:
            notes[-1] = (nm, notes[-1][1], times[i + 1])
        else:
            notes.append((nm, times[i], times[i + 1]))
    sing(o, inst, voice, notes, level, **kw)


def leans(curve, at, dur, amount=0.045):
    """A held note's dynamic (note-local breakpoints) with a lean at each time in `at`: up over half a second,
    the top a little after the time, down over a second. The level between the leans is the curve's own."""
    pts = dict(curve)
    for t in at:
        if 0.7 < t < dur - 0.5:
            for x, add in ((t - 0.5, 0.0), (t + 0.15, amount), (t + 1.2, 0.0)):
                if x < dur - 0.05:
                    pts[round(x, 3)] = round(_at(curve, x) + add, 4)
    return sorted(pts.items())


def pluck(o, inst, nm, t, level, ring=1.0, art="pizz", **kw):
    o.note(inst, P(nm), t, ring, round(level, 3), art, **kw)


# ============================================================================ S10: two players
def s10(o):
    """Two players. In three: one beat is half a second (twelve frames), a bar a second and a half, and the
    bar lines are the picture's own: the tiles divide on three of them, stand on a fourth, and the two players
    stop on the twelfth."""
    t2 = ev("m-two-players")[0]                                       # 452.5
    t_stop = ev("m-players-stop")[0]                                  # 470.0
    t_again = ev("m-alone-years")[0]                                  # 473.0
    t_d4 = ev("tiles-divide-4")[0]                                    # 456.5
    t_89 = ev("tiles-stop")[0]                                        # 467.5
    sp = [s for s in spoken() if s[2].startswith("N1004")]
    t_voice = sp[0][0] if sp else 488.0                               # "You were right to walk, ..."
    t_end = (sp[-1][1] if sp else 494.1) + 0.3                        # after "Both are true."
    u = UNIT_S["5/4"]                                                 # 0.5 s
    w = lambda k, j=0: t_d4 + (3 * (k - 2) + j) * u                   # noqa: E731  bar k, beat j; bar 0 is 453.5
    assert abs(w(3) - ev("tiles-divide-25")[0]) < 1e-9 and abs(w(4) - ev("tiles-divide-100")[0]) < 1e-9
    assert abs(w(5) - ev("tiles-stand")[0]) < 1e-9 and abs(w(11) - t_stop) < 1e-9 and abs(w(9, 1) - t_89) < 1e-9
    assert abs(w(0) - t2 - 2 * u) < 1e-9 and abs(t_again - t_stop - 6 * u) < 1e-9 and abs(t_voice - t_again - 30 * u) < 1e-9
    gv, ga, gp = LEVEL["two_vn"], LEVEL["two_va"], LEVEL["two_pizz"]

    # ---- the first telling, thinned (452.5 to 470.0)
    # The viola has the words' register and the tune's first fall, D to A, walked down by step; then it is the
    # bass. The violin plucks the picture book's off-beats while someone is speaking and takes the bow when
    # nobody is: A4 F#5 E5 D5, the rest of the tune, a note to each division of the tiles.
    base = [(t2, 0.24), (w(0), 0.31), (w(2), 0.31), (w(3), 0.34), (w(4), 0.33), (w(5), 0.31), (w(9), 0.31),
            (w(9, 1), 0.33), (w(10, 2), 0.35), (t_stop, 0.36)]
    lv = shaded(base, dip=0.0)
    sing(o, "solo_viola", "two.va",
         [("A3", t2, w(0)), ("D4", w(0), w(1)), ("C#4", w(1), w(1, 2)), ("B3", w(1, 2), w(2)), ("A3", w(2), w(3)),
          ("G3", w(3), w(3, 2)), ("A3", w(3, 2), w(4)), ("D3", w(4), w(5)), ("F#3", w(5), w(5, 2)), ("G3", w(5, 2), w(6)),
          ("B3", w(6), w(6, 2)), ("A3", w(6, 2), w(7)), ("G3", w(7), w(7, 2)), ("F#3", w(7, 2), w(8)), ("E3", w(8), w(9)),
          ("D3", w(9), w(10)), ("F#3", w(10), w(10, 2)), ("G3", w(10, 2), t_stop)],
         lv, top=0.36, first_attack=0.35, last_release=0.3, tag="Q_major", vib=0.5, gain_db=ga)
    plucks = {0: (("F#4", "A4"), ("F#4", "A4")), 1: (("E4", "A4"), ("D4", "G4")),
              5: (("D4", "A4"), ("D4", "B4")), 6: (("D4", "G4"), ("D4", "G4")), 7: (("D4", "B4"), ("D4", "A4")),
              8: (("C#4", "A4"), ("C#4", "G4"))}
    for k, beats in plucks.items():
        for j, pair in enumerate(beats, start=1):
            for i, nm in enumerate(pair):
                pluck(o, "solo_violin", nm, w(k, j) + 0.012 * i, 0.27 + 0.02 * (j == 1) - 0.02 * i, 0.9, voice="two.pz",
                      tag="harm", gain_db=gp, tight=True)
    vn = shaded([(w(2), 0.27), (w(3), 0.34), (w(3, 2), 0.32), (w(4), 0.28), (w(4, 2), 0.16)], dip=0.04)
    sing(o, "solo_violin", "two.vn", [("A4", w(2), w(3)), ("F#5", w(3), w(3, 2)), ("E5", w(3, 2), w(4)), ("D5", w(4), w(4, 2))],
         vn, top=0.36, first_attack=0.12, last_release=0.4, tag="Q_major", gain_db=gv)
    # the eighty-nine stop (467.5): the violin begins the tune again, D, A ... and they stop before the leap,
    # a ninth apart
    sing(o, "solo_violin", "two.vn", [("D5", t_89, w(10)), ("A4", w(10), t_stop)], lv, top=0.36, first_attack=0.03,
         last_release=0.3, tag="Q_major", gain_db=gv, hit_first=True)

    # ---- the years (473.0 to 488.0): they begin again on the note they were going to, and it is a tune
    y = lambda k, j=0: t_again + (3 * k + j) * u                      # noqa: E731
    base = [(y(0), 0.27), (y(2), 0.31), (y(4), 0.36), (y(5), 0.35), (y(6), 0.31), (y(7), 0.29), (y(8), 0.29), (t_voice, 0.29),
            (t_voice + 3.0, 0.28), (t_end - 1.5, 0.27), (t_end - 0.3, 0.25), (t_end + 0.5, 0.06), (t_end + 0.9, 0.03)]
    lv = shaded(base, dip=0.0)
    lv_vn = lambda t: lv(t) - 0.06 * min(1.0, max(0.0, (t - (t_voice - 1.0)) / 1.0))     # noqa: E731  under the voice the violin's A is the quieter of the two
    bow = snap(0.5 * (sp[0][1] + sp[1][0])) if len(sp) == 2 else 492.25       # a new bow in the voice's gap
    sing(o, "solo_violin", "two.vn",
         [("F#5", y(0), y(0, 2)), ("E5", y(0, 2), y(1)), ("D5", y(1), y(1, 2)), ("B4", y(1, 2), y(2)),
          ("G5", y(2), y(2, 2)), ("F#5", y(2, 2), y(3)), ("E5", y(3), y(3, 2)), ("C#5", y(3, 2), y(4)),
          ("A5", y(4), y(4, 2)), ("G5", y(4, 2), y(5)), ("F#5", y(5), y(5, 1)), ("E5", y(5, 1), y(5, 2)), ("D5", y(5, 2), y(6)),
          ("C#5", y(6), y(7)), ("D5", y(7), y(8)),
          # the violin falls a fourth, D5 to A4 (the tune's first two notes), and the viola gives up its third
          ("A4", y(8), y(9)), ("A4", y(9), bow, "bow"), ("A4", bow, t_end + 0.9, "bow")],
         lv_vn, top=0.36, first_attack=0.10, last_release=0.5, tag="Q_major",
         gain_at=lambda t: gv + (LEVEL["years"] if t < y(8) - 1e-6 else 0.0))
    va = []
    for k, row in enumerate(("A3 F#4 D4", "F#3 A3 D4", "G3 B3 D4", "C#4 A3 E4", "F#4 D4 B3", "G3 - B3", "A3 E4 G4",
                             "F#4 D4 A3", "D3 A3 D4", "D3 A3 D4", "D3 A3 D4", "D3 A3 D4")):
        for j, nm in enumerate(row.split()):
            if nm == "-":
                va[-1] = (va[-1][0], va[-1][1], y(k, j + 1))
            else:
                va.append((nm, y(k, j), y(k, j + 1)))
    va[-1] = (va[-1][0], va[-1][1], t_end + 0.9)                            # the last D4, held: a bare fifth under "Both are true."
    sing(o, "solo_viola", "two.va", va, lv, add=-0.02, top=0.36, first_attack=0.12, last_release=0.5, tag="harm",
         vib=0.5, gain_at=lambda t: ga + (0.4 * LEVEL["years"] if t < y(8) - 1e-6 else 0.0))


# ============================================================================ S11: the horn, the answer, the line
def s11(o):
    t_h = ev("m-horn-q")[0]                                           # 511.792, "whatever remains,"
    t_q = ev("m-theme-q-complete")[0]                                 # 532.0
    t_g = ev("m-glock-1")[0]                                          # 538.5
    t_x = ev("m-line-stops")[0]                                       # 550.0
    g = LEVEL["horn"]
    # ---- one horn: D4, then A3, held. Two players at one desk share the A so that it never breaks.
    t_a = ev("T19d")[0]                                               # 514.5: "must be the truth." sets, and the horn falls to A
    waves = [ev(f"ember-wave-{k}")[0] for k in (1, 2, 3)]             # 521.375, 524.208, 526.542: the A leans as each line goes grey
    # One player, and so one breath: it is taken in the gap after "None of the four was ever ruled out."
    # The recorded note dies away by about a decibel a second for five seconds and then stands; the player is
    # asked to give that back (HORN_HOLD), so the A is level. In its last second it leans into the title.
    sp = {i: (a, b) for a, b, i in spoken()}
    gap = (sp["N1102_1"][1], sp["N1102_2"][0]) if "N1102_1" in sp and "N1102_2" in sp else (522.15, 522.95)
    t_out, t_in = gap[0] + 0.1, max(gap[0] + 0.5, gap[1] - 0.2)
    X = dict(tag="Q", gain_db=g, pan=-0.3)
    # (Score supervisor: the D was given a release of 0.3 s, which overrides the slur's own 45 ms: the D hung on and
    # the A overtook it 170 ms after the frame "must be the truth." sets on. The D now lets go as a slur does, and
    # the slur leads by 15 ms, as the "Walk away" turns do.)
    sing(o, "horn", "ask", [("D4", t_h, t_a)], [(t_h, 0.25), (t_h + 0.7, 0.31), (t_a, 0.31)], first_attack=0.25,
         last_release=0.045, **dict(X, gain_db=g + 1.5))
    e = 0.015                                                         # the slur's lead, so the A has arrived on its frame
    d1, d2 = t_out - t_a + e, t_q - t_in
    # (Score supervisor: the A began at 0.22 and stood 9.1 LU under "must be the truth.", the quietest sentence of
    # the sequence; the second A, with its leans, 9.9 under "A known fault isn't one.")
    c1 = [(0.0, 0.16), (1.5, 0.18)] + [(x, v) for x, v in HORN_HOLD if x < d1] + [(d1, 0.30)]
    c2 = [(0.0, 0.26)] + [(x, v) for x, v in HORN_HOLD if x < d2 - 1.4] + [(d2 - 1.35, 0.30), (d2, 0.37)]
    o.note("horn", P("A3"), t_a - e, d1, leans(c1, [t - (t_a - e) for t in waves], d1), "sus",
           voice="ask", legato=True, release=0.4, written=t_a, **X)
    o.note("horn", P("A3"), t_in, d2, leans(c2, [t - t_in for t in waves], d2, amount=0.025), "sus", voice="ask", attack=0.3,
           release=0.3, **dict(X, gain_db=g - 1.0))

    # ---- Q complete (532.0 to 538.5), unit 0.5 s
    u = UNIT_S["5/4"]
    T = [t_q]
    for _, beats in Q_COMPLETE[:-1]:
        T.append(T[-1] + beats * u)                                   # 532 533 534 535.5 536 536.5 537 537.5
    assert abs(T[-1] + 1.0 - t_g) < 1e-9, "the plagal G is one second before the glockenspiel"
    t_off = t_g + 0.9                                                 # the upper parts let go under the voice
    T += [t_g, t_off]
    low = T[:-1] + [t_g + 1.7]                                        # the floor stays a little longer
    tune = [name(p) for p, _ in Q_COMPLETE]                           # D5 A4 F#5 E5 D5 F#5 A5 D6
    bass = [name(p) for p, _ in W_MAJOR]                              # D3 G3 B2 C#3 D3
    tl = LEVEL["title"]
    base = [(t_q, 0.30), (T[2], 0.40), (T[2] + 0.6, 0.42), (T[3], 0.37), (T[4], 0.36), (T[7], 0.48), (t_g, 0.42),
            (t_g + 0.5, 0.33), (t_off, 0.20), (t_g + 1.7, 0.10)]
    S = dict(gain_db=tl)
    #                                   D     G     Bm7   A/C#  D     D     D/F#  G     D
    sing(o, "violins1", "q.v1", [(tune[i], T[i], T[i + 1]) for i in range(7)] + [("D6", T[7], t_off)], base,
         add=0.03, top=0.50, first_attack=0.12, last_release=0.9, tag="Q_complete", **S)
    part(o, "violins2", "q.v2", ["F#4", "G4", "A4", "A4", "A4", "D5", "F#5", "G5", "F#5"], T, base, top=0.5,
         first_attack=0.15, last_release=0.9, **S)
    part(o, "violas", "q.va", ["D4", "D4", "D4", "E4", "F#4", "A4", "A4", "B4", "A4"], T, base, top=0.5,
         first_attack=0.15, last_release=0.9, **S)
    part(o, "cellos", "q.vc1", ["A3", "B3", "B3", "A3", "A3", "A3", "D4", "D4", "D4"], low, base, top=0.5,
         first_attack=0.15, last_release=1.0, players=5, **S)
    part(o, "cellos", "q.vc2", bass + ["D3", "F#3", "G3", "D3"], low, base, add=0.02, top=0.5,
         first_attack=0.15, last_release=1.0, players=5, tag="W", **S)
    part(o, "basses", "q.cb", ["D2", "G2", "B1", "C#2", "D2", "D2", "D2", "G2", "D2"], low, base, top=0.5,
         first_attack=0.18, last_release=1.0, tag="W", **S)
    # the horn that asked: the tune's first five notes an octave below, then the chord
    part(o, "horn", "ask", ["D4", "A3", "F#4", "E4", "D4", "D4", "D4", "D4", "D4"], T, base, add=-0.02, top=0.5,
         first_attack=0.12, last_release=0.8, tag="Q_complete", gain_db=tl + 2.0, pan=-0.3)
    W = dict(add=-0.08, top=0.5, first_attack=0.25, last_release=0.8, gain_db=tl)
    part(o, "horn", "h2", ["A3", "B3", "B3", "A3", "A3", "A3", "A3", "B3", "A3"], T, base, pan=-0.24, **W)
    part(o, "horn", "h3", ["D4", "D4", "D4", "E4", "D4", "D4", "F#4", "G4", "F#4"], T, base, pan=-0.36, **W)
    part(o, "horn", "h4", ["D3", "D3", "D3", "E3", "D3", "D3", "D3", "D3", "D3"], T, base, pan=-0.42, **W)
    part(o, "clarinet", "c1", ["F#4", "G4", "F#4", "G4", "F#4", "A4", "D5", "D5", "D5"], T, base, **W)
    part(o, "clarinet", "c2", ["D4", "D4", "D4", "E4", "D4", "F#4", "A4", "B4", "A4"], T, base, pan=-0.2, **W)
    part(o, "bassoon", "b1", ["A3", "B3", "B3", "A3", "A3", "A3", "D4", "D4", "D4"], T, base, **W)
    part(o, "bassoon", "b2", ["D3", "G3", "B2", "C#3", "D3", "D3", "F#3", "G2", "D3"], T, base, pan=0.19, tag="W", **W)
    # from the rise: flutes with the tune, an oboe on the home note; for the close: trumpets, trombones, tuba
    R = [None] * 5
    part(o, "flute", "f1", R + ["F#5", "A5", "D6", "D6"], T, base, **W)
    part(o, "flute", "f2", R + ["D5", "F#5", "B5", "A5"], T, base, pan=-0.08, **W)
    part(o, "oboe", "o1", R + ["D5", "D5", "D5", "D5"], T, base, **dict(W, add=-0.12))
    B = dict(W, add=-0.14, first_attack=0.3)
    part(o, "trombone", "t1", R + ["A3", "A3", "B3", "A3"], T, base, **B)
    part(o, "trombone", "t2", R + ["F#3", "F#3", "G3", "F#3"], T, base, pan=0.46, **B)
    part(o, "trombone", "t3", R + ["D3", "D3", "G2", "D3"], T, base, pan=0.52, **B)
    part(o, "trumpet", "p1", R + [None, "A4", "B4", "A4"], T, base, **dict(B, add=-0.18))
    part(o, "trumpet", "p2", R + [None, "F#4", "G4", "F#4"], T, base, pan=0.3, **dict(B, add=-0.18))
    part(o, "tuba", "tb", R + [None, None, "G2", "D2"], T, base, **B)
    # harp: the chord at the start, the rise with the tune, the two chords of the close
    for k, nm in enumerate(("D3", "A3", "D4", "F#4")):
        pluck(o, "harp", nm, t_q + 0.02 * k, 0.36, 2.5, "sus", voice="hp", gain_db=tl, tag="harm")
    for i in (4, 5, 6, 7):
        pluck(o, "harp", tune[i], T[i], 0.36 + 0.03 * (i - 4), 2.0, "sus", voice="hp", gain_db=tl, tag="Q_complete")
    for k, nm in enumerate(("G2", "D3", "G3", "B3", "D4", "G4")):
        pluck(o, "harp", nm, T[7] + 0.022 * k, 0.42, 2.2, "sus", voice="hp", gain_db=tl, tag="harm", damp=1.0)
    for k, nm in enumerate(("D2", "A2", "D3")):
        pluck(o, "harp", nm, t_g + 0.03 * k, 0.36, 1.6, "sus", voice="hp", gain_db=tl, tag="harm", hit=(k == 0), damp=1.2)
    o.note("timpani", P("D2"), t_g, 1.4, 0.30, "sus", hit=True, gain_db=tl, tag="harm", damp=1.2)
    o.note("glockenspiel", P("D6"), t_g, 3.0, 0.42, "sus", hit=True, voice="gl", tag="Q_complete")

    # ---- the one string line (538.5 to 550.0)
    sp = [s for s in spoken() if s[2].startswith("N1103")]
    t_clear = sp[-1][1] if sp else 543.3
    t_fs = max(ev("dusk-to-night")[0], snap(t_clear + 0.2))           # 543.5: the leap in the clear, as the dusk begins to go
    t_a4 = snap(0.5 * (sp[0][1] + sp[1][0])) if len(sp) == 2 else 541.15      # the fall, between the two sentences
    h = UNIT_S["5/4"]                                                 # 0.5 s
    z = lambda k: t_fs + k * h                                        # noqa: E731
    assert abs(z(13) - t_x) < 1e-9, "the line's last note ends on m-line-stops"
    # D5, A4 under the voice; then alone, and it is the tune: the leap and its fall (F#5 E5 D5), and the leap
    # asked again a step higher (B4 G5 F#5), down to E. It stops there. It never gets its last D.
    lv = shaded([(t_g, 0.16), (t_g + 1.2, 0.29), (t_a4 - 0.2, 0.29), (t_a4 + 0.3, 0.21), (t_fs - 0.3, 0.21), (t_fs, 0.27), (z(1), 0.34), (z(4), 0.30),
                 (z(6), 0.35), (z(9), 0.31), (z(11), 0.25), (t_x - 0.25, 0.05), (t_x, 0.02)], dip=0.02)
    sing(o, "solo_violin", "line",
         [("D5", t_g, t_a4), ("A4", t_a4, t_fs), ("F#5", t_fs, z(3)), ("E5", z(3), z(4)), ("D5", z(4), z(5)),
          ("B4", z(5), z(6)), ("G5", z(6), z(9)), ("F#5", z(9), z(10)), ("E5", z(10), t_x)],
         lv, top=0.36, first_attack=0.5, last_release=0.2, tag="line", gain_db=LEVEL["line"])


# ============================================================================ S12: the page
BASS_ADJ = {12: -5.0}                                           # the plucked A1 is a loud recording (measured, +6 dB)
# dB per variation, from the measured curve, so that the thirteen are one line from -38 to -27 LUFS
# (Score supervisor, second pass: variations 9 and 10 were 0.4 and 0.9, and their held strings +1.0; the music stood
# 9.6 LU under "A friend who's gone quiet." The title was 9.0 dB and stood 3.8 LU over the cadence it answers.)
# The last three variations, where nobody speaks, were 0.4, -0.9, 0.4: the chaconne's end stood under the title.
ADJ = [1.9, 1.8, 2.6, 1.8, 2.5, -0.6, -0.5, -0.7, -1.1, -0.6, 1.4, 0.6, 1.9]
# Second pass (ruling 29): dB added to the held strings and the ground only, so that the first variations are
# heard under the voice by their sustained, low part and the colours (oboe, clarinets) stay where they were
HOLD_ADJ = [3.0, 2.5, 2.0, 1.5, 1.5, 1.0, 1.0, 0.5, 0.0, 0.0, 0.0, 0.0, 0.0]
# dB on the bowed ground, by variation: its four notes are four recordings and measured 9 dB apart (B2 the loudest)
GR_ADJ = [4.3, -1.1, -4.7, -1.3, 1.5, 1.9, -1.1, 1.1, 0.7, -1.5, -1.9, 0.4]
# The strings under the chaconne, a chord to a variation: (first violins, second violins, violas, violas
# divided, cellos) and how many of each are playing.
CHORALE = [
    #  top     vn2    va     va2    vc        players: v1 v2 va va2 vc
    ("D5",  None,  "F#4", None, None,     (1, 0, 1, 0, 0)),     # 1  D      Q: D
    ("A4",  "A4",  "E4",  None, "A3",     (1, 1, 1, 0, 1)),     # 2  A/C#      A   (the two violins on one note)
    ("F#5", "B4",  "D4",  None, "G3",     (2, 1, 1, 0, 2)),     # 3  G/B       F#  (and they part)
    ("E5",  "A4",  "C#4", None, "A3",     (2, 2, 2, 0, 2)),     # 4  A         E   (after the F# has leant on it)
    ("D5",  "A4",  "F#4", None, "D4",     (4, 2, 2, 0, 2)),     # 5  D         D
    ("E5",  "A4",  "E4",  None, "A3",     (4, 4, 4, 0, 2)),     # 6  A/C#
    ("F#5", "B4",  "D4",  None, "G3",     (6, 6, 4, 0, 4)),     # 7  G/B
    ("E5",  "A4",  "C#4", None, "A3",     (8, 6, 6, 0, 4)),     # 8  A
    ("F#5", "D5",  "D4",  "A4", "A3",     (10, 8, 4, 2, 6)),    # 9  D      the climb: F#
    ("A5",  "E5",  "E4",  "A4", "A3",     (12, 10, 5, 3, 6)),   # 10 A/C#      A
    ("B5",  "D5",  "D4",  "G4", "B3",     (14, 12, 6, 4, 8)),   # 11 G/B       B
    ("C#6", "E5",  "E4",  "A4", "A3",     (16, 14, 6, 6, 8)),   # 12 A         C#
    ("D6",  "F#5", "F#4", "A4", "D4",     (18, 16, 6, 6, 8)),   # 13 D         D
]


def s12(o):
    t_p = ev("m-pizz")[0]                                             # 559.5
    t_s, t_page = ev("m-scherzo")                                     # 566.0, 573.5
    t_v = [ev(f"m-variation-{k:02d}")[0] for k in range(1, 14)]       # 583.5 ... 598.5
    t_ch = ev("m-final-chord")[0]                                     # 601.0
    t_gl = ev("m-glock-2")[0]                                         # 602.5
    q = UNIT_S["4/4"]

    # ---- pizzicato alone: ten steps into the dominant
    g = LEVEL["pizz"]
    st = (t_s - t_p) / 10.0                                           # 0.65 s
    walk = ["D2", "A2", "F#2", "A2", "G2", "B2", "D3", "B2", "E2", "G#2"]
    off = [("F#3", "D4"), ("A3", "D4"), ("A3", "D4"), ("A3", "F#4"), ("B3", "D4"), ("B3", "G4"), ("B3", "G4"),
           ("B3", "D4"), ("B3", "D4"), ("B3", "D4")]
    # the first violins pluck the tune in small (D5 A4 F#5 E5 D5), its answer over the subdominant, and a
    # question on the dominant of the dominant: two notes to a step
    top = [("D5", None), ("A4", None), ("F#5", "E5"), ("D5", None), ("B4", "D5"), ("G5", "F#5"), ("E5", "D5"),
           ("B4", None), ("E5", "G#5"), ("B5", "D6")]
    for i in range(10):
        t = t_p + i * st
        lv = 0.33 + 0.004 * i
        pluck(o, "basses", walk[i], t, lv - 0.02, 1.2, players=4, tag="walk", gain_db=g, hit=(i == 0))
        pluck(o, "cellos", off[i][0], t + st / 2, lv - 0.05, 0.8, players=6, tag="harm", gain_db=g)
        pluck(o, "violas", off[i][1], t + st / 2, lv - 0.05, 0.8, players=8, tag="harm", gain_db=g)
        for j, nm in enumerate(top[i]):
            if nm:
                pluck(o, "violins1", nm, t + j * st / 2, lv - 0.03 - 0.03 * j, 0.8, players=8, tag="Q_major" if i < 4 else "harm",
                      gain_db=g)

    # ---- scherzo: R backwards, twice the pace, in 6/8; then in three, and the lines meet
    g = LEVEL["scherzo"]
    h = 2 * q                                                         # half a bar, 1.25 s
    e = h / 3                                                         # an eighth of 6/8, ten frames
    rise = [name(p) for p, _ in R_RETRO]                              # A2 B2 C#3 D3
    first = ["C#5", "D5", "E5", "F#5"]                                # tenths over the bass
    second = ["E5", "G5", "G5", "A5"]
    mid = [("E4", "A4"), ("D4", "B4"), ("E4", "A4"), ("D4", "A4")]
    for i in range(4):
        t = t_s + i * h
        lv = 0.36 + 0.02 * i
        pluck(o, "cellos", rise[i], t, lv, 1.0, tag="R", gain_db=g)
        pluck(o, "basses", P(rise[i]) - 12, t, lv - 0.06, 1.0, players=2, tag="R", gain_db=g)
        o.note("bassoon", P(rise[i]), t, 0.3, lv, "stac", voice="b1", tag="R", gain_db=g)
        for k, nm in ((1, first[i]), (2, second[i])):
            pluck(o, "violins1", nm, t + k * e, lv - 0.03, 0.7, players=10, tag="harm", gain_db=g)
            pluck(o, "violas", mid[i][0], t + k * e, lv - 0.08, 0.6, players=6, tag="harm", gain_db=g)
            pluck(o, "violins2", mid[i][1], t + k * e, lv - 0.08, 0.6, players=8, tag="harm", gain_db=g)
    b3 = t_s + 4 * h                                                  # 571.0: the third bar, in three
    tq = (t_page - b3) / 3
    for i, (bs, fl, cl) in enumerate((("A2", "G5", "C#5"), ("B2", "F#5", "A4"), ("C#3", "E5", "G4"))):
        t = b3 + i * tq
        lv = 0.36 + 0.02 * i
        pluck(o, "cellos", bs, t, lv, 1.0, tag="R", gain_db=g)
        pluck(o, "basses", P(bs) - 12, t, lv - 0.06, 1.0, players=2, tag="R", gain_db=g)
        o.note("bassoon", P(bs), t, 0.3, lv, "stac", voice="b1", tag="R", gain_db=g)
        o.note("flute", P(fl), t, 0.3, lv, "stac", voice="f1", tag="harm", gain_db=g)
        o.note("clarinet", P(cl), t, 0.3, lv, "stac", voice="c1", tag="harm", gain_db=g)
        pluck(o, "violas", ("E4", "D4", "E4")[i], t + tq / 2, lv - 0.1, 0.6, players=6, tag="harm", gain_db=g)
    # the meeting: D
    for inst, nm, n in (("basses", "D2", 6), ("cellos", "D3", 10), ("violas", "F#4", 8), ("violins2", "A4", 8),
                        ("violins1", "D5", 10)):
        pluck(o, inst, nm, t_page, 0.35, 1.2, players=n, tag="R", gain_db=g, hit=(inst == "cellos"))
    o.note("flute", P("D5"), t_page, 0.35, 0.37, "stac", voice="f1", tag="harm", gain_db=g)
    o.note("clarinet", P("F#4"), t_page, 0.35, 0.37, "stac", voice="c1", tag="harm", gain_db=g)
    o.note("bassoon", P("D3"), t_page, 0.35, 0.37, "stac", voice="b1", tag="R", gain_db=g)

    # ---- the page: its tune on the piano, then on the clarinet under the voice
    g = LEVEL["page"]
    beats = [0, 1.5, 2, 3, 4, 5.5, 6, 7, 8]
    tune = ["F#5", "A5", "D6", "C#6", "A5", "F#5", "E5", "F#5"]
    lean = [0.44, 0.40, 0.47, 0.43, 0.42, 0.38, 0.40, 0.42]
    for i, nm in enumerate(tune):
        o.note("piano", P(nm), t_page + beats[i] * q, (beats[i + 1] - beats[i]) * q * 0.96, lean[i], "sus",
               voice="pf", tag="harm", gain_db=g + 2.5)
    # the piano's left hand runs in eighths, tenor register, over the plucked W: there is always something sounding
    run = [("A3", "F#4", "A3"), ("B3", "G4", "B3"), ("G3", "D4", "G3"), ("A3", "E4", "A3")]
    for rep_ in (0, 1):
        for i in range(4):
            for j, nm in enumerate(run[i]):
                t = t_page + rep_ * 8 * q + 2 * i * q + (j + 1) * q / 2
                o.note("piano", P(nm), t, q * 0.9, 0.33 - 0.04 * rep_ + (0.02 if j == 1 else 0.0), "sus", voice="pfl",
                       tag="harm", gain_db=g)
    wbass = [name(p) for p, _ in W_MAJOR[:4]]                         # D3 G3 B2 C#3
    chords = [("F#4", "A4"), ("G4", "B4"), ("G4", "B4"), ("E4", "A4")]
    for rep in (0, 1):
        t0 = t_page + rep * 8 * q
        for i in range(4):
            t = t0 + 2 * i * q
            lv = 0.36 - 0.05 * rep
            pluck(o, "cellos", wbass[i], t, lv - 0.06, 1.2, players=4, tag="W", gain_db=g)
            if i % 2 == 0 and (rep or i):                             # (the meeting's D is already there)
                pluck(o, "basses", P(wbass[i]) - 12, t, lv - 0.03, 1.2, players=3, tag="W", gain_db=g)
            pluck(o, "violas", chords[i][0], t + q, lv - 0.08, 0.7, players=6, tag="harm", gain_db=g)
            pluck(o, "violins2", chords[i][1], t + q, lv - 0.08, 0.7, players=6, tag="harm", gain_db=g)
    # the clarinet: half notes under the piano, then the tune an octave lower, standing back under the voice
    t2 = t_page + 8 * q                                               # 578.5
    lv = shaded([(t_page, 0.30), (t_page + 2.5, 0.33), (t2 - 0.6, 0.30), (t2, 0.40), (t2 + 1.2, 0.42), (t2 + 5 * q, 0.40)], dip=0.02)
    c = lambda k: t_page + k * q                                      # noqa: E731
    sing(o, "clarinet", "c1", [("F#4", c(0) + 0.3, c(2)), ("G4", c(2), c(4)), ("D4", c(4), c(6)), ("E4", c(6), c(8), ),
                               ("F#4", c(8), c(9.5)), ("A4", c(9.5), c(10)), ("D5", c(10), c(11)), ("C#5", c(11), c(12)),
                               ("A4", c(12), c(13.5)), ("F#4", c(13.5), c(14)), ("E4", c(14), c(15)),
                               ("F#4", c(15), c(16) - 0.1)],
         lv, first_attack=0.2, last_release=0.25, tag="harm", gain_db=g)
    # the piano answers: two notes of the tune in the gap before the voice, and two after it, going up to the chaconne
    for nm, k, lvl in (("A5", 8.5, 0.30), ("F#5", 9.0, 0.28), ("A5", 15.0, 0.28), ("D6", 15.5, 0.31)):
        o.note("piano", P(nm), c(k), 0.9 * q, lvl, "sus", voice="pf", tag="harm", gain_db=g)

    # ---- the chaconne
    g = LEVEL["chaconne"]
    e = h / 3
    s = h / 4
    for k in range(1, 14):
        t = t_v[k - 1]
        end = t_v[k] if k < 13 else t + h
        ground = name(R_CHACONNE[k - 1][0])                           # D3 C#3 B2 A2, three times, and D3
        speak = any(a - 0.2 < end and b + 0.2 > t for a, b, _ in spoken())
        rise_ = 0.33 + 0.27 * (k - 1) / 12.0                          # p to mf: the one crescendo
        L = rise_ - (0.02 if speak and k > 4 else 0.0)                # a step back for "A friend who has gone quiet."
        gc = LEVEL["chaconne"] + 5.0 * (13 - k) / 12.0 + ADJ[k - 1]   # few players sit close; the full sections do not
        g = gc + HOLD_ADJ[k - 1]                                      # the ground and the held strings
        # the ground, plucked: its first note is the variation's frame
        # (at the cellos' pitch for the first closing, an octave below from the second: the floor opens too)
        pluck(o, "basses", P(ground) - (0 if k < 5 else 12), t, L - (0.04 if k < 5 else 0.0), 1.1,
              players=min(8, 2 + k // 2), tag="R", gain_db=g + BASS_ADJ.get(k, 0.0), hit=True, tight=True)
        pluck(o, "cellos", ground, t, L - 0.03, 1.0, players=2, tag="R", gain_db=g, hit=True, tight=True)
        # second pass: one desk of cellos bows the ground under its own pluck, so each variation has a floor
        # that sounds for its whole length, below the voice
        if k < 13:
            o.note("cellos", P(ground), t, end - t, [(0.0, L - 0.05), (0.3, L - 0.01), (end - t, L - 0.05)], "sus",
                   voice="ch.gr", players=2, attack=0.06, release=0.25, tag="R", gain_db=g + 2.0 + GR_ADJ[k - 1], tight=True)
        # the strings' chord, a desk more each time
        top, v2, va, va2, vc, n = CHORALE[k - 1]
        hold = end - t if k < 13 else (t_ch - 0.1 - t)
        shape = [(0.0, L - 0.04), (0.35, L), (h, L - 0.03)] if k < 13 else [(0.0, L - 0.03), (0.4, L), (h, 0.52), (hold, 0.34)]
        rel = 0.3 if k < 13 else 0.8
        for inst, voice, nm, players, add in (("violins1", "ch.v1", top, n[0], 0.0), ("violins2", "ch.v2", v2, n[1], -0.03),
                                              ("violas", "ch.va", va, n[2], -0.02), ("violas", "ch.va2", va2, n[3], -0.03),
                                              ("cellos", "ch.vc", vc, n[4], -0.01)):
            if nm is None or not players:
                continue
            # (Score supervisor: under "A friend who has gone quiet." the violins of variations 9 and 10 left
            # 8.0 to 10.9 dB in 1 to 4 kHz in four windows: they stand back a little further there.)
            back = (0.14 if k in (9, 10) else 0.08) if speak and k > 4 and inst.startswith("violins") else 0.0
            dn = [(a, round(max(0.05, min(0.60, v + add - back)), 3))
                  for a, v in shape]
            if inst == "violins1" and k in (4, 8):                    # the F sharp leans on the dominant, then E
                o.note(inst, P("F#5"), t, q, dn[:2] + [(q, dn[1][1])], "sus", voice=voice, players=players, attack=0.07,
                       release=0.2, tag="Q_major", gain_db=g, tight=True)
                o.note(inst, P(nm), t + q - 0.05, hold - q + 0.05, [(0.0, dn[1][1]), (hold - q + 0.05, dn[-1][1])], "sus",
                       voice=voice, players=players, legato=True, release=rel, tag="Q_major", gain_db=g, written=t + q)
            else:
                o.note(inst, P(nm), t, hold, dn, "sus", voice=voice, players=players, attack=0.07, release=rel,
                       tag="Q_major" if inst == "violins1" else "harm", gain_db=g, tight=True)
        if k == 13:                                                   # everyone: the low octaves, bowed
            for inst, nm, players in (("cellos", "D3", 2), ("basses", "D2", 4), ("violins1", "D5", 0)):
                if players:
                    o.note(inst, P(nm), t, hold, [(a, v - 0.03) for a, v in shape], "sus", voice="ch.low", players=players,
                           attack=0.1, release=rel, tag="harm", gain_db=g, tight=True)
        # the colour. (Score supervisor: the first note of each colour is a hit, like the ground under it: the
        # sampler's ordinary spread put the woodblock 11 ms, the snare 8 ms and the muted trumpet 18 ms BEFORE
        # their variation's frame. The held strings are tight for the same reason.)
        g = gc                                                        # the colour
        C = dict(tag="R", gain_db=g)
        F = dict(C, hit=True)
        if k == 1:                                                    # plucked strings and woodblock
            for i, nm in enumerate(("F#4", "A4", "D5")):
                pluck(o, "violas", nm, t + i * e, L - 0.02, 0.6, players=6, **(C if i else F))
            for i in (0, 2):
                o.note("woodblock", 60, t + i * e, 0.2, L - 0.1 + 0.04 * i, "sus", **(C if i else F))
        elif k == 2:                                                  # two clarinets, in thirds
            sing(o, "clarinet", "c1", [("E5", t, t + e), ("C#5", t + e, t + 2 * e), ("E5", t + 2 * e, t + h - 0.2)],
                 [(t, L - 0.04), (end, L - 0.06)], first_attack=0.04, last_release=0.2, hit_first=True, **C)
            sing(o, "clarinet", "c2", [("C#5", t, t + e), ("A4", t + e, t + 2 * e), ("C#5", t + 2 * e, t + h - 0.2)],
                 [(t, L - 0.06), (end, L - 0.08)], first_attack=0.04, last_release=0.2, pan=-0.2, hit_first=True, **C)
        elif k == 3:                                                  # oboe: a falling third
            sing(o, "oboe", "o1", [("D5", t, t + q), ("B4", t + q, t + h - 0.15)], [(t, L - 0.12), (end, L - 0.16)],
                 first_attack=0.05, last_release=0.2, hit_first=True, **C)
        elif k == 4:                                                  # celesta over two high violins
            for i, nm in enumerate(("A5", "C#6", "E6", "A6")):
                o.note("celesta", P(nm), t + i * s, 0.9, L - 0.02 + 0.01 * i, "sus", voice="ce", **(C if i else F))
            for nm, pan in (("A5", -0.5), ("E6", -0.3)):
                o.note("solo_violin", P(nm), t, h - 0.05, [(0.0, 0.14), (0.5, 0.20), (h - 0.05, 0.12)], "sus",
                       voice="hm" + nm, attack=0.15, release=0.3, pan=pan, tight=True, **C)
        elif k == 5:                                                  # a distant horn: W, its first three notes
            sing(o, "horn", "far", [("D4", t, t + e), ("G4", t + e, t + 2 * e), ("B3", t + 2 * e, t + h - 0.12)],
                 [(t, 0.24), (t + e, 0.28), (end, 0.20)], first_attack=0.06, last_release=0.3, pan=-0.45,
                 tag="W", gain_db=g - 2.0, hit_first=True)
        elif k == 6:                                                  # two trumpets and a snare
            for i, (a, b) in enumerate((("C#5", "A4"), ("C#5", "A4"), ("E5", "C#5"))):
                o.note("trumpet", P(a), t + i * e, 0.22 if i < 2 else 0.4, L - 0.10, "stac", voice="p1", **(C if i else F))
                o.note("trumpet", P(b), t + i * e, 0.22 if i < 2 else 0.4, L - 0.12, "stac", voice="p2", pan=0.3, **(C if i else F))
            for a, lvl in ((0.0, 0.40), (e - 0.07, 0.24), (e, 0.36), (2 * e, 0.42)):
                o.note("snare", 60, t + a, 0.15, lvl, "sus", **(C if a else F))
        elif k == 7:                                                  # one muted trumpet, with rests
            for a, nm in ((0.0, "D5"), (2 * s, "B4"), (3 * s, "D5")):
                o.note("trumpet", P(nm), t + a, 0.2, L - 0.02, "mute", voice="p1", release=0.08, **(C if a else F))
        elif k == 8:                                                  # bassoon
            for i, nm in enumerate(("E3", "A3", "C#4", "E4")):
                o.note("bassoon", P(nm), t + i * s, 0.22, L - 0.02, "stac", voice="b1", **(C if i else F))
        elif k == 9:                                                  # one viola: W, its last three notes
            sing(o, "solo_viola", "q", [("B3", t, t + e), ("C#4", t + e, t + 2 * e), ("D4", t + 2 * e, t + h - 0.08)],
                 [(t, 0.30), (t + e, 0.36), (t + 2 * e, 0.36), (end, 0.24)], first_attack=0.05, last_release=0.3,
                 tag="W", vib=0.4, gain_db=g + 9.0, hit_first=True)
        elif k == 10:                                                 # trombones
            for (a, b_, c_), t0, d in ((("C#4", "A3", "E3"), t, q), (("E4", "A3", "E3"), t + q, q - 0.12)):
                for nm, voice, pan in ((a, "t1", None), (b_, "t2", 0.46), (c_, "t3", 0.52)):
                    kw = dict(pan=pan) if pan else {}
                    o.note("trombone", P(nm), t0, d, [(0.0, L - 0.14), (0.25, L - 0.10), (d, L - 0.16)], "sus",
                           voice=voice, attack=0.05, release=0.18, **(F if t0 == t else C), **kw)
        elif k == 11:                                                 # marimba
            for i, nm in enumerate(("B3", "D4", "G4", "B4")):
                o.note("marimba", P(nm), t + i * s, 0.5, L - 0.04 + 0.01 * i, "sus", voice="mb", tag="R", gain_db=g - 4.0,
                       hit=(i == 0))
        elif k == 12:                                                 # piano: the dominant seventh, to the leading note
            o.note("piano", P("A2"), t, h * 0.9, L - 0.08, "sus", voice="pfl", tag="R", gain_db=g - 3.5, hit=True)
            for i, nm in enumerate(("E5", "G5", "A5", "C#6")):
                o.note("piano", P(nm), t + i * s, s * 1.6, L - 0.06 + 0.015 * i, "sus", voice="pf", tag="R", gain_db=g - 3.5,
                       hit=(i == 0))
        elif k == 13:                                                 # harp: a glissando to D6, written out
            scale = [50, 52, 54, 55, 57, 59, 61]
            notes = [p + 12 * oc for oc in range(3) for p in scale] + [86]
            for i, p in enumerate(notes):
                o.note("harp", p, t + 0.02 * i, 2.0, 0.34 + 0.24 * i / len(notes), "sus", voice="hp", hit=(i == 0), **C)
            o.note("harp", P("D2"), t, 3.0, 0.5, "sus", voice="hpl", hit=True, **C)

    # ---- the last card: the belief chord, at its last balance, in the major, decaying
    g = LEVEL["final"]
    dur = 3.3
    curve = [(t_ch, 0.48), (t_ch + 0.7, 0.50), (t_ch + 2.1, 0.30), (t_ch + dur, 0.07)]
    for choir, inst, pitch, players, kw in VOICING[100]:
        kw = dict(kw)
        if pitch % 12 == 5:
            pitch += 1                                                # F is F sharp: the one note that changed
        gain = FINAL_TRIM[CHOIRS.index(choir)] + kw.pop("gain_db", 0.0) + g
        if choir == "harp_keys_percussion":                           # struck once
            late = 0.012 if kw.get("voice") == "hp8" else 0.0
            o.note(inst, pitch, t_ch + late, dur, 0.48, "sus", gain_db=gain, tag="belief", **kw)
        elif inst in WINDS:
            # the choirs must fall together or the balance is true only for the chord's first half second: a
            # step of dynamic is more dB in the brass than in the strings and fewer in the woodwinds
            k_ = FINAL_SCALE[choir]
            own = [(t, FINAL_PIVOT + (v - FINAL_PIVOT) * k_) for t, v in curve]
            o.note(inst, pitch, t_ch, dur, cut(own, t_ch, dur), "sus", attack=0.25, release=0.6, gain_db=gain,
                   tag="belief", **kw)
        else:
            o.note(inst, pitch, t_ch, dur, cut(curve, t_ch, dur), "sus", attack=0.3, release=0.7, players=players,
                   gain_db=gain, tag="belief", **kw)
    assert abs(sum(shares(3)) - 1.0) < 1e-6
    o.note("glockenspiel", P("D6"), t_gl, 2.5, 0.40, "sus", hit=True, voice="gl", tag="Q_complete", gain_db=g)


def build(orch):
    k = len(orch.notes)
    s10(orch)
    s11(orch)
    s12(orch)
    # (Score supervisor, second pass.) Plucked and struck notes written on these frames sounded 6 to 13 ms before
    # them: the title's harp, the scherzo's first bass note, the page's first chord, the last chord's struck E.
    marks = [ev(e)[0] for e in ("m-theme-q-complete", "m-pizz", "m-scherzo", "m-page", "m-final-chord")]
    struck = ("harp", "piano", "celesta", "glockenspiel", "vibraphone", "marimba", "timpani")
    for n in orch.notes[k:]:
        if any(abs(n["start"] - t) < 1e-4 for t in marks) and (n["art"] in ("pizz", "stac") or n["inst"] in struck):
            n["x"]["hit"] = True
            if abs(n["start"] - marks[3]) < 1e-4:                     # the page's first chord, now together, was the loudest
                n["x"]["gain_db"] = n["x"].get("gain_db", 0.0) - 1.5  # 400 ms after the strike outside the door and the forte
    for n in orch.notes[k:]:
        c = TUNE.get(tune_key(n))
        if c:
            n["x"]["cents"] = c
