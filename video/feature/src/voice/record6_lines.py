"""record6_lines.py : make the E narration (ruling 61) into a recording that src/voice/place.py can place, and write its
placement. The takes are the ones proposed on out/vo6/narration_E.html (out/vo6/takes_E.json), which the owner kept.

    out/venv/bin/python src/voice/record6_lines.py

Writes  out/vo6/rec/lines/<id>.wav, out/vo6/rec/lines.json    the shape of out/vo5/place/lines.json (its records are the
                                                              template: ids, sentences, script fields)
        src/edit/placement6.json                              where each line and each separately placed piece begins

The placement keeps the film's clock (draft 5): every line starts where it started. The new voice is quicker (about nine
tenths), so inside a long line it would run ahead of the picture. A line is therefore cut only at true pauses, and a
piece is placed separately only (a) where the editor had cued it before, at that same cue, or (b) where the voice would
otherwise be more than DRIFT ahead of the word the picture expects; then it starts LEAD before that word's old time.
Everything else plays as the voice said it. Word times are a recogniser's (good to about 0.1 s).
"""
import difflib
import json
import os
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import mix2 as M  # noqa: E402  lufs
import record as R  # noqa: E402  norm_words

ROOT, SR = M.ROOT, 48000
VO6 = os.path.join(ROOT, "out", "vo6")
REC = os.path.join(VO6, "rec")
DRIFT, LEAD, MIN_PAUSE, CLEAR, GAP = 0.5, 0.2, 0.07, 0.15, 0.35
MOVED = {"N0102": 44.0}                     # ruling 59: "Go on, look at it" 2.5 s later
# the owner's choices on out/vo6/last_line.html and last_line_N1207.html (2026-12-29): the two last lines, said as last lines
CHOSEN = {"N1104": "last/comma_cfg0.3_s7.wav", "N1207": "last_N1207/beat_cfg0.3_s11.wav"}
END_BY = {"N1207": 646.2}                   # the last words end where they ended: the final chord is taken from 646.5 on


def env(x, hop=480):
    n = len(x) // hop
    return 10 * np.log10(np.mean(x[:n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)


def clip_of(fp):
    y, sr = sf.read(fp, dtype="float64"); assert sr == SR
    e = env(y); on = np.where(e > e.max() - 45)[0]
    a, b = max(0, on[0] * 480 - int(0.02 * SR)), min(len(y), (on[-1] + 1) * 480 + int(0.08 * SR))
    y = y[a:b].copy(); f = int(0.005 * SR); y[:f] *= np.linspace(0, 1, f); f = int(0.03 * SR); y[-f:] *= np.linspace(1, 0, f)
    return y


def word_times(asr, y, script_words):
    import soxr
    pad = np.zeros(int(0.4 * 16000), np.float32)
    x = np.concatenate([pad, soxr.resample(y, SR, 16000, quality="HQ").astype(np.float32), pad])
    segs, _ = asr.transcribe(x, language="en", beam_size=5, temperature=0.0, condition_on_previous_text=False, word_timestamps=True)
    heard = [(w.word.strip(), w.start - 0.4, w.end - 0.4) for s in segs for w in s.words]
    key = lambda w: "".join(R.norm_words(w)) or w.lower()
    a, b = [key(w) for w in script_words], [key(w) for w, _, _ in heard]
    t = [None] * len(a)
    for op, i0, i1, j0, j1 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op == "equal":
            for k in range(i1 - i0):
                t[i0 + k] = (heard[j0 + k][1], heard[j0 + k][2])
        elif i1 > i0 and j1 > j0:                               # heard otherwise: share the span among the script's words
            s0, s1 = heard[j0][1], heard[j1 - 1][2]
            for k in range(i1 - i0):
                t[i0 + k] = (s0 + (s1 - s0) * k / (i1 - i0), s0 + (s1 - s0) * (k + 1) / (i1 - i0))
    dur = len(y) / SR
    for i in range(len(t)):                                     # a word not heard at all: between its neighbours
        if t[i] is None:
            p = t[i - 1][1] if i and t[i - 1] else 0.0
            nx = next((t[j][0] for j in range(i + 1, len(t)) if t[j]), dur)
            t[i] = (p, max(p, min(nx, p + 0.2)))
    t = [(max(0.0, min(dur, a_)), max(0.0, min(dur, b_))) for a_, b_ in t]
    return [[w, round(a_, 3), round(b_, 3)] for w, (a_, b_) in zip(script_words, t)], sum(x_ == y_ for x_, y_ in zip(a, b)) == len(a) == len(b)


def pause_at(y, e, t_prev_end, t_next_start):
    """The longest quiet run between two words, on the waveform: (from, to) or None."""
    i0, i1 = max(0, int((t_prev_end - 0.2) * 100)), min(len(e), int((t_next_start + 0.2) * 100))
    q = e[i0:i1] < e.max() - 38
    best, run = None, None
    for k, v in enumerate(list(q) + [False]):
        if v and run is None:
            run = k
        if not v and run is not None:
            if best is None or k - run > best[1] - best[0]:
                best = (run, k)
            run = None
    if best is None or (best[1] - best[0]) / 100 < MIN_PAUSE:
        return None
    return (i0 + best[0]) / 100, (i0 + best[1]) / 100


def main():
    from faster_whisper import WhisperModel
    asr = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=4)
    old = json.load(open(os.path.join(ROOT, "out", "vo5", "place", "lines.json")))
    tk = json.load(open(os.path.join(VO6, "takes_E.json")))
    place_old = json.load(open(os.path.join(ROOT, "out", "vo5", "place", "placement.json")))["lines"]
    t4 = json.load(open(os.path.join(HERE, "timing4.json")))
    old_word_t = {}
    for w in t4["words"]:
        old_word_t.setdefault(w["line"], []).append(w["start"])
    os.makedirs(os.path.join(REC, "lines"), exist_ok=True)
    recs, placement, notes, prev_end = [], {}, [], 0.0
    for o in old["lines"]:
        lid = o["id"]; take = tk[lid]["proposed"]
        src = os.path.join(VO6, CHOSEN[lid]) if lid in CHOSEN else os.path.join(VO6, "takes", f"{lid}_t{take}_E.wav")
        y = clip_of(src)
        sf.write(os.path.join(REC, "lines", lid + ".wav"), y, SR, subtype="PCM_24")
        dur, e = len(y) / SR, env(y)
        words, exact = word_times(asr, y, [w for w, _, _ in o["words"]])
        owt = old_word_t[lid]; assert len(owt) == len(words), (lid, len(owt), len(words))
        # where the line may be cut: every sentence start and every start of a piece the editor had, if there is a true pause
        old_piece_at, n = {}, 0                                  # first word of each piece the editor had (a piece may be a clause)
        counts = [len(q["text"].split()) for q in o["pieces"]]
        if sum(counts) != len(words):
            counts = [len(R.norm_words(q["text"])) for q in o["pieces"]]
        assert sum(counts) == len(words) or len(o["pieces"]) == 1, (lid, counts, len(words))
        for q, c in zip(o["pieces"], counts):
            if n:
                old_piece_at[n] = q["id"]
            n += c
        bounds = sorted(set(s["words"][0] for s in o["sentences"][1:]) | set(old_piece_at))
        start_off = MOVED.get(lid, place_old[lid]["start"])
        if start_off < prev_end + GAP:                           # the line before it now runs longer: start just clear of it
            notes.append((lid, "line", "", "pushed clear of the line before it", round(prev_end + GAP - start_off, 2)))
            start_off = round(prev_end + GAP, 3)
        given_old = place_old[lid].get("pieces") or {}
        pieces = [{"id": f"{lid}_p1", "w0": 0, "from": 0.0, "onset": 0.0}]
        cue = {}
        film0 = start_off                                        # film time of clip time 0 for the piece being built
        for j in bounds:
            if not 0 < j < len(words):
                continue
            pz = pause_at(y, e, words[j - 1][2], words[j][1])
            if pz is None:
                continue
            q0, q1 = pz
            natural = film0 + q1                                 # when this word would sound if nothing is moved
            opid = old_piece_at.get(j)
            want = None
            if opid in given_old:
                want = given_old[opid] + (MOVED.get(lid, place_old[lid]["start"]) - place_old[lid]["start"]) + 0.04
            elif owt[j] + (start_off - place_old[lid]["start"]) - natural > DRIFT:
                want = owt[j] + (start_off - place_old[lid]["start"]) - LEAD
            if want is None:
                continue
            want = max(want, film0 + q0 + CLEAR)                 # never before the piece before it has ended
            cut_out, cut_in = q0 + min(0.08, (q1 - q0) / 2), q1 - min(0.04, (q1 - q0) / 2)
            pieces[-1].update(to=round(cut_out, 3), offset=round(q0, 3), fade_out_ms=40.0)
            pid = f"{lid}_p{len(pieces) + 1}"
            pieces.append({"id": pid, "w0": j, "from": round(cut_in, 3), "onset": round(q1, 3), "fade_in_ms": 10.0})
            cue[pid] = round(want - (q1 - cut_in), 3)            # film time at which the piece's samples begin
            film0 = cue[pid] - cut_in
            notes.append((lid, pid, words[j][0], "editor's cue" if opid in given_old else "held for the picture", round(want - natural, 2)))
        pieces[-1].update(to=round(dur, 3), offset=round(dur, 3), fade_out_ms=0)
        late = film0 + dur - END_BY.get(lid, 1e9)
        if late > 0:                                             # the whole line that much earlier, its pieces with it
            assert start_off - late >= prev_end + GAP, (lid, "cannot end by", END_BY[lid])
            start_off = round(start_off - late, 3); cue = {k: round(v - late, 3) for k, v in cue.items()}; film0 -= late
            notes.append((lid, "line", "", "started earlier so that it ends where it ended", round(-late, 2)))
        prev_end = film0 + dur
        pieces[0]["fade_in_ms"] = 0
        w_end = [p["w0"] for p in pieces[1:]] + [len(words)]
        out_p = []
        for p, w1 in zip(pieces, w_end):
            out_p.append({"id": p["id"], "text": " ".join(w for w, _, _ in words[p["w0"]:w1]), "from": p["from"], "to": p["to"], "onset": p["onset"], "offset": p["offset"],
                          "fade_in_ms": p["fade_in_ms"], "fade_out_ms": p["fade_out_ms"], "separable": True, "words": [p["w0"], w1]})
        sents = []
        for s in o["sentences"]:
            i, j = s["words"]
            pc = next(p for p in reversed(out_p) if p["words"][0] <= i)
            sents.append({"id": s["id"], "piece": pc["id"], "text": s["text"], "start": words[i][1] if i else 0.0, "end": words[j - 1][2] if j < len(words) else round(dur, 3), "words": [i, j]})
        r = {k: o[k] for k in ("id", "seq", "text", "earliest_start", "pause_after") if k in o}
        r.update(say=o["text"], context=f"{os.path.relpath(src, ROOT)}: Chatterbox, the film's narrator (N0002, vo5) as reference; " + ("chosen by the owner by ear" if lid in CHOSEN else f"take {take} of 3, kept by the owner"),
                 speed=1.0, passed=True, fails=[], heard=o["text"] if lid in CHOSEN else next(t["heard"] for t in tk[lid]["takes"] if t["take"] == take), recogniser="small.en",
                 word_times_from="small.en", word_times_exact=False, duration=round(dur, 3), words=words, sentences=sents, pieces=out_p,
                 file=f"lines/{lid}.wav", lufs=round(float(M.lufs(y)), 2), peak_dbfs=round(float(20 * np.log10(np.abs(y).max())), 2))
        recs.append(r)
        placement[lid] = {"start": start_off, **({"pieces": cue} if cue else {})}
        print(lid, f"take {take}", f"{dur:.2f} s (was {o['duration']:.2f})", f"{len(out_p)} piece(s)", "" if exact else "words aligned, not all heard alike", flush=True)
    med = float(np.median([r["lufs"] for r in recs]))
    for r in recs:                                               # a line keeps its own level against the median, within 0.75 LU
        r["lufs_measured"] = r["lufs"]; r["lufs"] = round(float(np.clip(r["lufs"], med - 0.75, med + 0.75)), 2)
    doc = {"recording": "E (ruling 61): Chatterbox 0.1.7 on the processor, 10 s of the vo5 narrator's N0002 as reference, natural pace; src/voice/record6.py speak_e",
           "sample_rate": SR, "target_dry_lufs": round(med, 2), "level_rule": "a clip keeps its own level against the median clip, within 0.75 LU either side",
           "how_to_read": "As out/vo5/place/lines.json. pieces: cut only at true pauses (see record6_lines.py); ids <line>_p<n>.", "lines": recs}
    json.dump(doc, open(os.path.join(REC, "lines.json"), "w"), indent=1, ensure_ascii=False)
    json.dump({"about": "Where each line of the E narration starts, on the draft 5 clock (660 s). Written by src/voice/record6_lines.py: line starts are those of out/vo5/place/placement.json (N0102 2.5 s later, ruling 59); pieces: film time at which a separately placed piece's samples begin.",
               "lines": placement}, open(os.path.join(ROOT, "src", "edit", "placement6.json"), "w"), indent=1)
    print(f"{len(recs)} lines, {sum(r['duration'] for r in recs):.0f} s of clips; median {med:.1f} LUFS; {len(notes)} pieces placed separately")
    for n in notes:
        print("  ", *n)


if __name__ == "__main__":
    main()
