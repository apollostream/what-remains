# How "What Remains" was made

**[Watch the film](https://drive.google.com/file/d/1sSQP-GzjakeuZFXfF0fCBpIBjJsIVI5z/view?usp=sharing)** (10 minutes 55 seconds). For full quality, download it with the button at the top
right of the Google Drive page and play the file: Drive's in-browser player shows a re-compressed, softer copy of
what is a 1920 by 1080 film of about 1.5 GB.

To rebuild the film, see [kit/README.md](kit/README.md). Notes for anyone curious about the process. The film's credits state the division of work: conceived and directed
by Michael L. Thompson; designed, animated, scored and voiced by Claude.

**"The owner" throughout this document, and in the project's other documents (`DIRECTOR.md`, `PRODUCTION.md`), is
Michael L. Thompson.** He conceived the film, prompted the work, watched and listened to every draft, and made
the decisions; every quotation attributed to the owner below is his, as he typed it. Claude is Anthropic's AI
model, working in Claude Code. Nothing in the film was filmed or recorded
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

## Chronology: how the work was done

Compiled on 29 December 2026 from the session transcripts (every message the owner typed, every subagent and
workflow launch), the saved workflow run records, `PRODUCTION.md`, `DIRECTOR.md` and the git log. Times are US
Eastern, December 2026. Agent counts and durations are those the workflow run records store.

### Recurring methods

- **Roles.** The owner, Michael L. Thompson, prompted, watched, listened and decided. The main Claude Code session
  acted as director: it wrote the workflow scripts, briefed subagents, reviewed their output and recorded
  decisions. Subagents did the department work.
- **Numbered rulings.** Every decision went into `DIRECTOR.md`: 64 rulings, plus the owner's notes on each draft.
  Subagents were told to read it first.
- **One source of numbers.** `truth/facts.mjs` holds every number in the film, and `truth/audit.mjs` lets a team
  check a frame, a text or a mix against it. A "keeper of the mathematics" could veto any frame.
- **The lock.** `src/events.json` is one generated timing file that picture, music and sound all read.
- **Judging without eyes or ears.** No agent can watch or hear the film. Picture was judged on stills and contact
  sheets; sound by measurement and speech recognition. Anything that had to be heard went to the owner on an HTML
  listening page.
- **Checkpoints and resume notes.** About 70 checkpoint commits on the `feature-film` branch, and `PRODUCTION.md`
  kept the run ids needed to resume interrupted work.
- **Proofs before builds.** From 26 December, a still or a short clip had to pass before anything expensive was
  built.

### 1. The page and the short film (23–24 December)

- **23 Dec, 11:51 pm.** The owner asked for "the most magnificent application ever implemented as an anthropic
  artifact", visualising "bayesian inference as evidence arrives", and told Claude to make the design choices
  itself. The result was the page, What Remains.
- **24 Dec, morning.** The owner tested the page and questioned how "did not happen" evidence was counted. A
  prompt change was tested on scripted cases with subagents, and the owner rejected it as costing three times the
  tokens for little benefit.
- **24 Dec, 6:06 pm.** The owner asked whether Claude could make an animated video with a generated score from
  the page's used-car example.
- **24 Dec, by 7:10 pm.** A 2 minute 37 second captioned film with a synthesised score was committed
  (`video/README.md`), after one round of the owner's notes.

### 2. The prompt for the feature (25 December, 4:57 pm)

> "you will generate the most awesome 10-minute version of that film that you can possibly imagine! spawn a horde
> of industrious, imaginative subagents -- screenwriters, set designers, visual effects experts … covering every
> aspect of professional filmmaking … complete with oral narration, stereophonic symphonic scoring, sota visual
> effects (vfx). iterate, iterate, and iterate refinement after refinement after refinement! … and when you have
> absolutely exhausted all creative energy … become reflective. turn inward … and begin another series of
> iterative rounds … to reinvent the film yet again"

### 3. Development and crew (25 December evening)

- **Development workflow** (17 agents, 2.4 hours). Four researchers covered film canon, the grammar of idea
  films, scoring and samples, and what effects were feasible. Five screenwriters wrote five different treatments,
  three judges scored them, a head writer wrote the shooting script, three script doctors (ear, facts, cinema)
  reviewed it, and the head writer wrote a final draft: 12 sequences and 53 narration lines.
- **Department heads workflow** (28 agents, 2.0 hours). At 5:13 pm the owner asked Claude to recruit directors
  for each craft and to learn "the highest bars yet achieved in each". Thirteen heads each wrote a craft bible:
  cinematography, production design, casting and voice, animation, effects, editing, music, orchestration, sound,
  colour, titles, continuity and truth, and pipeline. A producer merged them into one crew charter, and each head
  signed off.
- **Round 0, foundations** (16 agents, 2.5 hours). The render engine, a first narration, an orchestral sampler
  built from licensed samples, the truth data and timeline, page footage and fonts. Then look development for the
  curb, the river and the type, each reviewed by critics and revised.

### 4. Round 1 and draft 1 (25–26 December)

- **Production workflow** (26 agents, 7.8 hours). An editor locked events to the recorded voice. Picture units
  built the curb, river and credits shots. A music director, four cue writers and a score supervisor wrote the
  score; a sound designer built the effects. Critics reviewed each picture team and the teams revised; an
  assembler and a mixer produced the draft.
- **Setback.** The session ended about twenty minutes into the run. The owner typed "resume" and it restarted.
- **Narrator, first recast.** The owner asked for a narrator closer to the liveliness of the 3Blue1Brown channel
  (ruling 22), then found the candidates "over-dramatized … reciting the script to a stage play". The narration
  was rewritten as conversation and recorded again.
- **Draft 1** was finished about 6 am on 26 December.

### 5. Round 2 and draft 2 (26 December)

- **Round 2 workflow** (35 agents, 8.7 hours). Claude ruled that the sunlit first telling read as a computer
  render and had it redrawn as a picture book (ruling 27). The edit was re-timed to the conversational voice and
  the score raised under speech. A jury of four (festival programmer, editor, newcomer, craft) scored draft 2 at
  6.5, 6.5, 7 and 7 out of 10.
- **The owner's part.** The owner approved the voices on listening pages. When Claude spoke of making a slow
  shot "cheaper", the reply was "i don't want you to lessen quality"; that became a standing rule.

### 6. Round 3, the owner's notes, and the reinvention (26–27 December)

- **Round 3 workflow** (26 agents). The middle of the film was shot again with a lens instead of from overhead
  (ruling 32).
- **The owner's notes on draft 2.** The app "gets short shrift"; the narration sounds like captions read aloud;
  the score drops out; and nothing answers a viewer's "what the hell am i watching?" The run was paused and
  resumed with those notes (rulings 42–46): a prologue, a storyteller's narration, a sequence for the app, a
  score without gaps, and a length of up to 660 seconds. The owner's suggestion that the film's river take the
  page's pinch-and-widen shape was adopted (ruling 47).
- **The challenge.** The owner asked why Claude had not interrogated the critics, and suggested they "must not be
  harsh enough".
- **Interrogation workflow** (13 agents, 23 minutes). Four severe critics, not briefed to respect the current
  vision, interrogated the film. Four directors pitched reinventions, the pitches were cross-examined, and a
  planner wrote one plan. Their verdict: draft 2 is 5 to 5.5 on an absolute scale, and the ceiling of its vision
  is 7 to 7.5. The plan was a shorter film.
- **Proofs workflow** (4 agents, 1.7 hours). The plan was tested in stills and short recordings.
- **The owner's response.** The owner rejected the plan's premise ("i don't get the premise") and reframed the
  stakes as a two-by-two payoff table: buy or walk, against lemon or great car. The owner also corrected Claude's
  formula for the decision bar twice (rulings 50–53).
- **Setback.** The machine hung overnight and was rebooted on the morning of 27 December. The workflow's resume
  began running the critics again instead of the assembly; Claude stopped it and rendered, mixed and assembled
  draft 3 by hand.

### 7. The flipbook, and the reinvention dropped (27 December afternoon)

- The owner called draft 3 "pretty good … not the height of cinematic accomplishment".
- **The flipbook.** A storyboard with sound of the reinvented film, in five reels cut by three editor agents so
  the owner could review parts as they landed. The owner's notes changed it: no shadow without something
  plausible to cast it, a buyer's silhouette consistent with the voice, the story marked as fiction and not
  autobiography (ruling 54), the hundred curbs restored (ruling 55), and one grammar for all three clues
  (ruling 57).
- **4:17 pm.** The owner judged that the film it implied would not beat draft 3 "enough to warrant hours and
  hours of more work". The short version was dropped (ruling 58), and draft 3 became the film.

### 8. Drafts 4 and 5 (27 December evening)

- The owner gave line-by-line notes on draft 3: stresses, two rewordings, a silence that ran too long, the
  hopping frame, and the bar shown for both decisions.
- Two agents made the voice and picture fixes; the owner chose takes on a listening page.
- Only the chunks that changed were rendered again. Draft 4 was done at 7:07 pm, and draft 5, after further
  notes, at 11:57 pm.

### 9. An outside viewer, the tightening, and the last recast (28–29 December)

- **28 Dec, 3:35 pm.** The owner said the film had "fallen short" of visionary and asked what constrained
  Claude. The first answer: it cannot watch or hear the film.
- **Gemini as viewer.** The owner ran the film through Google's Gemini and shared its notes. The first review
  was mostly praise. A second, using an adversarial "festival programmer" prompt that Claude suggested, gave
  timed criticisms; Claude checked each against the timeline. They came down to one point: the picture stops and
  waits for the voice.
- **Tightening pass** (ruling 59). Holds were trimmed and the app sequence moved after the credits. Only about
  10 seconds came out, against the 30 to 40 Claude had estimated, because the other holds carry statements of the
  score or the owner's own rulings. The owner approved the preview.
- **Narrator recast by listening page.** After Gemini's notes on the voice, the owner heard five lines in seven
  versions. The owner chose one (F), and after the whole narration had been recorded that way, said the choice
  should have been another (E): "i blew it … we've just wasted a lot of time" (rulings 60–61). E was recorded
  overnight and kept.
- **The two closing lines.** The owner asked that they be said with the finality of last lines, and picked the
  takes by ear (ruling 63). Claude's rule for choosing takes, the most pitch movement, had been wrong for a
  closing line.
- **Lock rebuild and final render** (ruling 64). The owner said "make it so" and chose to render on the laptop
  rather than in the cloud. Claude rebuilt the lock on the new voice. It did not recompose the score, as it had
  first said it would: the score is written by hand to the earlier voice's pauses, so the new voice was placed
  where the music answers it instead, and the owner was told. Proof frames caught one animation that no longer
  fitted its sentence before the long render began.

### 10. The film (29 December)

- **The render.** The final cut was rendered whole at full size on the owner's laptop: 15,720 frames in 332
  lossless chunks, in 5 hours 20 minutes, with no errors. The estimate had been 10 to 14 hours. A cloud render
  was discussed and declined.
- **A hardware interruption that did not interrupt.** Partway through, the laptop's touchscreen began registering
  touches nobody made. Rather than reboot, which would have stopped the render, the owner disabled the
  touchscreen in Windows and the render carried on.
- **Checks on the finished file.** It decodes end to end; a contact sheet of frames taken from the finished file
  shows every sequence in order; the soundtrack measures -16.0 LUFS; a transcription of it hears every line in
  order. One fault was found this way: the audio coder overshot on a single consonant (the t of "isn't", at about
  5:19), reaching +2.3 dB true peak where the mix stood at -3.5. Eight milliseconds around it were lowered by
  5 dB and the sound was married to the picture again, the picture untouched. True peak: -1.9 dB.
- **The result.** `out/what-remains.mp4`: 1920 by 1080, 24 frames a second, 10 minutes 55 seconds, about 1.5 GB.
- **The owner's verdict.** Michael L. Thompson watched the finished film the same afternoon: "i've watched the
  film, and i like it. well done!"
- **This document** was written the same day, at the owner's request, from the transcripts of the work.

### What this chronology does not establish

Why the first production run's session ended and why the machine hung are not in the record. Gemini's notes are
described from Claude's summaries of them. Which of the five treatments won the first jury was not checked.
