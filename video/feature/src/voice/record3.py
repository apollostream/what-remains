"""Record the narration for the re-timed edit: every line ONE call, cued lines cut at word boundaries afterwards.

Run from video/feature/:
    out/venv/bin/python src/voice/record3.py              record, check, cut, level, write out/vo3/
    out/venv/bin/python src/voice/record3.py --first      also write the first placement to src/edit/placement.json
                                                          (only if that file does not exist; it is the editor's)
    out/venv/bin/python src/voice/record3.py --placement-only   the first placement again from lines.json, no recording

Reads   script/narration.json
Writes  out/vo3/lines/<id>.wav      48 kHz mono 24 bit, dry, level matched: the whole line as it was said
        out/vo3/pieces/<id>_c<n>.wav the cued pieces of a line, cut and faded (the same samples place.py cuts)
        out/vo3/lines.json          per line: duration, words with times, sentences, pieces and cut points, checks
        out/vo3/placement.first.json the first placement (format: see place.py)

What changed against record2.py (DIRECTOR.md rulings 26 and 28, and the study in out/tts2/measures.md):
  * N0207, N0904, N1101 and N1201 used to be one call a piece so that each piece could start on its picture cue.
    Said one sentence at a time the voice lands every sentence with the same deep fall: the recited sound. Here
    the whole line is ONE call, said as a person would say it, and the pieces are cut out of it afterwards at the
    pauses the voice itself left (recogniser word times, moved to the silence found on the waveform). The three
    "Walk away."s are therefore three different sayings. N0302 and N1004 (a held pause in the script) likewise.
  * Line starts are no longer tied to the first recording. A line is a self-contained clip; where it goes in the
    film is the editor's (src/edit/placement.json, read by place.py).
  * Pace by speed setting alone: SPEED below.
The cast, the style-row policy, the pronunciation fixes, the engineer and the checker are record2.py's, unchanged.
"""
import hashlib
import json
import os
import re
import sys

import numpy as np
import pyloudnorm as pyln
import soundfile as sf
import soxr

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import record2 as R  # noqa: E402

ROOT = R.ROOT
SR = R.SR
OUT = os.path.join(ROOT, "out", "vo3")
LINES = os.path.join(OUT, "lines")
PIECES = os.path.join(OUT, "pieces")
CACHE = os.path.join(OUT, "cache")
R.CACHE = CACHE                      # recogniser results of this recording are remembered here, not in out/vo2/
PLACEMENT = os.path.join(ROOT, "src", "edit", "placement.json")

# Pace. record2.py's 0.96 measured 202 words a minute while speaking (out/vo2/delivery.md); with every line a
# whole call the same setting gives 211. Measured the same way (src/voice/measure3.py -> out/vo3/delivery.md):
#   body 0.87, quiet 0.84 -> 196 in the body, 189 in S10 and S11
#   body 0.85, quiet 0.82 -> 192 in the body, 185 in S10 and S11     (this recording)
# About 1.8 words a minute for 0.01 of speed. Slower costs a little: the share of sentences ending in a deep fall
# outside the cued lines is 0.55 at 0.96 and 0.59 here.
SPEED_BODY = 0.85
SPEED_QUIET = 0.82                   # S10 and S11, and N0906 (the script's one slower line in the body)
QUIET = {"S10", "S11"}
QUIET_LINES = {"N0906"}
OFFSETS = [0.0, -0.01, 0.01, -0.02, 0.02, -0.03, 0.03]   # a garbled take is said again within 0.03 of its speed

# Text sent to the model in place of the script's, with the reason ("ph:" is phonemes, sent as written).
# The script's words are unchanged; only what the model is given to read differs.
SAY = {
    "N0101": ("ph:juːvv fˈaʊnd ðə kˈɑːɹ.", "at this pace the 've of You've was not heard by either recogniser at any "
                                           "speed from 0.85 to 0.92 ('You found the car'): the v is held"),
}
# Respellings tried after the speeds, each at every speed offset, keyed by line id: (text sent, reason).
RESAY = {}
SAY["N0904"] = ("So ask each one: what would you do? A known fault — walk away. — Hidden damage — walk away. — Something else — walk away.",
                "with the script's full stops the voice says 'Hidden damage walk away something else walk away' in one breath, "
                "and the three verdicts cannot be told apart by any pause. Dashes make it three pairs with 0.4 s between them, "
                "which is how a person ticks off such a list. Sixteen punctuations were tried at three speeds: in none does the "
                "voice stop between 'Hidden damage' and its 'walk away'; this one stops (30 ms or more) at the other five "
                "boundaries. The ellipsis version (fault… Walk away. Hidden damage… Walk away.) lands its phrases a little "
                "higher (one deep fall in seven against two) but welds two of the three pairs.")

OWN_GAP = 0.12                       # s: a pause this long before a piece and the first placement gives it its own cue
TARGET_DRY_LUFS = -23.0              # every line clip is set to this by one gain (the model's lines differ by 2.6 dB)
QUIET_DB = -42.0                     # under the line's loudest 5 ms frame: the voice has stopped (its pauses carry
                                     # a little noise at -45 to -60 dB; an h or w onset is above -40 within 20 ms)
WORD = r"[A-Za-z]+(?:[-'][A-Za-z]+)*"
METER = pyln.Meter(SR)


def speed_for(line):
    return SPEED_QUIET if line["seq"] in QUIET or line["id"] in QUIET_LINES else SPEED_BODY


def units_of(line):
    """[(piece number, piece text, cue time or None, held silence before, [sentences])] for a line.

    A piece is what the editor can place on its own: a cued phrase, or what follows a held pause. A line without
    cues or breaks is one piece."""
    out = []
    for n, text, _, at, hold in R.calls_of(line):
        out.append((n, text, at, hold, R.split_sentences(text)))
    assert " ".join(p[1] for p in out) == line["text"], line["id"]
    return out


# ---------------------------------------------------------------- where the words and the pauses are

_WORDS = {}


def heard_words(asr, y):
    """[[word, start, end]] from a recogniser's word timestamps, remembered on disk by samples and model."""
    fp = os.path.join(CACHE, "words3.json")
    if not _WORDS and os.path.exists(fp):
        _WORDS.update(json.load(open(fp)))
    key = hashlib.sha1(y.tobytes()).hexdigest()[:16] + asr.name
    if key not in _WORDS:
        pad = 0.4
        z = np.zeros(int(pad * 16000), np.float32)
        x16 = np.concatenate([z, soxr.resample(y, SR, 16000, quality="HQ").astype(np.float32), z])
        segs, _ = asr.transcribe(x16, language="en", beam_size=5, temperature=0.0, condition_on_previous_text=False,
                                 word_timestamps=True)
        _WORDS[key] = [[w.word.strip(), round(w.start - pad, 3), round(w.end - pad, 3)] for s in segs for w in s.words]
    return _WORDS[key]


def word_times(two, y, text):
    """[[script word, start, end]] inside a take, and which recogniser gave them (None: neither matched the script)."""
    script = re.findall(WORD, text)
    want = [R.norm_words(w) for w in script]
    dur = len(y) / SR
    for asr in (two[1], two[0]):                      # small.en first: its word times are the steadier
        flat = []
        for w, a, b in heard_words(asr, y):
            ns = R.norm_words(w)
            for k, nw in enumerate(ns):
                flat.append((nw, a + (b - a) * k / len(ns), a + (b - a) * (k + 1) / len(ns)))
        if [f[0] for f in flat] == [n for ns in want for n in ns]:
            out, i = [], 0
            for w, ns in zip(script, want):
                out.append([w, round(max(0.0, flat[i][1]), 3), round(min(dur, flat[i + len(ns) - 1][2]), 3)])
                i += len(ns)
            return out, asr.name
    return None, None


def frames_db(y, ms=5):
    """Level of every `ms` frame in dB under the loudest frame of the clip."""
    fr = int(SR * ms / 1000)
    n = len(y) // fr
    p = (y[:n * fr].reshape(n, fr).astype(np.float64) ** 2).mean(1)
    return 10 * np.log10(p / p.max() + 1e-14)


def find_cut(y, a_end, b_start):
    """The place to cut between a word the recogniser ends at a_end and the next, which it starts at b_start.

    Returns {kind, quiet_from, quiet_to, out, in, level_db}: the earlier piece plays to `out`, the later one from
    `in` (out <= in), both inside the pause the voice left.
    kind "pause":  the voice stops (QUIET_DB or lower for 30 ms or more). quiet_from..quiet_to is that pause. The
                   earlier piece keeps up to 80 ms of it for its last sound to die in; the later piece starts up to
                   40 ms before the level rises, so neither a release nor a soft onset (h, w, f, th) is touched.
    kind "dip":    the voice dips but does not stop. Cut at the lowest 5 ms; level_db says how far down that is.
    """
    db = frames_db(y)
    t = lambda i: i * 0.005
    lo = max(0, int((min(a_end, b_start) - 0.20) / 0.005))
    hi = min(len(db), int((max(a_end, b_start) + 0.20) / 0.005) + 1)
    runs = [r for r in R.runs_of(db < QUIET_DB, join=0) if r[1] >= lo and r[0] < hi and 0 < r[0] and r[1] < len(db) - 1]
    if runs:
        a, b = max(runs, key=lambda r: r[1] - r[0])       # the longest pause near the boundary, to its full extent
        qa, qb = t(a), t(b + 1)
        if qb - qa >= 0.03:
            room = qb - qa
            out, inn = qa + min(0.08, room * 0.6), qb - min(0.04, room * 0.4)
            return {"kind": "pause", "quiet_from": round(qa, 3), "quiet_to": round(qb, 3), "out": round(out, 3),
                    "in": round(inn, 3), "level_db": round(float(db[a:b + 1].min()), 1)}
    i = lo + int(np.argmin(db[lo:hi]))
    at = t(i) + 0.0025
    return {"kind": "dip", "quiet_from": round(t(i), 3), "quiet_to": round(t(i + 1), 3), "out": round(at, 3),
            "in": round(at, 3), "level_db": round(float(db[i]), 1)}


def fades_of(c):
    """(fade in ms for the piece after cut c, fade out ms for the piece before it).

    At a pause the earlier piece fades over what it keeps of the pause (at most 40 ms) and never reaches back more
    than 10 ms into its last sound; the later piece comes up in the 10 ms or less before the level rises. At a dip
    there is no silence to fade in: 15 ms out, 8 ms in."""
    if c["kind"] == "dip":
        return 8, 15
    return (round(min(10.0, (c["quiet_to"] - c["in"]) * 1000 + 5), 1), round(min(40.0, (c["out"] - c["quiet_from"]) * 1000 + 10), 1))


def slice_piece(y, a, b, fade_in_ms, fade_out_ms):
    """The samples of a piece: y[a:b], faded in and out where it was cut (0: the line's own edge, left as the
    engineer made it). place.py does the same from the fades written in lines.json."""
    x = y[int(round(a * SR)):int(round(b * SR))].copy()
    if fade_in_ms:
        n = int(SR * fade_in_ms / 1000)
        x[:n] *= (0.5 * (1 - np.cos(np.linspace(0, np.pi, n)))).astype(np.float32)
    if fade_out_ms:
        n = int(SR * fade_out_ms / 1000)
        x[-n:] *= (0.5 * (1 + np.cos(np.linspace(0, np.pi, n)))).astype(np.float32)
    return x


def pauses_in(y):
    """Every place the voice stops inside the clip: [(from s, to s)], QUIET_DB or lower for 30 ms or more."""
    db = frames_db(y)
    return [(a * 0.005, (b + 1) * 0.005) for a, b in R.runs_of(db < QUIET_DB, join=0)
            if a > 0 and b < len(db) - 1 and (b - a + 1) * 5 >= 30]


def cut_at(y, qa, qb):
    db = frames_db(y)
    room = qb - qa
    return {"kind": "pause", "quiet_from": round(qa, 3), "quiet_to": round(qb, 3), "out": round(qa + min(0.08, room * 0.6), 3),
            "in": round(qb - min(0.04, room * 0.4), 3), "level_db": round(float(db[int(qa / 0.005):int(qb / 0.005)].min()), 1)}


def dips_in(y, floor_db=-12.0):
    """Places the voice dips without stopping: [(time s, level dB)] at local minima of the 15 ms level under floor_db."""
    db = frames_db(y)
    sm = np.convolve(db, np.ones(3) / 3, mode="same")
    P = pauses_in(y)
    out = []
    for i in range(2, len(sm) - 2):
        if sm[i] < floor_db and sm[i] <= sm[i - 1] and sm[i] <= sm[i + 1] and sm[i] < sm[i - 2] and sm[i] < sm[i + 2]:
            t = i * 0.005 + 0.0025
            if not any(a - 0.01 <= t <= b + 0.01 for a, b in P):
                out.append((t, float(db[i])))
    return out


def piece_cuts(y, texts, expect, hears):
    """Where a line said in one call divides into its cued pieces.

    The recogniser's word times say roughly where a boundary is (expect, s), but in a quick list they can be a word
    or two out, so they only order the search. A place is accepted as the boundary when the audio before it, back
    to the last boundary, is heard as exactly the words of that piece, and what follows can be divided the same way
    down to the last piece. Tried first: the voice's own pauses, longest first (a pause between phrases is longer
    than the closure of a stop). Only when no pause will do: the deepest dips, where the voice carries one phrase
    into the next without stopping (kind "dip": the cut is true to the words but the pieces were said in one
    breath, and pulled far apart they will sound cut). hears(samples) -> the words each recogniser returns.
    Returns the list of cuts, or None when the line cannot be divided at all."""
    P, D = pauses_in(y), dips_in(y)

    def said(a, b, text, c0, c1):
        x = slice_piece(y, a, b, fades_of(c0)[0] if c0 else 0, fades_of(c1)[1] if c1 else 0)
        return R.norm_words(text) in hears(x)

    def solve(k, t_from, c_from):
        if k == len(texts) - 1:
            return [] if said(t_from, len(y) / SR, texts[k], c_from, None) else None
        cands = [cut_at(y, qa, qb) for qa, qb in sorted(P, key=lambda p: p[0] - p[1])
                 if qa > t_from and abs((qa + qb) / 2 - expect[k]) <= 0.7]
        cands += [{"kind": "dip", "quiet_from": round(t - 0.0025, 3), "quiet_to": round(t + 0.0025, 3), "out": round(t, 3),
                   "in": round(t, 3), "level_db": round(lv, 1)} for t, lv in sorted(D, key=lambda d: d[1])
                  if t > t_from + 0.1 and abs(t - expect[k]) <= 0.5]
        for c in cands:
            if said(t_from, c["out"], texts[k], c_from, c):
                rest = solve(k + 1, c["in"], c)
                if rest is not None:
                    return [c] + rest
        return None

    return solve(0, 0.0, None)


def lay_out(line, y, words, hears=None):
    """Sentences, pieces and cuts of a recorded line, from its word times and its waveform."""
    units = units_of(line)
    dur = round(len(y) / SR, 3)
    flat = [(n, s) for n, _, _, _, sents in units for s in sents]         # (piece number, sentence)
    cuts, i = [], 0
    for (n, s), (n2, _) in zip(flat[:-1], flat[1:]):
        i += len(re.findall(WORD, s))
        c = find_cut(y, words[i - 1][2], words[i][1])
        c.update({"after_word": i - 1, "after": words[i - 1][0], "before": words[i][0], "between_pieces": n != n2, "checked_by_ear": False})
        cuts.append(c)
    if len(units) > 1 and hears is not None:
        pc = [c for c in cuts if c["between_pieces"]]
        found = piece_cuts(y, [u[1] for u in units], [(words[c["after_word"]][2] + words[c["after_word"] + 1][1]) / 2 for c in pc], hears)
        if found is not None:
            for c, f in zip(pc, found):
                c.update(f)
                c["checked_by_ear"] = True
    sents, k, w0 = [], 0, 0
    for j, (n, s) in enumerate(flat):
        nw = len(re.findall(WORD, s))
        a = 0.0 if j == 0 else cuts[j - 1]["quiet_to"]
        b = dur if j == len(flat) - 1 else cuts[j]["quiet_from"]
        k += 1
        sents.append({"id": f"{line['id']}_{k}", "piece": f"{line['id']}_c{n}", "text": s, "start": round(a, 3),
                      "end": round(b, 3), "words": [w0, w0 + nw]})
        w0 += nw
    # word times: the recogniser's, with the edges of every sentence moved to where the sound starts and stops
    words = [list(w) for w in words]
    for s in sents:
        a, b = s["words"]
        words[a][1] = s["start"]
        words[b - 1][2] = s["end"]
        for w in words[a:b]:
            w[1], w[2] = round(min(max(w[1], s["start"]), s["end"]), 3), round(min(max(w[2], s["start"]), s["end"]), 3)
    pieces = []
    pc = [c for c in cuts if c["between_pieces"]]
    for j, (n, text, at, hold, ss) in enumerate(units):
        a = 0.0 if j == 0 else pc[j - 1]["in"]
        b = dur if j == len(units) - 1 else pc[j]["out"]
        mine = [s for s in sents if s["piece"] == f"{line['id']}_c{n}"]
        pieces.append({"id": f"{line['id']}_c{n}", "text": text, "from": round(a, 3), "to": round(b, 3),
                       "onset": mine[0]["start"], "offset": mine[-1]["end"], "script_cue": at, "script_hold_before": hold,
                       "natural_gap_before": None if j == 0 else round(mine[0]["start"] - pieces[-1]["offset"], 3),
                       "cut_before": None if j == 0 else pc[j - 1]["kind"], "cut_after": None if j == len(units) - 1 else pc[j]["kind"],
                       "fade_in_ms": 0 if j == 0 else fades_of(pc[j - 1])[0], "fade_out_ms": 0 if j == len(units) - 1 else fades_of(pc[j])[1],
                       # False: said in one breath with the piece before it; pulled apart from it, it will sound cut
                       "separable": j == 0 or pc[j - 1]["kind"] == "pause" or pc[j - 1]["level_db"] <= -40.0})
    return sents, pieces, cuts, words


def piece_audio(y, pieces, cuts=None):
    return [slice_piece(y, p["from"], p["to"], p["fade_in_ms"], p["fade_out_ms"]) for p in pieces]


# ---------------------------------------------------------------- recording

def record_line(booth, two, line):
    """One call for the whole line, until it passes. Returns (samples, record)."""
    text, lid, speed = line["text"], line["id"], speed_for(line)
    first, first_why = SAY.get(lid, (text, "as directed"))
    plan = [(first, dv, first_why if dv == 0 else f"speed {dv:+.2f}") for dv in OFFSETS]
    for say, why in RESAY.get(lid, []):
        plan += [(say, dv, why + ("" if dv == 0 else f", speed {dv:+.2f}")) for dv in OFFSETS]
    attempts, best = [], None
    for say, dv, why in plan:
        sp = round(speed + dv, 2)
        raw, ph = booth.raw(say, sp)
        for alt in (False, True):
            y, eng = R.engineer(raw, ph, alt)
            if alt and eng["tail"] == attempts[-1]["tail"]:
                continue
            m, fails = R.check(two, y, text, ph, eng, R.BAND)
            words, by = word_times(two, y, text)
            lay = None
            if words is None:
                fails.append("neither recogniser's word times match the script's words")
            else:
                lay = lay_out(line, y, words, lambda x: [R.norm_words(R.hear(a, x)) for a in two])
                sents, pieces, cuts, _ = lay
                if len(pieces) > 1:
                    for p, x in zip(pieces, piece_audio(y, pieces, cuts)):
                        h = R.hear(two[0], x)
                        ok = R.norm_words(h) == R.norm_words(p["text"])
                        if not ok:
                            h2 = R.hear(two[1], x)
                            ok = R.norm_words(h2) == R.norm_words(p["text"])
                            h = f"{h} (base.en), {h2} (small.en)"
                        p["heard"] = h
                        if not ok:
                            fails.append(f"piece {p['id']} heard '{h}'")
                    if not all(c["checked_by_ear"] for c in cuts if c["between_pieces"]):
                        fails.append("the voice left no set of pauses that divides the line into its pieces")
            attempts.append({"say": say, "speed": sp, "why": why + (", ended a run earlier" if alt else ""),
                             "tail": eng["tail"], "fails": list(dict.fromkeys(fails)), "heard": m["heard"],
                             "pauses_ms": None if lay is None else [round((c["quiet_to"] - c["quiet_from"]) * 1000) if c["kind"] == "pause"
                                                                    else 0 for c in lay[2] if c["between_pieces"]]})
            cand = (y, ph, sp, say, m, list(dict.fromkeys(fails)), why, words, by, lay)
            if best is None or (lay is not None and best[9] is None) or (lay is not None and len(cand[5]) < len(best[5])):
                best = cand
            if not fails:
                break
        if not best[5]:
            break
    y, ph, sp, say, m, fails, why, words, by, lay = best
    rec = {"id": lid, "seq": line["seq"], "text": text, "say": say, "phonemes": ph, "speed": sp, "directed_speed": speed,
           "passed": not fails, "fails": fails, "attempts": attempts, "word_times_from": by, **m}
    return y, rec, words, lay


def record_all():
    script = json.load(open(R.SCRIPT))
    booth = R.Booth(cache=CACHE)
    two = R.ears()
    for d in (LINES, PIECES):
        os.makedirs(d, exist_ok=True)
        for f in os.listdir(d):
            os.remove(os.path.join(d, f))
    out, audio = [], {}
    for line in script["lines"]:
        y, rec, words, lay = record_line(booth, two, line)
        if lay is None:      # no word times at all: spread by syllables, marked
            words, _ = R.word_times(two[1], y, line["text"])
            lay = lay_out(line, y, words)
        sents, pieces, cuts, words = lay
        rec.update({"duration": round(len(y) / SR, 3), "words": words, "word_times_exact": rec["word_times_from"] is not None,
                    "sentences": sents, "pieces": pieces, "cuts": cuts, "earliest_start": line["earliest_start"],
                    "pause_after": line["pause_after"]})
        audio[line["id"]] = y
        out.append(rec)
        print(f"{line['id']} {'ok  ' if rec['passed'] else 'FAIL'} {rec['speed']:.2f} {rec['duration']:5.2f}s {rec['f0_med_hz']} Hz "
              f"{rec['syl_per_s']} syl/s [{rec['tail']}] {len(rec['attempts'])} tries | {rec['heard']}"
              + ("" if rec["passed"] else "  << " + "; ".join(rec["fails"])), flush=True)
        for c in cuts:
            if c["between_pieces"]:
                print(f"      cut {c['after']} | {c['before']}: {c['kind']} {c['quiet_from']:.3f}..{c['quiet_to']:.3f} {c['level_db']} dB", flush=True)
    json.dump(R._HEARD, open(os.path.join(CACHE, "heard.json"), "w"))
    json.dump(_WORDS, open(os.path.join(CACHE, "words3.json"), "w"))

    # levels: one gain a line, so every line clip has the same loudness; then the files
    for rec in out:
        y = audio[rec["id"]].astype(np.float64)
        raw_lufs = float(METER.integrated_loudness(np.concatenate([y, np.zeros(SR // 2)])))
        g = TARGET_DRY_LUFS - raw_lufs
        y = (y * 10 ** (g / 20)).astype(np.float32)
        rec.update({"file": f"lines/{rec['id']}.wav", "model_lufs": round(raw_lufs, 2), "gain_db": round(g, 2),
                    "lufs": TARGET_DRY_LUFS, "peak_dbfs": round(float(20 * np.log10(np.abs(y).max())), 2)})
        sf.write(os.path.join(LINES, rec["id"] + ".wav"), y, SR, subtype="PCM_24")
        if len(rec["pieces"]) > 1:
            for p, x in zip(rec["pieces"], piece_audio(y, rec["pieces"], rec["cuts"])):
                p["file"] = f"pieces/{p['id']}.wav"
                sf.write(os.path.join(PIECES, p["id"] + ".wav"), x, SR, subtype="PCM_24")
    assert max(r["peak_dbfs"] for r in out) < -1.0, "a line clip peaks above -1 dBFS: lower TARGET_DRY_LUFS"
    nwords = sum(len(r["words"]) for r in out)
    speaking = sum(s["end"] - s["start"] for r in out for s in r["sentences"])
    doc = {"cast": R.CAST, "row": R.ROW, "lang": R.LANG, "sample_rate": SR, "speed_body": SPEED_BODY, "speed_quiet": SPEED_QUIET,
           "quiet": sorted(QUIET) + sorted(QUIET_LINES), "target_dry_lufs": TARGET_DRY_LUFS,
           "recogniser": "faster-whisper base.en, then small.en on a miss; word times from small.en (base.en if small.en's words differ)",
           "how_to_read": "Times are seconds from the start of the line's clip. words: [word, start, end], from the recogniser "
                          "(good to about 0.1 s) except at sentence edges, which are the silence found on the waveform. "
                          "pieces: what place.py can put down separately; from..to is what is cut from the clip (faded), "
                          "onset..offset is where the piece sounds. cuts: every sentence boundary; kind pause = true silence.",
           "summary": {"lines": len(out), "words": nwords, "seconds_of_clips": round(sum(r["duration"] for r in out), 2),
                       "seconds_speaking": round(speaking, 2), "words_per_minute_while_speaking": round(nwords / speaking * 60, 1),
                       "failing": [r["id"] for r in out if not r["passed"]],
                       "said_again": [{"id": r["id"], "speed": r["speed"], "sent": r["say"], "why": r["attempts"][-1]["why"],
                                       "first_try": r["attempts"][0]["fails"]} for r in out if len(r["attempts"]) > 1]},
           "lines": out}
    json.dump(doc, open(os.path.join(OUT, "lines.json"), "w"), indent=1, ensure_ascii=False, default=float)
    return doc


# ---------------------------------------------------------------- the first placement

def first_placement(doc):
    """Each line at its narration.json earliest_start, or as soon after the line before as that line's pause_after
    allows. Inside a cued line a piece is put on its own script cue (shifted with the line) only where the voice
    itself stopped for OWN_GAP or more before it: there the line divides the way it was said. A piece the voice
    ran into stays with the piece before it. A piece after a held pause (breaks) waits the script's hold or the
    voice's own gap, whichever is longer. No piece is ever placed closer to the one before than the voice left it."""
    lines, t_free, notes = {}, 0.0, []
    for r in doc["lines"]:
        start = max(r["earliest_start"], t_free)
        if start > r["earliest_start"] + 1e-6:
            notes.append(f"{r['id']} starts {start - r['earliest_start']:.2f} s after its earliest_start: the line before it ran long")
        entry = {"start": round(start, 3)}
        end = start + r["duration"]
        if len(r["pieces"]) > 1:
            given, glued = {}, []
            pe = prev = None
            for p in r["pieces"]:
                if pe is None:
                    s = start
                else:
                    natural = pe + (p["from"] - prev["to"])       # where it falls if the voice is left alone
                    if p["natural_gap_before"] < OWN_GAP or not p["separable"]:
                        s = natural
                        glued.append(p["id"])
                    elif p["script_cue"] is not None:
                        s = max(start + (p["script_cue"] - r["earliest_start"]), natural)
                        given[p["id"]] = round(s, 3)
                    else:
                        s = max(natural, pe - (prev["to"] - prev["offset"]) + p["script_hold_before"] - (p["onset"] - p["from"]))
                        given[p["id"]] = round(s, 3)
                pe, prev = s + (p["to"] - p["from"]), p
            end = pe
            if given:
                entry["pieces"] = given
            if glued:
                notes.append(f"{r['id']}: {', '.join(glued)} left with the piece before (said in one breath with it)")
        lines[r["id"]] = entry
        t_free = end + r["pause_after"]
    return {"about": "Where each narration line starts in the film, seconds. Written first by src/voice/record3.py; from then on "
                     "the editor's. start: the line's clip (out/vo3/lines/<id>.wav) begins here. pieces (cued lines only): "
                     "film time at which each later piece begins; leave a piece out and it follows the one before it "
                     "as the voice said it; leave pieces out altogether and the line plays unbroken. Piece ids, their "
                     "natural gaps and which are separable: out/vo3/lines.json. "
                     "Build with: out/venv/bin/python src/voice/place.py",
            "notes": notes, "lines": lines}


if __name__ == "__main__":
    if "--placement-only" in sys.argv:
        doc = json.load(open(os.path.join(OUT, "lines.json")))
    else:
        doc = record_all()
        print(json.dumps(doc["summary"], indent=1, ensure_ascii=False))
    pl = first_placement(doc)
    json.dump(pl, open(os.path.join(OUT, "placement.first.json"), "w"), indent=1, ensure_ascii=False)
    if "--first" in sys.argv:
        if os.path.exists(PLACEMENT):
            print("src/edit/placement.json exists: left alone (the first placement is in out/vo3/placement.first.json)")
        else:
            json.dump(pl, open(PLACEMENT, "w"), indent=1, ensure_ascii=False)
    for n in pl["notes"]:
        print(n)
