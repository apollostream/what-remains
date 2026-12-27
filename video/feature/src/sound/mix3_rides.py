"""The written rides of the third mix: which sentences need the music moved to stand 10 to 14 LU under the voice, and by how much.

    out/venv/bin/python src/sound/mix3_rides.py        -> src/sound/mix3_rides.json   (about 40 s)

Reads the four music stems and the voice exactly as mix3.py does (same gain, same lift, same peak stop), measures every
sentence at the one gain, and for each sentence outside LO..HI finds the fixed number of dB that brings it to the nearer
edge with a little in hand. The eased edges of a ride reach into its neighbours, so the solve is repeated on all sentences
until none is outside. Nothing listens to the programme while it plays: the result is a list of numbers, written down.
"""
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mix3 as M

LO, HI, IN_HAND = 10.0, 14.0, 0.35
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
    pm0 = M.kpower(m0)
    del m0
    sents = M.sentences()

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
        now = under(M.ride_curve([dict(t0=a, t1=b, db=ride[sid]) for a, b, sid, _ in sents if sid in ride]))
        bad = 0
        for (a, b, sid, _), u in zip(sents, now):
            if u is None:
                continue
            if u < LO + 0.1:                                       # music too near the voice: down
                ride[sid] = max(-MAX_DB, ride.get(sid, 0.0) - 0.7 * ((LO + IN_HAND) - u)); bad += 1
            elif u > HI - 0.1:                                     # music too far under: up
                ride[sid] = min(MAX_DB, ride.get(sid, 0.0) + 0.7 * (u - (HI - IN_HAND))); bad += 1
        print(it, "outside:", bad, flush=True)
        if not bad:
            break
    rides = [dict(id=sid, t0=a, t1=b, db=round(ride[sid], 2), was_lu=round(u0, 1)) for (a, b, sid, _), u0 in zip(sents, base) if sid in ride and abs(ride[sid]) >= 0.05]
    ids = [x[2] for x in sents]
    for r in list(rides):                                          # a ride of more than 3 dB is approached slowly where nobody speaks before it:
        prev_end = max([b for a, b, _, _ in sents if b <= r["t0"]] + [0.0])   # half its value for the three seconds before, so the rise is a crescendo, not a step
        if abs(r["db"]) > 3.0 and r["t0"] - prev_end > 4.0:
            rides.append(dict(id="approach to " + r["id"], t0=round(r["t0"] - 3.15, 3), t1=round(r["t0"] - 0.3, 3), db=round(r["db"] / 2, 2), was_lu=None))
    rides.sort(key=lambda r: r["t0"])
    final = under(M.ride_curve(rides))
    for r in rides:
        if r["id"] not in ids:
            continue
        r["solved_lu"] = round(final[ids.index(r["id"])], 1)
    json.dump(dict(about="Written by src/sound/mix3_rides.py; read by src/sound/mix3.py. db: the music's fader over the sentence t0..t1 (film seconds), added to the one gain and the lift. "
                         "was_lu: the music under the voice at the one gain; solved_lu: with the rides, as the solver measures (mix3.json has the figure from the finished mix).",
                   target=[LO, HI], in_hand=IN_HAND, rides=rides), open(os.path.join(M.HERE, "mix3_rides.json"), "w"), indent=1)
    vals = [u for u in final if u is not None]
    print(len(rides), "rides;", "least", round(min(vals), 2), "most", round(max(vals), 2))
    for r in rides:
        print(r)


if __name__ == "__main__":
    main()
