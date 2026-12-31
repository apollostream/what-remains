# Rebuilding "What Remains"

The program code for the film was always in this repository. This folder adds the other things a rebuild needs, which are small but cannot be made again: the recordings, the lists of exact package versions, and a script that downloads the instruments and checks every file.

**What has been tested.** The whole film has **not** been rebuilt from this kit; drawing it takes more than five hours. These parts were tried on December 31, 2026, in a fresh copy of the repository on the computer that made the film:

- Every instrument recording downloaded and matched its checksum.
- Two passages of the score, eight seconds each, were rendered and are the same as the film's, down to rounding. All 2,730 notes were built without an error. The full score was not rendered.
- The placed narration and the sound effects are identical to the film's. The finished mix, made with the score as rendered for the film, matches it to within 0.00001 of full scale.
- Single frames at 75, 150, 260 and 400 seconds were drawn and match the finished film, apart from its video compression. The street at dusk, the footage of the 13 cases and the used-car page were not drawn again.

On another computer, expect a film that looks and sounds the same, not a file that is the same byte for byte.

## What is here

| File | What it is |
|---|---|
| `narration/*.flac`, `narration/lines.json` | The 61 finished lines of the narration, lossless, and their timing. A synthetic voice does not read a line the same way twice on every computer, so these are the ones to use. |
| `reference_narrator.wav` | The recording that sets the narrator's voice, for making new lines. |
| `samples.sha256`, `fetch_samples.sh` | Every instrument recording the score uses, with its checksum, and the script that downloads them (2.2 GB) from their makers at fixed versions. |
| `registry.json`, `belief_trims.json` | The sampler's measurements of those recordings. |
| `score_lock/` | The timing the score was written to. The film's own timing moved a little afterwards, when the narration was recorded again; the score did not. |
| `beds/` | Four background layers of the sound (the hum of the lamps, its change to hiss, the water, the river close by), as saved when the film was made. The timing they were made from has changed since, so a new render gives slightly different ones. `setup.sh` puts them where `src/sound/build.py` finds them; delete `out/tmp/sound/cache` to render new ones. |
| `picture_track.json` | Where the camera stands in each frame, for the sound. `src/sound/picture_export.mjs`, which wrote it, no longer reads the final version of one scene. |
| `requirements-sound.txt`, `requirements-voice.txt`, `../package-lock.json` | Exact versions of every package. |
| `setup.sh` | Installs the packages and puts the files above where the programs look for them. |

## How to rebuild

You need Linux, [uv](https://docs.astral.sh/uv/), Node.js, ffmpeg, git, curl and about 30 GB of disk. Drawing the picture took 5 hours 20 minutes on the computer that made the film (six processor cores, no graphics card). Run everything from `video/feature`.

```bash
bash kit/fetch_samples.sh
bash kit/setup.sh sound picture
```

**The score**

```bash
SCORE_LOCK=$PWD/kit/score_lock out/venv/bin/python src/music/render_score.py all
```

**The voice and the sound**

```bash
out/venv/bin/python src/voice/place.py --vo out/vo6/rec --out out/vo6/place --timing src/voice/timing5.json --placement src/edit/placement6.json
node truth/lights.mjs
node src/sound/river_export.mjs
out/venv/bin/python src/sound/build.py
out/venv/bin/python src/sound/mix5.py mix
out/venv/bin/python src/edit/tighten6.py timeline tighten8.json
out/venv/bin/python src/edit/tighten6.py sound tighten8.json
out/venv/bin/python src/edit/final_peak.py
```

**The picture**

```bash
git show c1fdc0b:index.html > ../../index.html      # the web page as it was when it was filmed
node src/page/capture.cjs                # the page, frame by frame
node src/page/capture.cjs --app
git checkout ../../index.html            # the current page again
node src/world/bakeK.cjs                 # the street at dusk: 120 frames, about 16 seconds each
node tools/render.cjs --timeline out/render/final.timeline.json --out out/render/final
node tools/assemble.cjs --in out/render/final --timeline out/render/final.timeline.json --audio out/mix/final_married.wav --out out/what-remains.mp4
```

To look at single frames first: `node tools/still.cjs --t 75,150 --letterbox --timeline out/render/final.timeline.json`.

**A new line in the narrator's voice** needs `bash kit/setup.sh voice` and `out/venv_tts/bin/python`; `src/voice/` has the programs, and [MAKING.md](../MAKING.md) says how the narration was made.

The browser that draws the picture is fixed by `package.json`. Another version, or a different graphics driver, may change the picture very slightly.

## Licences and credits

- The narrator in `reference_narrator.wav` was made with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache License 2.0). The narration was then made with [Chatterbox](https://github.com/resemble-ai/chatterbox) by Resemble AI (MIT License). Both voices are synthetic.
- The instrument recordings are not in this repository. Their makers and terms are in [`src/music/ATTRIBUTION.md`](../src/music/ATTRIBUTION.md). Salamander Grand Piano, by Alexander Holm, requires credit.
