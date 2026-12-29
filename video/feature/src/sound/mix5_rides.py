"""The written rides of the fourth mix. mix3's rides (src/sound/mix3_rides.json) are kept as they are for every sentence
of a line that was not re-recorded; the sentences of the changed lines (CHANGED) are solved again against the new takes,
the way mix3_rides.py solves. N0300 "Hold on." is not ridden: the only music under it is the pluck, set by its own fader.

    out/venv/bin/python src/sound/mix4_rides.py        -> src/sound/mix4_rides.json
"""
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mix5  # noqa: F401  (sets mix4 up for the E narration)
import mix4 as M

LO, HI, IN_HAND = 10.0, 14.0, 0.35
CHANGED = tuple(l["id"] for l in M.TIMING["lines"] if l["id"] != "N0300")   # the whole narration is new; N0300 is not ridden
MAX_DB = 5.0


def main():
    M.USE_RIDES = False
    v, _ = M.voice()
    v *= M.amp(M.VOICE_DB)
    pv = M.kpower(np.stack([v, v], axis=1))
    lift, _, _ = M.music_curve()
    m0 = np.zeros((M.N, 2), np.float32)
    for name in M.STEMS:
        m0 += M.read(f"out/music/stems/{name}.wav")
    m0 *= M.amp(M.MUSIC_DB + M.to_samples(lift))[:, None].astype(np.float32)
    M.add_extras(m0)
    pm0 = M.kpower(m0)
    del m0
    sents = M.sentences()
    old = json.load(open(os.path.join(M.HERE, "mix3_rides.json")))["rides"]
    kept = [dict(r, **{"from": "mix3"}) for r in old if r["id"].replace("approach to ", "").split("_")[0] not in CHANGED]
    free = {sid for _, _, sid, lid in sents if lid in CHANGED}

    def under(curve):
        g2 = 10 ** (curve.reshape(-1, 10).mean(axis=1) / 10)       # the ride per 100 ms block, as power
        out = []
        for a, b, sid, _ in sents:
            i0, i1 = int(round(a * 10)), max(int(round(b * 10)), int(round(a * 10)) + 1)
            mu = M.lk(pv[i0:i1].mean()) - M.lk((pm0[i0:i1] * g2[i0:i1]).mean())
            out.append(float(mu) if mu < 40 else None)
        return out

    base = under(np.zeros(M.FILM_S * 100))
    ride = {}
    for it in range(40):
        now = under(M.ride_curve(kept + [dict(t0=a, t1=b, db=ride[sid]) for a, b, sid, _ in sents if sid in ride]))
        bad = 0
        for (a, b, sid, _), u in zip(sents, now):
            if u is None or sid not in free:
                continue
            if u < LO + 0.1:                                       # music too near the voice: down
                ride[sid] = max(-MAX_DB, ride.get(sid, 0.0) - 0.7 * ((LO + IN_HAND) - u)); bad += 1
            elif u > HI - 0.1:                                     # music too far under: up
                ride[sid] = min(MAX_DB, ride.get(sid, 0.0) + 0.7 * (u - (HI - IN_HAND))); bad += 1
        print(it, "outside:", bad, flush=True)
        if not bad:
            break
    rides = kept + [dict(id=sid, t0=a, t1=b, db=round(ride[sid], 2), was_lu=round(u0, 1), **{"from": "mix5"}) for (a, b, sid, _), u0 in zip(sents, base) if sid in ride and abs(ride[sid]) >= 0.05]
    ids = [x[2] for x in sents]
    for r in [x for x in rides if x["from"] == "mix5"]:                                          # a ride of more than 3 dB is approached slowly where nobody speaks before it:
        prev_end = max([b for a, b, _, _ in sents if b <= r["t0"]] + [0.0])   # half its value for the three seconds before, so the rise is a crescendo, not a step
        if abs(r["db"]) > 3.0 and r["t0"] - prev_end > 4.0:
            rides.append(dict(id="approach to " + r["id"], t0=round(r["t0"] - 3.15, 3), t1=round(r["t0"] - 0.3, 3), db=round(r["db"] / 2, 2), was_lu=None, **{"from": "mix5"}))
    rides.sort(key=lambda r: r["t0"])
    final = under(M.ride_curve(rides))
    for r in rides:
        if r["id"] not in ids:
            continue
        r["solved_lu"] = round(final[ids.index(r["id"])], 1)
    json.dump(dict(about="Written by src/sound/mix4_rides.py; read by src/sound/mix4.py. from: mix3 = kept as mix3 had it, mix4 = solved against the new take. db: the music's fader over the sentence t0..t1 (film seconds), added to the one gain and the lift. "
                         "was_lu: the music under the voice at the one gain; solved_lu: with the rides, as the solver measures (mix3.json has the figure from the finished mix).",
                   target=[LO, HI], in_hand=IN_HAND, rides=rides), open(os.path.join(M.HERE, "mix5_rides.json"), "w"), indent=1)
    for (a, b, sid, lid), u in zip(sents, final):
        if u is not None and not LO <= u <= HI:
            print("OUTSIDE", sid, a, round(u, 2), "(free)" if sid in free else "(kept line)")
        if lid == "N0300":
            print("N0300 music under voice", sid, None if u is None else round(u, 2))
    vals = [u for u in final if u is not None]
    print(len(rides), "rides;", "least", round(min(vals), 2), "most", round(max(vals), 2))
    for r in rides:
        print(r)


if __name__ == "__main__":
    main()
