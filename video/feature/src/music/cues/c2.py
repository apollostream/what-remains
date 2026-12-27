"""c2: the count begins.  S04, S05, S06 (143 to 265 s; bars 58 to 106).  Third pass (rulings 32, 43, 44; the final
round 3 lock at 660 s, the storyteller voice of out/vo4).

What changed from the second pass, and why
  * Every time is read from src/events.json at the final lock. The cue is draft 2's, moved: the closing and the
    strike stand thirty seconds later (195.5 to 205.5), the river thirty-five (the lights let go at 248.5).
  * Ruling 44, the score does not drop out. (a) THE LAST D: four violas take the reversed cue's last D4 from
    under Shot K (143.0, from nothing, on whatever c1 leaves) and the cellos put D3 under it as the camera
    lifts (145.0): one held D, pianissimo, bowed through, to the frame the blue lamps take colour (153.167).
    (b) No voice of the cue ends before the next has begun; the stem is checked for any stretch under -60 dBFS
    (c2_tools.py, "gaps") and has none from 143.5 to 265.
  * The blue lamps are now an arrival: until 153.167 there is only that D in two octaves. On the frame the
    basses open the octave below, the violas, second and first violins the octaves above, and the plucked
    figure begins at the next bar line (155.0).
  * The three kinds of wrong light as they are named, so the chord is no longer rolled: brass F at 160.0,
    woodwinds A at 162.0, the struck E on the frame at 162.75.
  * The storyteller leaves no gaps in S04 or S05 (the longest is 0.76 s), so the pieces of Q that stood in the
    gaps of the voice now begin on the heel of a sentence and are carried UNDER the next one, a step softer
    (UNDER_DB): the second clarinet murmuring the question while the narrator talks. Only the four notes
    while the printed rule stands (187.5) and the flute's echo over the tag (192.5) are still in the open.
  * The ground walks toward its gate (ruling 32: approach). After two cycles the bass hesitates, A, B flat, A
    (the hanging E of the question over B flat, a tritone, on the cut to the price tag), walks the ground
    backwards (A, B flat, C) up into the closing's D, and in the closing's last two beats the ticking quarters break into eighths: the strike
    is arrived at, on its frame.
  * S06 opens with three new bars (232.5 to 240.0): close on the lamp that will not quite go out, the cellos'
    D as a pedal, the basses rocking in 6/8, and the leap asked a step higher twice (B G, the first B natural,
    on the first frame of the Dorian; then C A) under the narrator's aside. The ground begins to move as the
    camera steps back.
  * The passage alone is 7.4 s, not ten: W and its mirror are as they were, and the flute's last notes and the
    standing tritone go under "Funny thing: you know more than you did, and you're less sure."

 143.0  bar 58  THE LAST D. Four violas, D4, from nothing under Shot K. 145.0: ten cellos, D3, with the lift.
 153.167        THE HUNDRED. Basses D2, violas and second violins D4, first violins D5, as the blue lamps take
                colour. 155.0: the plucked figure, on D (a long, a long and a short).
 160.0  bar 65  Horns and two trombones on F (the orange lamps): the first brass in the count.
 162.0          Woodwinds on A (the green lamps).
 162.75         Harp, vibraphone, celesta, glockenspiel on E (the amber lamps), on the frame: the first struck
                sound. Then on the third beat of most bars, never twice by the same hands (E_S04).
 168.125        Q's fall, second clarinet (second bassoon an octave below): D4, A3, on the heel of "no way of
                knowing which", carried under "So decide now".
 170.0  bar 69  THEME R. The plucked figure walks as the stones are laid: D C B flat A, D C B flat A.
 176.875        Q's leap: A3 rises to F4 after "to buy or to leave", held under "See the line of stones?"
 187.5  bar 76  Q without its last note, in eighths of the walking beat, bassoon and clarinet in octaves, while
                the printed rule stands: D A F E. The E is left hanging over the cut to the tag, where the bass
                steps up to B flat (190.0) and back to A (192.5).
 192.5          The second flute, over the turning tag, says the last two notes again an octave up: F5 E5.
 195.5          THE CLOSING. The ground is bowed (cellos, basses, two trombones inside them) with its upper
                voices; four violas tick the quarters. Dm, Am/C, B flat maj7 > Gm/B flat, Asus4 > A.
 203.0          Alone. Four horns add the open fifth, the drum, the third trombone; the cellos tick with the
                violas. 204.25: C sharp, the only leading note before the door; the ticks double to eighths.
 205.5          THE STRIKE (m-strike, on the frame). At 206.3 sixty-three stop.
 205.5 - 242.75 THE THIRTY-SEVEN were already playing under it: the belief chord at 30 / 32 / 22 / 16.
                Nothing starts between 206.3 and 211.5. From 212.5 the three basses pluck the figure on D.
                221.875 ("eleven"): the strings' D leans for a beat. The E is struck after a sentence.
 226.25         A F E, second clarinet, after "about thirty out of a hundred", under "As for the luck you felt".
 232.5  bar 94  S06. 6/8: the basses rock the two halves of the bar on D; the four cellos keep their D.
                B G (the Dorian's B natural, on its first frame). 237.5: C A, a major sixth.
 240.0  bar 97  The cellos' D becomes the ground, D C B A, bowed. Violas and second violins hold the fifth.
                242.75: the camera steps back and the chord of thirty-seven has gone.
 248.5          The lights let go, on the frame: a rolled harp chord into running eighths (harp, violas).
 251.667        THEME W, clarinet: D4, G4.  252.5: two bassoons answer with its mirror: D4 A3 F4 E4.
 255.0  bar 103 The flute takes W up (B4 C5 D5), seven first violins under it; B over the bassoons' F as the
                water begins to level.
 260.0  bar 105 The clarinet, back on A3, rises a sixth to F4; the flute falls to B4. D F A B, left standing
                under "... and you're less sure." and "On to the folder."
 265.0          End of range. Across the seam: clarinet F4 ("seam.cl", to 267.5), flute B4 ("seam.fl", to 265.0;
                c3 joins C5 to it), cellos C3 ("r.vc", to 265.0; c3 slurs its own C3 from it).

Balance of the two held chords is trimmed by level, not by dynamic (TRIM0, TRIM1): the values were found by
rendering this cue and measuring the four stems (c2_tools.py).
"""
import themes as _T
from themes import (BREATH, R_MINOR, UNIT_S, VOICING, W, _at, _slice, bar_to_s, ev, phrase, snap, spoken, sustain,
                    to_mode)

ID = "c2"
RANGE = (143.0, 265.0)

q = UNIT_S["4/4"]                                               # 0.625 s
e8 = UNIT_S["6/8"]                                              # 0.41667 s, ten frames
CH = ("strings", "brass", "woodwinds", "harp_keys_percussion")
WINDS = ("horn", "trombone", "trumpet", "tuba", "flute", "oboe", "clarinet", "bassoon", "bass_clarinet")

# gain_db per choir (strings, brass, woodwinds, E choir), measured on this cue: see c2_tools.py
# (Score supervisor, second pass: was [6.0, 4.6, -3.6, 8.3]. The chord's own notes, performed without the pulse and the
# fragments, had the woodwinds 3.3 to 4.8 dB under their fifteen in a hundred; they come up 3.2 dB and the other
# three choirs down 1 dB, so the chord is true and no louder under the voice.)
TRIM0 = [5.0, 3.6, -0.4, 7.3]                                   # the hundred: 55 / 20 / 15 / 10
TRIM1 = [7.8, 14.0, 5.4, 17.6]                                  # the thirty-seven: 30 / 32 / 22 / 16
FRAG_DB = 16.0                                                  # the pieces of Q in the open: one clarinet, close
UNDER_DB = 10.0                                                 # the same pieces carried under a sentence
LAST_D_DB = 17.0                                                # the four violas who take the last D (ruling 44)
SOLO_DB = 13.0                                                  # clarinet, flute and bassoons in S06
SEAM_FL_DB = 5.0                                                # the flute's last B4: what c3 (FL_DB) joins to
S06_DB = 12.0                                                   # the river's accompaniment (37 players' level)
PIZZ_DB = 8.0                                                   # the plucked figure
# Room for the voice, made by orchestration: inside a choir the weight is moved down. A row plays a softer
# dynamic (a darker tone) at a compensating or lower level: (dynamic offset, gain_db). The choir's level is
# then restored by its trim, so the low members carry the share.
SHADE = {"violins1": (-0.14, -8.0), "violins2": (-0.08, 1.0), "violas": (0.0, 7.0), "cellos": (0.0, 4.0),
         "basses": (0.0, 2.0), "f2": (-0.08, -7.0), "o2": (-0.05, -4.0), "o1": (-0.04, -3.0), "f1": (-0.03, -2.0),
         "c1": (0.0, 2.0), "c2": (0.0, 2.0), "b1": (0.0, 2.0), "b2": (0.0, 2.0),
         "h1": (-0.06, -3.0), "h2": (-0.06, -3.0), "h3": (-0.06, -3.0), "h4": (0.0, 4.0), "t1": (0.0, 4.0), "t2": (0.0, 4.0)}
# Register, moved down under the voice: both clarinets hold A3 (the chalumeau), the second oboe A4.
LOWER = {"c1": 57, "c2": 57, "o2": 69}


TUNE = {("cellos", 50, 171.25): 14.0, ("cellos", 46, 192.188): 20.0, ("basses", 38, 217.5): -18.0, ("basses", 33, 247.5): 16.0}


def said(sid):
    return next((a, b) for a, b, i in spoken() if i == sid)


def leaning(base, lean=0.035, lo=None, hi=None):
    """A dynamic curve in film seconds that leans in every gap of the voice and stands back under the words."""
    lo, hi = base[0][0] if lo is None else lo, base[-1][0] if hi is None else hi
    pts = list(base)
    sp = [s for s in spoken()]
    for (a0, a1, _), (b0, b1, _) in zip(sp, sp[1:]):
        if a1 < lo or b0 > hi or b0 - a1 < 1.2:                       # the storyteller's commas are not gaps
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
    pitch = LOWER.get(kw.get("voice"), pitch)
    add, shade = SHADE.get(kw.get("voice"), SHADE.get(inst, (0.0, 0.0)))
    if voice:
        kw["voice"] = voice
    g = trims[CH.index(choir)] + kw.pop("gain_db", 0.0) + shade
    if inst in WINDS:
        sustain(o, inst, pitch, t0, t1 - t0, cut(curve, t0, t1 - t0, add), gain_db=g, tag=tag, **kw)
    else:
        if players > 1 or not inst.startswith("solo"):
            kw.setdefault("players", players)
        o.note(inst, pitch, t0, t1 - t0, cut(curve, t0, t1 - t0, add), "sus", attack=attack, release=release,
               gain_db=g, tag=tag, **kw)


E_ROWS = {"hp": ("harp", 76, 0.0), "hp4": ("harp", 64, 0.008), "hp8": ("harp", 88, 0.012), "vb": ("vibraphone", 76, 0.0),
          "vb4": ("vibraphone", 64, 0.0), "ce": ("celesta", 88, 0.0), "gl": ("glockenspiel", 88, 0.0)}
E_LESS = {"hp8": -3.0, "ce": -3.0, "gl": -5.0}                  # the octave above the voice's band is kept thin


def struck(o, t, who, level, trim, first=False, **kw):
    """The E choir, struck once: who is a string of voices from E_ROWS, e.g. "hp vb"."""
    for v in who.split():
        inst, pitch, late = E_ROWS[v]
        more = {} if first else dict(cont=True)
        late = 0.0 if kw.get("hit") else late                         # a hit is written on its frame
        o.note(inst, pitch, t + late, 2.5, level, "sus", voice=v, gain_db=trim + E_LESS.get(v, 0.0), tag="belief",
               **more, **kw)


def figure(o, t, root, d, low=5, high=3, off=4, pick=True, six=False, gain=PIZZ_DB):
    """The plucked figure, one bar from t on `root` (midi, the octave of D3): basses in octaves on the first
    beat, cellos on the third, and an eighth before the next bar line. six=True: the 6/8 form, the two halves
    of the bar and no pick-up."""
    fix = {}                                                          # (third pass: plucked notes are tuned one by one, TUNE)
    o.note("basses", root - 12, t, 1.6, d, "pizz", players=low, tag="R", voice="r.pz", gain_db=gain)
    if high:
        o.note("basses", root, t, 1.4, d - (0.16 if root == 46 else 0.08), "pizz", players=high, tag="R", voice="r.pz8",
               gain_db=gain, **fix)
    if six:
        o.note("basses", root, t + 3 * e8, 1.2, d - 0.08, "pizz", players=max(1, low - 1), tag="R", voice="r.pz4",
               gain_db=gain, **fix)
        return
    if off:
        o.note("cellos", root, t + 2 * q, 1.2, d - 0.05, "pizz", players=off, tag="R", voice="r.pc", gain_db=gain)
        if pick:
            o.note("cellos", root, t + 3.5 * q, 0.8, d - 0.11, "pizz", players=max(2, off - 1), tag="R", voice="r.pc",
                   gain_db=gain)


def build(orch):
    o = orch
    k0 = len(o.notes)
    # =================================================================== S04: the hundred (143.0 to 195.5)
    t_k = RANGE[0]                                                    # 143.0    the last D, under Shot K
    t_lift = ev("m-d-held")[0]                                        # 145.0    the camera lifts
    t_d = snap(ev("m-belief-chord-0")[0])                             # 153.167  strings, D (the blue lamps)
    t_f = snap(ev("m-section-orange")[0])                             # 160.0    brass, F
    t_a = snap(ev("m-section-green")[0])                              # 162.0    woodwinds, A
    t_e = snap(ev("m-section-amber")[0])                              # 162.75   harp and keys, E
    t_r = ev("m-theme-r")[0]                                          # 170.0    the ground
    t_close = bar_to_s(79) + 0.5                                      # 195.5    the closing cycle, displaced
    t_strike = ev("m-strike")[0]                                      # 205.5
    assert ev("m-last-d")[0] < t_k < t_lift < t_d and abs(t_r - bar_to_s(69)) < 1e-9
    assert abs(t_close + 4 * 4 * q - t_strike) < 1e-9, "R's fourth bar must end on the strike"
    assert t_d < t_f < t_a < t_e < t_r

    # one dynamic for the whole chord: p throughout (the level is the trim's), a little more by the cut. In the
    # gaps of the voice the chord stands back a step: the gaps belong to the clarinet
    # (third pass: the blue lamps are an arrival. The chord opens a step over its level in the half second the
    # voice leaves it, and settles under "Fifty-five of them ...")
    m4 = leaning(lean=-0.03, base=[(t_k, 0.26), (t_d, 0.28), (t_d + 0.9, 0.34), (t_d + 2.2, 0.31), (t_f, 0.29), (t_e + 2.0, 0.31),
                                   (177.5, 0.33), (187.5, 0.35), (191.5, 0.35), (t_close, 0.35), (t_strike, 0.35)])
    # (Score supervisor, second pass.) Measured on the assembled score, the chord stood 9.2 LU under "Ask at how
    # many of the hundred curbs you'd be seeing it." and 8.6 under "First, the price." (the limit is 10): it
    # stands back a further step under those two sentences, and the hanging E of the question falls sooner.
    for sid in ("N0403_4", "N0404_3", "N0501_1"):                     # (third pass: N0403_4 was 8.9 LU under)
        a, b = said(sid)
        m4 = sorted([p for p in m4 if not (a - 0.3 < p[0] < b + 0.2)] +
                    [(a - 0.3, _at(m4, a - 0.3)), (a + 0.1, _at(m4, a + 0.1) - 0.05), (b - 0.1, _at(m4, b - 0.1) - 0.05), (b + 0.2, _at(m4, b + 0.2))])
    rows = {(r[1], r[4].get("voice", r[1])): r for r in VOICING[100]}

    # THE LAST D (ruling 44; the thin passage "the-last-d"). Four violas take the D4 the reversed cue ends on,
    # from nothing, two seconds before Shot K is left: whatever c1's one player does with his note, the pitch
    # is never let go. The cellos put D3 under it as the camera lifts. Bowed through to the blue lamps, where
    # the four are covered by their section and stop.
    o.note("violas", 62, t_k, t_d + 1.2 - t_k, [(0, 0.05), (1.2, 0.20), (2.2, 0.27), (3.4, 0.22), (t_d - t_k - 2.6, 0.22), (t_d - t_k - 0.2, 0.18),
                                                (t_d + 1.2 - t_k, 0.08)], "sus", players=4, attack=1.2, release=1.2, tag="belief", voice="last.va", gain_db=LAST_D_DB)
    # strings: the low D under the lift; the D opens downward and upward when the blue lamps take colour
    # (third pass: the D stands at the level the supervisor found for N0401, and draws back in the last two
    # seconds before the lamps, so that what opens at 153.167 opens out of less)
    low = [(t_k, 0.30), (t_lift + 2.5, 0.35), (t_d - 4.2, 0.35), (t_d - 3.4, 0.31), (t_d - 0.2, 0.24)] + [p for p in m4 if p[0] >= t_d]
    held(o, rows["cellos", "cellos"], t_lift, t_close, low, TRIM0, attack=0.8, voice="close.vc", grow=2.0)
    held(o, rows["basses", "basses"], t_d, t_r - 0.35, m4, TRIM0, attack=0.6, release=0.7, grow=1.2, players=5)
    held(o, rows["violas", "violas"], t_d, t_close, m4, TRIM0, attack=0.5, voice="mid.va", grow=0.9)
    held(o, rows["violins2", "violins2"], t_d + 0.45, t_close, m4, TRIM0, attack=0.5, voice="top.v2", grow=0.9)
    held(o, rows["violins1", "violins1"], t_d + 0.95, t_close + 0.3, m4, TRIM0, attack=0.7, release=1.0, grow=1.2)

    # brass on F. The three upper horns stay for the first bar of the closing (D minor: their F is its third).
    for v in ("h1", "h2", "h3"):
        held(o, rows["horn", v], t_f, t_close + 2.5, m4, TRIM0, grow=0.8)
    for inst, v in (("horn", "h4"), ("trombone", "t1"), ("trombone", "t2")):
        held(o, rows[inst, v], t_f, t_close - 0.1, m4, TRIM0, grow=0.8)

    # woodwinds on A; they leave from the top, a bar at a time, once the ground is bowed
    t_echo = bar_to_s(78)                                             # 192.5: the tag still turning
    assert t_echo - said("N0501_1")[1] >= 0.25
    for inst, v, t1 in (("flute", "f2", t_echo - 0.6), ("oboe", "o2", t_close - 0.1), ("flute", "f1", t_close + 2.4),
                        ("oboe", "o1", t_close + 2.4), ("clarinet", "c1", t_close + 5.0),
                        ("bassoon", "b1", t_close + 4.9)):
        held(o, rows[inst, v], t_a, t1, m4, TRIM0, grow=0.8)

    # ---- Q in pieces. The second clarinet leaves the chord to ask and comes back. The storyteller leaves no
    # gaps here, so a piece begins on the heel of a sentence and is carried under the next (under, under8).
    frag = dict(voice="c2", tag="Q", gain_db=FRAG_DB, lean=0.0, pan=-0.2)
    under = dict(frag, gain_db=UNDER_DB)
    c2row, b2row = rows["clarinet", "c2"], rows["bassoon", "b2"]
    t_fall = bar_to_s(68, 2)                                          # 168.125: on the heel of "... no way of knowing which."
    assert 0.0 <= t_fall - said("N0402_3")[1] < 0.3
    low8 = dict(voice="b2", tag="Q", gain_db=FRAG_DB - 1.0, lean=0.0, pan=0.19)   # the second bassoon, an octave below
    under8 = dict(low8, gain_db=UNDER_DB - 1.0)
    held(o, c2row, t_a, t_fall - 0.55, m4, TRIM0, grow=0.8)
    held(o, b2row, t_a, t_fall - 0.55, m4, TRIM0, grow=0.8)
    fall = [(0, 0.40), (0.9, 0.48), (2, 0.38), (3, 0.32), (4.6, 0.16)]
    phrase(o, "clarinet", [(62, 2), (57, 2.6)], t_fall, q, dyn=fall, first_attack=0.12, last_release=0.4, **under)
    phrase(o, "bassoon", [(50, 2), (45, 2.6)], t_fall, q, dyn=fall, first_attack=0.12, last_release=0.4, **under8)
    t_leap = bar_to_s(71, 4)                                          # 176.875; the F on the bar line, 177.5
    held(o, c2row, snap(t_fall + 4.6 * q + 0.3), t_leap, m4, TRIM0)
    held(o, b2row, snap(t_fall + 4.6 * q + 0.3), t_leap, m4, TRIM0)
    # the leap: its own A3 rises to F4 on the heel of "... to buy or to leave."
    assert 0.1 <= t_leap - said("N0403_2")[1] < 0.3
    r1 = said("N0403_4")[1]                                           # "That's your eighty-five." ends
    leap = [(0, 0.38), (1, 0.46), (1.8, 0.40), (2.6, 0.30), (4.0, 0.26), ((r1 - t_leap) / q + 0.4, 0.12)]
    phrase(o, "clarinet", [(57, 1), (65, (r1 - t_leap) / q - 1 + 0.4)], t_leap, q, join=True, cont=True, dyn=leap,
           last_release=0.5, **dict(under, gain_db=UNDER_DB - 1.5))
    phrase(o, "bassoon", [(45, 1), (53, (r1 - t_leap) / q - 1 + 0.4)], t_leap, q, join=True, cont=True, dyn=leap,
           last_release=0.5, **dict(under8, gain_db=UNDER_DB - 2.5))
    # all four notes, twice as fast, bassoon and clarinet in octaves, while the printed rule stands to be read
    t_four = bar_to_s(76)                                             # 187.5
    assert t_four - said("N0404_3")[1] >= 0.09
    for row in (c2row, b2row):                                        # back in the chord under the rule
        held(o, row, snap(r1 + 1.2), t_four - 0.5, m4, TRIM0, grow=1.0)
    four = [(50, 2), (45, 2), (53, 3), (52, 9)]                       # D3 A2 F3 E3 ... the E to 192.5
    hair = [(0, 0.38), (2, 0.42), (4, 0.46), (6, 0.48), (7, 0.44), (9, 0.26), (9.6, 0.17), (14, 0.15), (16, 0.10)]
    phrase(o, "bassoon", four, t_four, q / 2, dyn=hair, first_attack=0.10, last_release=0.6, **low8)
    phrase(o, "clarinet", [(p + 12, b) for p, b in four], t_four, q / 2, dyn=[(b, v - 0.04) for b, v in hair],
           first_attack=0.12, last_release=0.6, **frag)
    # the second flute, alone over the turning tag, says the last two notes again, an octave higher
    phrase(o, "flute", [(77, 1), (76, 2.4)], t_echo, q, art="vib", voice="f2", tag="Q", gain_db=FRAG_DB + 2.0, lean=0.0,
           dyn=[(0, 0.38), (1, 0.46), (1.6, 0.40), (3.4, 0.10)], first_attack=0.15, last_release=0.6)
    for row in (c2row, b2row):                                        # and back to the A for the closing
        held(o, row, t_echo + 1.0, t_close + (5.0 if row is c2row else 4.9), m4, TRIM0, grow=1.0)

    # the E choir: on the frame the amber lamps take colour; then the third beat of the bar, a different hand
    # each time. No strike under the two printed lines of the rule (bars 74, 75) or under "the price" (77).
    struck(o, t_e, "hp hp4 hp8 vb ce gl", _at(m4, t_e) + 0.06, TRIM0[3], first=True, hit=True)
    E_S04 = {67: "hp vb4", 68: "hp vb ce", 69: "hp4 vb", 70: "hp vb hp8", 71: "hp4 vb4", 72: "hp vb gl", 73: "hp4 vb",
             76: "hp hp4 vb ce", 78: "hp vb hp8"}
    for bar, who in E_S04.items():
        t = bar_to_s(bar, 3)
        struck(o, t, who, _at(m4, t), TRIM0[3])
    struck(o, t_close, "hp hp4 vb", 0.36, TRIM0[3])                   # the closing's first bass note
    struck(o, t_close + 2.5, "hp hp4", 0.30, TRIM0[3])                # 198.0, as the blue figure of the plate lights

    # ------------------------------------------------------------ the plucked figure: on D, then Theme R
    for bar in range(63, 69):                                         # 155.0 to 170.0: the floor stands on D
        d = 0.28 + 0.012 * (bar - 63)
        figure(o, bar_to_s(bar), 50, d, low=3, high=0 if bar < 65 else 2, off=3, pick=bar >= 64)
    ground = [p for p, _ in R_MINOR["bass"]]                          # D3 C3 Bb2 A2
    # two cycles; then it hesitates: A (187.5, under the four notes), B flat on the cut to the tag (190.0: the
    # question's hanging E stands a tritone over it), A again (192.5)
    steps = ground + ground + [ground[2], ground[3]]
    assert abs(t_r + len(steps) * 4 * q - bar_to_s(79)) < 1e-9
    for i, p in enumerate(steps):                                     # 170.0: as the stones are laid, it walks
        figure(o, t_r + i * 4 * q, p, 0.36 + 0.010 * i, pick=i < len(steps) - 1)
    # ... and walks into the closing (ruling 32, approach). The bar before it is 4.8 beats long: after the A of
    # its third beat (193.75) the ground is walked backwards, B flat, C, and the closing's bowed D is the fourth
    # step, arriving a little soon (a quarter, a quarter, then 0.5 s)
    for t, p, d in ((bar_to_s(78, 4), 46, 0.40), (bar_to_s(78, 5), 48, 0.44)):   # 194.375 B flat, 195.0 C
        o.note("basses", p - 12, t, 1.0, d, "pizz", players=5, tag="R", voice="r.pz", gain_db=PIZZ_DB)
        o.note("cellos", p, t, 0.9, d - 0.05, "pizz", players=4, tag="R", voice="r.pc", gain_db=PIZZ_DB)

    # =================================================================== S05: the closing (195.5 to 205.5)
    b4 = t_close + 12 * q                                             # 203.0: the fourth bar
    c5 = [(t_close, 0.40), (b4, 0.40), (b4 + 0.4, 0.41), (t_strike - 0.15, 0.50)]
    dyn_b = [((t - t_close) / q, v) for t, v in c5]
    CL = TRIM0[0] - 3.5                                               # the closing's strings: the chord's level
    phrase(o, "cellos", R_MINOR["bass"], t_close, q, dyn=dyn_b, voice="close.vc", join=True, tag="R", lean=0.02,
           last_release=0.2, gain_db=CL + 3.0)
    phrase(o, "basses", [(p - 12, b) for p, b in R_MINOR["bass"]], t_close, q, dyn=dyn_b, voice="close.cb", tag="R",
           first_attack=0.3, lean=0.02, last_release=0.2, gain_db=CL + 2.0)
    phrase(o, "violas", [(57, 10), (55, 2), (57, 4)], t_close, q, dyn=dyn_b, voice="mid.va", join=True, tag="R",
           lean=0.0, last_release=0.2, gain_db=CL + 2.0)
    phrase(o, "violins2", [(65, 4), (64, 4), (62, 6), (61, 2)], t_close, q, voice="top.v2", join=True, tag="R",
           dyn=[(b, v - 0.06) for b, v in dyn_b[:2]] + [(12.6, 0.38), (13.8, 0.45), (14.2, 0.50), (16, 0.50)], lean=0.0,
           last_release=0.2, gain_db=CL)
    o.note("violins1", 81, t_close, 10.0, [(0, 0.08), (1.2, 0.13), (6.6, 0.13), (7.5, 0.17), (9.9, 0.42)], "trem", players=10,
           attack=0.8, release=0.2, tag="harm", voice="trem", gain_db=CL - 3.0)
    # the figure in quarters: four violas tick the middle voice; in the fourth bar the cellos tick the bass
    mid = [57] * 10 + [55] * 2 + [57] * 4
    for i, p in enumerate(mid):
        d = 0.22 + 0.006 * i + (0.04 * (i - 11) if i > 11 else 0.0) + (0.03 if i % 4 == 0 else 0.0)
        o.note("violas", p, t_close + i * q, 0.3, min(0.48, d), "spic", players=4, tag="R", voice="tick.va", gain_db=CL + 3.0,
               cents=22.0 if i == 6 else 0.0)                         # that desk's sample measures 30 cents flat (199.25)
        if i >= 12:
            o.note("cellos", 45, t_close + i * q, 0.3, min(0.48, d + 0.04), "spic", players=4, tag="R", voice="tick.vc",
                   gain_db=CL + 3.0)
    # the last two beats: the ticks break into eighths, violas and cellos together: the arrival (ruling 32)
    for k in (14, 15):
        o.note("violas", 57, t_close + (k + 0.5) * q, 0.25, 0.40 + 0.03 * (k - 13), "spic", players=4, tag="R", voice="tick.va",
               gain_db=CL + 3.0)
        o.note("cellos", 45, t_close + (k + 0.5) * q, 0.25, 0.42 + 0.03 * (k - 13), "spic", players=4, tag="R", voice="tick.vc",
               gain_db=CL + 3.0)
    # two trombones inside the bass; the third from the B flat
    tb = [((t - t_close) / q, v - 0.12) for t, v in c5]
    phrase(o, "trombone", R_MINOR["bass"], t_close, q, dyn=tb, voice="t1", tag="R", first_attack=0.3, lean=0.0,
           last_release=0.2, anticipate=0.03, gain_db=3.0)
    phrase(o, "trombone", R_MINOR["bass"], t_close, q, dyn=tb, voice="t2", tag="R", first_attack=0.35, lean=0.0,
           last_release=0.2, pan=0.46, anticipate=0.03, gain_db=3.0)
    phrase(o, "trombone", R_MINOR["bass"][2:], t_close + 8 * q, q, dyn=[(0, 0.16), (4, 0.22), (8, 0.40)], voice="t3",
           tag="R", first_attack=0.4, lean=0.0, last_release=0.2, pan=0.40, anticipate=0.03, gain_db=3.0)
    # the fourth bar: the dominant grows from inside. Horns add its open fifth; a drum under it.
    for v, p, pan in (("h1", 64, None), ("h2", 57, -0.28), ("h3", 64, -0.42), ("h4", 52, -0.38)):
        kw = dict(pan=pan) if pan is not None else {}
        o.note("horn", p, b4 + 0.1, 2.35, [(0, 0.14), (1.2, 0.30), (2.3, 0.48)], "sus", voice=v, attack=0.4,
               release=0.2, tag="harm", gain_db=3.0, **kw)
    for v, pan in (("b1", None), ("b2", 0.19)):                       # the bassoons, silent for the B flat, come back on the root
        kw = dict(pan=pan) if pan is not None else {}
        o.note("bassoon", 45, b4 + 0.05, 2.4, [(0, 0.20), (1.2, 0.34), (2.3, 0.48)], "sus", voice=v, attack=0.3,
               release=0.2, tag="harm", gain_db=3.0, **kw)
    for t, d in ((b4, 0.26), (b4 + 2 * q, 0.38), (b4 + 3 * q, 0.48)):  # 203.0, 204.25 (with the C sharp), 204.875
        o.note("timpani", 45, t, 1.2, d, "sus", tag="gate", voice="dom", damp=0.6, gain_db=2.0)

    # =================================================================== the strike (205.5), on the frame
    sfz = [(0, 0.75), (0.25, 0.70), (0.6, 0.55)]
    blow = [("basses", 26, dict(players=2)), ("basses", 38, dict(players=3)), ("cellos", 38, dict(players=6)),
            ("violas", 50, dict(players=4)), ("violas", 62, dict(players=4)), ("violins2", 62, dict(players=10)),
            ("violins1", 74, dict(players=11)),
            ("horn", 65, {}), ("horn", 65, dict(pan=-0.28)), ("horn", 65, dict(pan=-0.42)), ("horn", 53, dict(pan=-0.38)),
            ("trombone", 50, {}), ("trombone", 45, dict(pan=0.46)), ("trombone", 38, dict(pan=0.40)), ("tuba", 38, {}),
            ("bassoon", 45, {}), ("bassoon", 45, dict(pan=0.19)), ("clarinet", 69, {}), ("clarinet", 69, dict(pan=-0.2)),
            ("oboe", 69, {}), ("oboe", 81, dict(pan=0.16)), ("flute", 69, dict(pan=-0.08)), ("flute", 81, {})]
    for i, (inst, p, kw) in enumerate(blow):
        lift = 5.0 if i < 7 else 3.5                                 # strings carry the weight of the blow
        o.note(inst, p, t_strike, 0.6, sfz, "sus", hit=True, voice=f"blow{i}", release=0.25, tag="gate",
               gain_db=lift, **kw)
    for inst, p, n in (("basses", 38, 8), ("cellos", 38, 10), ("violas", 50, 12), ("violins2", 62, 16), ("violins1", 74, 18)):
        o.note(inst, p, t_strike, 0.4, 0.75, "spic", hit=True, players=n, tag="gate", voice="bite", gain_db=1.0,
               cents=-18.0 if inst == "cellos" else -12.0 if inst.startswith("violins") else 0.0)   # as measured
    for v in ("hp", "hp8", "vb", "ce", "gl"):
        inst, p, _ = E_ROWS[v]
        damp = dict(damp=0.5) if v in ("hp8", "gl") else {}           # the two who are among the sixty-three
        o.note(inst, p, t_strike, 0.7, 0.70, "sus", hit=True, voice=v, tag="gate", gain_db={"vb": 17.0, "hp": 13.0, "ce": 11.0}.get(v, -1.0), **damp)   # (third pass: +2; the ring stood 5 dB under its share in the decay)
    o.note("timpani", 38, t_strike, 3.0, 0.75, "sus", hit=True, tag="gate", damp=2.0, gain_db=4.0)
    o.note("bass_drum", 36, t_strike, 2.0, 0.68, "sus", hit=True, tag="gate", gain_db=3.0)
    o.note("tam_tam", 36, t_strike, 1.6, 0.50, "sus", hit=True, tag="gate", damp=1.9, gain_db=1.0)     # gone by 209.0

    # =================================================================== the thirty-seven (205.5 to 242.75)
    t_dor = ev("m-dorian")[0]                                         # 232.5: S06, the Dorian, 6/8
    t_s06 = bar_to_s(97)                                              # 240.0: the cellos' D becomes the ground
    t_out = ev("pull-back")[0]                                        # 242.75: the chord has gone when the camera steps back
    t_back = ev("after-strike")[1]                                    # 211.5: the voice returns
    assert abs(t_dor - bar_to_s(94)) < 1e-9 and t_s06 < t_out < t_s06 + 3.0
    m5 = [(t_strike, 0.25), (t_back, 0.25), (220.0, 0.27), (t_dor, 0.27), (t_s06 - 2.0, 0.26), (t_s06, 0.24), (t_out - 1.1, 0.20), (t_out, 0.05)]
    # "... it's only eleven of these curbs": the b of curbs is the faintest consonant of the sequence (the
    # recogniser hears "curves" over anything). The chord breathes out under the word, the question's E has
    # ended, and the floor waits a beat.
    w0, w1 = said("N0504_1")[1] - 0.9, said("N0504_1")[1] + 0.25
    m5 = sorted([p for p in m5 if not (w0 - 0.6 < p[0] < w1 + 0.5)] +
                [(w0 - 0.6, _at(m5, w0 - 0.6)), (w0, _at(m5, w0) - 0.15), (w1, _at(m5, w1) - 0.15), (w1 + 0.5, _at(m5, w1 + 0.5))])
    pulse = snap(ev("blue-pulse")[0])                                 # "Only eleven of them are sound"
    m5s = sorted([p for p in m5 if not (pulse - 0.1 < p[0] < pulse + 1.3)] +
                 [(pulse - 0.05, _at(m5, pulse)), (pulse + 0.35, 0.40), (pulse + 0.7, 0.38), (pulse + 1.3, _at(m5, pulse + 1.3))])
    t_ak = bar_to_s(91, 3)                                            # 226.25: A F E, on the heel of "... thirty out of a hundred."
    t_bg = t_dor                                                      # 232.5: B G, the Dorian's first frame; close on the lamp
    t_ca = bar_to_s(96)                                               # 237.5: C A
    t_f2 = bar_to_s(88, 3)                                            # 218.75: the fall again, on the heel of "... not at any of them."
    assert 0.15 <= t_ak - said("N0503_4")[1] < 0.4 and 0.0 <= t_f2 - said("N0503_2")[1] < 0.3
    for row in VOICING[37]:
        choir, inst = row[0], row[1]
        v = row[4].get("voice")
        if choir == "harp_keys_percussion":
            continue                                                  # they were struck with the blow, and ring
        if inst == "cellos":                                          # these four go on: the D becomes the ground
            held(o, row, t_strike, t_s06, m5s, TRIM1, voice="r.vc", release=0.1)
        elif inst == "violas":                                        # and two of these four keep their D4
            held(o, row, t_strike, t_s06, m5s, TRIM1, voice="va.up", release=0.1)
        elif inst == "basses":                                        # they put down their bows before the voice returns
            held(o, row, t_strike, t_back - 0.3, m5s, TRIM1, release=1.0)
        elif choir == "strings":
            held(o, row, t_strike, t_out, m5s, TRIM1, release=1.2)
        elif v in ("c2", "b2"):                                       # the two who ask
            held(o, row, t_strike, t_f2 - 0.5, m5, TRIM1)
            held(o, row, snap(t_f2 + 5 * q + 0.3), t_ak, m5, TRIM1)   # then they ask, three times, and do not come back
        else:
            held(o, row, t_strike, t_out - (0.0 if inst in ("horn", "trombone") else 0.3), m5, TRIM1)
    # The question begins again among the thirty-seven: the fall (D A) under "That leaves thirty-seven"; then
    # Q's leap, three times, each a step higher, all carried under the narrator: A F and its step down E (the
    # luck you felt); B G, the first B natural, on the first frame of the Dorian (close on the lamp that will
    # not quite go out); C A, a major sixth (you can't have a quarter of a car). The last D is never given.
    afe = [(0, 0.36), (1, 0.44), (2, 0.46), (3, 0.40), (4.4, 0.34), (5.6, 0.12)]
    bg = [(0, 0.36), (2, 0.46), (3, 0.44), (4.4, 0.36), (6.4, 0.14)]
    ca = [(0, 0.36), (2, 0.46), (3, 0.44), (4.0, 0.34), (5.6, 0.12)]
    fall2 = [(0, 0.38), (0.9, 0.46), (2, 0.38), (3.4, 0.30), (5, 0.16)]
    for inst, down, kw in (("clarinet", 0, under), ("bassoon", 12, under8)):
        phrase(o, inst, [(62 - down, 2), (57 - down, 3)], t_f2, q, dyn=fall2, first_attack=0.12, last_release=0.4, **kw)
        phrase(o, inst, [(57 - down, 1), (65 - down, 2), (64 - down, 2.6)], t_ak, q, join=True, cont=True, dyn=afe,
               last_release=0.5, **kw)
        phrase(o, inst, [(59 - down, 2), (67 - down, 4.4)], t_bg, q, first_attack=0.14, dyn=bg, last_release=0.6, **kw)
        phrase(o, inst, [(60 - down, 2), (69 - down, 3.6)], t_ca, q, first_attack=0.14, dyn=ca, last_release=0.6, **kw)
    # the figure again, on D, by the three basses
    curbs = said("N0504_1")[1]
    for bar in range(86, 94):                                         # 212.5 to 232.5
        if not (-0.6 < bar_to_s(bar) - curbs < 0.3):                  # the floor waits a beat under "curbs"
            figure(o, bar_to_s(bar), 50, 0.28, low=2, high=0, off=0, gain=PIZZ_DB + 3.0)
        o.note("basses", 50, bar_to_s(bar, 3), 1.2, 0.22, "pizz", players=1, tag="R", voice="r.pz4", gain_db=PIZZ_DB + 3.0)
        if bar % 2:                                                   # the pick-up, every other bar
            o.note("basses", 50, bar_to_s(bar, 4.5), 0.8, 0.16, "pizz", players=1, tag="R", voice="r.pz4", gain_db=PIZZ_DB + 3.0)
    # the E, on the heel of a sentence
    # (none after "curbs": the E waits with the floor; it is struck again a bar earlier, after "thirty")
    for sid, who, less in (("N0503_1", "hp vb", 0.0), ("N0503_2", "hp hp4 ce", 0.0), ("N0503_4", "hp4 vb", -1.0),
                           ("N0504_2", "hp ce", -2.0)):
        t = snap(said(sid)[1] + 0.27)
        struck(o, t, who, _at(m5, t) + 0.02, TRIM1[3] + less)

    # =================================================================== S06: ten thousand (232.5 to 265.0)
    r_dor = to_mode(R_MINOR["bass"], "dorian")                        # D3 C3 B2 A2
    r6 = [(p, 6) for p, _ in r_dor]
    bars = lambda b: (b - 97) * 6                                     # eighths from 240.0 to the start of a bar
    g_vc = TRIM1[0] + SHADE["cellos"][1]                              # the level the four cellos already hold
    d_vc = _at(m5s, t_s06)
    # (third pass: the last C ends on the seam, 265.0, where c3's four cellos now take the same C3 by a slur
    # (its "r.vc" at +9 dB and 0.24); it falls to 0.15 at this trim, which is that level)
    phrase(o, "cellos", r6 + r6 + [(50, 6), (48, 6)], t_s06, e8, voice="r.vc", join=True, tag="R", players=4, gain_db=g_vc,
           dyn=[(0, d_vc), (3, 0.32), (bars(100), 0.34), (bars(101), 0.32), (bars(101) + 3, 0.24), (bars(103), 0.26),
                (bars(104), 0.26), (bars(105), 0.34), (bars(106), 0.32), (bars(106) + 6, 0.15)], lean=0.02, last_release=0.15)
    # the 6/8 figure: the basses pluck the two halves of the bar, from the bar the Dorian begins. Three bars on
    # D, close on the lamp; then with the ground
    for bar in range(94, 97):
        figure(o, bar_to_s(bar), 50, 0.27, low=2, high=1 if bar > 94 else 0, six=True, gain=PIZZ_DB + 3.0)
    for i, bar in enumerate(range(97, 107)):
        p = r_dor[i % 4][0]
        d = 0.28 if bar < 101 else 0.24
        figure(o, bar_to_s(bar), p, d, low=2, high=1, six=True, gain=PIZZ_DB + 3.0)
    # violas, divided: the held fifth, with the lower desk moving A A G A
    phrase(o, "violas", [(62, 12), (62, 9)], t_s06, e8, voice="va.up", tag="harm", players=2, slur=True, gain_db=S06_DB,
           join=True, dyn=[(0, 0.16), (4, 0.35), (18, 0.35), (21, 0.16)], last_release=0.3, lean=0.0)
    phrase(o, "violas", [(57, 12), (55, 6), (57, 3)], t_s06, e8, voice="va.lo", tag="harm", players=2, gain_db=S06_DB,
           dyn=[(0, 0.10), (4, 0.35), (18, 0.35), (21, 0.16)], first_attack=0.5, last_release=0.3, lean=0.0)
    # second violins take the fifth over a bar before the violas begin to run, and keep it to the cut
    t_run = t_s06 + 21 * e8                                           # 248.75: beat 4 of bar 100
    t_go = snap(ev("lights-let-go")[0])                               # 248.5: the frame the lights let go
    assert 0.2 < t_run - t_go < 0.3
    bed = [(0, 0.06), (6, 0.28), (bars(101) - 6, 0.29), (bars(101) - 3, 0.20), (bars(105) - 8, 0.20), (bars(105) - 5, 0.30), (bars(107) - 6, 0.22)]
    phrase(o, "violins2", [(62, 12), (62, 12), (62, 12), (62, 12), (62, 6)], t_s06 + 6 * e8, e8, voice="bed.up", tag="harm",
           players=3, gain_db=S06_DB, dyn=bed, first_attack=0.7, last_release=0.8, lean=0.0)
    phrase(o, "violins2", [(57, 12), (55, 6), (57, 12), (55, 6), (57, 18)], t_s06 + 6 * e8, e8, voice="bed.lo", tag="harm",
           players=3, gain_db=S06_DB, dyn=bed, first_attack=0.7, last_release=0.8, lean=0.0)
    # the lights let go: a rolled chord from the frame, and the running eighths come out of it
    for i, p in enumerate((38, 50, 57, 62)):
        o.note("harp", p, t_go + 0.06 * i, 2.0, 0.30 + 0.03 * i, "sus", voice="run", tag="W", gain_db=S06_DB - 2.0,
               hit=(i == 0), tight=True)
    fig = {100: [None, None, None, 65, 69, 65], 101: [50, 57, 62, 65, 69, 65], 102: [48, 57, 62, 65, 69, 65],
           103: [50, 55, 59, 62, 67, 62], 104: [45, 57, 62, 65, 69, 65], 105: [50, None, None, 59, None, None],
           106: [48, None, None, 57, None, None]}
    for bar, notes in fig.items():
        for i, p in enumerate(notes):
            if p is None:
                continue
            t = bar_to_s(bar) + i * e8
            x = (t - t_run) / (bar_to_s(105) - t_run)                 # 0 at the first eighth, 1 where the running ends
            swell = 0.30 + 0.12 * min(1.0, x / 0.5) - (0.16 * (x - 0.65) / 0.35 if x > 0.65 else 0.0)
            swell = max(0.22, swell) - (0.06 if 101 <= bar <= 104 else 0.0)   # under the two lines the harp is a murmur
            accent = 0.03 if i in (0, 3) else 0.0
            o.note("harp", p, t, 1.6, swell + accent, "sus", voice="run", tag="W", gain_db=S06_DB - 3.0, cont=(bar > 100 or i > 3))
            if bar <= 103:
                o.note("violas", p, t, 0.3, max(0.12, swell - 0.14) + accent, "spic", players=2, gain_db=S06_DB,
                       voice="va.up" if i % 2 == 0 else "va.lo", tag="W")
    # one horn holds the fifth degree through the running; a second covers its breaths
    h0 = bar_to_s(101)                                                # 250.0
    hn = [(h0, 0.08), (h0 + 1.6, 0.18), (h0 + 6.0, 0.22), (h0 + 7.5, 0.16), (h0 + 9.2, 0.05)]
    sustain(o, "horn", 57, h0, 9.2, cut(hn, h0, 9.2), voice="h1", tag="harm", breath_every=5.5, gain_db=S06_DB)
    sustain(o, "horn", 57, h0 + 0.4, 8.4, cut(hn, h0 + 0.4, 8.4, add=-0.03), voice="h2", tag="harm", pan=-0.28, gain_db=S06_DB,
            breath_every=5.5)

    # ---- Theme W and its mirror. The voice stops at 251.41; the picture and the orchestra are alone to 258.8.
    t_w = bar_to_s(101) + 4 * e8                                      # 251.667
    assert t_w - said("N0602_2")[1] >= 0.25
    phrase(o, "clarinet", [(W[0][0], 2), (W[1][0], 6)], t_w, e8, voice="w.cl", tag="W", gain_db=SOLO_DB + 6.0,
           dyn=[(0, 0.42), (1, 0.48), (2, 0.42), (4, 0.48), (6, 0.42), (8, 0.14)], first_attack=0.16,
           last_release=0.5, lean=0.0)
    # the mirror: Q, by two bassoons, entering as the clarinet reaches its G; its last D is not given
    mir = [(62, 3), (57, 3), (65, 4), (64, 3.2)]
    for v, pan, less in (("b1", None, 0.0), ("b2", 0.19, -2.0)):
        kw = dict(pan=pan) if pan is not None else {}
        phrase(o, "bassoon", mir, bar_to_s(102), e8, voice=v, tag="Q", gain_db=SOLO_DB + 1.0 + less,
               dyn=[(0, 0.32), (2, 0.42), (3, 0.38), (6, 0.44), (8, 0.48), (10, 0.42), (13.2, 0.12)], first_attack=0.15,
               last_release=0.5, lean=0.0, **kw)
    back = (said("N0603_1")[0] - bar_to_s(103)) / e8                  # the voice returns under the flute's D5 (9.1 eighths in)
    phrase(o, "flute", [(W[2][0] + 12, 4), (W[3][0] + 12, 2), (W[4][0] + 12, 6), BREATH], bar_to_s(103), e8, art="vib",
           voice="seam.fl", tag="W", gain_db=SOLO_DB - 2.0,
           dyn=[(0, 0.30), (2, 0.44), (4, 0.44), (6, 0.48), (7.5, 0.50), (back - 0.6, 0.46), (back + 0.8, 0.32), (12, 0.28)],
           first_attack=0.15, lean=0.0, breath=0.32)
    # seven first violins under the flute, at the unison, as the water levels
    phrase(o, "violins1", [(71, 4), (72, 2), (74, 5)], bar_to_s(103), e8, voice="w.v1", tag="W", players=7, gain_db=S06_DB - 5.0,
           dyn=[(0, 0.10), (3, 0.22), (6, 0.26), (8, 0.22), (11, 0.06)], first_attack=0.5, last_release=0.8, lean=0.0)
    # four violas put the chord's F and A under the tritone, for the voice to stand on
    for p, v in ((53, "va.lo"), (57, "va.up")):
        o.note("violas", p, bar_to_s(105) - 0.4, 5.4, [(0, 0.06), (1.2, 0.30), (3.4, 0.30), (5.4, 0.22)], "sus", players=2,
               attack=0.6, release=0.8, tag="harm", voice=v, gain_db=S06_DB)
    # The held B is written at the trim c3 continues it with (SEAM_FL_DB) and a higher dynamic, falling to
    # the level of c3's C5 (0.20 at that trim) by the bar line, so the join at 265.0 has no step in it.
    phrase(o, "flute", [(71, 12)], bar_to_s(105), e8, voice="seam.fl", tag="W", gain_db=SEAM_FL_DB,
           dyn=[(0, 0.40), (2, 0.44), (4, 0.40), (8, 0.32), (12, 0.20)], first_attack=0.2, last_release=0.15, lean=0.0)
    # the clarinet again, under the flute's D: A3, and Q's leap to F4
    phrase(o, "clarinet", [(57, 6), (65, 18)], bar_to_s(104), e8, voice="seam.cl", tag="Q", gain_db=SOLO_DB,
           dyn=[(0, 0.20), (3, 0.36), (5.5, 0.36), (7, 0.44), (9, 0.36), (12, 0.28), (18, 0.19), (24, 0.12)],
           first_attack=0.3, last_release=0.6, lean=0.0)
    # (Score supervisor, second pass.) Theme R begins as the stones are laid: its first plucked notes are a hit
    # (they sounded 9 ms before the frame).
    for n in o.notes[k0:]:
        if (abs(n["start"] - t_r) < 1e-4 or abs(n["start"] - t_f) < 1e-4) and n["art"] == "pizz":     # (third pass: and as the orange group lights; 15 ms early)
            n["x"]["hit"] = True
    # (third pass) Plucked notes whose sample measures more than 15 cents out, each re-rendered alone and dry
    # (out/tmp/c2/r3/pitch_pizz.py): (instrument, midi, start) -> cents.
    for n in o.notes[k0:]:
        c = TUNE.get((n["inst"], int(n["pitch"]), round(n["start"], 3)))
        if c and n["art"] == "pizz":
            n["x"]["cents"] = n["x"].get("cents", 0.0) + c
    # (Score supervisor, third pass.) The whole score against the voice; level only (themes.stand_back).
    _T.stand_back(o, k0, [
        (178.8, 180.2, -2.0, "N0403_4: 9.0 LU under (a quiet sentence)"),
        (193.7, 197.4, -1.5, "N0502_1: 9.5 LU under"),
    ])
