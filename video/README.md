# The used-car film

**[Watch the finished film](https://drive.google.com/file/d/18hkPOwJQTQieFCvUSYxtwDvAkXb6wAN0/view)** (2 minutes 37 seconds, with sound).

A film of two minutes and thirty-seven seconds about the used-car example. It has captions and an original score,
and no voice. It joins two kinds of picture: drawn animation that explains the idea, and footage of the real page
being used. Every number on screen is computed in the film from the same priors and dials as the page's built-in
example, or is read off the page itself.

| Scene | Time | What happens |
|---|---|---|
| Title card | 0:00 | "What Remains: the used car", and who made it. |
| Cold open | 0:05 | "You have found the car." "Is it hiding a problem?" |
| 01 · Everything that could be true | 0:15 | The car becomes one of a hundred that look just like it: 55 sound, 20 with a fault the seller knows about, 15 with covered-up accident damage, 10 with something else wrong. |
| 02 · A clue arrives | 0:35 | It is priced 15% under similar listings. Of each kind, only some would be priced like that. 63 cars are struck out; of the 37 that remain, 11 are sound. |
| 03 · The river of possible worlds | 0:50 | The surviving cars shrink into specks and flow as the river. The same clue is now a gate with a waist of 37%. Two more clues close two more gates: the service records pull belief back, then the seller and the mechanic take a sound car from 46% to 11%. |
| 04 · What remains | 1:25 | No single problem is more likely than not, but three of the four possibilities call for the same action: "Walk away", 89%, past the bar of 85%. |
| 05 · The instrument | 1:37 | Footage of the page itself: a cursor drags the dials of the third clue and the real river pinches; the verdict and the decision box; the checks ranked by what they are worth. |
| Six questions | 2:05 | Six other example cases, a bar of music each. On every cut the page dims around the question, a tag names its field, a line sweeps under it and sparks fly from its edges. |
| Close | 2:20 | The line from *The Sign of the Four* that the page's name comes from, the title, the address and the credits. |

## Files

| File | What it is |
|---|---|
| `film.html` | The film. `frame(t)` draws the picture for any moment `t` in seconds, the same way every time (random numbers come from a fixed seed). It draws the cars, the river and the words, and lays the page footage in for scene 05. Opened in a browser it plays in real time, silently, once the footage exists in `out/app`; `film.html?t=72.5` shows one moment. |
| `capture.cjs` | Films the real `index.html` for scene 05, frame by frame. It replaces the page's clock with one it advances a thirtieth of a second at a time and seeds its random numbers, so the footage never drops a frame and is the same on every run. It also draws the cursor. |
| `score.py` | The score, synthesised with numpy and scipy: a pad, a plucked arpeggio, a bass, a kick and a hat, air rising into each gate and a low hit as it closes. Seeded, so the file is identical on every run. |
| `render.cjs` | Captures `film.html` frame by frame in a headless Chromium and joins the frames and the score with ffmpeg. |

## Building it

Needs Node with the Playwright package and a Chromium, Python 3 with numpy and scipy, ffmpeg, and network access
for the three Google Fonts (the renderer stops if one fails to load). From the repository root:

```bash
node video/capture.cjs                                   # the page footage: about a minute and a half
python3 video/score.py video/out/score.wav               # the score: a few seconds
node video/render.cjs --stills 4,13,26.5,43.2,52.3,79,95,105,126,151   # single frames to look at first
node video/render.cjs --draft                            # 960x540 at 15 frames a second, a quick look
node video/render.cjs                                    # 1920x1080 at 30 frames a second: several minutes
```

`--playwright DIR` and `--chromium PATH` point at a Playwright package and a browser that are not on the default
path; `--out DIR` changes the output folder for all three steps (default `video/out`, which is not committed).

## The score against the picture

The score runs at 96 beats a minute, so a bar lasts 2.5 seconds, and the film's events sit on bar lines.

| Time | Bar | Picture | Music |
|---|---|---|---|
| 0:00 | prelude | the title card | a low D with a fifth above it, and two bells |
| 0:05 | 0 | the cold open | three lone notes over a quiet D minor pad |
| 0:15 | 4 | a hundred cars | a run of soft notes as they arrive, then one note for each kind as it is named |
| 0:42.5 | 15 | the cars are struck out | air rising, then the first hit; kick and hat begin |
| 0:50 | 18 | the cars become the river | a rising run |
| 1:02.5 | 23 | clue two closes | a lighter passage in F, a gentler hit |
| 1:17.5 | 29 | clue three closes | the largest hit, the fullest texture |
| 1:25 | 32 | the verdict | the key turns from D minor to D major |
| 1:40 | 38 | the real page | a steady four-beat pulse and a two-bar tune |
| 2:05 | 48 | six questions | on each cut a bright chord and a shimmer, with an echo half a bar later |
| 2:20 | 54 | the quotation | the opening notes return, alone |
| 2:27.5 | 57 | the title and credits | D major; the opening notes answered; fade |

Inside `film.html` and `score.py` the clock starts at zero when the title card ends, so every time in those
files is five seconds less than the time in the finished film (`LEAD` in both).

## Changing it

- The names on the title card and the end card are the `pre` and `credit` lines of `TEXTS` in `film.html`.
- The story of scenes 01 to 04 is in `film.html`: `CLUES` (with the second at which each gate closes), `TEXTS`
  (every caption with its start and end), and the camera keyframes `CAM`.
- Scene 05 is a list, `SHOTS` in `film.html` (when each piece of footage plays, its caption chip, its zoom), and
  the matching shot in `capture.cjs` (what the cursor does). `capture.cjs` also writes `any.js`, which tells the
  film where each of the six questions sits in its footage so the emphasis lands on it. If the page's layout changes, film again and look at
  the stills before rendering.
- To move an event, keep it on a bar line and move the matching entry in `score.py` (`BARS`, the level tables,
  and the timed notes after them).
