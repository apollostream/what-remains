# What Remains: the used car. Director's rulings

Binding on every department. Where this file disagrees with a craft bible, the charter or the script, this file wins.
Read this, then `script/shooting-script.md`, then `ENGINE.md` (once it exists), then your own department's bible in `out/crew/`.

## The film

The shooting script (`script/shooting-script.md`, draft 2) is locked as the film. 605 seconds, 12 sequences, 53 narration lines.
The structure is the point: a first telling with one world in it, the stop, then the same afternoon counted. Do not soften it.

The three things the audience must carry out: the film stopping at *The End*; the dark opening once, by 18.3 times; a hundred
endings with eleven still warm and one shadow walking past.

## Rulings

1. **Frame.** Constant 2.39:1. Active picture 1920 by 804, delivered letterboxed in 1920 by 1080 with bars at code 0. 24 frames
   a second, 14,520 frames. Where the script gives pixel heights for 1080 (lot cells 96 by 216, tiles 192 by 108, type y
   positions), keep every x and width exactly (they are the mathematics) and scale y to 804 (cells 96 by 160.8, tiles 192 by 80.4).
2. **Scenes are pure functions of time.** A scene draws scene-linear light for any local time, identically on every call. Reuse
   is by calling the same scene at the same time with a different grade (the "same frames, regraded neutral" of S05, S07, S08),
   in reverse (S03), or into a texture that is tiled (S10). Shot K is one scene at 120 fixed times; its four uses must hash equal.
3. **No colour that lies.** The street lamp is neutral white (about 5000 K), not sodium. The folder is grey board or cream of
   low saturation, never manila. No lit tail lamps. The first telling's warmth is a low-saturation peach-rose that sits away
   from amber. Nothing good or sufficient is green. The verdict's warm white #fff1d6 is its own light, used once.
4. **Tone curve on luminance**, not per channel, so orange and amber stay apart at every exposure. One look for the film.
5. **The lights.** Ten thousand, tracked by index, three fixed flags each, never created, as the script's rule 1. Band order blue,
   orange, green, amber from the left bank, always.
6. **Truth.** `truth/facts.mjs` is the only source of numbers. A picture that shows a width, a count or a brightness must compute it
   from that module. The keeper of the mathematics can veto any frame.
7. **Voice.** The working cast is the casting director's first choice (0.6 bm_george + 0.4 bf_emma, pinned style row), one call
   a sentence, silences built in the mix. Default speed 0.88; lines the script marks slower go to 0.80. Sequence start times are
   fixed on the bar grid; inside a sequence the editor moves lines to fit the recorded lengths and moves picture events with them.
8. **Music.** The composer's three themes (Q, W, R) and the belief chord stand. Real orchestral samples wherever a clear licence
   file is on disk; no sample of unknown origin. No choir unless its licence is clean. 48 kHz stereo.
9. **Sound.** Integrated loudness -16 LUFS, true peak under -1.5 dBTP. The voice is always intelligible over the music.
10. **Type.** Fonts are vendored in the repository and loaded from disk. Fewer than forty text events. Type is never motion blurred.
11. **Simplicity.** Build the smallest thing that makes the picture. No framework, no abstraction for a second use that does not
    exist yet. The bibles' criteria are targets to check finished frames against, not machinery to build first.
12. **Look before you say it is done.** Every artist renders stills of their own work, opens them, and criticises them as the
    severest person in their craft would, at least three rounds, before handing over. Say what is still wrong.

## How we judge

No one here can hear or watch in real time. Picture is judged on stills and contact sheets; sound on measurement and speech
recognition. A human listens at three points (voice, score excerpts, final mix). Report what was measured and what was not.

## Credits and address

`CONCEIVED AND DIRECTED BY MICHAEL L. THOMPSON` · `DESIGNED, ANIMATED, SCORED AND VOICED BY CLAUDE` · `github.com/apollostream/what-remains`

## Rulings after round 0 (look development)

13. **Shot K is approved in direction** (the revised dusk frame: dark, a real hatchback, haze). Still owed: a visible lamp head with a
    small glow, a thin cold line along the roof edge in place of the lit roof, a faint readable face (head lamps and grille as
    dark glass that catches a little light), and a longer reflection of the lamp in the wet road. Camera height 0.75 m stands.
14. **LOW_SUN is not approved.** It reads as a clay model in flat light. The first telling must be the most seductive light in
    the film: golden hour, the sun 60 to 70 degrees off the lens axis and low, so shadows are long and surfaces are raked;
    clear-coat paint that carries a soft gradient of sky and a hot highlight line; real depth of field; a sky with a gradient;
    lens flare and halation allowed here and nowhere else. Your own shadow can still lie across the pavement: the script's
    "from behind the camera" is satisfied by behind-and-to-one-side. Most of S02 is close-ups with shallow focus: use that.
15. **The river.** The low view with the horizon on the upper third is approved, and it is the best frame so far. Depth need not
    be to scale; widths must be. Give it a far end (aerial haze, a faint far bank), light the stones and gates from the lights,
    and make the water move in every hold. Overhead: break the colour-bar feel with depth (a little parallax, focus fall-off,
    glow that pools), never by bending the strand edges away from the truth. Exposure stays a scene gain.
16. **Bloom** may rise to whatever makes lights look photographed (up to 0.25) provided the hue test still passes.
17. **Type.** Dark type on the bright end card is approved. Six sizes approved. The counter and readouts keep a legibility floor
    (about 4.5 to 1) even in the dark. Scenes do not draw their own type: every text event comes from the type kit.
18. **Voice.** Slow lines stay at 0.84. The long southern vowels stay. Where a recorded line runs later than the script, the
    picture and music events follow the voice (`src/voice/timing.json` is the clock for anything cued to a word).
19. **Samples.** Sonatina stays out. The Iowa viola opens the film. Celesta is the vibraphone-and-glockenspiel substitute.
20. **Timeline.** Teams do not edit `src/timeline.json` directly while others are working: each writes its shots to
    `src/timeline.d/<team>.json` in the timeline's own format, and the editor merges.
21. **Tools.** `tools/render.cjs` with no range renders the whole film. Do not run it; use `tools/still.cjs` for looking.

## Ruling from the film's owner (supersedes ruling 7's cast)

22. **The narrator is recast.** The owner wants a voice closer in tone and liveliness to 3Blue1Brown's narration: American, warm,
    curious, conversational, animated, at a natural brisk pace. We match register and energy with our own voice; we do not imitate
    a real person. The new recording is being made in `out/vo2/` with `src/voice/timing2.json`, keeping every line's start time.
    Until the director swaps it in, teams keep working to `src/voice/timing.json`.

## Rulings during round 1

23. **Shot K as recomposed is approved** (35 mm, slight upward tilt, lamp head in frame at 4.2 m, darker steel-grey paint, the two
    declared lighting cheats). It is the frame the film opens and closes on. Hero quality may drop to 24 passes if 40 s a frame
    holds up the render. No shot goes close on the nose of the car.
24. **LOW_SUN is better and still not there.** The raked flank and shoulder highlight work. What is wrong now: the frame is one
    sepia-pink tint from sky to shadow, so it reads as a toned photograph. Golden hour is two colours: a warm key and cool,
    near-neutral shadows and sky fill (a grey that leans cool is allowed; saturated blue is not). The sun azimuth 140, elevation 9
    reading stands; the bonnet-table sun cheat is accepted; the shadow shots may use a sun at 20 to 25 degrees so the seller's
    shadow reads as a figure. Wheels and the painted-on face are the weakest parts of the car: keep them out of focus or out of frame.
25. **Narration wording.** After the recast, a conversational polish of the narration is under way (contractions, cleaner phrases,
    same numbers, same line starts). The printed rule and the Holmes sentence do not change.
26. **Owner's note on the voice (after listening).** The understudy blend (0.55 am_michael + 0.30 am_liam + 0.15 af_heart) is the
    cast. All takes so far sounded over-dramatized: recited for the stage, not said to a person. The narration is to be written
    and recorded as natural, quick conversation: contractions, flowing sentences, whole lines synthesised in one call at normal
    speed, no portent. This applies to the script's register as well as the recording.

## Rulings after draft 1 (the first assembly, 2026-12-26)

Draft 1 proves the structure: the film stopping at *The End*, the lot, the dark, the opening of the exposure, the hundred endings
all read on the contact sheets. Shot K, the night close, the low river and the type are the standard. The rest must rise to them.

27. **The first telling becomes a picture book.** The sunlit 3D car, objects and house read as a computer render next to the
    dusk frames, and no amount of polish will make them photographs. So the weakness becomes the idea: the story you tell
    yourself (S02) is DRAWN: flat, warm, confident, charming, like the best mid-century illustration (Mary Blair, Charley Harper,
    Eyvind Earle, Saul Bass, the backgrounds of 101 Dalmatians, Father and Daughter): a limited palette of peach-rose, cream, warm
    greys and deep umber on paper with grain; long drawn shadows; simple, exact shapes; gentle parallax and cut-out motion with
    weight. One world, drawn simply. The counted telling (S04 on) stays photographed light in the dark. Shot K stays as it is: the
    real kerb. On "You've already decided" the real kerb gives way to the drawn one, and the rewind brings us back.
    Every S02 shot is redrawn in this one style (the car, the door panel, the cluster, the two shadows, the tag, the folder, the
    card, the keys, the door at home, the rain, the years, the end card), and so are their reuses (the tag, folder and card drained
    to grey at S05, S07, S08; the keys at S10; the hundred endings, where the eleven warm tiles are picture-book endings).
    None of the four hues appears in it. No faces: people are long shadows.
28. **The voice is conversational** (rulings 22, 26). The narration is the rewritten text in `script/narration.json`, spoken at a
    natural pace. The edit is re-timed to it: line starts may move inside a sequence so that picture and words meet and no dead
    air opens up that the film does not intend. Intended wordless passages stay (the strike, the levelling, the door, the opening
    of the exposure, the years in eleven tiles, the title).
29. **Music is too far under.** Draft 1 is a voice with a faint underscore (20 LU under). The score plays up under speech
    (target: music 10 to 14 LU under the voice, by orchestration and level, voice always intelligible), and loudness range may
    reach 16 LU so the lift between passages can come down. The door needs less peak for its loudness.
30. **Continuity fixes.** The lift from Shot K to the lot (120.0 to about 124) is built as one move. The rewind ends on Shot K's
    own framing so the cut at 115.0 matches. The empty stretches at 0 to 5 s and 90.0 to 92.5 s carry room tone; digital zero
    stays twice only. The render tool may copy identical chunks (Shot K's four uses).
31. **The type kit reads its times from `src/events.json`**, with no copy of its own.

## Rulings after draft 2 (second assembly and jury, 2026-12-26)

The jury (out/dailies/draft2/jury_*.md; scores 6.5, 6.5, 7, 7) agrees: the bookends are a film; the picture book works; S09, S11
and Shot K are first rank; the middle (lot and river from straight overhead, about 124 to 375 s) is still a diagram. Everyone
reads all four jury reviews. Owner's approval: the vo3 voice is the narration of record.

32. **The camera never looks straight down again.** Everything the jury loved has a lens, a focal plane and air; everything it
    did not is a top view. The lot (S04, S05) is seen as a place, from a high oblique crane position like the frame at 2:01.5
    of draft 2: rows of lamps on posts receding into haze, pools on wet ground, cars that read as cars (Shot K's dark hatchback),
    near rows sharp and far rows soft, a living hold. The river (S06 to S08) is shot from the low or three-quarter travelling
    camera of S09's family: we travel downstream with the lights; the stones, the weir and the door are things with height, a
    lit face and a shadow that we approach at a steady rate and pass through (the approach is the clock). Truth holds in
    perspective: band order and the widths on a marked near row stay exact (state the row and check it in pixels); counts and
    exposure levels stay exact. A brief top view is allowed only as a designed insert of under three seconds.
33. **The numbers the newcomer missed go on screen and into the voice.** (a) In S04 the narrator names the three kinds of wrong
    as they light, and the captions return on the strands at "A known fault / Hidden damage / Something else" in S09. (b) "Eleven
    of thirty-seven: about thirty in a hundred" is said and 30 is shown before S07 uses it. (c) 46 falls to 11 as a counting
    figure, same place and size as 30 to 46. (d) The bar is pointed at once in words when it is set, and reads clearly as a
    line of stones. (e) Count against share gets its own picture on its sentence: the light thins while the blue visibly widens.
    (f) The counter uses the spoken word (curbs, then lights), never "worlds"; it is off the End card until after "there's only
    one car". Narration changes are the minimum words needed, in the same conversational voice; only changed lines are re-recorded.
34. **Spelling follows the voice:** the narrator is American, so printed words read "curb".
35. **One car.** Shot K's dark five-door hatchback, same silhouette and stance, in every drawn shot and every lot shot. No drawn
    face on it (ruling 24).
36. **The hand-over from real kerb to drawn kerb** (S01 to S02) is one clean designed idea starting on "You've already decided":
    the dusk exposure opens toward paper white and the drawing is found beneath, shapes registered to Shot K's (lamp post, car,
    kerb line stay where they are). No torn bands, no thresholds.
37. **The drained book inserts** (tag, folder, card, keys in the counted telling) are graded to Shot K's night: one cold lamp
    key, mean level near Shot K's. They are the book's objects under the street lamp, not daylight.
38. **S10 is the image the audience leaves with.** The hundred with eleven warm holds eight to ten seconds before any move.
    Stopped tiles are deep umber with a small ember of their hue (a window gone to a coal), never flat colour, never blue-grey.
    One stopped tile opens for two seconds to show what was spared. Seasons do not repeat and something changes that does not
    change back. The shadow walks with a real stride. After the push in, pull back so "You'll never find out which afternoon
    this was" is said over all hundred.
39. **The ending and credits.** Hold the lamp's pool two seconds after the last line. Credits: the two credit lines, the silent
    figure, the thirteen cases as river shapes with plain-word names; no interface screenshots; the address small under the
    licences; the final image is a picture, held. The credit roll before the halt at 90.0 runs four seconds at constant rate.
    Nothing is printed over Shot K at the end of the rewind.
40. **The editor's jury trims are adopted** (jury_editor.md: cut at 62.0, keys let go at 447.5, the approaches made to approach,
    the silence before the door filled by the door's climb, palette warmer). Total stays 605 s.
41. **The rewind may read stored frames of S02** instead of redrawing, only if a side-by-side check shows the same pixels; any
    time saved buys more samples. Final renders use full settings everywhere.

## Owner's notes on draft 2 (2026-12-26), binding. They override rulings 1 (length), 33d, 39 and 40 where they differ.

The owner watched draft 2. In their words: the app "gets short shrift"; the narration "sounds like declarative statements more
suitable for captions and thus defeating the purpose of a narrator"; they want it "more natural and personable … a more flowing
story-telling style, with transition phrases, with more melodic and dynamic variation"; the score "is good overall" (they prefer
draft 2's score to draft 1's) "but it seemed to drop out with gaps of silence in places beyond those of dramatic impact"; and
"there's nothing that answers a viewer's 'what the hell am I watching?'": the Holmes quote might come before the story, "or
something to introduce the general topic of decision-making and reasoning under uncertainty".

42. **A prologue answers "what am I watching?"** Before the kerb, about 20 to 30 seconds: the Holmes sentence in full, set
    plainly ("When you have eliminated the impossible, whatever remains, however improbable, must be the truth."), and the
    narrator, warmly, in a few sentences: Holmes makes it sound easy; but most days nothing can be ruled out completely: you
    have a handful of explanations, a few clues, and a decision to make before you can be sure; this is a film about how to
    think then; and it starts with a used car. Then Shot K. The ending now pays this off: the same sentence returns and is
    struck down to *whatever remains* (S11 as built). The prologue is spoken to a friend, not announced.
43. **The narrator tells a story.** The whole narration is rewritten as one person talking someone through an afternoon and an
    idea: sentences that lead into each other (so, now, here's the thing, which means, and that's when, remember), questions
    asked and answered, asides, a little humour, "you" and "we", varied sentence length with some long flowing ones; never a
    row of captions read aloud. What the picture already shows is not also stated; the voice adds the why and the what-next.
    Numbers stay exact (truth/facts.mjs). Word count may grow by up to about 35 percent. The recording keeps the cast and
    method of record (vo3) and is directed for melodic and dynamic variation: whole paragraphs in one call where the model
    allows, punctuation and phrasing chosen for intonation, emphasis words, small speed changes between passages (quicker
    asides, slower landings), questions that rise. The measures to beat: pitch range per line, share of deep final falls,
    consecutive-contour likeness, and variation in pace and level between lines.
44. **The score does not drop out.** Outside the two digital-zero silences and the dramatic silences the script names (each
    listed by the editor), there is always music sounding; under speech it may thin to a held texture but never to nothing.
    The supervisor checks the music stem for any gap over 1.5 s outside the named silences and the build fails on one.
    Draft 2's score is the base; keep its character.
45. **The app gets its own sequence.** After the title and the night kerb, a real sequence of about 50 to 70 seconds, introduced
    by the narrator and a caption (for example: "Everything you just watched, you can do yourself."; caption: the page's name).
    It opens on the page's used-car case and ties each part of the page to the film: the page's four coloured bands shown beside
    (or dissolving from) the river's four strands; each clue on the page (the price, the folder, the mechanic) shown with a
    faded inset of its scene from the story (the tag, the folder, the card), the bands moving as they did in the film; the
    page's 85 line beside the line of stones; the page's verdict beside the white river. Slow, legible moves: nothing scrolls
    faster than a viewer can read; each screen holds. Then the thirteen other cases, named in plain words, as a closing
    flourish, and the address held long enough to copy. Captured from the real page (src/page/capture.cjs; out/page/). The
    credits follow or are woven in. Whether faint page insets should also appear during the story is the director's call: no
    (the story must be believed first), but the three counting figures in the river may be set in the page's own figure style
    so the page is recognised when it arrives.
46. **Length** may grow to at most 660 s to hold the prologue and the app sequence; bars stay 2.5 s. Trim the middle first.

47. **The river takes the page's shape (owner's suggestion, adopted).** On the page, the river narrows at each clue and widens
    again below it: the narrowing is the clue removing possibilities, the widening is what remains being counted afresh as the
    whole. The film's river (S06 to S08) now does the same thing as landscape. At each gate (the price, the folder, the
    mechanic) the banks close in to a narrows whose width is the share of lights that survive that clue (exact, from
    truth/lights.mjs: the surviving count over the count arriving), each strand squeezed by its own likelihood so the strands'
    widths inside the narrows are the surviving counts; the lights that do not survive go out against the gate. Below the
    narrows the bed opens back to its full width with the same, fewer lights spread across it: sparser and dimmer, and the
    strands' widths are now the new shares. This is the picture for "it doesn't go by the count, it goes by the share"
    (ruling 33e): the count is how much water came through the narrows; the share is how the opened river divides. From the
    low travelling camera of ruling 32 each gate is a gorge we pass through. Study how the page draws it (index.html: the
    river diagram, its pinch and re-widening curve) and match its silhouette, so that when the app sequence shows the page's
    river beside or dissolving from a map view of the film's river (the one place a longer top view is allowed), the viewer
    knows it at once. The dimming and the exposure opening in S09 stand as they are. River lead builds it; the editor's shot
    plan and the app unit use it; the keeper of the mathematics checks widths at the narrows and below in pixels.

## The reinvention (owner's decisions, 2026-12-26 night)

The plan is `reinvention/PLAN.md`. The owner has decided:

48. **Yes: shorter, quieter, the page inside the film.** About 9:40; about 600 words with the picture leading; the page moves
    before the last scene as the instrument the story was played on (one dial doubted, a question left open). This supersedes
    rulings 43's word count, 45's placement and 46's length. The storyteller manner and the vo4 cast stand.
49. **Yes: a flipbook before any build.** The whole film at about two frames a second from existing and proof stills with the
    recorded voice and rough music, for the owner and one person who has been told nothing. Nothing is built out until then.
50. **Who speaks is NOT settled.** The owner does not get the premise of a child letting go of a parent's hand. Treat that as
    a finding: if the owner does not get it, an audience will not. The need it answered stands (a person in the film with
    something to lose; a reason the first telling is a picture book; a cost for being right). The director's preferred
    answer now: the buyer speaks for themselves, an adult, first person, looking back: "I was the one at the curb, and I
    wanted that car." The picture book is how they had already told it to themselves before they'd bought it; the cost is
    plain and adult: the car they needed and had saved for, the bus home, never finding out. One shadow, not two; the seller
    is the other. No child. To be decided by the owner's ear and the flipbook.
51. **The stakes are a payoff table (owner).** Decision {buy, walk} by outcome {lemon, great car}: X = cost of buying a lemon,
    Y = cost of walking from a lemon, U = cost (a gain) of buying a great car, V = cost of walking from a great car. The bar
    is derived from it, never asserted: buy only if the chance of a great car exceeds (X - Y) / ((X - Y) + (V - U)); a bar of
    85 means a lemon costs this buyer about 5.7 times what missing a great car does. The film has four endings, one per cell;
    the first telling is the U cell; after walking, the buyer is in Y or V and never learns which. The buyer is characterised
    by the sizes of X and V. On the page, dragging the bar is changing what a mistake costs. The two-way bar ("to buy or to
    leave", keep looking between) stays, justified in one line: another clue has a cost too (pending the owner's answer).
52. **Correction to 51 (owner): walking away is not cheap.** Walking costs the inconvenience now and the ongoing cost of being
    without a car while the search starts again (S), whichever car it was. So Y and V are the same out of pocket; they differ
    only in what is never known. The bar comes from three sizes the buyer can feel: the loss from a lemon (L), the gain from a
    great car (G), and the cost of going on without one (S): buy if the chance of a great car exceeds (L - S) / (L + G). A
    higher cost of waiting lowers the bar. The cost of being right is paid for certain; only which car was left stays unknown.
    (Owner, added: S has three parts: the inconvenience in the moment; the ongoing cost of being without a car; and the
    ongoing cost of the search itself: time, travel, listings, a mechanic for the next one.)
53. **The owner's final form of the bar.** Buying: p·G - (1 - p)·L - C, where C is what the car costs (the price plus the
    ongoing cost of owning a normally reliable car), G the gross worth of a great car to this buyer, L the extra loss if it is
    a lemon. Walking: -S. Buy if p > (C + L - S) / (L + G). If that exceeds 1 (C - S > G) no evidence could justify buying:
    it should not happen for a decently priced car that is genuinely needed. This replaces the formula in ruling 52. Note for
    the script: the low price acts twice: it lowers C (and so the bar) and it is also the first clue against the car.

54. **The story is fiction and must read as fiction (owner, 2026-12-27).** The buyer speaks as "I", but the viewer must never take the film as the director's autobiography: the afternoon never happened to the owner and did not motivate the page. So: the film is labelled "a story" at the start as well as the end; the buyer finds the page, never makes it ("Years later, I found a page…"); no line may imply the narrator built the page or directed the film; credits say the buyer and the afternoon are invented.

55. **The hundred curbs stay (owner, 2026-12-27).** The owner likes how draft 3 plays the evidence out on a hundred street-lit curbs and found the flipbook lost it. The reinvention plan's cut of the lot (Tier C) is reversed: the price is counted on the lot of a hundred (63 go dark, 37 left, 11 sound), then each lamp becomes a hundred lights and runs into the river. The table shows the share; the lot and the river show the count. Buyer lines Y0304, Y0402, Y0403 carry it.

56. **Running time may reach 11 minutes (owner, 2026-12-27).** This replaces the ~9:40 and ~600-word targets of ruling 48: length follows what the story and the count need, up to 660 s. Wordless holds and the restored lot are not to be squeezed to hit a shorter clock.

57. **One grammar for all three clues (owner's observation, 2026-12-27).** Each clue plays the same five beats in the same order: the event in the story; the rule as the four-number plate, spoken (price 20/60/55/60, folder 70/35/40/25, mechanic 8/60/50/45); the lights that do not fit go out, then a wordless hold; the count spoken; the table moves, always after the count. The price is counted on the lot and the step back; the folder and the refusal on the river. Also: no extended arms on the silhouettes (hands at sides); the keys beat is a step back, a turn and a walk.

58. **The short version is dropped; draft 3 becomes the film (owner, 2026-12-27).** After the flipbook (out/flipbook/flipbook.mp4, 9:38) the owner judged that the film it implies would not beat draft 3 by enough to justify the build. No more work on the flipbook. Draft 3 gets a targeted pass on the owner's notes, then the full-size render at full settings.

### Owner's notes on draft 3 (list still open; do not start until the owner says it is complete)

- D3-1. ~0:42 "Go on. Look at it.": stress should fall as "GO on. LOOK at it."
- D3-2. "You've already decided, if you're honest." is heard as "you decided you are an honest person". Owner's wording: "Honestly, you've already decided."
- D3-3. ~1:54, the silence after "The End" of the opening story is too long (about 6 s).
- D3-4. "And you're at one of these curbs…": the white rectangle sits on one blue curb. It should bounce to curbs of the other colours too, to show the uncertainty of which curb is yours.
- D3-5. The 85 bar is shown only as one line of stones for walking away, which foreshadows the outcome. Show the bar for both decisions, buying and walking away, as the flipbook did.
- D3-6. "You know more than you did, and you're less sure." should end "…and you're less sure about the true outcome."
- D3-7. ~8:30 "You were right to walk, and you may have walked away from a good car": stress the "AND" joining the two true things.
- D3-8. ~10:45 "Go on, ask it something.": stress and pause as "GO on, (pause) ASK it something!"
- D3-3 (method, owner's suggestion, accepted): do not shorten the span. Music halts at 115.0 and the next line starts at 120.5 over a static held frame; put a short sound of about 2 s at about 4 s into the silence, and let the cadence ring out for its first 2 s as the silences list always intended. Sound-only change: no picture or lock moves.
- D3-3 (owner's addition): the narrator says a short interjection over the string pluck at about 4 s ("But wait…"). Director's caution: the next line is "It's a nice story, but there's only one car in it", so two "but"s meet; either the interjection is "Hold on…" or the next line loses its "but". Owner to choose by ear on the listening page.
- D3-3 (decided by the owner): the interjection is "Hold on…", over the string pluck, at about 4 s into the silence; the next line is unchanged.

### Owner's hearing of out/vo5/listen.html (2026-12-27)
- Approved: "Honestly, you've already decided."; "Hold on."; "See the two lines of stones? Eighty-five, either way."; "…less sure about the true outcome." take A (the one that fits); the AND line take A; "GO on, … ASK it something" take A.
- Not approved: "GO on. LOOK at it." Owner wants "GWAHN. Look at it." or "GO on" with the weight on GO only, flowing through the rest as the last line of the film does. Two candidates being made; the flowing one stands in until the owner chooses.
- Director's rulings on the picture fixes, pending the owner's view of draft 4: verdict keeps "WALK AWAY" beside 89 and drops "BUY IT 85"; lot labels stay as built.
- D3-9 (owner, on draft 4). The Holmes sentence is attributed two ways: the opening reads "SHERLOCK HOLMES · THE SIGN OF THE FOUR · 1890" (character, no author) and the closing "ARTHUR CONAN DOYLE · THE SIGN OF THE FOUR · 1890" (author, as if he said it). Both become the same full attribution: "SHERLOCK HOLMES · IN ARTHUR CONAN DOYLE'S THE SIGN OF THE FOUR · 1890" (strings T45 and T20 in truth/events.build.mjs). A lock string: change it when the lock is rebuilt for the full-size render, not before.
- D3-10 (owner, on draft 4). About 0:53 to 0:55 (S02.1) a person's shadow lies on the road with its feet in frame and no person. Standing rule for the film itself, not only the flipbook: a shadow is shown without its person only if the caster is plausibly outside the frame, so the shadow's feet end runs off the frame edge. Fix S02.1 and audit every other shadow shot.
- D3-4 (owner, on draft 4): the hopping rectangle only flickers. Make it thicker and about half a second per landing, fewer landings if needed; exactly one rectangle showing at any time; every colour hit at least once.
- D3-11 (owner, on draft 4). The river's flow appears to reverse: at about 4:20 it runs down the screen (liked), at about 5:00 and 6:08 it seems to run up the screen. Cause, confirmed in src/river/state.js (T_FLIP): the lens looks upstream for the first clue and is turned to look downstream, under the folder cutaway, for the weir and the door. A proof of both gates seen looking upstream is being made (out/proof/river_upstream/) before deciding.
- D3-11 (decided by the owner, for now): leave the river as it is. Proof of the upstream view is kept in out/proof/river_upstream/; the cheaper "following" cue was offered and not taken.
- D3-1 (decided by the owner): "Go on, look at it." is take A2, the one already in mix 4.

59. **The tightening pass, and the app sequence after the credits (owner, 2026-12-28).** The owner ran draft 5 through Google's Gemini (a viewer that can watch and listen); its timed notes, checked against the timeline, say one thing: the picture stops and waits for the voice. The owner ordered a tightening pass and moved the app sequence after the credits, so the story ends on "about one time in nine, it's the car you hoped for." This replaces ruling 45's placement. The list is `src/edit/tighten6.json` (draft 5 clock, whole bars); `src/edit/tighten6.py` applies it to existing frames and the existing mix as a preview (`out/what-remains-draft6-preview.mp4`, 655 s). Order now: story, credits, last card, app, the cases and the address held on the last chord. Cut: Shot K's first three uses to 2.5 s; one bar of the forte hold after the exposure opens. Moved: "Go on, look at it" 2.5 s later. Not cut, and why, is in the list's `not_cut`. If the owner approves the preview, the list is the clock change for the lock rebuild before the full-size render (Shot K uses 1 to 3 at 60 frames, use 4 at 120; the score's joins at the credits and the app recomposed, not crossfaded).

60. **The narrator is recast by method F (owner, 2026-12-28, by ear on `out/vo6/listen.html`).** After Gemini's notes on the voice chain the owner heard five lines seven ways and chose F: Chatterbox (open source, MIT, runs here) speaks the line in its stock voice at its own natural pace, and its voice converter then gives that read the film's narrator's voice (ten seconds of N0002 as the target). The owner liked the stock read's inflections and stresses and the narrator's deeper tone. Kokoro, the 0.85 slowing and the Praat stress surgery are retired if the whole narration holds up. The lines come out shorter (about three quarters of their present length), so the lock is rebuilt on the new voice's timings, together with ruling 59's cut list. The full-size render waits for the owner's hearing of the whole narration (`src/voice/record6.py`, takes in `out/vo6/takes/`). Chatterbox marks its output with an inaudible watermark identifying it as machine-made.

61. **Correction to ruling 60: the narrator is method E, not F (owner, 2026-12-28).** On a second hearing of `out/vo6/listen.html` the owner prefers E: Chatterbox speaking each line itself with ten seconds of the film's narrator (N0002) as its reference; no voice converter. Everything else in ruling 60 stands (natural pace, several takes, transcription as a gate only, the lock rebuilt on the new timings, the render waits for the owner's hearing of the whole narration). The F takes and page (`out/vo6/narration.html`) are kept for comparison. E: `record6.py speak_e`, page `out/vo6/narration_E.html`.

62. **The E narration is kept (owner, 2026-12-29), with the takes proposed on `out/vo6/narration_E.html`.** It is the voice of record. Placed on the draft 5 clock by `src/voice/place.py` from `src/edit/placement6.json` (recording `out/vo6/rec`, clock `src/voice/timing5.json`, stem `out/vo6/place/narration.wav`): every line starts where it started; a line is cut only at a true pause, and a piece is placed separately only at one of the editor's old cues or where the quicker voice would run more than half a second ahead of the picture. Mix 5 (`src/sound/mix5.py`, rides solved again) is mix 4's method around it. `out/what-remains-draft7-preview.mp4` is draft 6's picture and cut with this mix. The credit for the voice (Kokoro) must change to Chatterbox when the lock is rebuilt.

63. **The two last lines, said as last lines (owner, by ear, 2026-12-29).** N1104 "And about one time in nine, it's the car you hoped for." is `out/vo6/last/comma_cfg0.3_s7.wav`; N1207 "Whatever you're wondering about… Go on, ask it something." is `out/vo6/last_N1207/beat_cfg0.3_s11.wav` (spoken from the text "…and see... what remains. Go on. Ask it something!"). Both by the E method with the guidance weight at 0.3. I read the owner's two names as one per line, in the order the lines were raised. N1207 starts 0.56 s earlier so that it still ends at 646.2, clear of the final chord. In `src/voice/record6_lines.py` (CHOSEN, END_BY); mix 5 and the draft 7 preview were rebuilt with them. Lesson kept: the most pitch movement is the wrong rule for a closing line.

64. **The lock rebuilt for the E narration, and the final render (owner: "make it so", 2026-12-29; the render runs on this machine).** `src/events.json` is built again by `truth/events.build.mjs` from `src/voice/timing5.json` (63 checks, 34 comparisons, no warnings); it had not built since the first storyteller recording. What was decided in doing it:
    - **The lock stays on the 660 s assembly clock; the cut of ruling 59 is an edit made on top of it** (`src/edit/tighten8.json` -> `out/render/final.timeline.json`, 655 s, rendered whole at full size; the sound is `out/mix/mix5.wav` cut to `out/mix/final.wav` with the same whole-bar cuts and crossfades the owner approved in the preview). The score's joins at the trims, the credits and the app are therefore those of the approved preview, not recomposed.
    - **The score is not recomposed.** Its cues are written by hand to the lock before this one (bow changes in the old voice's pauses). The voice is put where the music answers it instead: `PIN` and `MOVED` in `src/voice/record6_lines.py`, each with the rule it serves (the Walk aways on their bar lines, the belief chord, a fault and hidden damage, the harmony that declines, the horn on whatever remains, the card, the keys, the cuts of the drawn scenes, the three spoken examples each on its case). Four music cues in events.json now stand a few frames from the stems (amber 2 frames, the line's return 2 frames, the passage alone 8 frames) and one more: Theme Q, quiet, enters at 637.0 in the stems and the cut to the last case is at 636.417, because the owner's last line is longer and starts earlier (ruling 63).
    - **Where the voice is quicker than a picture needs,** a comma is held: 0.4 s before "with no way of knowing which" (the hopping frame needs 70 frames in its sentence), and the pauses the pins make. A pinned sentence the voice runs into without stopping is cut at the quietest point between the two words (N0207 "and you park it", N1101 "whatever remains", N1206's examples).
    - The dial insert (S02.2b) begins 7 frames later than it did (56.0), with the voice; every other cut of the drawn scenes is on its old frame.
    - Ruling 36 gives way to ruling 59: "Go on, look at it" ends a second or more before the hand-over, not three.
    - The sound effects are rebuilt to this lock (`src/sound/build.py`); the voice credit reads THE VOICE IS SYNTHETIC: CHATTERBOX, RESEMBLE AI.
    - To rebuild: `record6_lines.py`, `place.py --vo out/vo6/rec --out out/vo6/place --timing src/voice/timing5.json --placement src/edit/placement6.json`, `pin6.py` (repeat the three until nothing is over 0.004 s, save pins held by the piece before them), `src/edit/voice_words.py`, `truth/events.build.mjs`, `src/edit/merge.mjs`, `src/edit/cutlist.mjs`, `src/sound/river_export.mjs`, `src/sound/build.py`, `src/sound/mix5_rides.py`, `src/sound/mix5.py mix`, `src/edit/tighten6.py timeline tighten8.json`, `tighten6.py sound tighten8.json`, `tools/render.cjs --timeline out/render/final.timeline.json --out out/render/final`, `tools/assemble.cjs --in out/render/final --timeline out/render/final.timeline.json --audio out/mix/final.wav --out out/what-remains.mp4`.

65. **The film is approved (owner, 2026-12-29).** The owner watched `out/what-remains.mp4` (655 s, full size, the E narration, the cut of ruling 59 on the lock of ruling 64) and said: "i've watched the film, and i like it. well done!" This is the film.
