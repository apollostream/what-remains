"""PROOF "voice" (reinvention plan items A2, A3, B3): the words. One source for the script file, the recording and
the listening page. Nothing here is the narration of record (script/narration.json), which is not touched.

Numbers: truth/facts.mjs only. 55, 30, 46, 11 are STAGE_PCT[k][0]; 10,000, 3,725, 1,670, 546 are TEN_THOUSAND[k].left;
89 is WALK_AWAY_PCT after the three clues; 85 is BAR_PCT; 8 is CLUES[2].L_PCT[0]; "one time in five" is
CLUES[0].L_PCT[0] = 20; "more than half" is CLUES[0].L_PCT[1..3] = 60, 55, 60. check_numbers() in build_script.py
reads them from facts.mjs and fails if a figure here is not one of them.

A line is what is sent to the voice in one call (or in one call with its neighbours). speed is the script's scale
(0.92 ordinary; record4.py turns it into the model's). rec marks the lines recorded for the hearing.
"""

# (key, plan time, title, what the picture is doing (from PLAN.md section 2), [lines])
BEATS = [
    ("prologue", "0:00 to 0:28", "Prologue",
     "The Holmes sentence stands in type for six seconds before a word is said. A bus pulls away, in sound only.",
     [dict(id="A0001", speed=0.92, pause_after=3.0, rec="first",
           text="Sherlock Holmes never had to buy a used car. He could rule things out until only one was left. "
                "Most days, you and I can't rule anything out, not completely. We get a few guesses, a few clues, and a bus to catch.")]),
    ("curb", "0:28 to 0:55", "The curb",
     "Shot K. The lamp comes on in shot. Two shadows walk into its pool, one tall, one small, hand in hand. The voice waits for them.",
     [dict(id="A0101", speed=0.90, pause_after=4.0, rec="first",
           text="The tall one is my mother. I was the short one. I was seven, and we'd taken two buses across town to see about a car. "
                "Since then, I've been back to that curb about ten thousand times.")]),
    ("telling", "0:55 to 2:00", "The first telling, as a child tells it",
     "The picture book, sincere, the tune whole. The card: The End (on the card, not spoken).",
     [dict(id="A0201", speed=0.94, pause_after=1.0, rec="first",
           text="Here's how it went. The car was clean. The man in the hat was nice. It cost less than all the others, which was lucky."),
      dict(id="A0202", speed=0.94, pause_after=1.0, rec="first",
           text="There was a folder with every receipt, so somebody had loved that car. My mother asked if her mechanic "
                "could see it, and the man said he'd rather not, but he said it nicely."),
      dict(id="A0203", speed=0.92, pause_after=6.0, rec="first",
           text="So we took the keys, and drove it home, and it stood outside our door for years and years.")]),
    ("stop", "2:00 to 2:25", "The stop",
     "The tune halts. The other endings print onto the same card: a tow boom, a raised hood, an empty drive. The sheet at 55.",
     [dict(id="A0301", speed=0.88, pause_after=2.5,
           text="That's how I told it for years. We took the bus."),
      dict(id="A0302", speed=0.92, pause_after=1.0,
           text="And nothing's wrong with my version. It's one of the endings. "
                "In every hundred afternoons that start like that one, it comes true in fifty-five. "
                "You'd want eighty-five before you bought, or before you left.")]),
    ("price", "2:25 to 3:25", "The price",
     "The card slides apart into the long street, white lamps, the kinds only as colour in the wet road. The tag, eight curbs wide. "
     "The printed rule, once. The road becomes the river; first narrows. The sheet at 30.",
     [dict(id="A0401", speed=0.92, pause_after=6.0,
           text="Slowly, then. The price first. A good car gets marked down like that one time in five; "
                "one with something wrong, more than half the time."),
      dict(id="A0402", speed=0.92, pause_after=4.0,
           text="Of my ten thousand afternoons, the price leaves three thousand, seven hundred and twenty-five, "
                "and my ending is down to about thirty in a hundred.")]),
    ("folder", "3:25 to 4:25", "The folder, slowly, played for hope",
     "The folder shot overprinted; second narrows, wide for blue. The sheet at 46, warm. Then ten seconds with no voice and no figure.",
     [dict(id="A0501", speed=0.92, pause_after=10.0,
           text="Then the folder: the part I got right at seven. People with something to hide don't usually keep the receipts. "
                "One thousand, six hundred and seventy left, and my ending climbs back to forty-six.")]),
    ("no", "4:25 to 5:25", "The no, in real time", "Wordless. The hat does not move for five seconds; then it shakes. The sheet is pulled down to 11.", []),
    ("remains", "5:25 to 6:20", "What remains",
     "546 lights. Fifteen to twenty seconds of true dark between the first line and the second. The street lamp comes on and the "
     "exposure opens. Three strands turn white and pass the line of stones.",
     [dict(id="A0901", speed=0.88, pause_after=17.0, rec="last",
           text="Five hundred and forty-six left. In eleven of every hundred, a good car."),
      dict(id="A0902", speed=0.92, pause_after=3.0, rec="last",
           text="Don't ask which afternoon it was. Ask what you'd do. A known fault? Walk away. Hidden damage? Walk away. Something else? Walk away.",
           # cut to picture cues like N0904 of record (three strands turn white, one at a time): seconds from the line's start
           cues=[dict(text="Don't ask which afternoon it was. Ask what you'd do.", at=0.0, speed=0.92), dict(text="A known fault?", at=4.0, speed=0.92),
                 dict(text="Walk away.", at=5.3, speed=0.92), dict(text="Hidden damage?", at=6.5, speed=0.92), dict(text="Walk away.", at=7.8, speed=0.92),
                 dict(text="Something else?", at=9.0, speed=0.92), dict(text="Walk away.", at=10.3, speed=0.92)]),
      dict(id="A0903", speed=0.88, pause_after=4.0, rec="last",
           text="She knew that without any of this. What she couldn't have told you is by how much. "
                "Eighty-nine in a hundred, against a bar of eighty-five.")]),
    ("hand", "6:20 to 6:50", "The hand let go", "Wordless. The keys held out and not taken. The small shadow lets go. Air brakes.", []),
    ("home", "6:50 to 7:30", "Home",
     "The bus window: houses pass, and settle into the sheet, eleven parts warm. Two shadows walk past; the small one slows.",
     [dict(id="A1001", speed=0.90, pause_after=12.0,
           text="I didn't speak to her the whole way home. I'd wanted that car."),
      dict(id="A1002", speed=0.88, pause_after=4.0,
           text="We never found out which afternoon it was.")]),
    ("instrument", "7:30 to 8:45", "The instrument",
     "The river tilts up and is the page's river; the sheet beside it. Each clue held. One dial dragged from eight to twenty and back. "
     "A new question typed; cut before any answer. The address, held eight seconds.",
     [dict(id="A1201", speed=0.92, pause_after=10.0,
           text="Years later I did the counting properly, and you can do it too. It's a page, called What Remains, and this is our afternoon on it."),
      dict(id="A1202", speed=0.92, pause_after=2.0,
           text="Now, here's the part I'd rather not show you. The no did most of the work, because a seller with a good car "
                "hardly ever minds a mechanic. Eight in a hundred. Somebody guessed that. I did."),
      dict(id="A1203", speed=0.92, pause_after=4.0,
           text="Make it twenty, and she shouldn't have walked. Not yet. The answer is keep looking."),
      dict(id="A1204", speed=0.92, pause_after=3.0,
           text="So I can't promise you the count was right. I can show you the one guess it hangs on, and that's the one worth checking."),
      dict(id="A1205", speed=0.94, pause_after=8.0,
           text="It was never only about cars. Go on, ask it something.")]),
    ("whatever", "8:45 to 9:15", "Whatever remains",
     "The sentence struck to whatever remains. Shot K at night: the lamp, the car nobody bought. The pool held two seconds. Black.",
     [dict(id="A1301", speed=0.90, pause_after=5.0, rec="last",
           text="Holmes got the truth. We got something smaller, and it was enough to act on."),
      dict(id="A1302", speed=0.88, pause_after=2.0, rec="last",
           text="The count told us what to do. It couldn't ride the bus home with us.")]),
    ("credits", "9:15 to 9:40", "Credits", "No voice. The last card: A story.", []),
]

# C: the alternative two of the masters argued for. The first minute, spoken by a father leaving a voice message for
# a grown daughter who is about to buy her first car. (The pitch's letter and illness were cut by the plan, tier C 9.)
FATHER = [
    dict(id="C0001", speed=0.92, pause_after=0.8,
         text="Hey, it's Dad. Nothing's wrong, don't call back. You said you're going to see that car on Saturday, "
              "and I've been thinking about it all day, so you're getting a message."),
    dict(id="C0002", speed=0.92, pause_after=0.9,
         text="You know the Sherlock Holmes line? Rule out the impossible, and whatever's left is the truth. "
              "Well, Holmes never had to buy a used car. You won't get to rule anything out on Saturday. "
              "You'll get a few guesses, a few clues, and a seller who couldn't be nicer."),
    dict(id="C0003", speed=0.92, pause_after=1.0,
         text="So let me tell you about the first car I ever went to look at. I was twenty-three, and I'd already decided "
              "before I got off the bus. It was clean, the miles were low, and the price, well, you wouldn't believe the price."),
]

# B: the same stretches of the film in the narration of record (out/vo4/lines, as recorded and approved).
RECORD_FIRST = ["N0001", "N0002", "N0101", "N0102", "N0201", "N0202", "N0203"]
RECORD_LAST = ["N0904", "N0905", "N0906", "N1102", "N1103", "N1104"]


def lines_of(which=None):
    out = []
    for key, when, title, picture, ls in BEATS:
        for l in ls:
            if which is None or l.get("rec") == which:
                out.append(dict(l, seq=key))
    return out


def words(text):
    import re
    return len(re.findall(r"[A-Za-z]+(?:[-'][A-Za-z]+)*", text))


# A trial of other words for the curb line (round 3 of the proof): the two of them in one sentence, so that
# "the short one" is not a five-word sentence of its own. Not in the script; heard beside the three ways of A0101.
CURB_JOINED = dict(id="A0101b", speed=0.90, pause_after=4.0, seq="curb_b",
                   text="The tall one is my mother, and I was the short one. I was seven, and we'd taken two buses across town to see about a car. "
                        "Since then, I've been back to that curb about ten thousand times.")
