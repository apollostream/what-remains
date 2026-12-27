"""The flipbook's voice: every recorded line of the buyer's script as its own file, and the list of all lines.

    out/venv/bin/python src/proof/voice_buyer/export_lines.py
Reads   out/tmp/voice_buyer/takes/*.json, *.npy (the takes kept), src/proof/voice_buyer/script_data.py (the script)
Writes  out/flipbook/voice/<id>.wav     48 kHz mono 16 bit, through the film's voice chain (src/voice/place.py chain())
        out/flipbook/voice/lines.json   every line of the script in film order: id, section, clock, text, wav or null, seconds
        out/flipbook/voice/gain.json    the one gain applied to every line (set once, from the lines recorded at that time,
                                        so that together they sit at -18 LUFS like the hearing clips; kept for later lines)
Safe to run again at any time: a line whose kept take or text has changed is written again, the rest are left.
"""
import hashlib
import json
import os
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import assemble as A  # noqa: E402  (load_new, the chain, the level rule)
SD, P, SR, ROOT = A.SD, A.P, A.SR, A.ROOT
OUT = os.path.join(ROOT, "out", "flipbook", "voice")


def chained(r, d4):
    y = r["y"]
    x, _, _ = P.chain(np.concatenate([y, np.zeros(int(0.3 * SR))]), P.TARGET_LUFS + (r["lufs"] - d4["target_dry_lufs"]))
    return x[:len(y)]


def main():
    os.makedirs(OUT, exist_ok=True)
    new, d4 = A.load_new()
    script = SD.lines_of()
    title = {key: (when, t) for key, when, t, pic, ls in SD.BEATS}
    have = {l["id"]: chained(new[l["id"]], d4) for l in script if l["id"] in new and new[l["id"]]["text"] == l["text"]}
    gp = os.path.join(OUT, "gain.json")
    if os.path.exists(gp):
        gain_db = json.load(open(gp))["gain_db"]
    else:
        allx = np.concatenate([have[i] for i in have])
        gain_db = float(A.LOUD - P.M.lufs(allx))
        json.dump({"gain_db": gain_db, "set_from": sorted(have), "target_lufs_of_those_together": A.LOUD}, open(gp, "w"), indent=1)
    old = {}
    lp = os.path.join(OUT, "lines.json")
    if os.path.exists(lp):
        old = {l["id"]: l for l in json.load(open(lp))["lines"]}
    rows = []
    for l in script:
        when, t = title[l["seq"]]
        row = {"id": l["id"], "section": t, "clock": when, "section_key": l["seq"], "text": l["text"], "wav": None, "seconds": None,
               "pause_after_at_least_s": l["pause_after"]}
        if l["id"] in have:
            x = (have[l["id"]] * 10 ** (gain_db / 20)).astype(np.float32)
            peak = float(np.abs(x).max())
            if peak > 10 ** (-1 / 20):
                x, _, _ = P.M.peak_stop(x)
                x = x.astype(np.float32)
            h = hashlib.sha1(x.tobytes()).hexdigest()[:12]
            fn = l["id"] + ".wav"
            if old.get(l["id"], {}).get("sha") != h or not os.path.exists(os.path.join(OUT, fn)):
                sf.write(os.path.join(OUT, fn), x, SR, subtype="PCM_16")
            k = new[l["id"]]["kept"]
            row.update(wav=f"out/flipbook/voice/{fn}", seconds=round(len(x) / SR, 3), sha=h, lufs=round(float(P.M.lufs(x)), 2) if len(x) > SR else None,
                       peak_dbfs=round(float(20 * np.log10(np.abs(x).max())), 1), passed_exact_words=bool(k["passed"]), said=k.get("why"))
        rows.append(row)
    json.dump({"note": "The buyer's narration, line by line, in film order. wav is null until the line is recorded. Paths are from video/feature/.",
               "script": "out/proof/voice_buyer/script_buyer.md", "sample_rate": SR, "gain_db": round(gain_db, 2),
               "recorded": sum(r["wav"] is not None for r in rows), "of": len(rows), "lines": rows}, open(lp, "w"), indent=1, ensure_ascii=False)
    print(f"{sum(r['wav'] is not None for r in rows)} of {len(rows)} lines exported; gain {gain_db:+.2f} dB")
    for r in rows:
        print(f"  {r['id']} {r['clock']:<13} {'%.2f s' % r['seconds'] if r['wav'] else 'NOT RECORDED':<13} {'' if r['wav'] is None or r['passed_exact_words'] else 'ONE RECOGNISER ONLY '}{r['text'][:60]}")


if __name__ == "__main__":
    main()
