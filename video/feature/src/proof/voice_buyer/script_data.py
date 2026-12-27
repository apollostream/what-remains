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
     [dict(id="Y0001", speed=0.90, pause_after=3.0, rec="first", changed=True,
           text="Sherlock Holmes had a rule: rule out the impossible, and whatever is left must be the truth. I've always loved that. "
                "But most days, nothing gets ruled out completely. A clue just makes some stories a little less likely, and others "
                "a little more. This is about one of those days: the afternoon I went to buy a used car.")]),
    ("curb", "0:28 to 0:55", "The curb",
     "Shot K. The lamp comes on in shot. The seller's shadow, in its hat, is already there beside the car. One more shadow walks "
     "into the pool from the bus-stop side, stops short, and then goes once all the way round the car. The voice waits for it to stop.",
     [dict(id="Y0101", speed=0.90, pause_after=4.0, rec="first",
           text="I was the one at the curb, and I wanted that car. I'd saved two years for it, on the bus to work, and there was nothing left over "
                "for a repair. Since then, I've been back to that curb about ten thousand times.")]),
    ("telling", "0:55 to 1:45", "The first telling, as the buyer had it",
     "The picture book, sincere, the tune whole. One shadow and the man in the hat. The card: The End (on the card, not spoken).",
     [dict(id="Y0201", speed=0.94, pause_after=1.0, rec="first",
           text="And it went beautifully. The car was clean. The seller couldn't have been nicer. The price was well under "
                "anything else I'd seen, and I thought, finally, a bit of luck."),
      dict(id="Y0202", speed=0.94, pause_after=1.0, rec="first", changed=True,
           text="There was a folder, with every receipt, so somebody had loved that car. I asked the seller if he'd let me have "
                "my mechanic take a look. He said he'd rather not, and said it so pleasantly that I let it go."),
      dict(id="Y0203", speed=0.92, pause_after=6.0, rec="first",
           text="So I bought it anyway, took the keys, and drove it home. And for years it stood outside my door and never once let me down.")]),
    ("stop", "1:45 to 2:30", "The stop, and the four endings",
     "The tune halts. The card divides in four, and an ending prints into each quarter as it is named: the car in the drive; the tow "
     "in the rain; then the bus stop, twice, the same drawing in both lower quarters, with the car still at the curb behind it in one "
     "and gone in the other. Then the four are overprinted onto the one card: the sheet at 55.",
     [dict(id="Y0301", speed=0.88, pause_after=2.5, rec="stop",
           text="That's how I'd already told it to myself, before I got off the bus."),
      dict(id="Y0302", speed=0.92, pause_after=2.0, rec="stop",
           text="But that afternoon could end four ways. I buy it, and it's good: that's my story. I buy it, and it's bad: "
                "two years of saving, gone. Or I walk away, and that costs the same whichever car it was: the bus home, "
                "months more of buses, and every weekend at somebody else's curb. I just never know which one I left."),
      dict(id="Y0303", speed=0.92, pause_after=1.0, rec="stop",
           text="A bad car would hurt me far more than all of that. So I set a bar: to buy, I'd want it good "
                "in eighty-five of every hundred afternoons like that one. My story comes true in fifty-five. "
                "And walking isn't free either, so I'd want to be just as sure before I left.")]),
    ("price", "2:30 to 3:25", "The price",
     "The card slides apart into the long street, white lamps, the kinds only as colour in the wet road. The tag, eight curbs wide. "
     "The printed rule, once. The road becomes the river; first narrows. The sheet at 30.",
     [dict(id="Y0304", speed=0.92, pause_after=3.0,
           text="Picture a hundred afternoons just like mine. Same car, same paint, same friendly seller. In fifty-five of them, "
                "it's a good car at a fair price. In the rest, something's wrong: a fault he knows about, hidden damage, or something else. "
                "And I'm standing at one of those curbs, with no way of knowing which."),
      dict(id="Y0401", speed=0.92, pause_after=6.0,
           text="The price works twice: it's less to lose, and it's a clue. A good car turns up that cheap one time in five; "
                "one with something wrong, more than half."),
      dict(id="Y0402", speed=0.92, pause_after=4.0,
           text="Sixty-three curbs just went dark. Those are the afternoons where that price doesn't happen, so mine isn't one of them. "
                "Thirty-seven are left, and only eleven of them have a good car. About thirty in a hundred. So much for luck."),
      dict(id="Y0403", speed=0.92, pause_after=4.0,
           text="A hundred is too few to keep counting with. So make every lamp a hundred lights: ten thousand afternoons, "
                "and three thousand, seven hundred and twenty-five of them still lit.")]),
    ("folder", "3:25 to 4:25", "The folder, slowly, played for hope",
     "The folder shot overprinted; second narrows, wide for blue. The sheet at 46, warm. Then ten seconds with no voice and no figure.",
     [dict(id="Y0501", speed=0.92, pause_after=10.0,
           text="Then the folder, and here I was right. A good car comes with a full folder seventy times in a hundred; "
                "one with something wrong, about a third of the time. So more lights go out. "
                "One thousand, six hundred and seventy left, and the good car climbs back to forty-six.")]),
    ("no", "4:25 to 5:25", "The no, in real time",
     "Wordless. The buyer's shadow asks with a gesture. The hat does not move for five seconds; then it shakes. The sheet is pulled down to 11.", [dict(id="Y0801", speed=0.92, pause_after=6.0,
           text="And then, the no. A seller with a good car minds a mechanic eight times in a hundred. "
                "One with something to hide: about half the time.")]),
    ("remains", "5:25 to 6:20", "What remains",
     "546 lights. Fifteen to twenty seconds of true dark between the first line and the second. The street lamp comes on and the "
     "exposure opens. Three strands turn white and pass the line of stones.",
     [dict(id="Y0901", speed=0.88, pause_after=17.0, rec="last",
           text="Five hundred and forty-six left. In eleven of every hundred, a good car."),
      dict(id="Y0902", speed=0.92, pause_after=3.0, rec="last", changed=True,
           text="Which of those afternoons was mine? I couldn't tell. But I didn't need to. I only had to ask what I'd do in each one. "
                "A known fault? Walk away. Hidden damage? Walk away. Something else? Walk away."),
      dict(id="Y0903", speed=0.90, pause_after=4.0, rec="last",
           text="My gut knew that, the moment he said no. What it couldn't tell me is by how much. "
                "Eighty-nine in a hundred, against a bar of eighty-five.")]),
    ("keys", "6:20 to 6:50", "The hand lifted off the roof",
     "Wordless. Shot K at night. The buyer's shadow has a hand flat on the roof of the car. The keys are held out and not taken. "
     "The hand comes off the roof last, and the shadow walks to the rim of the pool. Air brakes.", []),
    ("home", "6:50 to 7:30", "Home",
     "The bus window, one reflection in it: drives pass, each with a car in it. They settle into the sheet one last time, now only its "
     "two lower endings, which are one drawing: the bus stop and the buyer's own empty drive. The only thing that differs is the car "
     "left behind, eleven parts good. One shadow walks up the drive, and slows where the car would stand.",
     [dict(id="Y1001", speed=0.90, pause_after=12.0, rec="last",
           text="So I took the bus home, with two years of saving still in my coat."),
      dict(id="Y1002", speed=0.88, pause_after=4.0, rec="last",
           text="The walking I paid for, in full. Which car I'd left at that curb, I never found out. "
                "Eighty-nine to eleven says a bad one.")]),
    ("instrument", "7:30 to 8:45", "The instrument",
     "The river tilts up and is the page's river; the sheet beside it. Each clue held. The page's bar dragged from 85 to 90 and back: "
     "at 90 the white strands stop short of it and the page says keep looking. Then the mechanic's row, its 8 ringed. "
     "A new question typed; cut before any answer. The address, held eight seconds.",
     [dict(id="Y1201", speed=0.92, pause_after=10.0,
           text="Years later, I found a page that does the counting properly. It's called What Remains, and this is my afternoon on it."),
      dict(id="Y1202", speed=0.92, pause_after=3.0,
           text="Now, the bar is mine, not the car's: a bad car, weighed against what walking costs. "
                "Slide it to ninety, and I shouldn't have walked yet; the answer is keep looking, and that's another weekend."),
      dict(id="Y1203", speed=0.92, pause_after=3.0,
           text="And that no did most of the work: a seller with a good car minds a mechanic eight times in a hundred. "
                "Who says eight? I guessed."),
      dict(id="Y1204", speed=0.92, pause_after=3.0,
           text="So I can't promise the count was right. I can show you what it hangs on, "
                "which is more than my gut ever did."),
      dict(id="Y1205", speed=0.94, pause_after=8.0,
           text="It was never only about cars. Go on, ask it something.")]),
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
