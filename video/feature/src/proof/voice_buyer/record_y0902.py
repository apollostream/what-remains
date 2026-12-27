"""PROOF "voice_buyer": Y0902 built so that each of its three questions audibly rises and each question sits with its answer.

    out/venv/bin/python src/proof/voice_buyer/record_y0902.py

The owner's notes on the first hearing: no upturn at the end of each question, no pauses grouping each question with
its answer.

WHAT WAS FOUND. The voice model does not raise these questions. Over about 150 takes (the plain text, "??", "?!", the
question inside "Is it ...?", "Was it ...?", "Could it be ...?", after "Really?", the model's own rising-intonation
phoneme mark, ten different style rows, four speeds) every credible take FELL over its last syllable, by 1 to 9
semitones. The few that measured as rising were pitch-tracker errors on a creaky ending. So the rise cannot be had by
choosing takes.

WHAT IS DONE INSTEAD. The line is said in four calls and joined: the lead-in in one call, and each
question-and-answer pair in its own call. Then the pitch of the end of each question, and only that, is redrawn:
Praat's overlap-add resynthesis (praat-parselmouth, installed privately under out/tmp/voice_buyer/pylib) keeps the
voice's own timing and timbre and replaces the pitch curve over the last RISE_S seconds of voicing with a glide up to
END_ST semitones above the question's own median. The three questions get three different glides. Everything else in
the line is the model's own pitch. The answers are not touched; three takes are chosen whose tunes differ.
The pause between a question and its answer is set to QA_GAP and between pairs to PAIR_GAP; every part is brought to
the lead-in's level. After the edit each question is measured again (two trackers: the crew's and Praat's) and the
joined line is checked, whole, by both recognisers.
Writes out/tmp/voice_buyer/takes/Y0902.npy, replaces Y0902 in takes/remains.json, and writes out/tmp/voice_buyer/Y0902_build.json.
"""
import itertools
import json
import os
import sys

import numpy as np
import soxr

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import record_buyer as RB  # noqa: E402  (sets caches and the number fixes)
sys.path.append(os.path.join(RB.OUT, "pylib"))
import parselmouth  # noqa: E402
from parselmouth.praat import call  # noqa: E402
import script_data as SD  # noqa: E402

R4, R, R3 = RB.R4, RB.R, RB.R3
import measure  # noqa: E402
SR = 48000
RISE_MIN = 2.0
RISE_S = {"A known fault?": 0.20, "Hidden damage?": 0.30, "Something else?": 0.22}      # how much of the end is redrawn
END_ST = {"A known fault?": 4.5, "Hidden damage?": 5.5, "Something else?": 3.5}        # where it ends, above the median
QA_GAP, PAIR_GAP, LEAD_GAP = 0.22, 0.45, 0.50
LEAD = "Which of those afternoons was mine? I couldn't tell. But I didn't need to. I only had to ask what I'd do in each one."
LEAD_SAYS = [LEAD,
             "Which of those afternoons was mine? I couldn't tell — but I didn't need to. I only had to ask what I'd do, in each one.",
             "Which of those afternoons was mine? I couldn't tell. But, I didn't need to: I only had to ask what I'd do in each one."]
QS = ["A known fault?", "Hidden damage?", "Something else?"]
ANS_SAYS = ["Walk away.", "Walk away!", "Walk, away.", "Walk away…", "walk away."]
SPEEDS = [0.82, 0.80, 0.84, 0.86]


def f0_of(x):
    f0, _, _ = measure.f0_track(soxr.resample(x.astype(np.float64), SR, 16000, quality="HQ"), 16000)
    return f0[~np.isnan(f0)]


def st(a, b):
    return float(12 * np.log2(a / b))


def rise_of(x):
    """(rise over the last syllable, end against the question's median), semitones; None if too little voicing."""
    v = f0_of(x)[:-1]          # the tracker's very last frame is the voice dying away, not its pitch
    if len(v) < 24:
        return None
    end, before = np.median(v[-6:]), np.median(v[-28:-16] if len(v) >= 28 else v[:len(v) // 2])
    return round(st(end, before), 2), round(st(end, np.median(v)), 2)


def praat_rise(x):
    """The same two figures by Praat's own pitch tracker (an independent check)."""
    p = parselmouth.Sound(x.astype(np.float64), SR).to_pitch(0.01, 60, 350).selected_array["frequency"]
    v = p[p > 0]
    if len(v) < 24:
        return None
    return round(st(np.median(v[-6:]), np.median(v[-28:-16] if len(v) >= 28 else v[:len(v) // 2])), 2), round(st(np.median(v[-6:]), np.median(v)), 2)


def impose_rise(x, rise_s, end_st):
    """x with the pitch of its last rise_s seconds of voicing redrawn as a glide up to end_st over its median."""
    snd = parselmouth.Sound(x.astype(np.float64), SR)
    man = call(snd, "To Manipulation", 0.01, 60, 350)
    tier = call(man, "Extract pitch tier")
    n = call(tier, "Get number of points")
    ts = [call(tier, "Get time from index", i) for i in range(1, n + 1)]
    fs = [call(tier, "Get value at index", i) for i in range(1, n + 1)]
    runs, a = [], 0                                    # runs of pitch points with no gap: the last one of 60 ms or
    for i in range(1, n + 1):                          # more is the last syllable; a stray point after it is not
        if i == n or ts[i] - ts[i - 1] > 0.03:
            runs.append((a, i - 1))
            a = i
    good = [r for r in runs if ts[r[1]] - ts[r[0]] >= 0.06]
    t_end, med = ts[(good or runs)[-1][1]], float(np.median(fs))
    t0 = t_end - rise_s
    f0 = call(tier, "Get value at time", t0)
    f1 = max(med * 2 ** (end_st / 12), f0 * 2 ** (4.0 / 12))
    call(tier, "Remove points between", t0, snd.xmax)
    for k in np.linspace(0, 1, 9):                     # a curve that starts gently and climbs (in semitones)
        call(tier, "Add point", t0 + k * (t_end - t0), f0 * (f1 / f0) ** (k ** 1.5))
    call([tier, man], "Replace pitch tier")
    y = call(man, "Get resynthesis (overlap-add)").values[0].astype(np.float32)
    return y[:len(x)] if len(y) >= len(x) else np.concatenate([y, np.zeros(len(x) - len(y), np.float32)])


def contour(x, n=12):
    v = f0_of(x)
    if len(v) < n:
        return None
    return np.interp(np.linspace(0, len(v) - 1, n), np.arange(len(v)), 12 * np.log2(v / np.median(v)))


def level(x):
    fr = int(SR * 0.02)
    p = (x[:len(x) // fr * fr].reshape(-1, fr).astype(np.float64) ** 2).mean(1)
    return 10 * np.log10(np.mean(p[p > p.max() * 1e-3]) + 1e-14)


def take(booth, two, say, text, speed):
    raw, ph = booth.raw(say, speed)
    y, eng = R.engineer(raw, ph)
    ok = R.norm_words(R.hear(two[0], y)) == R.norm_words(text) and R.norm_words(R.hear(two[1], y)) == R.norm_words(text)
    words, by = R3.word_times(two, y, text) if ok else (None, None)
    return y, ok and words is not None, words


def trim(x):
    """A part without the silence at its edges (5 ms kept), faded 5 ms each side."""
    db = R3.frames_db(x)
    on = np.where(db > R3.QUIET_DB)[0]
    a, b = max(0, on[0] * 240 - 240), min(len(x), (on[-1] + 1) * 240 + 240 * 8)
    x = x[a:b].copy()
    n = int(SR * 0.005)
    x[:n] *= np.linspace(0, 1, n, dtype=np.float32)
    x[-n:] *= np.linspace(1, 0, n, dtype=np.float32)
    return x


def main():
    booth, two = R.Booth(cache=RB.CACHE), R.ears()
    log = {"rise_min_st": RISE_MIN, "qa_gap_s": QA_GAP, "pair_gap_s": PAIR_GAP, "pairs": []}
    # the lead-in: the liveliest passing take, by the method's own score
    line0 = dict(id="Y0902lead", seq="remains", speed=0.92, text=LEAD, pause_after=0.5)
    best = None
    for say in LEAD_SAYS:
        for sp in (0.82, 0.84):
            y, ok, words = take(booth, two, say, LEAD, sp)
            if not ok:
                continue
            lay = R3.lay_out(line0, y, words, lambda x: [R.norm_words(R.hear(a, x)) for a in two])
            tu = R4.tune(line0, y, lay)
            if best is None or tu["score"] > best[0]:
                best = (tu["score"], y, say, sp, tu)
    assert best, "no lead-in take was heard as written"
    lead = trim(best[1])
    log["lead"] = {"say": best[2], "speed": best[3], "tune": best[4]}
    ref = level(lead)
    print(f"lead-in: score {best[0]} | {best[2]}", flush=True)
    RB.save_caches()
    # the pairs
    cands = []
    for q in QS:
        text = q + " Walk away."
        got = []
        for a_say in ANS_SAYS:
            for q_say in (q,):       # "…?" leaves a hum after the word, which the redrawn ending would land on
                for sp in SPEEDS[:3] if a_say != ANS_SAYS[0] else SPEEDS:
                    for sep in (" ", " … "):
                        say = q_say + sep + a_say
                        y, ok, words = take(booth, two, say, text, sp)
                        if not ok:
                            continue
                        nq = len(q.split())
                        c = R3.find_cut(y, words[nq - 1][2], words[nq][1])
                        if c["kind"] != "pause":
                            continue
                        qx, ax = trim(y[:int(c["out"] * SR)]), trim(y[int(c["in"] * SR):])
                        r = rise_of(qx)
                        av = f0_of(ax)
                        if r is None or len(av) < 12:
                            continue
                        got.append({"say": say, "speed": sp, "rise_last_syllable_st": r[0], "end_over_median_st": r[1],
                                    "natural_gap_s": round(c["quiet_to"] - c["quiet_from"], 3),
                                    "answer_landing_st": round(st(np.median(av[-6:]), np.median(av)), 2),
                                    "passes": True, "_q": qx, "_a": ax, "_c": contour(ax)})
            RB.save_caches()
        ok = [g for g in got if g["passes"]]
        print(f"{q}: {len(got)} takes heard as written with a pause; {sum(g['rise_last_syllable_st'] >= RISE_MIN and g['end_over_median_st'] > 0 for g in got)} rise by {RISE_MIN} st or more as the model said them", flush=True)
        for g in sorted(got, key=lambda g: -g["rise_last_syllable_st"])[:6]:
            print(f"    rise {g['rise_last_syllable_st']:+.1f} st (end over median {g['end_over_median_st']:+.1f}) answer lands {g['answer_landing_st']:+.1f} | {g['say']} @ {g['speed']}", flush=True)
        assert ok, f"no take of '{q}' was heard as written"
        for g in ok:
            g["question"] = q
        cands.append(sorted(ok, key=lambda g: -g["rise_last_syllable_st"])[:8])
        log["pairs"].append({"question": q, "takes": [{k: v for k, v in g.items() if not k.startswith("_")} for g in got]})

    # choose three whose answers differ in tune: least alike contours, landings apart; a rise bonus
    def unlike(combo):
        cs = [g["_c"] for g in combo]
        r = max(float(np.corrcoef(a, b)[0, 1]) for a, b in itertools.combinations(cs, 2))
        d = min(abs(a["answer_landing_st"] - b["answer_landing_st"]) for a, b in itertools.combinations(combo, 2))
        return -r + 0.25 * min(d, 4.0) + 0.05 * sum(g["rise_last_syllable_st"] for g in combo)
    risen = []
    for cs_ in cands:                                  # the rise, imposed on every candidate and measured again
        keep = []
        for g in cs_:
            q = g["question"]
            x = impose_rise(g["_q"], RISE_S[q], END_ST[q])
            r, pr = rise_of(x), praat_rise(x)
            heard = [R.norm_words(R.hear(a, x)) == R.norm_words(q) for a in two]
            if r and pr and min(r[0], pr[0]) >= RISE_MIN and min(r[1], pr[1]) > 0 and all(heard):
                keep.append(dict(g, _q=x, as_the_model_said_it={"rise_last_syllable_st": g["rise_last_syllable_st"], "end_over_median_st": g["end_over_median_st"]},
                                 rise_last_syllable_st=r[0], end_over_median_st=r[1], by_praat=pr, question_still_heard=heard))
        print(f"{cs_[0]['question']}: {len(keep)} of {len(cs_)} candidates rise by both trackers after the ending is redrawn, and are still heard as written", flush=True)
        assert keep, cs_[0]["question"]
        risen.append(keep)
        RB.save_caches()
    combo = max(itertools.product(*risen), key=unlike)
    cs = [g["_c"] for g in combo]
    log["answers_alike_r"] = [round(float(np.corrcoef(a, b)[0, 1]), 2) for a, b in itertools.combinations(cs, 2)]
    gain = lambda x: (x * 10 ** ((ref - level(x)) / 20)).astype(np.float32)
    z = lambda s: np.zeros(int(s * SR), np.float32)
    parts = [lead, z(LEAD_GAP)]
    for k, g in enumerate(combo):
        parts += [gain(g["_q"]), z(QA_GAP), gain(g["_a"])] + ([z(PAIR_GAP)] if k < 2 else [])
    y = np.concatenate(parts).astype(np.float32)
    line = [l for l in SD.lines_of() if l["id"] == "Y0902"][0]
    heard = [R.hear(a, y) for a in two]
    exact = [R.norm_words(h) == R.norm_words(line["text"]) for h in heard]
    words, by = R3.word_times(two, y, line["text"])
    assert words is not None, ("the joined line was not heard as written", heard)
    lay = R3.lay_out(line, y, words, lambda x: [R.norm_words(R.hear(a, x)) for a in two])
    tu = R4.tune(line, y, lay)
    log["kept"] = [{k: v for k, v in g.items() if not k.startswith("_")} for g in combo]
    log["joined"] = {"heard": heard, "exact_by_each_recogniser": exact, "word_times_from": by, "tune": tu, "seconds": round(len(y) / SR, 2)}
    # the rises again, measured on the joined line from the recognisers' word times
    wt = [w for w in words]
    idx = {"fault": None, "damage": None, "else": None}
    again = []
    for i, (w, a, b) in enumerate(wt):
        key = w.strip("?.,").lower()
        if key in idx:
            start = wt[i - (2 if key == "fault" else 1)][1]
            again.append({"question_ends_on": key, "rise": rise_of(y[int(max(0, start - 0.03) * SR):int((b + 0.08) * SR)])})
    log["rises_measured_on_the_joined_line"] = again
    T = os.path.join(RB.TAKES, "remains.json")
    doc = json.load(open(T))
    sents, pieces, cuts, words_ = lay
    passed = all(exact)
    doc["Y0902"] = {"line": dict(line, seq="remains"),
                    "kept": {"say": " ".join([log["lead"]["say"]] + [g["say"] for g in combo]), "why": "four calls joined; the end of each question redrawn to rise (Praat overlap-add), measured after",
                             "speed": log["lead"]["speed"], "context": "alone", "passed": passed, "fails": [] if passed else ["a recogniser did not return the joined line exactly"],
                             "tune": tu, "heard": heard[0], "heard_small": heard[1]},
                    "words": words_, "sentences": sents, "pieces": pieces, "cuts": cuts,
                    "takes": [{"say": g["say"], "speed": g["speed"], "passed": True, "context": "a pair in its own call", "why": "", "fails": []}
                              for p in log["pairs"] for g in p["takes"]]}
    json.dump(doc, open(T, "w"), indent=1, ensure_ascii=False, default=float)
    np.save(os.path.join(RB.TAKES, "Y0902.npy"), y)
    json.dump(log, open(os.path.join(RB.OUT, "Y0902_build.json"), "w"), indent=1, ensure_ascii=False, default=float)
    RB.save_caches()
    for g in combo:
        print(f"KEPT {g['question']} model {g['as_the_model_said_it']} -> rise {g['rise_last_syllable_st']:+.1f} st, end over median {g['end_over_median_st']:+.1f} (Praat {g['by_praat']}) heard {g['question_still_heard']}; answer lands {g['answer_landing_st']:+.1f} | {g['say']} @ {g['speed']}")
    print("answers alike r:", log["answers_alike_r"], "| joined heard exactly by each:", exact, "| questions rising by the method's measure:", tu["questions_rising"], "/", tu["questions"])
    print("on the joined line:", again)
    print("Y0902 DONE")


if __name__ == "__main__":
    main()
