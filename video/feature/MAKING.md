# How "What Remains" was made

Notes for anyone curious about the process. The film's credits state the division of work: conceived and directed
by Michael L. Thompson; designed, animated, scored and voiced by Claude. Nothing in the film was filmed or recorded
for it. The day-by-day log is `PRODUCTION.md`, and every creative decision is a numbered ruling in `DIRECTOR.md`.

## The music: original composition, sampled instruments

The score is both original and sampled, in the way a composer using a sample library would mean it: the music is
original, and the instrument sounds are recordings made by others.

**The composition is original.** Every note was written for this film. The themes, harmonies, rhythms and dynamics
are written out as note lists in the cue files (`src/music/cues/c1.py` to `c4.py`; the plan is
`src/music/SCORE_PLAN.md` and the cue sheet is `src/music/CUESHEET.md`), then rendered by
`src/music/render_score.py`. Nothing in it is a pre-existing melody, loop or phrase. The writing goes down to the
level of a player's part: where a viola changes bow, for example, is placed in a pause of the narrator's voice.

**The instrument sounds are sampled.** Each written note is played back by the film's own sampler
(`src/music/orchestra.py`) using a recording of a real instrument playing that single note. The recordings come
from free libraries:

| Library | Used for | Terms |
|---|---|---|
| Salamander Grand Piano V3, Alexander Holm | the piano | CC BY 3.0: credit is required |
| VSCO-2 Community Edition and VCSL, Versilian Studios | strings, woodwind, brass, harp, percussion, glockenspiel | CC0 (public domain) |
| University of Iowa Musical Instrument Samples, Lawrence Fritts | horn, solo viola, solo cello, vibraphone, bass clarinet | free to use |

All three are named in the film's credits, and the one licence that compels attribution (Salamander) stands first
with its licence address. `src/music/ATTRIBUTION.md` has the full account, including a library that was left out
because the origin of some of its samples is unknown (ruling 8 forbids samples of unknown origin).

## The sound effects: synthesised

None of the sound effects is a recording. Every one (keys, a card on paper, stones, rain, the lamps) is
synthesised in Python from the behaviour of the thing it is, and placed in film time from the same timing file
the picture reads. See `src/sound/README.md`.

## The voice: synthetic

The narrator is a synthetic voice, and the credits say so. The final narration was made with Chatterbox
(Resemble AI, MIT licence), run on this machine, using ten seconds of the film's own earlier synthetic narrator as
the reference voice. No real person's voice was used as a reference. The owner chose the voice, and the reads of
the two closing lines, by ear from listening pages (rulings 61 to 63).

## The picture: drawn by code

Every frame is drawn by programs (`src/scenes/`) and rendered in a headless browser, frame by frame, to lossless
chunks that are then joined (`tools/render.cjs`, `tools/assemble.cjs`; `ENGINE.md`). One timing file,
`src/events.json` ("the lock"), holds every timed event of the film, so picture, music and sound follow the same
clock, and many picture events are cued to the exact word the narrator is saying.
