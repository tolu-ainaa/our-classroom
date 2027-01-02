# Bonus answers

I chose questions 5 and 6, because the prototype already does both. I can show what works, and what doesn't yet.

## 5. How would you design scanning for single-switch users in a 3D scene?

**Scan the choices, not the space.** A pupil shouldn't have to steer a pointer or a camera with one press. In a 3D room there are only a few things worth choosing, so those light up in turn. The camera does the moving.

What I built:

- **The same order every time.** The five places always light up in the same order, wherever they appear on screen. A pupil can learn when to press.
- **One thing moves at a time.** Scanning waits until the camera stops. While a voice or video plays, the light stays on Stop or Pause.
- **Time to get ready.** The first choice stays lit for half as long again. A helper sets the speed, from 1 to 8 seconds.
- **Groups keep it short.** Ten crayons light up as one choice. A press goes inside, and it comes out by itself after one round.
- **Mistakes are cheap.** A shaky double press counts once. There is always a way back, and nothing is timed or scored.
- **It rests.** After three rounds with no press it stops. The press that wakes it picks nothing.
- **Hold for "Quiet".** Holding the switch for a second and a half goes straight to the calm corner from any page. The "Quiet" button fills up meanwhile. I added this after measuring: waiting for it to light up took about 17 seconds on Look around, too long for somebody who is upset. A helper can turn it off.
- **A ring you can see on any background.** It is dark and yellow, because a 3D room has light and dark parts.

Walking becomes three choices: Walk, Left and Right. It works, but it's slow, so the picture buttons stay the main way to move.

**What isn't good enough yet.** I measured a full round at the starting speed of 2 seconds:

| Page | Choices | One full round |
| --- | --- | --- |
| A place, such as My peg | 4 | 9 seconds |
| First page | 7 | 15 seconds |
| Look around | 10 | 21 seconds |

- **Not everybody can hold.** Some pupils can't keep a switch down, and some switch boxes send only a quick tap. They still wait for "Quiet" to light up. I would try lighting it more than once in a long round.
- **Ten choices is too many.** I would group the corners, as I did with the crayons.
- **It is silent.** A pupil who can't see the light needs to hear each choice, perhaps in an earphone.
- **It only scans by itself.** Some pupils find it easier to hold or tap to move on. That should be a setting too.

The space bar stands in for a switch here. **No pupil, and no real switch, has tested it.** The right speed and method for a pupil should come from the people who know them, such as an occupational or speech and language therapist.

## 6. How would you store teacher edits so they can't break the experience?

**Keep the words apart from everything that could break.** A teacher can change a place's name, words, symbol and photo. Where it is, which room it's in and how the camera gets there stay in the code. So a typing mistake can't put the toilet inside a wall.

What I built:

- **Checked twice, by the same rules.** The teacher page checks before the preview, and the server checks again before saving. A change with a mistake is refused, and pupils keep the words they had.
- **Rules that protect the pupil's page.** A name has up to 16 characters, so it fits a button on a small phone. All five places must be there. Pictures must be our own files, and really be there.
- **Nothing is overwritten.** Each save is a new file, and the newest good one is shown. Undo makes a new version too, so an undo can be undone.
- **Half a save can't happen.** The file is written under a spare name, then renamed. If a file is damaged anyway, the server uses the one before it.
- **Two teachers can't wipe out each other's work.** If the words changed while somebody was editing, their save is refused and they are told why.
- **Preview uses the real page,** so there are no surprises after Publish.

**What it can't catch:** words that are allowed but wrong, such as the wrong table, or a photo with a pupil's face in it. The page warns about faces, but only a person can check. A school may want a second person to approve changes.

For a real school I would add logins, a record of who changed what, backups somewhere else, and a database in place of the files. I would keep the same rules and the same "never overwrite".

One thing pulls the other way. If a family asks for a photo to be deleted, old versions must not keep it. Today somebody has to delete that file by hand. A real version needs a **Delete for good** button.
