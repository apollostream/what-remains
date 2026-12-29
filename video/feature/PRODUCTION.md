# Production log and resume notes

For readers curious about how the film was made (the music, the voice, the sound, the picture), see `MAKING.md`.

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

## Round 2 (started 2026-12-26)

- Draft 1 is done: `out/what-remains-draft1.mp4` (half size, first mix), sheets in `out/dailies/draft1/`, round 1 team reports in `out/dailies/round1/*.json`.
- Rulings 27 to 31 in DIRECTOR.md set round 2: S02 redrawn as a picture book (`src/book/`, scenes `bA_`, `bB_`, `bC_`), final conversational voice in `out/vo3/` (placement `src/edit/placement.json`, `src/voice/timing3.json`), edit re-timed, score up under speech, lift from Shot K to the lot, second assembly `out/what-remains-draft2.mp4`, jury reviews in `out/dailies/draft2/jury_*.md`.
- Running workflow: run id `wf_be55cdb3-920`, script
  `~/.claude/projects/-home-mlthomps-projects-visionary/74815e8f-d443-47d7-8f57-1b968a9e05e7/workflows/scripts/what-remains-round2-wf_be55cdb3-920.js`.
  If interrupted: `Workflow({scriptPath: <that>, resumeFromRunId: "wf_be55cdb3-920"})`.
- Owner listening pages: `out/vo2/compare.html` (conversational take), `out/tts2/listen.html` (other engines; row 3 is the only candidate), later `out/vo3/listen.html`.
- After round 2: director's review of draft 2 and the jury notes, round 3 refinements, full-size render and final mix, then the reinvention rounds.

## Round 3 (started 2026-12-26 afternoon)

- Draft 2 is done: `out/what-remains-draft2.mp4`, sheets and four jury reviews in `out/dailies/draft2/`, round 2 reports in `out/dailies/round2/*.json`. Jury scores 6.5, 6.5, 7, 7.
- Owner approved the vo3 voice (`out/vo3/`) as narration of record.
- Rulings 32 to 41 set round 3: no more straight-overhead camera (new lot unit `src/lot/`, river travelled at water level), numbers on screen, one car, clean hand-over, S10 as the image to leave with, credits without interface footage, editor's trims.
- Running workflow: run id `wf_2d41f54d-fde`, script
  `~/.claude/projects/-home-mlthomps-projects-visionary/74815e8f-d443-47d7-8f57-1b968a9e05e7/workflows/scripts/what-remains-round3-wf_2d41f54d-fde.js`.
  If interrupted: `Workflow({scriptPath: <that>, resumeFromRunId: "wf_2d41f54d-fde"})`.
- Output: `out/what-remains-draft3.mp4`, `out/dailies/draft3/` (sheets, jury reviews).
- Round 3 was paused and resumed (same run id) with the owner's draft 2 notes (rulings 42 to 46): prologue S00, storyteller narration in `out/vo4/`, app sequence (`src/app/`), score without dropouts, length up to 660 s.
- Then: draft 4 = first full-size, full-settings render (owner: never lower quality in the final; cheaper only by reusing identical work); draft 5 = reinvention pass and final polish. Ask the owner to watch draft 3 for the picture-book decision.
- Owner approved the vo4 storyteller voice ("good enough to keep").
- Reinvention interrogation running in parallel with round 3 (read-only on source): run id `wf_91cd2e21-33d`, script `what-remains-interrogation-wf_91cd2e21-33d.js` in the same scripts folder; outputs in `out/reinvention/` (interrogations, pitches, cross-examinations, PLAN.md). Next: director adopts a plan from it for the reinvention round after draft 3.

## Reinvention (2026-12-26 night)

- The interrogation is done: `reinvention/` (copied into git from `out/reinvention/`): four interrogations, four pitches, four cross-examinations, `PLAN.md`. Verdict: draft 2 is 5 to 5.5 on an absolute scale; the current vision's ceiling is 7 to 7.5; the plan ("the short one": a grown man tells the afternoon he stood at a curb as a child; the sheet is the share, the river is the count; about 600 words; about 9:40; the page inside the film) expects 8 to 8.5.
- Proofs running (cheap stills and recordings, no production files touched): run id `wf_727656b2-582`, script `what-remains-proofs-wf_727656b2-582.js`; outputs `out/proof/{sheet,shadows,lamps,voice}/`, owner listening page `out/proof/voice/listen.html`.
- Round 3 (`wf_2d41f54d-fde`) is finishing as the control draft; stop it after the mix is married (skip the jury). No further polish rounds on the lot, gorges, tile wall or page tour.
- Owner decisions pending (PLAN.md section 5): who speaks; shorter, quieter film with the page inside it; watch a flipbook before the build.
- Working method from here: proof first (a still or two-second clip), build only what passes.

## Flipbook (started 2026-12-27, after the reboot)

- Draft 3 is finished as the comparison version: `out/what-remains-draft3.mp4` (half size, 660 s, mix3). The owner finds it "pretty good… close to being good enough" with issues not yet listed. The round 3 workflow must NOT be resumed: its resume re-ran the critics instead of the assembly. Render, mix and assembly were done by hand.
- The owner approved the flipbook of the short version, reviewed reel by reel: reel 1 0:00–2:30, reel 2 2:30–4:25, reel 3 4:25–6:50, reel 4 6:50–8:45, reel 5 8:45–9:40.
- Narrator: the buyer as "I" (`out/proof/voice_buyer/script_buyer.md`), per-line files in `out/flipbook/voice/` with `lines.json`. Owner's line notes applied (prologue, mechanic line, three questions with redrawn upturns).
- Tool: `src/flipbook/` (reel json to `out/flipbook/reel<N>.mp4`). After reel 1 lands, cut reels 2 to 5 with it as the voice lines arrive.
- Then: owner watches flipbook against draft 3 and chooses: finish draft 3 with a targeted pass, or build the short version.

## Draft 3 fix pass (started 2026-12-27 evening)

- The owner dropped the short version after the flipbook (ruling 58). Draft 3 is the film. Owner's notes D3-1 to D3-8 are at the end of DIRECTOR.md; the owner said "go".
- Voice fixes go to `out/vo5/` with `listen.html` for approval by ear (stress fixes, two rewordings, "Hold on…" at 119.0, the stones line "See the two lines of stones? Eighty-five, either way."). Nothing is placed or mixed until approved.
- Picture fixes: the hopping rectangle in S04.3 and a second line of stones (bar for both buying and walking away) wherever the one line appears; stills in `out/dailies/d3fix/`. No film render by the picture agent.
- After approval: place vo5 lines, sound fix at 115–120.5 (cadence rings 2 s, string pluck with "Hold on…"), re-render only invalidated chunks at half size by hand with `node tools/render.cjs --scale 0.5 --timeline out/render/draft3.timeline.json --out out/render/draft3 --workers 4`, remix (src/sound/mix3.py), assemble as draft 4 for the owner. Then the full-size render at full settings (estimate 10–14 h, resumable). Do NOT resume the round 3 workflow.
- Draft 4 (in progress): picture renders into `out/render/draft4` (hard-linked copy of draft 3's chunks; `out/render/draft4.timeline.json`). Voice for the mix is `out/vo5/place/narration.wav` with `src/voice/timing4.json`. The lock (`src/events.json`) is deliberately NOT rebuilt for draft 4: rebuilding re-keys most scenes and would force a near-full re-render. For the final full-size render, rebuild the lock first (steps 4 to 9 in the vo5 report: 61 lines, gap rule 0.25 s, FILL key N0208_c1>N0300_c1, placement and timing copied over), since everything is rendered then anyway.
- "Go on, look at it" (N0102): takes A2 (kept, hand-made break), A3 (no break), G ("g'wan") are on `out/vo5/listen.html` awaiting the owner's choice.
- Draft 5 (2026-12-27 night): `out/what-remains-draft5.mp4` = chunks in `out/render/draft4` (now with the slower hopping frame and the two shadow fixes) + `out/mix/mix4.wav`, assembled by `node tools/assemble.cjs --scale 0.5 --in out/render/draft4 --timeline out/render/draft4.timeline.json --audio out/mix/mix4.wav --out out/what-remains-draft5.mp4`. Owner's decisions: take A2 for N0102; river left as it is (D3-11). Still to do at the full-size render: rebuild the lock (61 lines, gap rule 0.25 s, FILL key, placement/timing copied; D3-9 attribution strings T45 and T20), then render full size at full settings, mix against the rebuilt lock, assemble.

## Draft 6 preview: tightening pass (2026-12-28)

- Ruling 59. `out/what-remains-draft6-preview.mp4` (half size, 655 s) is a proof cut made from draft 5's lossless chunks (`out/render/draft4`) and `out/mix/mix4.wav` by `src/edit/tighten6.py` from `src/edit/tighten6.json`; only the three new joins were rendered (`out/render/draft6`, timeline `out/render/draft6.timeline.json`). The lock, `src/events.json`, `src/timeline.d/` and the score are untouched.
- Its sound is an edit of the married mix, not a mix: crossfades at four trims, the final chord used over the credits and again as the tail, one voice line lifted out and put back 2.5 s later. Nobody has heard it.
- Next: the owner watches it. If approved, fold `tighten6.json` into the lock rebuild already planned for the full-size render (see the Draft 5 entry), recompose the score at the credits and app joins, then render full size at full settings.
- Gemini notes: the owner shares them as Google Docs; the useful prompt is the harsh festival programmer one (timestamps where attention drifted, weakest 60 seconds, cuts early or late, no praise). Check every timestamp against the timeline and `src/voice/timing4.json`.

## Narrator recast, method F (2026-12-28)

- Ruling 60. Listening test: `out/vo6/listen.html` (`src/voice/listen6.py`, `listen6_chatterbox.py`, `listen6_convert.py`); own environment `out/venv_tts` (torch on the processor, chatterbox-tts 0.1.7).
- Whole narration: `out/venv_tts/bin/python src/voice/record6.py speak` (61 lines, three takes, about 45 minutes a pass, resumable; log `out/vo6/speak.log`), then `... record6.py convert`. Then choose takes (transcription as a pass/fail gate only) and build the owner's page of all 61 lines.
- After the owner approves the narration: place it, rebuild the lock on its timings with `src/edit/tighten6.json`, recompose the score joins, render full size.

## Draft 7 preview: the E narration in the tightened cut (2026-12-29)

- Rulings 61 and 62. Chain: `record6.py speak_e` (takes) -> `listen6.py takes E`, `page61 E` (owner's page) -> `record6_lines.py` (recording `out/vo6/rec`, `src/edit/placement6.json`) -> `place.py --vo out/vo6/rec --out out/vo6/place --timing src/voice/timing5.json --placement src/edit/placement6.json` -> `src/sound/mix5_rides.py`, `src/sound/mix5.py mix` (`out/mix/mix5.wav`, 660 s, draft 5 clock) -> `src/edit/tighten6.py sound tighten7.json` (`out/mix/mix7_preview.wav`, 655 s) -> married to draft 6's picture without re-encoding it: `out/what-remains-draft7-preview.mp4`.
- Not done: the lock (`src/events.json`) still holds the old voice's word times, so word-cued picture events are up to about half a second off the new words; the score joins at the credits and the app are still crossfades; the credit still names Kokoro. All three belong to the lock rebuild before the full-size render.

## The film (2026-12-29)

`out/what-remains.mp4`: 1920 by 1080, 24 frames a second, 15,720 frames, 655.000 s, about 1.5 GB; -16.0 LUFS, true peak -1.9 dBTP. Ruling 64 in `DIRECTOR.md` has what was decided and the whole chain. The lock was rebuilt for the E narration; the cut of ruling 59 is `src/edit/tighten8.json`; the picture was rendered whole at full size into `out/render/final` (332 chunks, 5 h 20 min on this laptop, no errors) and assembled by `tools/assemble.cjs`. Last step: `src/edit/final_peak.py` lowers 8 ms of one consonant (the t of "isn't", 319.541 s) by 5 dB, because the AAC coder overshot there to +2.3 dBTP; the sound was then married again with the picture stream copied. Checked: the file decodes without error; a contact sheet from the finished file; the credits frame reads CHATTERBOX; a transcription of `out/mix/final.wav` hears every line in order. Not yet seen or heard by the owner.

**Approved (2026-12-29, afternoon).** The owner watched `out/what-remains.mp4` and approved it: "i've watched the film, and i like it. well done!" The film is finished. Nothing is owed. If work resumes, open items the owner has not asked for: the grid stretch 02:33 to 04:08 (Gemini's note; it would need new pictures), and the four sentences cut mid-flow (ruling 64), which the owner has now heard in the film without complaint.
