"""c01: the kerb, and the first four bars of the first telling.  0.0 to 32.5 s (bars 1 to 13).

This cue is the model for the others. Read it beside SCORE_PLAN.md, section "c01".

  0.0 - 11.0   Nothing. The film starts from the street.
 11.0          Theme Q, once, solo viola, senza vibrato, unaccompanied: D4 A3 F4 E4 D4.
               The theme's own rhythm (2, 2, 3, 1, 4) at one beat = 1.25 s, with one licence: the A gives up
               half a second, so the leap to F arrives half a second BEFORE "Look at it." and the line is spoken
               over the held F, as the script asks. The viola falls back under the three words and leans again
               after them.
 21.0          The last D. It is left hanging: it thins for five seconds and is never resolved by its player.
 22.5  bar 10  S02. Strings, D major, pianissimo: D3, A3 and the F sharp the theme has not earned, under the
               viola's D, which is now the root of somebody else's chord.
 25.0  bar 11  The viola section takes the soloist's D4 at the same pitch (the seam inside the cue) and begins
               Q in the major, one beat = 1.25 s: D4 (bar 11), A3 (bar 12), F sharp 4 (bar 13 ...).
               Pizzicato basses begin to walk. Harmony: D | D/F# | Gmaj7: no minor chord (HARM["first_telling"]).
 32.5          End of range. Held across the seam into c02: violas F#4 (voice "s02.q"), violins II D4 ("s02.v2"),
               violas G3 ("s02.va"), cellos B2 ("s02.vc"), all until 33.75. c02 continues each line on the same
               voice with join=True: E4 under the melody, and the A7 chord (C#4, G3, C#3) under it.

Levels: the viola is written pp to mp and trimmed up 9 dB (a close soloist; the tone stays soft). The strings
enter at pp and are at mezzo piano by bar 12 (the script's level for S02), with whole sections: second
violins 16, violas 6 and 6, cellos 10, five of the basses plucking. Nothing here is above the ceiling of S01 (0.40) or S02 (0.62).
"""
from themes import (HARM, Q, Q_MAJOR, SOLO_TRIM_DB, UNIT_S, bar_to_s, ev, events, phrase, seq, snap, walk)

ID = "c01"
RANGE = (0.0, 32.5)


def build(orch):
    # ---------------------------------------------------------------- S01: the question, alone
    t_q = ev("m-theme-q-viola")[0]                                   # 11.0
    look = next(n for n in events()["narration"] if n["id"] == "N0102")["t0"]     # "Look at it." 16.0
    beat = UNIT_S["2/2"]                                              # 1.25 s
    lead = 0.5                                                        # the leap is heard before the words
    a_len = (snap(look - lead) - (t_q + 2 * beat)) / beat            # the A's length in beats (1.6 at the lock)
    line = [(Q[0][0], 2), (Q[1][0], a_len), (Q[2][0], 3 + (2 - a_len)), (Q[3][0], 1), (Q[4][0], 4.4)]
    f_at = 2 + a_len                                                  # beats from the start to the F
    said = (look - t_q) / beat                                        # beats from the start to the first word
    phrase(orch, "solo_viola", line, t_q, beat, voice="q", tag="Q", vib=0, gain_db=SOLO_TRIM_DB,
           first_attack=0.14, last_release=1.6, lean=0.0, tight=True,
           dyn=[(0, 0.20), (0.9, 0.33), (2.0, 0.27),                  # D: a small swell, as a bow does
                (2.6, 0.31), (f_at - 0.1, 0.27),                      # A: lower, waiting
                (f_at + 0.35, 0.40),                                  # F: the leap, the loudest moment of S01
                (said, 0.34), (said + 0.45, 0.29), (said + 1.0, 0.29),    # under "Look at it."
                (said + 1.7, 0.36), (8.0, 0.30),                      # it leans once more, after the words
                (9.0, 0.27),                                          # E
                (9.4, 0.30), (10.2, 0.25), (11.4, 0.16), (12.4, 0.08)])   # D, left hanging, al niente

    # ---------------------------------------------------------------- S02, bars 10 to 13: one world, one section
    s02 = seq("S02")[0]                                               # 22.5
    b10, b11, b12, b13 = (bar_to_s(b) for b in (10, 11, 12, 13))
    assert b10 == s02
    q = UNIT_S["4/4"]
    h = HARM["first_telling"]
    # Three inner voices, each one line, tied where the harmony allows (no note is re-bowed for the bar line):
    #   violins II   F#4 (bars 10, 11) . D4 (bars 12 to 14.5)        the third on top, then the root
    #   violas, half A3 (bars 10, 11) . F#3 (bar 12) . G3 (13 to 14.5)
    #   cellos       D3 (bars 10 to 12) ................ B2 (13 to 14.5)
    # D | D | D/F# | Gmaj7. The last notes ring across the seam into c02 (to 33.75).
    # The hairpins follow the narrator: the strings lean in the gaps between sentences and stand back under
    # the words. gap = the middle of the silence between "It is clean." and "The miles are low." (31.26).
    said = [n for n in events()["narration"] if n["id"] == "N0202"][0]["sentences"]
    gap = ((said[0]["t1"] + said[1]["t0"]) / 2 - b10) / q            # in beats from bar 10 (14.0 at the lock)
    w0 = (said[0]["t0"] - b10) / q                                   # "It is clean." begins (11.2 beats)
    swell = [(0, 0.16), (2.6, 0.34), (4, 0.40), (8, 0.45), (w0 - 0.8, 0.45), (w0, 0.40), (gap - 0.7, 0.40),
             (gap, 0.53), (gap + 1.2, 0.46), (18, 0.44)]
    low = [(b, v - (0.08 if b >= 12 else 0.0)) for b, v in swell]     # the cellos' B2 speaks loudly: held back
    phrase(orch, "violins2", [(h[0][2][2], 8), (h[1][2][2], 10)], b10, q, dyn=swell, voice="s02.v2", tag="harm",
           players=16, first_attack=0.45, last_release=0.5, lean=0.0)
    phrase(orch, "violas", [(h[0][2][1], 8), (54, 4), (h[2][2][1], 6)], b10, q, dyn=swell, voice="s02.va", tag="harm",
           players=6, first_attack=0.45, last_release=0.5, lean=0.0)
    phrase(orch, "cellos", [(h[0][2][0], 12), (h[2][2][0], 6)], b10, q, dyn=low, voice="s02.vc", tag="harm",
           players=10, first_attack=0.45, last_release=0.5, lean=0.0)
    # Q in the major, statement 1, in the viola section at the soloist's own pitch: D4, A3, F sharp 4 ...
    # (E4 and D4 follow in c02 on the same voice).
    phrase(orch, "violas", Q_MAJOR[:3], b11, 2 * q, voice="s02.q", tag="Q_major", players=6, first_attack=0.5,
           dyn=[(0, 0.30), (1.2, 0.46), (2.0, 0.42), (2.9, 0.46),                   # D4, A3 (one beat = 1.25 s)
                (w0 / 2 - 2, 0.40), (gap / 2 - 2.4, 0.41),                          # under "It is clean."
                (gap / 2 - 2, 0.57), (gap / 2 - 1.4, 0.47), (7.0, 0.45)])           # F sharp 4 blooms in the gap
    # the pizzicato bass begins to walk: two steps to the bar, and a third into the next cue's downbeat.
    walk(orch, [h[0][1], None, 45, None,                              # bar 11: D2 . A2 .
                h[1][1], None, 45, None,                              # bar 12: F#2 . A2 .
                h[2][1], None, 47, 50],                               # bar 13: G2 . B2 D3
         b11, q, dyn=[(0, 0.36), (8, 0.44), (11, 0.46)], players=5, tag="walk")
