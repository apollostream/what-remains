"""The owner's draft 3 voice notes (DIRECTOR.md, D3-1, D3-2, D3-3, D3-5, D3-6, D3-7, D3-8): seven narration fixes. Writes out/vo5/.

Run from video/feature/ (one process at a time; the machine is shared):
    out/venv/bin/python src/voice/record5.py cands [fix ...]   say every candidate of the fixes (go, honestly, outcome, and, ask, hold, stones)
    out/venv/bin/python src/voice/record5.py table [fix ...]   the candidates and their measures, as text
    out/venv/bin/python src/voice/record5.py build             choose, join into the lines, level, chain: dry/, chain/, old/, context/, lines.json, listen.html
    out/venv/bin/python src/voice/record5.py records           the kept takes as records of out/vo4/lines.json, for the placer: vo4_records.json
    out/venv/bin/python src/voice/record5.py placefiles        out/vo5/place: lines.json, lines/, placement.json for place.py (--vo, --placement)

The picture is locked. No line moves its start, and the sentences of a line that do not change keep vo4's own samples at
vo4's own times (events are cued on them): only the changed sentence is new, cut at the pause the voice left from a call
that says the WHOLE line (so it is said in the line's context, with the line's style row), and laid where the old one began.
The cast, booth, engineer and checker are record4.py's. Stress the model does not give from the text is asked for with the
model's own stress marks on the phonemes; where a stronger stress is wanted, the pitch, length and level of that syllable
are redrawn with Praat's overlap-add resynthesis (vo5lib.redraw; the method of src/proof/voice_buyer/record_y0902.py).
out/vo4, the mix, the timeline and the scenes are not touched; nothing is placed or mixed here.
"""
import json
import os
import re
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import vo5lib as V  # noqa: E402

R, R3, R4, SR = V.R, V.R3, V.R4, V.SR
OUT, VO4 = V.OUT, os.path.join(V.ROOT, "out", "vo4")
TAKES = os.path.join(OUT, "takes")
os.makedirs(TAKES, exist_ok=True)
D4 = {r["id"]: r for r in json.load(open(os.path.join(VO4, "lines.json")))["lines"]}
T3 = json.load(open(os.path.join(HERE, "timing3.json")))
START = {l["id"]: l["start"] for l in T3["lines"]}
PRE = 0.020          # a clip starts 20 ms before its first sound (record2.cut)


def old_clip(i):
    y, sr = sf.read(os.path.join(VO4, "lines", i + ".wav"), dtype="float32")
    assert sr == SR
    return y


def words_and_cuts(two, y, text):
    """(words, cuts between the sentences of text) for a call, or None if the recognisers' words are not the script's."""
    words, by = R3.word_times(two, y, text)
    if words is None:
        return None
    cuts, i = [], 0
    for s in R.split_sentences(text)[:-1]:
        i += len(re.findall(R3.WORD, s))
        cuts.append(R3.find_cut(y, words[i - 1][2], words[i][1]))
    return words, cuts


def onset_end(x):
    """(first sound, last sound) of a part, s, on the waveform."""
    db = R3.frames_db(x)
    on = np.where(db > R3.QUIET_DB)[0]
    return on[0] * 0.005, (on[-1] + 1) * 0.005


def boundary(y, guess, win=0.09):
    """A word boundary near the recogniser's guess: the bottom of a dip in level if there is one (a stop's closure, a
    pause), otherwise the moment of fastest spectral change (two vowels running together)."""
    fr = int(SR * 0.005)
    a, b = max(0, int((guess - win) * SR)), min(len(y), int((guess + win) * SR))
    p = (y[a:a + (b - a) // fr * fr].reshape(-1, fr).astype(np.float64) ** 2).mean(1)
    p = np.convolve(p, np.ones(3) / 3, "same")
    db = 10 * np.log10(p + 1e-14)
    k = int(np.argmin(db))
    if 0 < k < len(db) - 1 and db[k] < min(db[:k].max(), db[k + 1:].max()) - 6:
        return round(a / SR + (k + 0.5) * 0.005, 3), "dip"
    return round(V.spectral_boundary(y, guess - win, guess + win), 3), "spectral"


def pitch_shape(x):
    """5th to 95th percentile range of the pitch, and where the last 60 ms sit against the median, semitones."""
    t, f = V.praat_f0(x)
    v = f[~np.isnan(f)]
    if len(v) < 10:
        return None, None
    return round(V.st(np.percentile(v, 95), np.percentile(v, 5)), 1), round(V.st(np.median(v[-6:]), np.median(v)), 1)


def end_move(x):
    """How the last syllable moves: its last 60 ms against the 120 ms before that, semitones (Praat's tracker)."""
    t, f = V.praat_f0(x)
    v = f[~np.isnan(f)]
    if len(v) < 28:
        return None
    return round(V.st(np.median(v[-6:]), np.median(v[-28:-16])), 1)


# ---------------------------------------------------------------- the fixes: what is said

def ph_swap(booth, text, swaps):
    ph = booth.phonemes(text)
    for a, b in swaps:
        assert a in ph, (a, ph)
        ph = ph.replace(a, b)
    return "ph:" + ph


N0402_SAY = ("Fifty-five of them really are sound cars at a fair price. The rest have something wrong: a fault the seller knows about, "
             "hidden damage, or something else. And you're at one of these curbs, with no way of knowing which. ")
N0403_HEAD = "So decide now, before the car can talk you into anything, how sure you need to be. Say eighty-five out of a hundred, to buy or to leave. "

FIXES = {
    "go": dict(id="N0102", text="Go on. Look at it.", part=None, speeds=[0.87, 0.85, 0.89, 0.83],
               says=lambda b: [("ph:ɡˈoʊ ɔn. lˈʊk æɾɪt.", "stress marks: Go and Look carry it, on and at it do not"),
                               ("ph:ɡˈoːʊ ɔn. lˈʊk æɾɪt.", "the same, Go held"),
                               ("ph:ɡˈoʊ ɔn… lˈʊk æɾɪt.", "the same, a beat between the two"),
                               ("ph:ɡˈoʊ ɔn. lˈʊk æt ɪt.", "the same, at it said as two words")]),
    "honestly": dict(id="N0201", text="Honestly, you've already decided. You only came to make sure.", part=(0, 1), speeds=[0.85, 0.87, 0.83, 0.89],
                     says=lambda b: [("Honestly, you've already decided. You only came to make sure.", "as written"),
                                     ("Honestly — you've already decided. You only came to make sure.", "Honestly set off by a dash"),
                                     ("Honestly… you've already decided. You only came to make sure.", "Honestly, then a beat"),
                                     ("Honestly: you've already decided. You only came to make sure.", "Honestly announced by a colon")]),
    "outcome": dict(id="N0603", text="Funny thing: you know more than you did, and you're less sure about the true outcome.", part=None,
                    speeds=[0.83, 0.86, 0.89, 0.92],
                    says=lambda b: [("Funny thing: you know more than you did, and you're less sure about the true outcome.", "as written"),
                                    ("Funny thing — you know more than you did, and you're less sure about the true outcome.", "vo4's dash"),
                                    ("Funny thing — you know more than you did… and you're less sure about the true outcome.", "vo4's other take: the turn waited for")]),
    "and": dict(id="N1004", text="Here's the hard part. You were right to walk, and you may have walked away from a good car. Both are true.", part=(1, 2),
                speeds=[0.80, 0.82, 0.84, 0.86],
                says=lambda b: [(ph_swap(b, FIXES["and"]["text"], [("wˈɔːk, ænd juː", "wˈɔːk, ˈænd juː")]), "and stressed, after the comma"),
                                (ph_swap(b, FIXES["and"]["text"], [("wˈɔːk, ænd juː", "wˈɔːk — ˈænd juː")]), "and stressed, after a dash"),
                                (ph_swap(b, FIXES["and"]["text"], [("wˈɔːk, ænd juː", "wˈɔːk… ˈænd juː")]), "and stressed, after a beat"),
                                (ph_swap(b, FIXES["and"]["text"], [("wˈɔːk, ænd juː", "wˈɔːk; ˈænd, juː")]), "and stressed and set off both sides")]),
    "ask": dict(id="N1207", text="Whatever you're wondering about, put in what could be true, add the clues as they come, and see what remains. Go on, ask it something.",
                part=(1, 2), speeds=[0.82, 0.84, 0.80],
                says=lambda b: [(ph_swap(b, FIXES["ask"]["text"], [("ɡˌoʊ ˈɔn, ˈæsk ɪt sˈʌmθɪŋ.", "ɡˈoʊ ɔn, ˈæsk ɪt sˌʌmθɪŋ!")]), "Go and ask carry it; an exclamation mark"),
                                (ph_swap(b, FIXES["ask"]["text"], [("ɡˌoʊ ˈɔn, ˈæsk ɪt sˈʌmθɪŋ.", "ɡˈoʊ ɔn… ˈæsk ɪt sˌʌmθɪŋ!")]), "the same, a beat after on"),
                                (ph_swap(b, FIXES["ask"]["text"], [("ɡˌoʊ ˈɔn, ˈæsk ɪt sˈʌmθɪŋ.", "ɡˈoʊ ɔn — ˈæsk ɪt sˌʌmθɪŋ!")]), "the same, a dash after on"),
                                (ph_swap(b, FIXES["ask"]["text"], [("ɡˌoʊ ˈɔn, ˈæsk ɪt sˈʌmθɪŋ.", "ɡˈoʊ ɔn. ˈæsk ɪt sˌʌmθɪŋ!")]), "the same, a full stop after on"),
                                (ph_swap(b, FIXES["ask"]["text"], [("ɡˌoʊ ˈɔn, ˈæsk ɪt sˈʌmθɪŋ.", "ɡˈoʊ ɔn, ˈæsk ɪt sˌʌmθɪŋ.")]), "Go and ask carry it; a full stop")]),
    "hold": dict(id="N0209", text="Hold on…", part=None, speeds=[0.87, 0.90, 0.84, 0.92],
                 says=lambda b: [("Hold on…", "as written"), ("Hold on —", "broken off"), ("Hold on.", "plainly"), ("Hold on…?", "half asked"),
                                 ("ph:hˈoʊld ɔn…", "Hold carries it"), ("ph:hˌoʊld ˈɔːn…", "on held")]),
    "stones": dict(id="N0403", text=N0403_HEAD + "See the two lines of stones? Eighty-five, either way.", part=(2, 4), lead=N0402_SAY, speeds=[0.85, 0.87, 0.83],
                   says=lambda b: [(N0403_HEAD + "See the two lines of stones? Eighty-five, either way.", "as written"),
                                   (N0403_HEAD + "See the two lines of stones? Eighty-five — either way.", "either way set off by a dash"),
                                   (N0403_HEAD + "See the two lines of stones? Eighty-five… either way.", "either way waited for"),
                                   (N0403_HEAD + "See the two lines of stones…? Eighty-five, either way.", "the question held open")]),
}

# Second rounds, after the first was measured against the slots (the reasons are in out/vo5/lines.json and the report):
#   outcome  the longer line does not fit its 4.2 s at the method's speeds (4.5 s of sound at 0.92): said quicker
#   and      the sentence must end where vo4's did (the shadow passes the house on "car"), with a beat added: said quicker
#   stones   the new ending must be over by 180.4: said a little quicker
FIXES["outcome2"] = dict(FIXES["outcome"], speeds=[0.96, 1.0, 1.04, 1.08],
                         says=lambda b: [("Funny thing: you know more than you did, and you're less sure about the true outcome.", "as written"),
                                         ("Funny thing — you know more than you did, and you're less sure about the true outcome.", "vo4's dash"),
                                         ("Funny thing: you know more than you did and you're less sure about the true outcome.", "no comma before and: the voice carries on")])
#   honestly the new first sentence is shorter than the old one, and its start and the second sentence's are fixed: said slower,
#            so that the pause between the two does not open up
FIXES["honestly2"] = dict(FIXES["honestly"], speeds=[0.80, 0.81, 0.82],
                          says=lambda b: [x for x in FIXES["honestly"]["says"](b) if "beat" not in x[1]])
FIXES["and2"] = dict(FIXES["and"], speeds=[0.88, 0.90, 0.92],
                     says=lambda b: FIXES["and"]["says"](b)[:3])
FIXES["stones2"] = dict(FIXES["stones"], speeds=[0.89, 0.90, 0.92],
                        says=lambda b: [FIXES["stones"]["says"](b)[0], FIXES["stones"]["says"](b)[2]])

# Third round, after the owner listened (2026-12-27): fix 1 as first made (Go and Look both leaned on) was not approved.
#   goflow   "GO on, look at it." in the manner of the kept N1207: the weight on Go only, a short break, the rest light and flowing
#   gwan     "G'wan. Look at it.": Go on run together into one stressed syllable (record5.gwan below: the recognisers have no
#            such word, so a take is kept when they return go on, or a spelling of g'wan, and not another word)
FIXES["goflow"] = dict(id="N0102", text="Go on, look at it.", part=None, speeds=[0.85, 0.87, 0.89, 0.83],
                       says=lambda b: [("ph:ɡˈoʊ ɔn, lʊk æɾɪt.", "Go carries it; look at it unstressed, after a comma"),
                                       ("ph:ɡˈoʊ ɔn. lʊk æɾɪt.", "the same, a full stop after on"),
                                       ("ph:ɡˈoʊ ɔn… lʊk æɾɪt.", "the same, a beat after on"),
                                       ("ph:ɡˈoʊ ɔn, lˌʊk æɾɪt.", "Go carries it; look with the lesser stress mark"),
                                       ("ph:ɡˈoʊ ɔn. lˌʊk æɾɪt.", "the same, a full stop after on"),
                                       ("ph:ɡˈoːʊ ɔn, lʊk æɾɪt.", "Go held; look at it unstressed")])
# (the model ran on straight into look in every one of those, full stop and ellipsis included: punctuation that makes it stop)
FIXES["goflow2"] = dict(FIXES["goflow"], speeds=[0.85, 0.88],
                        says=lambda b: [("ph:ɡˈoʊ ɔn! lʊk æɾɪt.", "Go carries it; an exclamation mark after on"),
                                        ("ph:ɡˈoʊ ɔn — lʊk æɾɪt.", "Go carries it; a dash after on"),
                                        ("ph:ɡˈoʊ ɔn; lʊk æɾɪt.", "Go carries it; a semicolon after on"),
                                        ("ph:ɡˈoʊ ɔn… … lʊk æɾɪt.", "Go carries it; two beats after on"),
                                        ("ph:ɡˈoʊ ɔn. lʊk æɾɪt!", "Go carries it; a full stop after on and an exclamation mark, as the kept N1207"),
                                        ("ph:ɡˈoʊ ɔn: lʊk æɾɪt.", "Go carries it; a colon after on")])

GWAN_SAYS = [("ph:ɡwˈɑːn. lʊk æɾɪt.", "g'wan with the vowel of father"), ("ph:ɡwˈɑːn… lʊk æɾɪt.", "the same, a beat after"),
             ("ph:ɡwˈɔːn. lʊk æɾɪt.", "g'wan with the vowel of on"), ("ph:ɡwˈɔːn… lʊk æɾɪt.", "the same, a beat after"),
             ("ph:ɡəwˈɑːn. lʊk æɾɪt.", "g'wan with a trace of the first vowel"), ("ph:ɡwˈɑːn. lˌʊk æɾɪt.", "g'wan; look with the lesser stress mark"),
             ("G'wan. Look at it.", "spelt g'wan, the model's own reading"), ("Gwahn. Look at it.", "spelt gwahn, the model's own reading")]
GWAN_OK = {"go on", "gwan", "g'wan", "gwon", "g'won", "gwaan", "gwahn", "gwarn", "gowan", "guan", "goan", "go 'on", "g'on"}


def gwan(booth, two):
    """Candidates for "G'wan. Look at it.": kept when both recognisers return look at it after one of GWAN_OK."""
    out = []
    for say, why in GWAN_SAYS:
        for sp in (0.85, 0.87, 0.89):
            y, ph, eng = V.say(booth, say, sp)
            hs = [R.hear(a, y) for a in two]
            first, tail_ok = [], []
            for h in hs:
                n = " ".join(R.norm_words(h)) if not isinstance(R.norm_words(h), str) else R.norm_words(h)
                tail_ok.append(n.endswith("look at it"))
                first.append(n[:-len("look at it")].strip() if tail_ok[-1] else n)
            key = f"gwan_{len(out):02d}"
            c = {"fix": "gwan", "key": key, "say": say, "why": why, "speed": sp, "phonemes": ph, "heard": hs, "first_heard_as": first,
                 "call_seconds": round(len(y) / SR, 3), "fails": []}
            if not all(tail_ok):
                c["fails"].append("look at it was not heard by both recognisers")
            elif not all(f.replace("’", "'") in GWAN_OK for f in first):
                c["fails"].append(f"the first word was heard as another word: {first}")
            on, off = onset_end(y)
            c.update({"sound_from": round(on, 3), "sound_to": round(off, 3), "pauses": [[round(a, 3), round(b, 3)] for a, b in R3.pauses_in(y)]})
            np.save(os.path.join(TAKES, key + ".npy"), y)
            out.append(c)
            print(f"{key} @{sp} {len(y) / SR:.2f}s heard {hs} fails {c['fails']} | {why} | {ph}", flush=True)
        V.save_caches()
    json.dump(out, open(os.path.join(TAKES, "gwan.json"), "w"), indent=1, ensure_ascii=False, default=float)


def candidates(name, booth, two):
    fx = FIXES[name]
    text, part = fx["text"], fx["part"]
    lead = fx.get("lead", "")
    out = []
    for say, why in fx["says"](booth):
        for sp in fx["speeds"]:
            if lead:      # said in one call with the line before it, as vo4 said it
                assert not say.startswith("ph:")
                full_say, full_text = lead + say, lead + text
                if len(booth.k.tokenizer.tokenize(booth.phonemes(full_say))) > R4.JOINT_TOKENS:
                    full_say, full_text, lead_n = say, text, 0
                else:
                    lead_n = len(R.split_sentences(lead))
            else:
                full_say, full_text, lead_n = say, text, 0
            y, ph, eng = V.say(booth, full_say, sp)
            ok, hs = V.heard_as(two, y, full_text)
            c = {"fix": name, "say": say, "why": why, "speed": sp, "call_seconds": round(len(y) / SR, 3), "call_heard_exactly": ok, "call_heard": hs,
                 "row": int(booth.last_row) if hasattr(booth, "last_row") else None, "model_head_ms": eng["model_head_ms"], "model_tail_ms": eng["model_tail_ms"]}
            key = f"{name}_{len(out):02d}"
            c["key"] = key
            wc = words_and_cuts(two, y, full_text) if any(ok) else None
            if wc is None:
                c["fails"] = ["the call was not heard as the script's words"]
                out.append(c)
                continue
            words, cuts = wc
            c["sentence_cuts"] = cuts
            if part is None:
                seg, a0 = y, 0.0
                seg_text = text
                rest = None
            else:
                pa, pb = part[0] + lead_n, part[1] + lead_n
                sents = R.split_sentences(full_text)
                need = ([cuts[pa - 1]] if pa > 0 else []) + ([cuts[pb - 1]] if pb < len(sents) else [])
                if any(k["kind"] != "pause" for k in need):
                    c["fails"] = ["the voice did not stop at the sentence boundary where the part is cut"]
                    out.append(c)
                    continue
                a0 = cuts[pa - 1]["in"] if pa > 0 else 0.0
                b0 = cuts[pb - 1]["out"] if pb < len(sents) else len(y) / SR
                seg = V.trim(y[int(a0 * SR):int(b0 * SR)], keep_ms=20)
                on = cuts[pa - 1]["quiet_to"] if pa > 0 else 0.0
                a0 = on - 0.020 if pa > 0 else 0.0     # the part's clock: 20 ms before its first sound
                seg_text = " ".join(sents[pa:pb])
                # the unchanged sentences of the same line in this call, for the level match
                keep = [k for k in range(lead_n, len(sents)) if not pa <= k < pb]
                spans = []
                for k in keep:
                    ka = cuts[k - 1]["quiet_to"] if k > 0 else 0.0
                    kb = cuts[k]["quiet_from"] if k < len(sents) - 1 else len(y) / SR
                    spans.append((k - lead_n, V.level(y[int(ka * SR):int(kb * SR)])))
                rest = spans
                ok2, hs2 = V.heard_as(two, seg, seg_text)
                c["part_heard_exactly"], c["part_heard"] = ok2, hs2
                nw0 = sum(len(re.findall(R3.WORD, s)) for s in sents[:pa])
                nw1 = nw0 + sum(len(re.findall(R3.WORD, s)) for s in sents[pa:pb])
                words = [[w, round(a - a0, 3), round(b - a0, 3)] for w, a, b in words[nw0:nw1]]
            on, off = onset_end(seg)
            c.update({"part_text": seg_text, "part_seconds": round(len(seg) / SR, 3), "sound_from": round(on, 3), "sound_to": round(off, 3),
                      "words": words, "level_db": round(V.level(seg), 2), "unchanged_levels_db": rest,
                      "pauses": [[round(a, 3), round(b, 3)] for a, b in R3.pauses_in(seg)] if hasattr(R3, "pauses_in") else None})
            rng, land = pitch_shape(seg)
            c["range_st"], c["landing_st"] = rng, land
            t, f = V.praat_f0(seg)
            v = f[~np.isnan(f)]
            c["f0_med_hz"] = round(float(np.median(v)), 1)
            c["fails"] = []
            if part is None and not (ok[0] or ok[1]):
                c["fails"].append("not heard as the script's words")
            if part is not None and not all(c["part_heard_exactly"]):
                c["fails"].append("the part on its own was not heard exactly by both recognisers")
            # the band is a whole call's median (record2): a short part cut from a call may sit off it and be the same voice
            if part is None and not R.BAND[0] <= c["f0_med_hz"] <= R.BAND[1] and len(re.findall(R3.WORD, seg_text)) > 4:
                c["fails"].append(f"median pitch {c['f0_med_hz']} Hz outside the voice's band")
            np.save(os.path.join(TAKES, key + ".npy"), seg)
            out.append(c)
            print(f"{key} @{sp} {c['part_seconds']:.2f}s range {rng} land {land} fails {c['fails']} | {why}", flush=True)
        V.save_caches()
    json.dump(out, open(os.path.join(TAKES, name + ".json"), "w"), indent=1, ensure_ascii=False, default=float)
    return out


def table(names):
    for name in names:
        fp = os.path.join(TAKES, name + ".json")
        if not os.path.exists(fp):
            continue
        for c in json.load(open(fp)):
            print(f"{c['key']} @{c['speed']} {c.get('part_seconds')}s sound {c.get('sound_from')}..{c.get('sound_to')} range {c.get('range_st')} land {c.get('landing_st')} "
                  f"lvl {c.get('level_db')} call {c['call_heard_exactly']} part {c.get('part_heard_exactly')} fails {c['fails']} | {c['why']}")
            if c.get("words"):
                print("     " + " ".join(f"{w}[{a:.2f}-{b:.2f}]" for w, a, b in c["words"]) + f"  pauses {c.get('pauses')}")


if __name__ == "__main__":
    cmd, names = sys.argv[1], sys.argv[2:] or list(FIXES)
    if cmd == "cands":
        booth, two = R.Booth(cache=V.CACHE), R.ears()
        for n in names:
            gwan(booth, two) if n == "gwan" else candidates(n, booth, two)
    elif cmd == "table":
        table(names)
    elif cmd == "build":
        import build5
        build5.main()
    elif cmd == "records":
        import build5
        build5.records()
    elif cmd == "placefiles":
        import build5
        build5.placefiles()
