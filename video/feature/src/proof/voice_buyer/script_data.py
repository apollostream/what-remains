"""PROOF "voice_buyer" (ruling 50): the buyer speaks for themselves. The words. One source for the script file, the
recording and the listening page. Nothing here is the narration of record (script/narration.json), which is not touched.

Numbers: truth/facts.mjs only. 55, 30, 46, 11 are STAGE_PCT[k][0]; 10,000, 3,725, 1,670, 546 are TEN_THOUSAND[k].left;
89 is WALK_AWAY_PCT after the three clues; 85 is BAR_PCT; 8 is CLUES[2].L_PCT[0]; "one time in five" is
CLUES[0].L_PCT[0] = 20; "more than half" is CLUES[0].L_PCT[1..3] = 60, 55, 60. build_script.py reads them from
facts.mjs and fails if a figure here is not one of them.

A line is what is sent to the voice in one call (or in one call with its neighbours). speed is the script's scale
(0.92 ordinary; record4.py turns it into the model's). rec marks the lines recorded for the hearing.
"""

# (key, plan time, title, what the picture is doing (PLAN.md section 2, with one buyer and a seller), [lines])
BEATS = [
    ("prologue", "0:00 to 0:28", "Prologue",
     "The Holmes sentence stands in type for six seconds before a word is said. A bus pulls away, in sound only.",
     [dict(id="Y0001", speed=0.92, pause_after=3.0, rec="first",
           text="Sherlock Holmes never had to buy a used car. He got to rule things out, one by one, until only the truth was left. "
                "You and I don't get that. We get a few guesses, a few clues, and a bus to catch.")]),
    ("curb", "0:28 to 0:55", "The curb",
     "Shot K. The lamp comes on in shot. The seller's shadow, in its hat, is already there beside the car. One more shadow walks "
     "into the pool from the bus-stop side, stops short, and then goes once all the way round the car. The voice waits for it to stop.",
     [dict(id="Y0101", speed=0.90, pause_after=4.0, rec="first",
           text="I was the one at the curb, and I wanted that car. I needed one, I'd saved two years for it, and this was the first "
                "I could afford that didn't look like a mistake. Since then, I've been back to that curb about ten thousand times.")]),
    ("telling", "0:55 to 2:00", "The first telling, as the buyer had it",
     "The picture book, sincere, the tune whole. One shadow and the man in the hat. The card: The End (on the card, not spoken).",
     [dict(id="Y0201", speed=0.94, pause_after=1.0, rec="first",
           text="And it went beautifully. The car was clean. The seller couldn't have been nicer. And the price was well under "
                "anything else I'd seen, so I thought, finally, a bit of luck."),
      dict(id="Y0202", speed=0.94, pause_after=1.0, rec="first",
           text="There was even a folder, with every receipt, so somebody had loved that car. I asked if my mechanic could "
                "take a look, and he said he'd rather not, but he was so pleasant about it."),
      dict(id="Y0203", speed=0.92, pause_after=6.0, rec="first",
           text="So I took the keys, and I drove it home, and it stood outside my door for years.")]),
    ("stop", "2:00 to 2:25", "The stop",
     "The tune halts. The other endings print onto the same card: a tow boom, a raised hood, an empty drive. The sheet at 55.",
     [dict(id="Y0301", speed=0.88, pause_after=2.5,
           text="That's how I'd already told it to myself. I had that car parked outside my house before I got off the bus."),
      dict(id="Y0302", speed=0.92, pause_after=1.0,
           text="It isn't a foolish story. It's just one ending. In every hundred afternoons that start like that one, "
                "it comes true in fifty-five. For two years of saving, I'd want eighty-five, to buy or to walk.")]),
    ("price", "2:25 to 3:25", "The price",
     "The card slides apart into the long street, white lamps, the kinds only as colour in the wet road. The tag, eight curbs wide. "
     "The printed rule, once. The road becomes the river; first narrows. The sheet at 30.",
     [dict(id="Y0401", speed=0.92, pause_after=6.0,
           text="Slowly, then. The price first. A good car turns up that cheap one time in five; "
                "one with something wrong, more than half."),
      dict(id="Y0402", speed=0.92, pause_after=4.0,
           text="Of my ten thousand afternoons, that leaves three thousand, seven hundred and twenty-five, "
                "and the good car is down to about thirty in a hundred. So much for luck.")]),
    ("folder", "3:25 to 4:25", "The folder, slowly, played for hope",
     "The folder shot overprinted; second narrows, wide for blue. The sheet at 46, warm. Then ten seconds with no voice and no figure.",
     [dict(id="Y0501", speed=0.92, pause_after=10.0,
           text="Then the folder. Here, I was right to be pleased. People with something to hide don't usually keep receipts. "
                "One thousand, six hundred and seventy left, and the good car climbs back to forty-six.")]),
    ("no", "4:25 to 5:25", "The no, in real time",
     "Wordless. The buyer's shadow asks with a gesture. The hat does not move for five seconds; then it shakes. The sheet is pulled down to 11.", []),
    ("remains", "5:25 to 6:20", "What remains",
     "546 lights. Fifteen to twenty seconds of true dark between the first line and the second. The street lamp comes on and the "
     "exposure opens. Three strands turn white and pass the line of stones.",
     [dict(id="Y0901", speed=0.88, pause_after=17.0, rec="last",
           text="Five hundred and forty-six left. In eleven of every hundred, a good car."),
      dict(id="Y0902", speed=0.92, pause_after=3.0, rec="last",
           text="Which afternoon was mine? Wrong question. Ask what I'd do. "
                "A known fault? Walk away. Hidden damage? Walk away. Something else? Walk away."),
      dict(id="Y0903", speed=0.90, pause_after=4.0, rec="last",
           text="My gut knew that, the moment he said no. What it couldn't tell me is by how much. "
                "Eighty-nine in a hundred, against a bar of eighty-five.")]),
    ("keys", "6:20 to 6:50", "The hand lifted off the roof",
     "Wordless. Shot K at night. The buyer's shadow has a hand flat on the roof of the car. The keys are held out and not taken. "
     "The hand comes off the roof last, and the shadow walks to the rim of the pool. Air brakes.", []),
    ("home", "6:50 to 7:30", "Home",
     "The bus window, one reflection in it: drives pass, each with a car in it. They settle into the sheet one last time: the buyer's "
     "own drive, eleven parts car. One shadow walks up it, and slows where the car would stand.",
     [dict(id="Y1001", speed=0.90, pause_after=12.0,
           text="So I took the bus home, with two years of saving still in my coat."),
      dict(id="Y1002", speed=0.88, pause_after=4.0,
           text="And I never did find out whether it was one of the eleven.")]),
    ("instrument", "7:30 to 8:45", "The instrument",
     "The river tilts up and is the page's river; the sheet beside it. Each clue held. One dial dragged from eight to twenty and back. "
     "A new question typed; cut before any answer. The address, held eight seconds.",
     [dict(id="Y1201", speed=0.92, pause_after=10.0,
           text="Years later I did the counting properly, and you can do it too. It's a page, called What Remains, and this is my afternoon on it."),
      dict(id="Y1202", speed=0.92, pause_after=2.0,
           text="Now, here's the part that still bothers me. That no did most of the work, because a seller with a good car "
                "hardly ever minds a mechanic. Eight in a hundred. And who says eight? I do. I guessed."),
      dict(id="Y1203", speed=0.92, pause_after=4.0,
           text="Make it twenty, and I shouldn't have walked. Not yet. The answer is keep looking."),
      dict(id="Y1204", speed=0.92, pause_after=3.0,
           text="So I can't promise you the count was right. What I can do is show you the one guess it hangs on, "
                "which is more than my gut ever did."),
      dict(id="Y1205", speed=0.94, pause_after=8.0,
           text="And it was never only about cars. Go on, ask it something.")]),
    ("whatever", "8:45 to 9:15", "Whatever remains",
     "The sentence struck to whatever remains. Shot K at night: the lamp, the car nobody bought. The pool held two seconds. Black.",
     [dict(id="Y1301", speed=0.90, pause_after=5.0, rec="last",
           text="Holmes got the truth. I got something smaller, and it was enough to act on."),
      dict(id="Y1302", speed=0.88, pause_after=2.0, rec="last",
           text="The count told me what to do. It never did stop me wanting that car.")]),
    ("credits", "9:15 to 9:40", "Credits", "No voice. The last card: A story.", []),
]

# The same stretches of the film in the narration of record (out/vo4/lines, as recorded and approved).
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
