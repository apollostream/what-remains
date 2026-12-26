"""c2: the count begins.  S04, S05, S06 (120 to 230 s; bars 49 to 92).

In SCORE_PLAN.md this is c04, c05 and c06. The last D under Shot K (115.0 to 119.6) is already written by
cues/c1.py (voice "q.back"); this file does not write it a second time and begins after it.

 120.0          Nothing. The viola's D has gone; the lot is seen from above in silence.
 130.79 bar 53  THE HUNDRED. Strings on D, pianissimo, opening outward from the note the viola left: violas D4,
                then second violins and cellos, then first violins D5 and basses D2 (the blue lamps take two
                seconds to light; so does the chord).
 132.79         Horns and two trombones on F: the first brass in the film.
 134.79         Woodwinds on A: the first woodwind.
 136.79         Harp, vibraphone, celesta, glockenspiel on E: the first struck sound. From 138.75 the E is struck
                on the third beat of every bar, never twice by the same hands (see E_S04).
 138.79         The belief chord complete, 55 / 20 / 15 / 10, and it does not move for twenty-seven seconds.
                It breathes: every choir leans a little in each gap of the voice and stands back under the words.
 142.5  bar 58  THEME R. The basses put down their bows (the chord's floor is now the cellos' D3) and pluck the
                ground, one note to the bar, in octaves: D C B flat A, and again D C B flat. A harmony that
                stands still over a floor that walks away from it.
 150.96         The question's leap, once: second clarinet, A3 under the last words of "to buy or to leave",
                the F arriving in the gap and held under "There is one rule."
 153.5          And once more, an octave lower: the second bassoon does not enter, it rises out of the chord's
                own A2 to F3. The question is made of the belief's notes.
 160.0  bar 65  R's fourth note, twice (A1 at 160.0 and 162.5), then a bar in which the ground does not sound.
 165.5          THE CLOSING. The ground is bowed (cellos and basses, two trombones inside them: their first
                notes as a bass) and has its upper voices: violas A A A-G A, second violins F E D D-C sharp,
                first violins tremolo on A5. Dm, Am/C, B flat maj7 > Gm/B flat (7 to 6), Asus4 > A.
                The belief chord thins a bar at a time: upper flute and oboe go at 165.5, horns and the A4
                flute and oboe at 168.0, clarinets at 170.5. The bassoons' A is the root when the bass gets there.
 173.0  bar 4   Alone. Four horns add the open fifth (E, A), a drum roll on A, the third trombone; crescendo
                by players. 174.25: C sharp, the only leading note before the door.
 175.5          THE STRIKE (m-strike, on the frame). Everyone, forte, one beat: strings D1 to D5, horns F,
                woodwinds A, the E choir struck, trombones and tuba D2 A2 D3, timpani D2, bass drum, tam-tam.
                At 176.1 sixty-three stop.
 175.5 - 205.0  THE THIRTY-SEVEN were already playing under it, pianissimo: the belief chord at 30 / 32 / 22 / 16.
                Nothing starts between 176.3 and 181.5. Under the counting the E is struck only in the gaps
                after a sentence (five times); on "Eleven of them are sound" the strings' D leans for a beat.
 205.0  bar 83  S06. D Dorian, 6/8. The chord's four cellos keep their D and it becomes the ground: D C B A,
                bowed. Violas divided hold D4 over A3 A3 G3 A3.
 213.75         The lights let go: harp and violas (spiccato) in running eighths, starting on the upper half of
                the figure as an upbeat. Second violins take over the held fifth; one horn holds A3.
 217.5  bar 88  THEME W. Clarinet D4 G4; the flute takes the line from under the clarinet's G: B4 C5 D5.
                Dm7/C, G/B, Dm/A (without its third: the F is kept back).
 225.0  bar 91  The clarinet, which re-entered on A3, rises a sixth to F4 (Q's leap, inside W); the flute falls
                to B4. D F A B: the Dorian sixth chord with the tritone in it, pianissimo, left standing under
                "You know more than you did, and you are less sure."
 230.0          End of range. Across the seam: clarinet F4 ("seam.cl", to 232.5), flute B4 ("seam.fl", to 230.0;
                c07 joins C5 to it), cellos C3 ("r.vc", to 232.5).

Balance of the two held chords is trimmed by level, not by dynamic (TRIM0, TRIM1): the values were found by
rendering this cue and measuring the four stems (c2_tools.py).
"""
from themes import (BREATH, R_MINOR, UNIT_S, VOICING, W, _at, _slice, bar_to_s, ev, phrase, snap, spoken, sustain,
                    to_mode)

ID = "c2"
RANGE = (120.0, 230.0)

q = UNIT_S["4/4"]                                               # 0.625 s
e8 = UNIT_S["6/8"]                                              # 0.41667 s, ten frames
CH = ("strings", "brass", "woodwinds", "harp_keys_percussion")
WINDS = ("horn", "trombone", "trumpet", "tuba", "flute", "oboe", "clarinet", "bassoon", "bass_clarinet")

# gain_db per choir (strings, brass, woodwinds, E choir), measured on this cue: see c2_tools.py
TRIM0 = [0.0, -2.0, -7.4, 0.3]                                  # the hundred: 55 / 20 / 15 / 10
TRIM1 = [0.6, 8.0, -1.9, 8.0]                                  # the thirty-seven: 30 / 32 / 22 / 16
SOLO_DB = 10.0                                                  # clarinet and flute in S06: one player, close
SEAM_FL_DB = 5.0                                                # the flute's last B4: what c3 (FL_DB) joins to
S06_DB = 5.0                                                    # the river's accompaniment (37 players' level)
# Room for the voice, made by orchestration: inside a choir the weight is moved down. A row plays a softer
# dynamic (a darker tone) at a compensating or lower level: (dynamic offset, gain_db). The choir's level is
# then restored by its trim, so the low members carry the share.
SHADE = {"violins1": (-0.13, -1.5), "violins2": (-0.10, 1.5), "violas": (-0.03, 2.0), "cellos": (0.0, 2.0),
         "f2": (-0.05, -4.0), "o2": (-0.05, -5.0), "o1": (-0.03, -2.0)}


def said(sid):
    return next((a, b) for a, b, i in spoken() if i == sid)


def leaning(base, lean=0.035, lo=None, hi=None):
    """A dynamic curve in film seconds that leans in every gap of the voice and stands back under the words."""
    lo, hi = base[0][0] if lo is None else lo, base[-1][0] if hi is None else hi
    pts = list(base)
    sp = [s for s in spoken()]
    for (a0, a1, _), (b0, b1, _) in zip(sp, sp[1:]):
        if a1 < lo or b0 > hi or b0 - a1 < 0.4:
            continue
        mid = 0.5 * (a1 + b0)
        pts += [(a1 - 0.2, _at(base, a1 - 0.2)), (mid, _at(base, mid) + lean), (b0 + 0.3, _at(base, b0 + 0.3))]
    return sorted(p for p in pts if lo <= p[0] <= hi)


def cut(curve, t0, dur, add=0.0, top=0.5):
    """The part of a film-time curve under a note that starts at t0 and lasts dur, as note-local breakpoints."""
    pts = _slice([(t - t0, v) for t, v in curve], 0.0, dur)
    return [(t, round(min(top, max(0.03, v + add)), 4)) for t, v in pts]


def held(o, row, t0, t1, curve, trims, tag="belief", attack=0.35, release=0.6, voice=None, grow=0.0, **more):
    """One row of a belief-chord voicing, held from t0 to t1 on the film-time curve. grow: seconds over which
    the entry comes up from nothing (a lamp taking colour), instead of speaking at once."""
    choir, inst, pitch, players, kw = row
    if grow:
        curve = sorted([(t0, 0.05), (t0 + 0.4 * grow, 0.6 * _at(curve, t0 + 0.4 * grow))] +
                       [p for p in curve if p[0] >= t0 + grow] + [(t0 + grow, _at(curve, t0 + grow))])
    kw = dict(kw)
    kw.update(more)
    if voice:
        kw["voice"] = voice
    add, shade = SHADE.get(kw.get("voice"), SHADE.get(inst, (0.0, 0.0)))
    g = trims[CH.index(choir)] + kw.pop("gain_db", 0.0) + shade
    if inst in WINDS:
        sustain(o, inst, pitch, t0, t1 - t0, cut(curve, t0, t1 - t0, add), gain_db=g, tag=tag, **kw)
    else:
        if players > 1 or not inst.startswith("solo"):
            kw["players"] = players
        o.note(inst, pitch, t0, t1 - t0, cut(curve, t0, t1 - t0, add), "sus", attack=attack, release=release,
               gain_db=g, tag=tag, **kw)


E_ROWS = {"hp": ("harp", 76, 0.0), "hp8": ("harp", 88, 0.012), "vb": ("vibraphone", 76, 0.0),
          "ce": ("celesta", 88, 0.0), "gl": ("glockenspiel", 88, 0.0)}


def struck(o, t, who, level, trim, first=False, **kw):
    """The E choir, struck once: who is a string of voices from E_ROWS, e.g. "hp vb"."""
    for v in who.split():
        inst, pitch, late = E_ROWS[v]
        more = {} if first else dict(cont=True)
        o.note(inst, pitch, t + late, 2.5, level, "sus", voice=v, gain_db=trim, tag="belief", **more, **kw)


def build(orch):
    o = orch
    # =================================================================== S04: the hundred (130.79 to 165.5)
    t_d = ev("m-belief-chord-0")[0]                                   # 130.792  strings, D
    t_f = ev("m-section-orange")[0]                                   # 132.792  brass, F
    t_a = ev("m-section-green")[0]                                    # 134.792  woodwinds, A
    t_e = ev("m-section-amber")[0]                                    # 136.792  harp and keys, E
    t_r = ev("m-theme-r")[0]                                          # 142.5    the ground
    t_close = bar_to_s(67) + 0.5                                      # 165.5    the closing cycle, displaced
    t_strike = ev("m-strike")[0]                                      # 175.5
    assert abs(t_close + 4 * 4 * q - t_strike) < 1e-9, "R's fourth bar must end on the strike"

    # one dynamic for the whole chord: pp at the entry, p when it is complete, mp- by the cut to the tag
    m4 = leaning(lean=0.045, base=[(t_d, 0.20), (t_e + 2.0, 0.32), (150.0, 0.38), (160.0, 0.44), (164.0, 0.44), (t_close, 0.38),
                  (t_strike, 0.38)])
    rows = {(r[1], r[4].get("voice", r[1])): r for r in VOICING[100]}

    # strings: the D opens outward from the viola's octave
    held(o, rows["violas", "violas"], t_d, t_close, m4, TRIM0, attack=0.6, voice="mid.va")
    held(o, rows["violins2", "violins2"], t_d + 0.45, t_close, m4, TRIM0, attack=0.6, voice="top.v2")
    held(o, rows["cellos", "cellos"], t_d + 0.45, t_close, m4, TRIM0, attack=0.6, voice="close.vc")
    held(o, rows["violins1", "violins1"], t_d + 0.95, t_close + 0.3, m4, TRIM0, attack=0.7, release=1.0)
    held(o, rows["basses", "basses"], t_d + 0.95, t_r - 0.35, m4, TRIM0, attack=0.7, release=0.7)

    # brass on F. The three upper horns stay for the first bar of the closing (D minor: their F is its third).
    for v in ("h1", "h2", "h3"):
        held(o, rows["horn", v], t_f, t_close + 2.5, m4, TRIM0, grow=1.8)
    for inst, v in (("horn", "h4"), ("trombone", "t1"), ("trombone", "t2")):
        held(o, rows[inst, v], t_f, t_close - 0.1, m4, TRIM0, grow=1.8)

    # woodwinds on A; they leave from the top, a bar at a time, once the ground is bowed
    q1 = said("N0403_2")[1]                                           # "... to buy or to leave." ends
    q2 = said("N0404_1")[1]                                           # "There is one rule." ends
    f_cl = snap(q1 + 0.13)                                            # the clarinet's F arrives in the gap
    f_bn = snap(q2 + 0.2)                                             # the bassoon's F arrives in the next
    for inst, v, t1 in (("flute", "f2", t_close - 0.1), ("oboe", "o2", t_close - 0.1), ("flute", "f1", t_close + 2.4),
                        ("oboe", "o1", t_close + 2.4), ("clarinet", "c1", t_close + 5.0),
                        ("bassoon", "b1", t_close + 4.9)):
        held(o, rows[inst, v], t_a, t1, m4, TRIM0, grow=1.8)
    # second clarinet: leaves the chord to ask, and comes back to it
    held(o, rows["clarinet", "c2"], t_a, f_cl - 1.5, m4, TRIM0, grow=1.8)
    phrase(o, "clarinet", [(57, 0.75), (65, q2 - f_cl + 0.1)], f_cl - 0.75, 1.0, voice="q.cl", tag="Q",
           dyn=[(0, 0.16), (0.75, 0.28), (1.15, 0.31), (1.7, 0.24), (q2 - f_cl + 0.85, 0.10)], gain_db=TRIM0[2] + 12.0,
           first_attack=0.12, last_release=0.5, lean=0.0, pan=-0.2)
    held(o, rows["clarinet", "c2"], snap(q2 + 1.0), t_close + 5.0, m4, TRIM0)
    # second bassoon: its held A2 becomes the first note of the leap
    held(o, rows["bassoon", "b2"], t_a, f_bn - 0.75, m4, TRIM0, grow=1.8)
    lvl = _at(m4, f_bn - 0.75)
    w2 = said("N0404_2")[1]                                           # "Do not ask what it means." ends
    phrase(o, "bassoon", [(45, 0.75), (53, w2 - f_bn + 0.1)], f_bn - 0.75, 1.0, voice="b2", tag="Q", join=True,
           dyn=[(0, lvl), (0.75, 0.30), (1.2, 0.33), (1.8, 0.26), (w2 - f_bn + 0.85, 0.10)], gain_db=TRIM0[2] + 10.0,
           last_release=0.5, lean=0.0, pan=0.19, cont=True)
    held(o, rows["bassoon", "b2"], snap(w2 + 0.9), t_close + 4.9, m4, TRIM0)

    # the E choir: all five at the amber lamps; then the third beat of every bar, a different hand each time.
    # No strike under "Eighty-five in a hundred" (bar 60) or "One in five" (the bar of 168.0 has its strike in
    # the gap before the number).
    struck(o, t_e, "hp hp8 vb ce gl", _at(m4, t_e) + 0.04, TRIM0[3], first=True)
    E_S04 = {56: "hp vb ce", 57: "hp vb", 58: "hp hp8", 59: "hp vb gl", 61: "hp vb", 62: "hp ce", 63: "hp vb hp8",
             64: "hp ce gl", 65: "hp vb", 66: "hp hp8 ce"}
    for bar, who in E_S04.items():
        t = bar_to_s(bar, 3)
        struck(o, t, who, _at(m4, t), TRIM0[3])
    struck(o, t_close, "hp vb", 0.36, TRIM0[3])                       # the closing's first bass note
    struck(o, t_close + 2.5, "hp", 0.30, TRIM0[3])                    # 168.0, in the gap before "One in five."

    # ------------------------------------------------------------ Theme R, pizzicato, as the stones are laid
    ground = [p for p, _ in R_MINOR["bass"]]                          # D3 C3 Bb2 A2
    steps = ground + ground[:3] + [ground[3], ground[3]]              # ... and the A twice, at 160.0 and 162.5
    for i, p in enumerate(steps):
        t = t_r + i * 4 * q
        d = 0.36 + 0.012 * i
        o.note("basses", p - 12, t, 1.6, d, "pizz", players=5, tag="R", voice="r.pz")
        o.note("basses", p, t, 1.4, d - (0.16 if p == 46 else 0.08), "pizz", players=3, tag="R", voice="r.pz8",
               cents=18.0 if p == 46 else 0.0)                         # that sample measures 23 cents flat

    # =================================================================== S05: the closing (165.5 to 175.5)
    c5 = [(t_close, 0.40), (173.0, 0.39), (173.4, 0.40), (t_strike - 0.15, 0.50)]
    b4 = t_close + 12 * q                                             # 173.0: the fourth bar
    dyn_b = [((t - t_close) / q, v) for t, v in c5]
    phrase(o, "cellos", R_MINOR["bass"], t_close, q, dyn=dyn_b, voice="close.vc", join=True, tag="R", lean=0.02,
           last_release=0.2)
    phrase(o, "basses", [(p - 12, b) for p, b in R_MINOR["bass"]], t_close, q, dyn=dyn_b, voice="close.cb", tag="R",
           first_attack=0.3, lean=0.02, last_release=0.2)
    phrase(o, "violas", [(57, 10), (55, 2), (57, 4)], t_close, q, dyn=dyn_b, voice="mid.va", join=True, tag="R",
           lean=0.0, last_release=0.2)
    phrase(o, "violins2", [(65, 4), (64, 4), (62, 6), (61, 2)], t_close, q, voice="top.v2", join=True, tag="R",
           dyn=dyn_b[:2] + [(12.6, 0.41), (13.8, 0.45), (14.2, 0.50), (16, 0.50)], lean=0.0, last_release=0.2)
    o.note("violins1", 81, t_close, 10.0, [(0, 0.10), (1.2, 0.17), (7.5, 0.17), (9.9, 0.42)], "trem", players=10,
           attack=0.8, release=0.2, tag="harm", voice="trem")
    # two trombones inside the bass; the third from the B flat
    tb = [((t - t_close) / q, v - 0.12) for t, v in c5]
    phrase(o, "trombone", R_MINOR["bass"], t_close, q, dyn=tb, voice="t1", tag="R", first_attack=0.3, lean=0.0,
           last_release=0.2, anticipate=0.03)
    phrase(o, "trombone", R_MINOR["bass"], t_close, q, dyn=tb, voice="t2", tag="R", first_attack=0.35, lean=0.0,
           last_release=0.2, pan=0.46, anticipate=0.03)
    phrase(o, "trombone", R_MINOR["bass"][2:], t_close + 8 * q, q, dyn=[(0, 0.16), (4, 0.22), (8, 0.40)], voice="t3",
           tag="R", first_attack=0.4, lean=0.0, last_release=0.2, pan=0.40, anticipate=0.03)
    # the fourth bar: the dominant grows from inside. Horns add its open fifth; a drum under it.
    for v, p, pan in (("h1", 64, None), ("h2", 57, -0.28), ("h3", 64, -0.42), ("h4", 52, -0.38)):
        kw = dict(pan=pan) if pan is not None else {}
        o.note("horn", p, b4 + 0.1, 2.35, [(0, 0.14), (1.2, 0.30), (2.3, 0.48)], "sus", voice=v, attack=0.4,
               release=0.2, tag="harm", **kw)
    for v, pan in (("b1", None), ("b2", 0.19)):                       # the bassoons, silent for the B flat, come back on the root
        kw = dict(pan=pan) if pan is not None else {}
        o.note("bassoon", 45, b4 + 0.05, 2.4, [(0, 0.20), (1.2, 0.34), (2.3, 0.48)], "sus", voice=v, attack=0.3,
               release=0.2, tag="harm", **kw)
    for t, d in ((b4, 0.26), (b4 + 2 * q, 0.38), (b4 + 3 * q, 0.48)):  # 173.0, 174.25 (with the C sharp), 174.875
        o.note("timpani", 45, t, 1.2, d, "sus", tag="gate", voice="dom", damp=0.6)

    # =================================================================== the strike (175.5), on the frame
    sfz = [(0, 0.75), (0.25, 0.70), (0.6, 0.55)]
    blow = [("basses", 26, dict(players=2)), ("basses", 38, dict(players=3)), ("cellos", 38, dict(players=6)),
            ("violas", 50, dict(players=4)), ("violas", 62, dict(players=4)), ("violins2", 62, dict(players=10)),
            ("violins1", 74, dict(players=11)),
            ("horn", 65, {}), ("horn", 65, dict(pan=-0.28)), ("horn", 65, dict(pan=-0.42)), ("horn", 53, dict(pan=-0.38)),
            ("trombone", 50, {}), ("trombone", 45, dict(pan=0.46)), ("trombone", 38, dict(pan=0.40)), ("tuba", 38, {}),
            ("bassoon", 45, {}), ("bassoon", 45, dict(pan=0.19)), ("clarinet", 69, {}), ("clarinet", 69, dict(pan=-0.2)),
            ("oboe", 69, {}), ("oboe", 81, dict(pan=0.16)), ("flute", 69, dict(pan=-0.08)), ("flute", 81, {})]
    for i, (inst, p, kw) in enumerate(blow):
        lift = 5.0 if i < 7 else 3.0                                 # strings carry the weight of the blow
        o.note(inst, p, t_strike, 0.6, sfz, "sus", hit=True, voice=f"blow{i}", release=0.25, tag="gate",
               gain_db=lift, **kw)
    for inst, p, n in (("basses", 38, 8), ("cellos", 38, 10), ("violas", 50, 12), ("violins2", 62, 16), ("violins1", 74, 18)):
        o.note(inst, p, t_strike, 0.4, 0.75, "spic", hit=True, players=n, tag="gate", voice="bite",
               cents=-18.0 if inst == "cellos" else -12.0 if inst.startswith("violins") else 0.0)   # as measured
    for v in ("hp", "hp8", "vb", "ce", "gl"):
        inst, p, _ = E_ROWS[v]
        damp = dict(damp=0.5) if v in ("hp8", "gl") else {}           # the two who are among the sixty-three
        o.note(inst, p, t_strike, 0.7, 0.70, "sus", hit=True, voice=v, tag="gate", gain_db={"vb": 9.0, "hp": 5.0, "ce": 4.0}.get(v, -2.0), **damp)
    o.note("timpani", 38, t_strike, 3.0, 0.75, "sus", hit=True, tag="gate", damp=2.0, gain_db=3.0)
    o.note("bass_drum", 36, t_strike, 2.0, 0.68, "sus", hit=True, tag="gate", gain_db=2.0)
    o.note("tam_tam", 36, t_strike, 1.6, 0.50, "sus", hit=True, tag="gate", damp=1.9)     # gone by 179.0

    # =================================================================== the thirty-seven (175.5 to 205.0)
    t_s06 = bar_to_s(83)                                              # 205.0
    t_out = ev("pull-back")[0]                                        # 206.5: the chord has gone when the camera lifts
    m5 = leaning([(t_strike, 0.20), (181.5, 0.20), (189.0, 0.22), (198.0, 0.22), (202.5, 0.20), (t_s06, 0.13), (t_out, 0.05)],
                 lean=0.03, lo=181.0, hi=202.0)
    m5 = sorted(m5 + [(202.5, 0.20), (t_s06, 0.13), (t_out, 0.05)])
    pulse = ev("blue-pulse")[0]                                       # "Eleven of them are sound"
    m5s = sorted([p for p in m5 if not (pulse - 0.1 < p[0] < pulse + 1.3)] +
                 [(pulse - 0.05, _at(m5, pulse)), (pulse + 0.35, 0.35), (pulse + 0.7, 0.33), (pulse + 1.3, _at(m5, pulse + 1.3))])
    for row in VOICING[37]:
        choir, inst = row[0], row[1]
        if choir == "harp_keys_percussion":
            continue                                                  # they were struck with the blow, and ring
        if inst == "cellos":                                          # these four go on: the D becomes the ground
            held(o, row, t_strike, t_s06, m5s, TRIM1, voice="r.vc", release=0.1)
        elif inst == "violas":                                        # and two of these four keep their D4
            held(o, row, t_strike, t_s06, m5s, TRIM1, voice="va.up", release=0.1)
        elif choir == "strings":
            held(o, row, t_strike, t_out, m5s, TRIM1, release=1.2)
        else:
            held(o, row, t_strike, t_out - (0.0 if inst in ("horn", "trombone") else 0.3), m5, TRIM1)
    # the E, in the gaps after a sentence
    for sid, who, less in (("N0503_1", "hp vb", 0.0), ("N0503_3", "hp ce", 0.0), ("N0503_4", "hp vb", -1.5),
                           ("N0504_2", "hp ce", -2.5), ("N0504_3", "hp vb", -3.0)):
        t = snap(said(sid)[1] + 0.27)
        struck(o, t, who, _at(m5, t) + 0.02, TRIM1[3] + less)

    # =================================================================== S06: ten thousand (205.0 to 230.0)
    r_dor = to_mode(R_MINOR["bass"], "dorian")                        # D3 C3 B2 A2
    r6 = [(p, 6) for p, _ in r_dor]
    bars = lambda b: (b - 83) * 6                                     # eighths from 205.0 to the start of a bar
    phrase(o, "cellos", r6 + r6 + [(50, 6), (48, 12)], t_s06, e8, voice="r.vc", join=True, tag="R", players=4, gain_db=S06_DB,
           dyn=[(0, 0.14), (3, 0.24), (bars(86), 0.24), (bars(87), 0.30), (bars(89), 0.36), (bars(90), 0.38),
                (bars(91), 0.28), (bars(92), 0.24), (bars(92) + 12, 0.14)], lean=0.02, last_release=1.0)
    # violas, divided: the held fifth, with the lower desk moving A A G A
    phrase(o, "violas", [(62, 12), (62, 9)], t_s06, e8, voice="va.up", tag="harm", players=2, slur=True, gain_db=S06_DB,
           join=True, dyn=[(0, 0.10), (4, 0.20), (18, 0.20), (21, 0.12)], last_release=0.3, lean=0.0)
    phrase(o, "violas", [(57, 12), (55, 6), (57, 3)], t_s06, e8, voice="va.lo", tag="harm", players=2, gain_db=S06_DB,
           dyn=[(0, 0.10), (4, 0.20), (18, 0.20), (21, 0.12)], first_attack=0.5, last_release=0.3, lean=0.0)
    # second violins take the fifth over as the violas begin to run (213.75), and keep it to the cut
    t_run = t_s06 + 21 * e8                                           # 213.75: beat 4 of bar 86
    bed = [(0, 0.06), (3, 0.17), (bars(89) - 18, 0.20), (bars(91) - 18, 0.17), (bars(93) - 18, 0.14)]
    phrase(o, "violins2", [(62, 9), (62, 12), (62, 12), (62, 12)], t_s06 + 18 * e8, e8, voice="bed.up", tag="harm",
           players=3, gain_db=S06_DB, dyn=bed, first_attack=0.7, last_release=0.8, lean=0.0)
    phrase(o, "violins2", [(57, 18), (55, 6), (57, 21)], t_s06 + 18 * e8, e8, voice="bed.lo", tag="harm",
           players=3, gain_db=S06_DB, dyn=bed, first_attack=0.7, last_release=0.8, lean=0.0)
    # running eighths: the upper half of the figure as an upbeat, then three bars; the harp one bar more
    fig = {86: [None, None, None, 65, 69, 65], 87: [50, 57, 62, 65, 69, 65], 88: [48, 57, 62, 65, 69, 65],
           89: [50, 55, 59, 62, 67, 62], 90: [57]}
    for bar, notes in fig.items():
        for i, p in enumerate(notes):
            if p is None:
                continue
            t = bar_to_s(bar) + i * e8
            x = (t - t_run) / (bar_to_s(90) - t_run)                  # 0 at the first eighth, 1 at the last note
            swell = 0.30 + 0.10 * min(1.0, x / 0.5) - (0.16 * (x - 0.6) / 0.4 if x > 0.6 else 0.0)
            accent = 0.03 if i in (0, 3) else 0.0
            o.note("harp", p, t, 1.6, swell + accent, "sus", voice="run", tag="W", gain_db=S06_DB - 2.0, cont=(bar > 86 or i > 3))
            if bar <= 88:
                o.note("violas", p, t, 0.3, max(0.12, swell - 0.14) + accent, "spic", players=2, gain_db=S06_DB,
                       voice="va.up" if i % 2 == 0 else "va.lo", tag="W")
    # one horn holds the fifth degree through the running; a second covers its breaths
    hn = [(215.0, 0.08), (216.6, 0.16), (221.0, 0.19), (222.5, 0.14), (224.2, 0.05)]
    sustain(o, "horn", 57, 215.0, 9.2, cut(hn, 215.0, 9.2), voice="h1", tag="harm", breath_every=5.5, gain_db=S06_DB)
    sustain(o, "horn", 57, 215.4, 8.4, cut(hn, 215.4, 8.4, add=-0.03), voice="h2", tag="harm", pan=-0.28, gain_db=S06_DB,
            breath_every=5.5)
    # basses: one plucked note under each bar of the running
    for bar, p in ((87, 38), (88, 36), (89, 35), (90, 33), (91, 38)):
        o.note("basses", p, bar_to_s(bar), 1.6, 0.26 if bar < 91 else 0.20, "pizz", players=3, tag="R", voice="r.pz", gain_db=S06_DB - 3.0)

    # Theme W: one line, two players
    t_w = bar_to_s(88)                                                # 217.5, a second after the voice has stopped
    assert t_w - said("N0602_3")[1] >= 0.25
    phrase(o, "clarinet", [(W[0][0], 3), (W[1][0], 5)], t_w, e8, voice="w.cl", tag="W", gain_db=SOLO_DB,
           dyn=[(0, 0.32), (1.5, 0.42), (3, 0.38), (4.5, 0.46), (6, 0.38), (8, 0.10)], first_attack=0.18,
           last_release=0.5, lean=0.0)
    phrase(o, "flute", [(W[2][0] + 12, 4), (W[3][0] + 12, 2), (W[4][0] + 12, 6), BREATH], t_w + 6 * e8, e8, art="vib",
           voice="seam.fl", tag="W", gain_db=SOLO_DB,
           dyn=[(0, 0.26), (2, 0.42), (4, 0.42), (6, 0.46), (7.5, 0.50), (10, 0.40), (12, 0.26)], first_attack=0.15,
           lean=0.0, breath=0.32)
    # The held B is written at the trim c3 continues it with (SEAM_FL_DB) and a higher dynamic, falling to
    # the level of c3's C5 (0.20 at that trim) by the bar line, so the join at 230.0 has no step in it.
    phrase(o, "flute", [(71, 12)], bar_to_s(91), e8, voice="seam.fl", tag="W", gain_db=SEAM_FL_DB,
           dyn=[(0, 0.44), (2, 0.50), (4, 0.44), (8, 0.32), (12, 0.20)], first_attack=0.2, last_release=0.15, lean=0.0)
    # the clarinet again, under the flute's D: A3, and Q's leap to F4
    phrase(o, "clarinet", [(57, 6), (65, 18)], bar_to_s(90), e8, voice="seam.cl", tag="Q", gain_db=SOLO_DB,
           dyn=[(0, 0.12), (3, 0.22), (5.5, 0.22), (7, 0.34), (9, 0.28), (12, 0.22), (18, 0.17), (24, 0.12)],
           first_attack=0.3, last_release=0.6, lean=0.0)
