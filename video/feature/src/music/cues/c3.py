"""c3: the folder, the door, what remains.  S07, S08, S09 (230.0 to 442.5 s; bars 93 to 177).

In SCORE_PLAN.md this is c07, c08 and c09. Read as a score: `render_score.py --score c3`.

S07  F major, 3/4 inside the bar (quarter 0.8333 s). No ground: R is absent, and that is the false relief.
 230.0  bar 93   The tritone of S06 opens outward: the flute's B rises to C (joined to c2's note); the clarinet's
                 F has become the tonic, the cellos' C the floor of a six-four. Violas enter under them; second
                 violins take the clarinet's F as it goes. The harp begins a lilt, one low note a quarter.
 235.0           Two bars to a chord, one voice-led step each: C/E, B flat maj7/D, F/C, C7sus, C7. The second
                 violins climb F G A while the bass walks E D C under them. Nothing melodic: the voice is asking.
 254.5           GATE 2 (m-gate-2, on the frame). The dominant is answered by a harp chord, F2 C3 A3 F4 C5,
                 rolled upward, and one soft drum on F. Not a blow. Then five and a half seconds of ring.
 260.0  bar 105  Seventeen players: the belief chord at 46 / 25 / 20 / 9. It has no bass: the lowest note is the
                 horn's F3, so D F A E is heard in F, as a major chord with a sixth and a seventh. The strings'
                 D is nearly half of it, in the tenor of the cellos and above.
 275.0  bar 111  THEME Q IN THE MAJOR, alone with the picture. Three first violins and one clarinet (which
                 rises into it from the chord's A): C5, G4, E5, D5, C5. Two second violins join at the second
                 note a third below and leap the sixth with the tune. Violas and two cellos rock in thirds
                 (A G A, F E F) over a C that does not move; two horns hold C4 and F3; the harp counts quarters.
                 F/C, C, Fmaj7/C (the E is the major seventh, as the F sharp was over G in the first telling),
                 B flat over C, F/C. Complete in its notes; nothing under its feet; no minor chord.
 286.0           Harp chord (m-harp-286, on the frame): C3 F3 A3 C4 G4. The tune's last C stays, as harmony.
 291.75          The harmony declines to close (m-declines). One voice at a time, a tone or a semitone:
                 violas A to B flat (C7sus); first violins C to D (293.33); the bass C to B flat (294.17: the
                 dominant has gone to IV, not to I); the bass to A (297.5); violas to A (298.33: D minor over
                 A, the first minor chord of the sequence); second violins F to E (300.0).
                 C, B flat, A: the last three notes of the ground, which was absent, have come back as a bass.
 300.0  bar 121  Shot K. The bass stops. A3, E4, D5: violas, second violins, first violins, held, no bass.

S08  D minor, 4/4. The least music in the film, then the most.
 306.25          A bassoon D2 under the last of the held chord.
 307.5  bar 124  R, pianissimo: tuba with the bassoon (D2, C2, B flat 1, A). Q DARKENED on the bass clarinet,
                 one note to the bar: D3, A2, E flat 3, D3. Three cellos hold A3, A3, B flat 3, A3. No thirds:
                 every bar is hollow.
 317.5  bar 128  Again, lower and firmer: two trombones and the cellos take the ground an octave above the
                 tuba; the theme goes to one muted horn, an octave up, far away.
 325.0           The dominant, A, with the D still suspended over it. Written to 329.0.
 327.5           The runner cuts: digital zero, two bars.
 332.5           THE DOOR (m-door, on the frame). Tuba, three trombones, four horns, three trumpets below D4,
                 two drums, bass drum, tam-tam, basses and cellos on one down-bow. D minor, nothing above D4.
                 Nothing starts until 341.5; the tam-tam is damped from 339.0.
 341.5           One cello (A2), one horn (A3), one harp (A2 every second bar). The dominant, unresolved.

S09  D minor to D major.
 357.5  bar 144  The three begin the belief chord: the horn rises a sixth, A to F (it is the question's leap);
                 the cello moves to D3 and takes A3 on the next string; the harp strikes E5 once a bar.
                 11 / 46 / 30 / 12: the horn's F is the loudest thing.
 375.0           THE SAME NOTES, MORE PLAYERS. 6 at 375.0, 17 at 377.5, 37 at 380.0, 68 at 382.5, 100 at 385.0.
                 Every entry is on D, F, A or E, at the level the others have reached. Forte at 389.0.
 389.0           Held. The diminuendo begins at 392.4, six tenths before the voice, so that its first word is
                 not under a forte: the hold is 3.4 s, not the script's four.
 393.0           Piano, breathing, under the voice. The two oboes and the upper flute have stood down: the
                 diminuendo is players leaving, and the band from 1 to 4 kHz is the narrator's.
 413.67          "Walk away." Horns 1 to 3: F to F sharp, slurred, no accent. Trombones, horn 4: F3 to D3.
 417.0           "Walk away." Woodwinds leave A for D.
 420.21          "Walk away." Harp, vibraphone, celesta strike D. Three choirs on one note.
 421.5           D MAJOR (m-d-major, on the frame: harp and one soft drum). Violas rise to F sharp, second
                 violins and three cellos to A; the second flute returns on D6 for the two seconds the chord
                 has to itself. Then piano; trombones, fourth horn and bassoons leave before the bass moves.
                 R in the major, two bars to a note, basses and cellos: D, C sharp, B, A, D. The chord above
                 it does not move, except the A that leans to G over the B (R's own 7 to 6): the ground walks
                 under a harmony that stands still, as in S04. No dominant chord, so no cadence: the A carries
                 D major over it, and the bass comes home under a chord that never left.
                 The one string line, solo violin, 11.28 percent of the mix: D5, A4, F sharp 5, E5. No last D.
 442.5           Everything is released. Only the hall crosses into S10.

Levels. Trims (gain_db per choir) were found by rendering and measuring the four stems (c3_tools.py):
the chord of seventeen, the three, and the hundred at forte each stand within a decibel of their shares.
Few players are written near (a gain), never louder (a dynamic): the tone stays soft.
"""
from themes import (Q_DARK, Q_IN_F, R_MAJOR, R_MINOR, SOLO_TRIM_DB, UNIT_S, _at, _slice, bar_to_s, ev, snap, spoken)

DOOR_DB = -0.5                                                   # the door, whole: peak near -7.5 dBFS
ID = "c3"
RANGE = (230.0, 442.5)

q3 = UNIT_S["3/4"]                                               # 0.8333 s, twenty frames
q4 = UNIT_S["4/4"]                                               # 0.625 s
STRINGS = ("violins1", "violins2", "violas", "cellos", "basses", "solo_violin", "solo_viola", "solo_cello")

# ---- gain_db, measured on this cue (c3_tools.py balance): strings, brass, woodwinds, E choir
TRIM2 = [2.0, 3.4, -7.0, -4.5]                                  # S07, seventeen players: 46 / 25 / 20 / 9
#   (the E choir measured 1.5 dB under its share over the whole chord, 260 to 275, in the assembled stems)
TRIO8 = dict(vc=-2.0, hn=5.0, hp=0.0)                            # S08, three players on A
TRIO = dict(d=-17.6, a=-9.1, horn=0.0, harp=-12.8)               # S09, three players: 11 / 46 / 30 / 12
TRIO_DB = 11.5                                                   # the three of S09, as a group
TRIM9 = [-15.8, 0.0, 1.2, -0.5]                                  # S09, the hundred: 11 / 46 / 30 / 12
TUTTI_DB = 5.8                                                   # the whole S09 chord: forte at -22 LUFS
LINE_DB = -9.0                                                   # the one string line: 11.28 percent of the mix
WALK = 0.012                                                     # s: how early a "Walk away" slur starts
BRASS_SCALE = (0.75, 0.77)                                       # brass gain more dB per dynamic step than strings:
#                                                                  their curve is flattened about forte, so the
#                                                                  balance of the chord is the same at p and at f
Q_DB = 11.0                                                      # the three violins with the tune: a front desk
WIND_SCALE = (0.75, 1.2)                                         # and the woodwinds fewer: theirs is steepened
ACC_DB = 5.0                                                     # the sixteen who play under it: few, and near
FL_DB = 5.0                                                      # c2's SOLO_DB: the flute it hands over


def said(sid):
    return next((a, b) for a, b, i in spoken() if i == sid)


def leaning(base, lean=0.035, min_gap=0.6):
    """A film-time curve that leans in every gap of the voice and stands back under the words."""
    lo, hi = base[0][0], base[-1][0]
    pts = list(base)
    sp = spoken()
    for (a0, a1, _), (b0, b1, _) in zip(sp, sp[1:]):
        if a1 < lo or b0 > hi or b0 - a1 < min_gap:
            continue
        mid = 0.5 * (a1 + b0)
        pts += [(a1 - 0.2, _at(base, a1 - 0.2)), (mid, _at(base, mid) + lean), (b0 + 0.3, _at(base, b0 + 0.3))]
    return sorted(p for p in pts if lo <= p[0] <= hi)


def cut(curve, t0, dur, add=0.0, top=0.5, scale=None):
    """The part of a film-time curve under a note from t0 lasting dur, as note-local breakpoints."""
    pts = _slice([(t - t0, v) for t, v in curve], 0.0, dur)
    out = []
    for t, v in pts:
        if scale:
            v = scale[0] + (v - scale[0]) * scale[1]
        out.append((t, round(min(top, max(0.03, v + add)), 4)))
    return out


def line(o, inst, pts, t_end, curve, voice, tag="harm", art="sus", join=False, attack=0.4, release=0.6, add=0.0,
         top=0.5, scale=None, breathe=None, breath=0.4, early=None, **kw):
    """One voice in film time: pts = [(midi, the time its pitch is heard), ...], the last note held to t_end.
    Every note after the first is slurred to the one before and starts a little early, so the new pitch
    arrives on its time (strings 50 ms, winds 30). A point may carry a third number, added to the dynamic of
    that note alone (a pitch whose sample speaks too loudly is held back so). A note longer than `breathe` + 1.5 s is broken by breaths
    whose place depends on the voice name, so two players on one note never breathe together."""
    usual = 0.05 if inst in STRINGS else 0.03
    turn = usual if early is None else early                  # `early` is for the notes slurred to inside the line
    for i, pt in enumerate(pts):
        p, t = pt[0], pt[1]
        more = pt[2] if len(pt) > 2 else 0.0                    # (midi, time, a little more or less on this note)
        t1 = pts[i + 1][1] if i + 1 < len(pts) else t_end
        joined = join or i > 0
        a = max(RANGE[0], t - ((turn if i > 0 else usual) if joined else 0.0))
        segs = [(a, t1)]
        if breathe and t1 - a > breathe + 1.5:
            k = sum(ord(c) for c in str(voice)) % 5
            b = a + breathe * (0.55 + 0.1 * k)
            segs, s = [], a
            while t1 - b > 1.6:
                for k0, k1 in KEEP:                              # nobody breathes across an arrival
                    if b - breath < k1 and b > k0 and k0 - 0.5 - s > 1.5:
                        b = k0 - 0.1 - 0.09 * k                  # before it, and not all at one instant
                segs.append((s, b - breath))
                s = b
                b += breathe
            segs.append((s, t1))
        for j, (s0, s1) in enumerate(segs):
            x = dict(kw, voice=voice, tag=tag)
            if j == 0:
                x["written"] = round(t, 4)
                if joined:
                    x["legato"] = True
                else:
                    x["attack"] = attack
            else:
                x["attack"] = 0.2
                x["cont"] = True
            if i == len(pts) - 1 and j == len(segs) - 1:
                x["release"] = release
            elif j < len(segs) - 1:
                x["release"] = 0.35
            o.note(inst, p, s0, s1 - s0, cut(curve, s0, s1 - s0, add + more, top, scale), art, **x)


KEEP = []                                                        # (from, to): spans in which no wind player breathes


E_ROWS = {"hp": ("harp", 76, 0.0), "hp8": ("harp", 88, 0.012), "vb": ("vibraphone", 76, 0.0),
          "ce": ("celesta", 88, 0.0), "gl": ("glockenspiel", 88, 0.0)}


def strike(o, t, who, level, trim, down=0, dur=2.5, hit=False, **kw):
    """The E choir, struck once: who is a string of voices from E_ROWS. down=2 strikes D. hit=True puts every
    stroke that is written on the frame after it, never before (the sampler's hit points)."""
    for v in who.split():
        inst, p, late = E_ROWS[v]
        x = dict(kw, hit=True) if hit and not late else kw
        o.note(inst, p - down, t + late, dur, level, "sus", voice=v, gain_db=trim, tag="belief", **x)


# ===================================================================================================== S07
def s07(o):
    t_gate = ev("m-gate-2")[0]                                        # 254.5
    t_bc = ev("m-belief-chord-2")[0]                                  # 260.0
    t_q = ev("m-theme-q-major")[0]                                    # 275.0
    t_hp = ev("m-harp-286")[0]                                        # 286.0
    t_dec = ev("m-declines")[0]                                       # 291.75 (follows the voice)
    t_k = ev("m-held-chord")[0]                                       # 300.0

    # ---------------------------------------------------------------- 230.0 to 254.5: the folder is opened
    # the flute's B resolves upward; it is the last thing the river's music says
    line(o, "flute", [(72, 230.0)], 233.4, [(230.0, 0.20), (230.5, 0.25), (231.9, 0.21), (232.5, 0.25), (233.4, 0.06)],
         "seam.fl", tag="W", join=True, gain_db=FL_DB, release=0.7)
    base = leaning([(230.0, 0.14), (231.5, 0.26), (235.0, 0.30), (240.0, 0.33), (245.0, 0.33), (250.0, 0.29),
                    (252.5, 0.24), (253.9, 0.15), (254.35, 0.06)], lean=0.045)
    # four parts. bass C E D C . .   |  F/C  C/E  Bbmaj7/D  F/C  C7sus  C7
    line(o, "cellos", [(48, 232.5), (52, 235.0), (50, 240.0), (48, 245.0)], 254.35, base, "r.vc", join=True,
         players=6, release=0.5)
    line(o, "violas", [(57, 230.0), (55, 235.0), (53, 240.0), (52, 252.5)], 254.35, base, "s7.va2", players=5,
         attack=1.0, release=0.5, add=-0.02)
    line(o, "violas", [(60, 230.0), (58, 240.0), (57, 245.0), (58, 250.0)], 254.35, base, "s7.va1", players=5,
         attack=1.0, release=0.5)
    line(o, "violins2", [(65, 231.5), (67, 235.0), (69, 240.0), (67, 250.0)], 254.35, base, "s7.v2", players=10,
         attack=0.9, release=0.5, add=0.01)
    # the harp's lilt: one low note a quarter; the second bar of each chord answers
    # with two notes and a rest, so the figure is a phrase of two bars and breathes with the harmony
    lilt = [(48, 53, 57), (48, 57, None), (52, 55, 60), (52, 60, None), (50, 53, 58), (50, 58, None), (48, 53, 57),
            (48, 57, None), (48, 53, 58), (48, 52, None)]
    for b, fig in enumerate(lilt):
        for k, p in enumerate(fig):
            if p is not None:
                t = bar_to_s(93 + b) + k * q3
                lv = (0.36, 0.27, 0.29)[k] + 0.02 * (b % 2 == 0) - (0.05 if b == 9 else 0.0)
                o.note("harp", p, t, 2.0, lv, "sus", voice="lilt", tag="harm")

    # ---------------------------------------------------------------- 254.5: gate 2. A harp chord and one drum.
    for k, p in enumerate((41, 48, 57, 65, 72)):
        extra = dict(hit=True) if k == 0 else {}
        o.note("harp", p, t_gate + 0.015 * k, 5.4, 0.47 - 0.015 * k, "sus", voice="gate", tag="gate", gain_db=7.0,
               damp=1.6, **extra)                                     # the hand is laid on the strings: the chord
        #                                                               that follows has no bass, not even a ring
    o.note("timpani", 41, t_gate, 4.6, 0.46, "sus", hit=True, tag="gate", gain_db=6.0, damp=1.6)

    # ---------------------------------------------------------------- 260.0 to 275.0: seventeen players
    bc = leaning([(t_bc, 0.12), (t_bc + 1.6, 0.27), (268.0, 0.28), (274.3, 0.28), (275.0, 0.20), (275.6, 0.05)],
                 lean=0.03)
    s, b, w, e = TRIM2
    for inst, p, n, v in (("cellos", 62, 3, "bc"), ("violas", 62, 2, "bc"), ("violins2", 62, 2, "bc")):
        line(o, inst, [(p, t_bc)], t_q + 0.5, bc, v, tag="belief", players=n, attack=1.2, release=0.8, gain_db=s)
    line(o, "violins1", [(74, t_bc)], t_q - 0.3, bc, "bc", tag="belief", players=3, attack=1.2, release=0.5, gain_db=s)
    line(o, "bassoon", [(57, t_bc)], t_q + 0.2, bc, "b1", tag="belief", attack=0.9, release=0.7, gain_db=w, breathe=6.5)
    line(o, "flute", [(81, t_bc)], t_q - 0.4, bc, "f2", tag="belief", attack=0.9, release=0.7, gain_db=w, breathe=6.5)
    # the E: harp in the gaps of the voice, the vibraphone holding between
    g1, g2 = 0.5 * (said("N0704_2")[1] + said("N0705_1")[0]), 0.5 * (said("N0705_2")[1] + said("N0705_3")[0])
    for t in (t_bc, g1, g2):
        o.note("harp", 76, t, 2.5, 0.24, "sus", voice="hp", gain_db=e, tag="belief")
    o.note("vibraphone", 76, t_bc, g1 - t_bc, 0.22, "sus", voice="vb", gain_db=e, tag="belief", damp=0.6)
    o.note("vibraphone", 76, g1, t_q - 0.5 - g1, 0.22, "sus", voice="vb", gain_db=e, tag="belief", damp=0.9)

    # ---------------------------------------------------------------- 275.0 to 286.0: Theme Q in F
    pq, at, t = [], [], t_q
    for p, beats in Q_IN_F:
        pq.append(p)
        at.append(t)
        t += beats * q3
    c5, g4, e5, d5, c5b = at                                           # 275.0 277.5 280.0 283.33 284.17
    mel = [(c5, 0.30), (c5 + 1.0, 0.41), (g4 - 0.1, 0.35), (g4 + 1.1, 0.40), (e5 - 0.15, 0.37), (e5 + 0.9, 0.50),
           (e5 + 2.2, 0.47), (d5, 0.43), (c5b, 0.40), (c5b + 0.8, 0.38), (t_hp, 0.30), (t_hp + 1.5, 0.16),
           (t_dec, 0.15), (293.6, 0.18), (t_k, 0.12), (305.0, 0.08), (307.5, 0.03)]
    acc = [(c5, 0.17), (c5 + 1.0, 0.25), (g4, 0.23), (g4 + 1.2, 0.26), (e5 - 0.1, 0.25), (e5 + 0.9, 0.33),
           (e5 + 2.4, 0.30), (c5b, 0.27), (t_hp, 0.24), (t_hp + 1.5, 0.20), (t_dec, 0.19), (293.6, 0.22),
           (297.5, 0.21), (t_k, 0.15), (305.0, 0.10), (307.5, 0.03)]
    # the tune: three first violins; it stays on its last C as harmony, and at 293.33 declines to D
    line(o, "violins1", list(zip(pq, at)), 293.3333, mel, "sus.v1", tag="Q_in_F", players=3, attack=0.14,
         gain_db=Q_DB)
    line(o, "violins1", [(74, 293.3333)], 307.5, mel, "sus.v1", join=True, players=3, release=1.2, gain_db=Q_DB)
    # one clarinet, which was holding the chord's A, rises into it and plays it with them
    line(o, "clarinet", [(69, t_bc)], c5 + 0.03, bc, "c1", tag="belief", attack=0.9, gain_db=w, breathe=7.0)
    line(o, "clarinet", [(pq[0], c5 + 0.03)] + list(zip(pq, at))[1:], t_hp + 0.1, mel, "c1", tag="Q_in_F", join=True, add=-0.07, release=0.7,
         gain_db=8.0)
    # second violins: a third under the tune from its second note, leaping the sixth with it
    line(o, "violins2", [(65, c5), (64, g4), (72, e5), (70, d5), (69, c5b), (65, t_hp), (64, t_k)], 307.5, acc,
         "sus.v2", players=2, attack=0.5, release=1.2, add=0.04, gain_db=ACC_DB + 2.0)
    # violas and two cellos rock in thirds over the pedal: A G A B flat A, F E F
    line(o, "violas", [(57, c5), (55, g4), (57, e5), (58, d5), (57, c5b), (58, t_dec), (57, 298.3333)], 307.5, acc,
         "sus.va", players=3, attack=0.5, release=1.2, add=0.02, gain_db=ACC_DB)
    line(o, "cellos", [(53, c5), (52, g4), (53, e5)], t_dec + 1.6, acc, "ten", players=2, attack=0.5, release=1.4, gain_db=ACC_DB)
    # the floor that is not a floor: C, and later the last three notes of the ground
    ped = [(t, v - (0.05 if t >= 297.0 else 0.0)) for t, v in acc]            # the A2 speaks loudly: held back
    line(o, "cellos", [(48, c5), (46, 294.1667), (45, 297.5, -0.04)], t_k - 0.55, ped, "ped", players=2, attack=0.5,
         release=0.55, gain_db=ACC_DB - 3.0)                           # the bow is off the string as Shot K arrives
    # two horns: the upper comes down from the belief chord's F to C; the lower keeps its F
    line(o, "horn", [(65, t_bc), (60, c5)], e5 - 0.3, bc[:-2] + [(c5, 0.17), (c5 + 1.2, 0.2), (e5, 0.17)], "h1",
         tag="belief", attack=0.9, release=0.3, gain_db=b, breathe=8.0)
    line(o, "horn", [(60, e5)], t_hp + 1.2, [(e5, 0.16), (e5 + 1.0, 0.24), (c5b, 0.2), (t_hp, 0.17), (t_hp + 1.2, 0.05)],
         "h1", attack=0.25, release=0.8, gain_db=b)
    line(o, "horn", [(53, t_bc)], t_hp + 1.2, bc[:-2] + [(c5, 0.17), (e5 + 1.0, 0.22), (t_hp, 0.17), (t_hp + 1.2, 0.05)],
         "h4", tag="belief", attack=0.9, release=0.8, gain_db=b, pan=-0.38, breathe=6.5)
    # the harp counts quarters
    figs = [(53, 57, 60), (52, 55, 60), (53, 57, 60), (53, 58, 57), (53, 60, None)]
    for b_, fig in enumerate(figs):
        for k, p in enumerate(fig):
            if p is not None:
                t = c5 + b_ * 2.5 + k * q3
                o.note("harp", p, t, 2.0, (0.27, 0.20, 0.22)[k] + _at(acc, t) - 0.25, "sus", voice="lilt", tag="harm", gain_db=ACC_DB)
    # 286.0: the readout stops on this frame
    for k, p in enumerate((48, 53, 57, 60, 67)):
        extra = dict(hit=True) if k == 0 else {}
        o.note("harp", p, t_hp + 0.015 * k, 5.0, 0.42 - 0.01 * k, "sus", voice="gate", tag="harm", gain_db=ACC_DB, **extra)


# ===================================================================================================== S08
def s08(o):
    t_door = ev("m-door")[0]                                          # 332.5
    t_three = ev("m-three-players")[0]                                # 341.5
    t_s9 = ev("m-belief-chord-pp")[0]                                 # 357.5
    b124 = bar_to_s(124)                                              # 307.5
    low = [(306.25, 0.08), (307.5, 0.16), (310.0, 0.19), (315.0, 0.19), (317.5, 0.26), (320.0, 0.31),
           (325.0, 0.33), (327.4, 0.38), (329.0, 0.38)]
    r = [p for p, _ in R_MINOR["bass"]]                               # D3 C3 B flat 2 A2
    two = [(r[i % 4] - 12, b124 + 2.5 * i) for i in range(8)]         # the ground, twice, an octave down
    # tuba: slurred in pairs, a breath between
    for i in (0, 2, 4, 6):
        line(o, "tuba", two[i:i + 2], two[i][1] + (5.0 if i < 6 else 6.5) - (0.35 if i < 6 else 0.0), low, "r.tb",
             tag="R", attack=0.3, release=0.4)
    # bassoon with it (it has no A1: it takes the A above)
    line(o, "bassoon", [(38, 306.25), (36, b124 + 2.5)], b124 + 4.6, low, "r.bn", tag="R", attack=0.8, release=0.4)
    line(o, "bassoon", [(34, b124 + 5.0), (45, b124 + 7.5)], b124 + 9.6, low, "r.bn", tag="R", attack=0.3, release=0.4)
    line(o, "bassoon", [(38, b124 + 10.0), (36, b124 + 12.5)], b124 + 14.6, low, "r.bn", tag="R", attack=0.3, release=0.4)
    line(o, "bassoon", [(34, b124 + 15.0), (45, b124 + 17.5)], b124 + 21.5, low, "r.bn", tag="R", attack=0.3, release=0.4)
    # Q darkened: bass clarinet, one note to the bar. D3 A2 E flat 3 D3
    qd = [p - 12 for p, _ in Q_DARK]
    line(o, "bass_clarinet", [(qd[i], b124 + 2.5 * i) for i in range(4)], b124 + 10.3,
         [(b124, 0.16), (b124 + 1.0, 0.26), (b124 + 2.5, 0.22), (b124 + 5.0, 0.24), (b124 + 6.0, 0.31),
          (b124 + 7.5, 0.26), (b124 + 8.3, 0.24), (b124 + 10.3, 0.06)],
         "q.bcl", tag="Q_dark", attack=0.35, release=0.8, vib=0.15, gain_db=4.0)
    # three cellos, hollow above it; then with the ground
    line(o, "cellos", [(57, b124), (58, b124 + 5.0), (57, b124 + 7.5)], b124 + 10.0, low, "s8.vc", players=3,
         attack=0.9, release=0.9, add=-0.04)
    line(o, "cellos", [(r[i], b124 + 10.0 + 2.5 * i) for i in range(4)], b124 + 21.5, low, "r.vc8", tag="R",
         players=4, attack=0.6, release=0.4, add=-0.03)
    for v, pan in (("t1", None), ("t2", 0.46)):
        kw = dict(pan=pan) if pan is not None else {}
        line(o, "trombone", [(r[0], b124 + 10.0), (r[1], b124 + 12.5)], b124 + 14.65 - 0.1 * (v == "t2"), low, v,
             tag="R", attack=0.4, release=0.4, add=-0.10, **kw)
        line(o, "trombone", [(r[2], b124 + 15.0), (r[3], b124 + 17.5)], b124 + 21.5, low, v, tag="R", attack=0.3,
             release=0.4, add=-0.10, **kw)
    # the theme again, one muted horn, an octave up, far
    far = [(b124 + 10.0, 0.10), (b124 + 11.0, 0.16), (b124 + 15.0, 0.15), (b124 + 16.0, 0.19), (b124 + 17.5, 0.16),
           (b124 + 21.5, 0.17)]
    line(o, "horn", [(qd[0] + 12, b124 + 10.0), (qd[1] + 12, b124 + 12.5)], b124 + 14.6, far, "q.hn", tag="Q_dark",
         art="mute", attack=0.4, release=0.4, gain_db=3.0)
    line(o, "horn", [(qd[2] + 12, b124 + 15.0), (qd[3] + 12, b124 + 17.5)], b124 + 21.5, far, "q.hn", tag="Q_dark",
         art="mute", attack=0.3, release=0.4, gain_db=3.0)

    # ---------------------------------------------------------------- 332.5: the door
    sfz = [(0.0, 1.0), (0.35, 0.92), (2.5, 0.78)]
    brass = [("tuba", 38, None, 1.0), ("trombone", 38, 0.46, 1.0), ("trombone", 45, 0.40, 1.0), ("trombone", 50, 0.34, 1.0),
             ("horn", 50, -0.45, 1.0), ("horn", 53, -0.38, 1.0), ("horn", 57, -0.32, 1.0), ("horn", 62, -0.25, 1.0),
             ("trumpet", 57, 0.26, 0.82), ("trumpet", 62, 0.20, 0.82), ("trumpet", 62, 0.14, 0.82)]
    for i, (inst, p, pan, k) in enumerate(brass):
        kw = dict(pan=pan) if pan is not None else {}
        o.note(inst, p, t_door, 2.5, [(t, v * k) for t, v in sfz], "sus", hit=True, voice=f"door{i}", release=0.4,
               tag="gate", gain_db=DOOR_DB, **kw)
    o.note("timpani", 38, t_door, 6.0, 0.96, "sus", hit=True, tag="gate", voice="d", damp=1.5, gain_db=DOOR_DB)
    o.note("timpani", 45, t_door, 6.0, 0.86, "sus", hit=True, tag="gate", voice="a", damp=1.5, gain_db=DOOR_DB,
           cents=-29.0)                                                # this drum measures 29 cents sharp at A2
    o.note("bass_drum", 36, t_door, 2.0, 0.88, "sus", hit=True, tag="gate", gain_db=DOOR_DB)
    o.note("tam_tam", 36, t_door, 6.5, 1.0, "sus", hit=True, tag="gate", damp=2.0, gain_db=DOOR_DB)
    stroke = [(0.0, 1.0), (0.3, 0.9), (1.2, 0.6)]
    o.note("basses", 26, t_door, 1.2, stroke, "sus", hit=True, players=4, voice="door.lo", release=0.5, tag="gate", gain_db=DOOR_DB)
    o.note("basses", 38, t_door, 1.2, stroke, "sus", hit=True, players=4, voice="door.hi", release=0.5, tag="gate", gain_db=DOOR_DB)
    o.note("cellos", 38, t_door, 1.2, stroke, "sus", hit=True, voice="door", release=0.5, tag="gate", gain_db=DOOR_DB)

    # ---------------------------------------------------------------- 341.5 to 357.5: three players on A
    vc = [(t_three, 0.10), (t_three + 1.2, 0.20), (346.0, 0.16), (347.2, 0.21), (350.9, 0.16), (352.0, 0.21),
          (356.5, 0.18), (t_s9, 0.20)]
    line(o, "solo_cello", [(45, t_three), (45, 346.6), (45, 351.0)], t_s9, vc, "three.vc", tag="belief", vib=0.3,
         attack=0.8, gain_db=TRIO8["vc"])
    hn = [(t_three, 0.10), (t_three + 1.5, 0.20), (346.7, 0.17), (347.2, 0.19), (351.0, 0.17), (351.4, 0.19),
          (t_s9, 0.20)]
    for a, b in ((t_three + 0.1, 346.75), (347.2, 351.0), (351.4, t_s9)):
        o.note("horn", 57, a, b - a, cut(hn, a, b - a), "sus", voice="h1", tag="belief", attack=0.3,
               gain_db=TRIO8["hn"], **({} if b == t_s9 else dict(release=0.35)))
    for t in (t_three, 346.5, 351.5):
        o.note("harp", 45, t, 4.0, 0.26, "sus", voice="three.hp", tag="belief", gain_db=TRIO8["hp"])


# ===================================================================================================== S09
def s09(o):
    t0 = ev("m-belief-chord-pp")[0]                                   # 357.5
    t_cr = ev("m-crescendo")[0]                                       # 375.0
    t_f, t_v = ev("m-forte-hold")                                     # 389.0, 393.0
    w_o, w_g, w_a = (snap(ev("m-walk-away-" + k)[0]) for k in ("orange", "green", "amber"))
    t_d = ev("m-d-major")[0]                                          # 421.5
    end = RANGE[1]                                                    # 442.5
    s, b, w, e = (x + TUTTI_DB for x in TRIM9)
    top = 0.75
    last = said("N0906_2")[1]
    KEEP[:] = [(t_cr - 0.2, t_cr + 0.8), (t_f - 0.4, t_f + 1.5), (w_o - 0.6, w_o + 0.8), (w_g - 0.6, w_g + 0.8),
               (t_d - 0.5, t_d + 1.8)]
    # the three: their own curve, pianissimo, with one lean into the bar where the others begin
    Gt = [(t0, 0.18), (t0 + 2.0, 0.20), (t_cr - 0.3, 0.20), (t_cr, 0.23)]
    # everyone else: from almost nothing at 375.0 to forte at 389.0, one line
    G = [(t_cr, 0.10), (377.5, 0.20), (380.0, 0.32), (382.5, 0.44), (385.0, 0.56),
         (387.5, 0.67), (t_f, 0.75), (t_v - 0.6, 0.75), (t_v + 0.15, 0.45), (t_v + 1.0, 0.27), (394.6, 0.22), (396.0, 0.20)]
    # (Score supervisor: I tried beginning this diminuendo a second before the voice instead of 0.6 s. It bought
    # 1.4 dB of room under the first word and cost the forte its level (-20.8 for -22) and its balance (the
    # woodwinds 1.9 dB over their share), because the players' samples are chosen by a note's mean dynamic.
    # The writer's curve is restored: the script asks for four seconds of forte before the voice.)
    G += leaning([(396.0, 0.20), (w_o, 0.20), (w_a, 0.21)], lean=0.03)[1:]
    G += [(t_d - 0.08, 0.22), (t_d + 0.2, 0.50), (t_d + 1.2, 0.48), (t_d + 1.9, 0.33), (425.0, 0.30), (last, 0.29),
          (last + 2.4, 0.39), (end - 0.6, 0.36), (end, 0.33)]

    # ---------------------------------------------------------------- the three (357.5 to 375.0)
    g = TRIO_DB
    bows = [t0, 361.25, 366.9, 371.9]
    line(o, "solo_cello", [(50, t) for t in bows], t_cr, Gt, "three.vc", tag="belief", join=True, vib=0.3,
         gain_db=g + TRIO["d"])
    line(o, "solo_cello", [(57, t + 0.02) for t in bows], 377.6, Gt + [(377.6, 0.05)], "three.a", tag="belief",
         vib=0.3, attack=0.5, release=1.0, gain_db=g + TRIO["a"])
    line(o, "horn", [(65, t0)], t_cr, Gt, "h1", tag="belief", join=True, gain_db=g + TRIO["horn"], breathe=6.0)
    for k in range(7):
        o.note("harp", 76, t0 + 2.5 * k, 2.5, 0.24, "sus", voice="hp", tag="belief", gain_db=g + TRIO["harp"])

    # ---------------------------------------------------------------- strings: the same D, more players
    desks = {"basses": (38, [("a", 1, 377.5), ("b", 2, 380.0), ("c", 3, 382.5), ("d", 2, 385.0)]),
             "cellos": (50, [("a", 1, 377.5), ("b", 2, 380.0), ("c", 3, 382.5), ("d", 3, 385.0)]),
             "violas": (62, [("a", 1, 377.5), ("b", 2, 380.0), ("c", 4, 382.5), ("d", 4, 385.0)]),
             "violins2": (62, [("a", 2, 377.5), ("b", 4, 380.0), ("c", 5, 382.5), ("d", 5, 385.0)]),
             "violins1": (74, [("a", 3, 377.5), ("b", 4, 380.0), ("c", 5, 382.5), ("d", 6, 385.0)])}
    rm = [p for p, _ in R_MAJOR["bass"]]                              # D3 C sharp 3 B2 A2
    ground = [(rm[0], t_d, 0.0), (rm[1], t_d + 5.0, -0.05), (rm[2], t_d + 10.0, 0.0), (rm[3], t_d + 15.0, 0.0),
              (rm[0], t_d + 20.0, 0.0)]
    lean_g = [(69, t_d), (67, t_d + 12.5), (69, t_d + 15.0)]          # A . G (7 to 6 over B) . A
    after = {"basses": lambda v: [(p - 12, t, m) for p, t, m in ground],
             "cellos": lambda v: ground if v in "cd" else [(p - 12, t) for p, t in lean_g],
             "violas": lambda v: [(66, t_d)],
             "violins2": lambda v: lean_g,
             "violins1": lambda v: []}
    for inst, (p, groups) in desks.items():
        for v, n, t_in in groups:
            line(o, inst, [(p, t_in)] + after[inst](v), end, G, "d." + v, tag="belief", players=n, attack=0.7,
                 release=0.35, top=top, gain_db=s)
    # the soloists who were left go on as the first desk
    line(o, "solo_cello", [(50, t_cr)], t_d + 0.6, G, "three.vc", tag="belief", join=True, vib=0.3, release=0.8,
         top=top, gain_db=s)
    line(o, "solo_viola", [(62, t_cr), (66, t_d)], end, G, "six.va", tag="belief", vib=0.3, attack=0.8, release=0.35,
         top=top, gain_db=s)

    # ---------------------------------------------------------------- brass: F, then F sharp and D
    bs = lambda v: BRASS_SCALE[0] + (v - BRASS_SCALE[0]) * BRASS_SCALE[1]
    # the first horn was already there (A3 to F4 at 357.5: the question's leap). It joins the others' level
    # from below: its own crescendo is the longest in the orchestra.
    H1 = [(t_cr, 0.38), (377.5, 0.40), (380.0, 0.45)] + [(t, bs(v)) for t, v in G if t >= 382.5]
    # (Score supervisor: a slur that starts 30 ms early crosses to its new pitch 7 ms BEFORE the frame of "Walk
    # away", measured in the brass stem. The three turns are counted against a spoken word, so these slurs start
    # WALK ms early instead: the pitch crosses about 10 ms after the frame and has arrived within one frame.)
    line(o, "horn", [(65, t_cr), (66, w_o)], end, H1, "h1", tag="belief", top=top, gain_db=b, breathe=6.0,
         release=0.35, join=True, early=WALK)

    def horn(v, t_in, pan=None, **kw):
        x = dict(pan=pan) if pan is not None else {}
        line(o, "horn", [(65, t_in), (66, w_o)], end, G, v, tag="belief", top=top, scale=BRASS_SCALE, gain_db=b,
             breathe=6.0, release=0.35, attack=0.6, early=WALK, **x, **kw)
    horn("h2", 380.0, -0.28)
    horn("h3", 382.5, -0.42)
    for inst, v, t_in, pan in (("horn", "h4", 377.5, -0.38), ("trombone", "t1", 380.0, None), ("trombone", "t2", 385.0, 0.46)):
        x = dict(pan=pan) if pan is not None else {}
        line(o, inst, [(53, t_in), (50, w_o)], t_d + 4.0, G[:-5] + [(t_d + 2.1, 0.30), (t_d + 4.0, 0.06)], v,
             tag="belief", top=top, scale=BRASS_SCALE, gain_db=b, breathe=5.5, release=0.9, attack=0.6, early=WALK, **x)

    # ---------------------------------------------------------------- woodwinds: A, then D
    def wind(inst, v, p, t_in, t_out, pan=None, then=(), fade=None, **kw):
        x = dict(pan=pan) if pan is not None else {}
        curve = G if fade is None else [c for c in G if c[0] < fade] + [(fade, _at(G, fade)), (t_out, 0.05)]
        line(o, inst, [(p, t_in), (74 if p > 60 else 50, w_g)] + list(then), t_out, curve, v, tag="belief", top=top,
             scale=WIND_SCALE, gain_db=w, breathe=6.5, release=0.6, attack=0.6, early=WALK, **x, **kw)
    wind("bassoon", "b1", 45, t_cr, t_d + 4.8, fade=t_d + 2.1)
    wind("bassoon", "b2", 45, 380.0, t_d + 4.8, 0.19, fade=t_d + 2.1)
    wind("clarinet", "c1", 69, t_cr, end)
    wind("clarinet", "c2", 69, 380.0, end, -0.2)
    wind("flute", "f1", 69, 382.5, end, -0.08)
    # the brightest three stand down when the voice returns: a diminuendo is players leaving
    for inst, v, p, t_in, pan in (("oboe", "o1", 69, 382.5, None), ("oboe", "o2", 81, 385.0, 0.16), ("flute", "f2", 81, 377.5, None)):
        x = dict(pan=pan) if pan is not None else {}
        line(o, inst, [(p, t_in)], t_v + 1.6, G, v, tag="belief", top=top, scale=WIND_SCALE, gain_db=w, breathe=6.5,
             release=0.9, attack=0.6, **x)
    # the second flute returns for the two seconds D major has to itself: D6
    line(o, "flute", [(86, t_d)], t_d + 2.2, [(t_d, 0.30), (t_d + 0.5, 0.46), (t_d + 1.4, 0.40), (t_d + 2.2, 0.08)], "f2",
         tag="belief", attack=0.25, release=0.7, gain_db=w)

    # ---------------------------------------------------------------- the E choir, struck
    for t, who, lv in ((t_cr, "hp", 0.24), (377.5, "hp vb", 0.30), (380.0, "hp vb ce", 0.38), (382.5, "hp vb ce hp8", 0.47),
                       (385.0, "hp vb ce hp8 gl", 0.57), (387.5, "hp vb ce hp8 gl", 0.67), (t_f, "hp vb ce hp8 gl", 0.75),
                       (t_f + 2.5, "hp ce hp8 gl", 0.70)):
        strike(o, t, " ".join(x for x in who.split() if x != "vb"), lv, e)
        if "vb" in who and t < t_f + 1:
            o.note("vibraphone", 76, t, 2.5, lv, "sus", voice="vb", gain_db=e, tag="belief")
    o.note("vibraphone", 76, t_f + 2.5, t_v + 2.0 - (t_f + 2.5), 0.60, "sus", voice="vb", gain_db=e, tag="belief", damp=1.0)
    # under the voice only in its gaps
    gap = lambda a, b: 0.5 * (said(a)[1] + said(b)[0])
    for a, b_, who in (("N0903_1", "N0903_2", "hp"), ("N0903_2", "N0903_3", "hp"), ("N0903_4", "N0904_1", "hp ce")):
        strike(o, gap(a, b_) - 0.2, who, 0.30, e)
    t_vb = gap("N0903_4", "N0904_1") - 0.2
    o.note("vibraphone", 76, t_vb, w_a - 0.9 - t_vb, 0.30, "sus", voice="vb", gain_db=e, tag="belief", damp=0.7)
    # the third "Walk away": the E choir is on D
    strike(o, w_a, "hp hp8 vb ce", 0.27, e - 4.0, down=2, dur=6.0, hit=True)

    # ---------------------------------------------------------------- 421.5: D major, on the frame
    for k, p in enumerate((50, 57, 62, 66, 69, 74)):
        extra = dict(hit=True) if k == 0 else {}
        o.note("harp", p, t_d + 0.014 * k, 6.0, 0.52 - 0.01 * k, "sus", voice="dmaj", tag="gate", gain_db=e, **extra)
    o.note("timpani", 38, t_d, 4.0, 0.46, "sus", hit=True, tag="gate", damp=1.5)

    # ---------------------------------------------------------------- the one string line
    ln = [(t_d, 0.30), (t_d + 1.5, 0.40), (t_d + 5.0, 0.33), (t_d + 6.2, 0.38), (t_d + 10.0, 0.34), (t_d + 11.5, 0.42),
          (t_d + 17.5, 0.34), (t_d + 18.8, 0.40), (end, 0.30)]
    line(o, "solo_violin", [(74, t_d), (69, t_d + 5.0), (78, t_d + 10.0), (76, t_d + 17.5)], end, ln, "line",
         tag="line", attack=0.3, release=0.35, gain_db=LINE_DB)


def build(orch):
    s07(orch)
    s08(orch)
    s09(orch)
