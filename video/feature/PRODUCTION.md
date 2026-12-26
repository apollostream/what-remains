# Production log and resume notes

The state of the 10-minute film, kept so that an interrupted session can pick up where it stopped.
Updated by the director (the main Claude session) at each checkpoint. Latest entry first.

## How to resume

1. Read `DIRECTOR.md` (rulings), `script/shooting-script.md` (the locked script), `ENGINE.md` (how scenes are built and viewed).
2. Check what is running or was interrupted (below). A workflow is resumed with its script path and run id; finished agents
   are reused, the rest run again.
3. Source is committed on the git branch `feature-film`. Build products (`out/`: samples, voice takes, stills, renders, the crew's
   craft bibles and research) are not in git but stay on disk.

## Checkpoint 2026-12-25, about 22:40

**Done**
- Development: research, five treatments, jury, shooting script draft 2 (locked), `script/narration.json`.
- Crew: thirteen craft bibles and the charter in `out/crew/`; `truth/facts.mjs`.
- Round 0: engine and tools (`src/engine`, `tools/`), narration recorded (`out/vo/`, `src/voice/timing.json`), orchestral sampler
  (`src/music/orchestra.py`, samples in `out/samples/`), the ten thousand lights (`truth/lights.mjs`), events (`src/events.json`),
  page footage (`out/page/`), fonts and tokens, look development for the kerb world, the river and the type kit (stills in
  `out/stills/`, `out/titles/`).

**Running**
- Round 1, principal production. Workflow script:
  `~/.claude/projects/-home-mlthomps-projects-visionary/74815e8f-d443-47d7-8f57-1b968a9e05e7/workflows/scripts/what-remains-production-wf_d233ddb9-75b.js`,
  run id `wf_d233ddb9-75b`. It locks the edit to the voice, builds every sequence, the score and the sound, runs dailies and
  revisions, then renders the first full draft (`out/what-remains-draft1.mp4`).
- Narrator recast (owner's ruling 22): a livelier American voice in the register of 3Blue1Brown, recorded to `out/vo2/` with
  `src/voice/timing2.json`, keeping line start times. Not yet swapped in.

**Next**
1. Review draft 1 on contact sheets (`out/dailies/draft1/`); write director's notes.
2. Swap in the recast voice: re-lock word-cued events to `timing2.json`, remix.
3. Refinement rounds: per-sequence fix lists, critics, re-render; then full-resolution render and final mix.
4. Reinvention rounds (the owner asked for the film to be rethought again after the first finished cut).
5. Owner's listening points: `out/vo2/compare.html` (voices), `out/music/excerpts/`, `out/sound/excerpts/`, the final mix.

**Known weak points going into round 1**
- The golden-hour car (LOW_SUN) read as a clay model; being rebuilt.
- The river needed a water surface, movement in holds, a far end in the low view.
- Nobody on the crew can hear: all audio is judged by measurement until the owner listens.
