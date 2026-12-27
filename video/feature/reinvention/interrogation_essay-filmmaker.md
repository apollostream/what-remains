# Interrogation: the essay filmmaker

**Headline: you have made a very good lesson and dressed it as a film. Draft 2 is a 5.5. The current vision, executed perfectly, tops out near 7.5. The way past that is not better shots. It is a speaker with something at stake, a hundred afternoons that are really a hundred, and the nerve to doubt your own numbers on screen.**

How I looked. I cannot play video or hear. I read DIRECTOR.md in full, the current narration (60 lines, 1,182 words), the four jury reviews, the draft 2 minute sheet (`out/dailies/draft2/film60.png`), the S02 sheet, and the draft 3 work in `out/stills/lot`, `river/round4`, `app` and `book3`. I read the page's README and `truth/facts.mjs`, and I ran the arithmetic quoted in section 2 myself. I did not search the web; references to other films are from memory and should be treated as such. Nothing below is a judgement of how the voice or score sound.

---

## 1. The score, and the ceiling

**Draft 2: 5.5 out of 10** on a scale where 9 is nominated and remembered. The jury's 6.5 to 7 is graded against draft 1 (the programmer says so: "draft 1's sheets, by the same eye, about 5").

What earns the 5.5:
- One real formal idea: a film that ends happily at 1:25, then takes itself back and counts the same afternoon.
- One real intellectual pleasure: "A known fault? Walk away. Hidden damage? Walk away. Something else? Walk away." Three colours turn white. You do not need to know what is wrong to know what to do.
- One real feeling: the shadow walking past a house where the car was good.
- Three first-rank pictures: Shot K, the opening of the dark river, the picture book.

What holds it at 5.5: about four of ten minutes are a narrated chart. No one in the film wants or loses anything. The voice knows everything from its first word. The ending is followed by a demonstration of a web page.

**Draft 3's direction: 6 to 6.5 if it lands, and it could come out lower as a film than draft 2.** It makes the lesson clearer and the film more of a lesson. Three things I can see:
- **The voice now dominates.** The line durations in `src/voice/timing3.json` sum to about 420 s of 660, roughly 64 percent of the running time (that figure includes pauses inside lines). Draft 2 was 41 percent. The owner asked for a storyteller. The response was 35 percent more words. Those are different things.
- **The oblique lot is still a chart.** `out/stills/lot/S04_3-5_sheet_153.17-190.png` shows a hundred identical cones on a tilted grid with 55, 20, 15, 10 floating above. Tilting a bar chart gives a bar chart in perspective. A place is somewhere something can happen to someone.
- **The app sequence is a screen recording with thumbnails.** `out/stills/app/S12_page_sheet_581-627.png` is forty-five seconds of small interface text with a dim inset at the right. It is tidy, and it is the last thing the audience feels.

**Ceiling of the current vision, perfectly executed: 7.5.** That is a festival science-strand prize and a great many shares. It is not a nomination. Four reasons, none of them about execution:
1. **Second-person instruction is a form with a ceiling.** "You've found the car. Go on, look at it." The audience is a pupil for eleven minutes. The films that get remembered give the audience someone to watch or someone to be. This one gives them a seat in a classroom with beautiful windows.
2. **The stakes are a used car belonging to nobody.** The film knows it; it says "it was never really about cars" at 10:30, in the credits, over a product demonstration.
3. **The film's subject is uncertainty and its form is certainty.** Every number arrives by narrator's decree. More on this below; it is the deepest lie in the film.
4. **It ends three times and the last ending is a pitch.** The hundred endings, then the lamp pool, then "Go on, ask it something."

---

## 2. What this film really is

**Genre.** A prestige explainer with a framing device. Nearest relatives: the 3Blue1Brown essay (which the owner named as the voice model), the Eameses' *Powers of Ten*, Saul Bass's *Why Man Creates*, Chuck Jones's *The Dot and the Line*. The relatives it wants, and has not earned, are Errol Morris's *The Thin Blue Line* (one event re-enacted until the re-enactments indict each other), *Rashomon*, and Marker's *La Jetée* (still pictures and one voice that has lost something). The difference is the same in each case: in those films the retelling costs somebody.

**What the audience feels.**
- **Minute 1** (draft 3, with the prologue): oriented and relaxed. "This is a film about how to think" tells them a nice man is going to teach them something. They settle into being taught, and from that posture nothing can ambush them.
- **Minute 4**: they understand and admire. Their eyes are idle. The newcomer said it exactly: "The voice carried me. The picture did not."
- **Minute 7**: the one stretch of cinema. The dark opens, the river runs to a horizon, three strands turn white. Relief, beauty, and a real idea arriving through the picture.
- **Minute 10**: in draft 2, a quiet ache at the empty pool of lamplight. In draft 3, a tour of an interface. The ache is overwritten by a call to action.

**Where it is lying to itself.**

*It says "the mathematics is exact" and takes that to mean the reasoning is honest.* The multiplication is exact. The inputs are invented. "How often does a perfectly sound car get priced like that? One time in five." Who says? "Eight out of a hundred do." Who counted? A sceptical viewer asks this at minute 3 and the film never answers. I ran the film's own numbers from `truth/facts.mjs`: if honest sellers refuse the mechanic 11 times in a hundred instead of 8, "walk away" lands on 85, exactly the bar. At 15 it is about 81. At 20 it is about 76, and the film's verdict fails. (The keeper of the mathematics should confirm; the calculation is prior times the three likelihood rows, with only the first entry of the mechanic row changed.) The whole climax hangs on a guess sitting three points inside its margin, and the film presents it as a count. The page is more honest than the film: the page gives you dials and says "if this were true, how often would I see this?" The film hides the dials.

*It believes the stop at "The End" is a jolt.* The newcomer told you: "It worked as a wink." It cannot be more than a wink, because the first telling is narrated by someone who already knows better ("You've already decided, if you're honest", "You can't believe your luck"). The voice is winking from the first line. Now a prologue announces the thesis before the con begins. You cannot con someone you have just briefed.

*It believes it has a hundred afternoons.* It has one afternoon and ninety-nine copies. The cones are identical. In `out/stills/book3/wall_hundred_half.png` the eleven warm tiles are the same picture eleven times. The film's argument is that the afternoons differ in ways you cannot see. The film's pictures say they do not differ at all.

*It believes the page is honoured by being shown.* A subject is honoured by being needed. The page appears after the argument is over, when nothing depends on it.

---

## 3. The five deepest problems, in order

**1. No one is speaking.** The voice is "warm, American, conversational" and belongs to nobody. It has no past, no stake, no reason to be telling this now. Marker's narrators are writing to someone. Varda is in the frame. Morris's subjects are fighting for their lives. Even the best science narrators let you hear what they found hard. This narrator is a friendly omniscience. Rewriting him with "so", "now" and "here's the thing" gives a lecturer a nicer manner. A storyteller is someone to whom the story happened, or who needs you to understand it. Until the film decides who is talking and what it cost them, every line will sound like a caption, however melodic.

**2. No one can lose anything.** "You" is a device for avoiding a character. The film asserts that you want the car; it never makes you want it. There is no money counted out, no reason this car and not another, no one waiting at home. So when 46 falls to 11, a number changes. The single moment of loss in the film (the shadow passing the house) works because for four seconds there is a person and a life they did not get.

**3. The film is two films, and the wrong one has the running time.** The picture book is charming, cheap to draw, and human. The counted telling is lights on black. The script calls this the design: felt against counted. On screen it means the audience is taken out of a world they liked and put in front of a diagram for five minutes. The rulings since have tried to make the diagram prettier (a lens, haze, gorges). The conception is the fault: counting is shown as leaving the story, when the truth of the idea is that counting is *more stories*. A hundred afternoons should be a hundred of the thing we loved, not a hundred of something else.

**4. Word and image do the same job.** The crew's own research names this as the first way explainers die ("The narration says what the picture shows... Test each line by muting it"). The programmer applied the test to the middle: "cover the picture and the narration still makes complete sense." Draft 3 adds words. A film where the voice is on for more than half the time, explaining what is on screen, is a radio talk with illustrations.

**5. The form is sure of itself.** A film about acting without knowing never once does not know. It never doubts a number, never shows its verdict wobble, never lets the viewer put a hand on the scale. And it does not use the one thing only this medium can do. A camera records one afternoon. This film is a function: change an input and every frame can be recomputed, exactly. The film treats its mathematics as a script to be illustrated, when it could be an instrument played in front of us.

Two lesser problems that follow from these: the sound has only ever been judged by meters and speech recognition (a film nobody has listened to has not been criticised); and the time is spent evenly on mechanism, when the film's three best moments are all about consequence and all in the last third.

---

## 4. What the internal critics keep failing to say

They were hired to mark the script, and the script was declared locked: "The structure is the point. Do not soften it." So every critic measures the distance between the frames and the script, and reports that distance. The distance shrinks. The film does not change. That is how you get 6.5 twice.

Specifically:

- **They test comprehension and call it success.** The newcomer: "I could say that after one viewing. That is the film's main achievement." That is the test of a lesson. Nobody asked the tests of a film: would I watch it again; who was that; what did it cost; what did I see that I could not have been told.
- **They judge stills, so they write notes about stills.** The jury noticed that everything they loved "has a lens, a focal plane and air" and concluded the middle needs a lens. What the loved passages share is that something happens in them to someone: a hand pushes a card back; a shadow walks past a house; a car fades from a pool of light. The middle lacks an event, and a lens will not supply one.
- **They never ask who is speaking.** The programmer came closest ("whether it is a person talking to me") and then declared it "not mine to measure".
- **They never challenge the numbers.** Four reviewers, a keeper of the mathematics with a veto, and not one says: the verdict clears the bar by 3.7 points on a likelihood somebody made up.
- **Every note adds.** Add a figure, add a caption, add a hold, add a prologue, add a sequence. The film has grown from 605 to 660 seconds. No critic has proposed removing a sequence.
- **They are one mind in several hats.** Same research, same rulings, same taste. The owner is right: they are giving the director the benefit of the doubt because they share the director's assumptions.
- **They did not notice the crew's own best ideas being dropped.** `out/dev/research/canon.md` proposed the frame as the sample space with the zoom as renormalisation, the orchestra whose balance is the belief, and the evidence played in another order. Those were the adventurous ideas. Each has been trimmed to a footnote or a credit figure, and no critic objected.

---

## 5. What a 9.5 on this subject would be

### 9.5 A, keeping the bones: *The hundred afternoons*

The two tellings stay. The picture book stops being the first act and becomes the substance of the whole film. The lights stop being abstract and become windows.

- **First thirty seconds.** The Holmes sentence, set plainly, and the voice, in the first person and the past tense: "That's Sherlock Holmes, and I used to believe him. Then one afternoon I went to look at a used car." It says nothing about method. It orients the viewer (a decision, a doubt, a story coming) without briefing them. Then Shot K.
- **The first telling** is sincere. Either no narration at all (the book tells itself, with music) or "I" in the present tense with no irony: "It's clean. The miles are low." The voice does not wink. The End, held in true silence.
- **The turn.** We do not rewind to a car park of cones. The camera pulls back from "The End" and the end card is one tile. Around it are ninety-nine other end cards from ninety-nine other afternoons that began at an identical curb. Fifty-five look like ours. Twenty end on a hard shoulder with the bonnet up. Fifteen end at a body shop with a panel off. Ten end somewhere stranger. The voice returns: "It's a nice story. I told it to myself for about a minute. Here are the others."
- **Central image.** The wall of a hundred living picture-book afternoons, all identical at the curb and different at the end. A clue closes books: the price closes sixty-three. The survivors grow to fill the wall. That growth is the renormalising step, and it is the page's pinch and widening in the film's own material. With each clue there are fewer afternoons and we see each one larger, which is what it is to know more.
- **The river** arrives when each afternoon becomes a hundred: pull back until the tiles are lit windows along a valley at night, ten thousand of them, four colours of curtain. The river of lights is a river of homes. When a window goes dark, an afternoon did not happen.
- **The doubt.** After the verdict, the voice turns on itself: "Eight in a hundred. I made that up. Make it fifteen." The valley recomputes in front of us; the white water falls back short of the stones. "So I asked the page what to check next, and it said: the mechanic. The one thing he'd already refused." Here the page enters, as the instrument in the narrator's hand, with its dials. This is its proper introduction: at the moment the film needs it.
- **Last image.** The low river; push into the thin blue thread until the lights resolve into windows and then into eleven doors, a different year in each; the shadow walks past all of them. Then the lamp pool, empty. "I never found out which afternoon it was."
- **Voice.** One person who walked away and still thinks about it. Under 35 percent of the running time.
- **Music.** The crew's own idea B, in full: four sections of the orchestra, each one a possibility, balance computed from the posterior. Three themes that never agree on a tune land on one note at "walk away". One string line continues at eleven percent.
- **Only this medium.** A hundred afternoons that are actually different, all on screen, all running; and a verdict recomputed live when the viewer's doubt is admitted.

### 9.5 B, throwing the bones away: *Grammar, then a poem*

The used car becomes the first movement, quick and funny. The film's real subject is the thing it currently hides in the credits.

- **First thirty seconds.** No quotation. A phone face-up on a table at night, drawn in the picture-book hand. A message sent, marked delivered. No reply. Hold. A thin river of light starts under it, four strands, unlabelled. Cut to black. The voice: "I'll come back to that. First, let me sell you a car."
- **Movement one (about four minutes).** The car, told fast, with the voice. Its job is to teach a grammar: strands are possibilities, a clue pinches, what survives spreads, the stones are how sure you need to be, strands that ask the same act turn one colour. Light in tone. The stop at "The End" survives as a joke told well.
- **Movement two (about three and a half minutes, no voice at all).** The friend who has gone quiet. The audience now reads the river unaided. Clues arrive as small drawn events: the message marked read; a photograph they posted elsewhere; a birthday that passes; a light on in their window. Four strands, named once in type: busy, hurt, in trouble, gone. The river pinches and widens. The film stops explaining and the audience does the counting themselves, and it matters to them, because everyone has waited for that reply. The turn: no strand reaches certainty, and three of the four ask for the same act. They turn white. The act is: go and knock.
- **Last image.** A door, a long shadow on the step, a hand raised. Cut before the knock. Then the page, with an empty river and the cursor in the question box. The viewer's question is the third movement.
- **Voice.** Present for movement one, absent for movement two, one sentence at the end.
- **Music.** Movement one is chamber-sized and quick. Movement two is the full orchestra-as-belief, which the audience has been taught to hear.
- **Why it is a 9.5.** It does what the best teaching films do and almost none attempt: it teaches a language and then says something in it that could not be said otherwise. The car is where the method is learned. The friend is where it hurts.
- **Cost.** The title's subtitle goes. New drawn assets (a phone, a window, a door, a street). The owner's car story shrinks to four minutes. This needs the owner's consent.

### A third, briefly: *The seller*

The voice is the seller, years later. "I said I'd rather they didn't. I had to collect my daughter at four." The car was sound. The seller walks us through why the buyer was right to leave anyway: "At how many curbs does a man like me say no? Eight in a hundred, if he's honest. I was one of the eight." The film knows the outcome and proves that the outcome does not judge the decision. This is braver than refusing to find out. The risk is that a viewer hears "so the method failed". It gives the voice a body, a grievance and grace, with no face required.

---

## 6. Ten moves the director could make now

The three I would bet on are marked **BET**.

**1. BET. Make the hundred real.** Replace the cones on the lot with the wall of a hundred picture-book afternoons. Tomorrow: the book unit parametrises the existing home scene into four endings (sound: the years; known fault: hard shoulder, bonnet up; hidden damage: body shop, panel off; something else: a drawn letter on the mat), each with five or six variations of house, season and time offset, rendered once at tile size and cached. The turn at "The End" becomes a pull-back to a hundred end cards. Clues close books; survivors re-flow larger (exact areas from `truth/`). *Risk:* legibility at tile size; a wall of small pictures can read as a quilt (the programmer's word); more book rendering on a busy machine; the oblique lot work is shelved.

**2. BET. Doubt the number on screen, and bring the page in there.** After the verdict, about 50 to 70 seconds. The voice challenges its own "eight in a hundred"; the river recomputes at 15 and at 20 and the verdict falls short of the stones; the page appears with the dial being dragged; its "what to look for next" ranks the independent mechanic first (it does: `CHECK_RANK[0]` in `truth/facts.mjs`). Then back to the keys and the cost. Tomorrow: the keeper computes the verdict as a function of that one dial; the river lead renders the low view at three dial values; the app unit captures the dial drag and the checks panel. *Risk:* it softens the verdict's snap; it moves the app sequence from where ruling 45 puts it (after the title) to the middle, which needs the owner's agreement; the film must still say plainly that at your own honest numbers you walk.

**3. BET. A sincere first telling with no narrator in it.** The prologue voice ends: "It starts with a used car. I'll let it tell itself." The picture book plays to music and its own sounds; if words are needed, three intertitles in the book's type. The newcomer already read the handshake and the pushed-back card without help. The voice re-enters for the first time after "The End", which gives it an entrance and makes the stop a jolt. *Risk:* it loses S02 lines the owner may like; the mechanic refusal must read from picture alone; S02 must be good enough to stand as a ninety-second short.

**4. Give the narrator a position.** Rewrite to first person, past tense, for the frame ("I went to look at a car"), and keep "you" only inside the counting, where it is an invitation. One line of motive in the prologue (what the car was for, what the money was). *Risk:* a synthetic voice claiming a life may ring false; the alternative, also worth a test recording, is the voice admitting what it is ("I'm not a person. Counting possible worlds is all I do"), which is true to the credits and may sound like a stunt.

**5. Lights are windows.** In the low river, push into the blue thread until the lights resolve into lit windows and then into the eleven doors, in one continuous move. S09 and S10 become a single shot and the grid of tiles disappears. Tomorrow: a level-of-detail test on one strand, three scales, twelve frames. *Risk:* the transition is hard to make convincing; widths must stay true during the push; it may look like a city simulation.

**6. The orchestra is the belief, audibly.** Idea B from the crew's canon, done fully: section levels computed from the posterior at every bar; the three problem themes converge on one pitch at the verdict. The test: someone who is given only the music stem's section levels can draw the blue curve (55, 30, 46, 11). *Risk:* it must be music first; four independent lines under a voice can turn to mud.

**7. A wordless second case.** Sixty to seventy-five seconds, replacing the thirteen-case flourish: the friend gone quiet, drawn in the book's hand, four clues, the river, no narration. The audience proves to themselves that they learned it. *Risk:* length; new assets; some viewers will not follow without the voice, which is the point of the test.

**8. Halve the talking.** Budget: voice under 35 percent of the running time; three passages of at least thirty seconds with no speech (the price closing the books, the mechanic, the endings). Apply the crew's own mute test to all 60 lines and cut every line the picture survives without. The owner asked for flow, melody and personality; fewer and longer-breathed passages deliver that better than more sentences. *Risk:* the newcomer's missing numbers return unless figures on screen carry them.

**9. Screen time as quantity in the endings.** Of the time S10 spends inside afternoons, 89 percent goes to what was spared (three full spared afternoons: the tow, the bill, the argument) and 11 percent to what was lost. Say nothing about the proportion. *Risk:* it weights the ending toward relief and may dull the ache of the eleven; the walking shadow must still land last.

**10. Play the clues in another order, on the page.** Inside the app sequence, drag the three clues into reverse order: blue runs 55, 16, 27, 11 instead of 55, 30, 46, 11, and arrives at the same place. Ten seconds. It answers the viewer who suspects the story's order produced the verdict, and it shows the page doing something the film could not. *Risk:* one idea too many near the end; it needs one sentence of voice.

If only three: 1, 2 and 3. They attack the two-films problem, the false certainty and the failed jolt, and all three stay within the owner's notes except for where the page sits.

---

## 7. What must be cut, however loved

- **The cones and the lot as a place.** A week of oblique-camera work. It is a chart with fog.
- **S06 as a sequence** ("you can't have a quarter of a car", a hundred becomes ten thousand). Half a minute of the audience's patience spent on a rounding problem the film created. Start with a population that divides, or let the windows multiply without comment.
- **The rewind as a set piece.** Six seconds, or replaced by the pull-back in move 1.
- **The director's credit under "The End" as a gag**, and the halted credit roll. It tells the audience something clever is happening before it happens.
- **The counter** (`CURBS LIT`, `LIGHTS LIT`), the likelihood tags (.20 .60 .55 .60), the `ONE HALF` rule. These are the page's furniture and belong on the page.
- **The forty-two seconds of dark before the river opens.** Fifteen makes the point.
- **"The dark opening by 18.3 times" as one of the three things the audience carries out.** Nobody carries out a number of stops. They carry out a hand pushing a card back.
- **"So how do you think then? That's what this film is about."** Any sentence in which the film describes itself.
- **"Both are true."** The picture has just shown it.
- **"Go on, ask it something."** And the thirteen cases as river shapes. End on the lamp pool; put the address in the credits, held long enough to copy.
- **One of the two Holmes appearances.** If the sentence opens the film, the ending needs only the two words left standing, not the full recital again.
- **The 35 percent word allowance.**
- **The belief that the script is locked.** It is the most expensive thing in the building.

---

## Where this collides with the owner's notes

The owner asked for four things I would not touch: an opening that answers "what am I watching?", a narrator who tells a story, a score without holes, and the page properly introduced and tied to the story. Moves 1, 3, 4, 6 and 8 serve those. Two proposals need the owner's decision, because they change what was ruled: moving the app sequence to the moment of doubt (move 2, against ruling 45's placement), and the whole of 9.5 B, which shrinks the car and drops the subtitle. I would put both to the owner as questions before any work begins on them.
