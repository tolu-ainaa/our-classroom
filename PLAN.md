# Our Classroom: 32-commit plan

Status: **approved on 31 December 2026.** Three mini games were asked for after commit 4, walking around after commit 9, and a new first page after commit 14, which took it from 27 commits to 32. Each commit is checked, pushed to GitHub, and then waits for "Start commit N".

**All 32 are finished.** One extra was added before the last: holding the switch to reach "Quiet". One idea below wasn't built: letting teachers hide the calm corner.

## What we are building

A pupil sees the classroom first, with picture buttons for five places under it, and can go to each one in a 3D classroom or sensory room. A teacher changes the words, symbols and photos on a simple page. When two choices conflict, the more predictable one wins.

## Main choices

| Choice | Decision | Why |
| --- | --- | --- |
| Screens | Mobile first, always, then tablet and desktop | Asked for. Families use phones at home |
| First page | A big still picture of the classroom, with the places under it | Asked for. It's a preview of a room, so the room comes first. A still picture shows at once, and works without 3D |
| Age | 6 to 12 | Our choice. The brief gives the whole school's range, 4 to 19 |
| Room | Cream walls, with bright colour mainly on the places that matter | Colour shows pupils where to go, without a busy room |
| Buttons | Chunky, rounded and colourful, with large symbols and few words | Playful, and many pupils don't read |
| 3D | Plain three.js, TypeScript and Vite | The real three.js API, with no framework in between |
| Models | Our own, from Blender scripts | None of the ready-made classrooms we looked at had the right places |
| Moving around | Picture buttons that take you there, and a separate "Walk around" mode | The buttons mean nobody gets lost and one switch can do everything. Walking is there for pupils who want to explore |
| Teacher editing | A web page with Preview, Publish and Undo, saved by a small server | No code or files to edit, and families see the update at the same address |
| Who can edit | Only the computer running the server | Safe for a prototype. A real version needs school logins |
| Teacher page style | GOV.UK Design System, without GOV.UK branding | Tested forms and error messages |

## The commits

| # | What it does | What you can see |
| --- | --- | --- |
| 1 | Project setup, tests, this plan and the GitHub repo | A starter page on port 5185 |
| 2 | The words for each place, checks for mistakes, and a log of wording changes | A deliberate mistake gives a plain-English error |
| 3 | ARASAAC symbols and credits | A page showing every symbol and its name |
| 4 | Picture board with big, bubbly buttons, and a page for each place | Five buttons that work on a phone without 3D |
| 5 | "Hear it" button that reads the words aloud | It speaks only when pressed |
| 6 | Classroom model: walls, pegs, tables and doors | A picture of the room |
| 7 | Classroom corners: art, sports, calm, plus the picture timetable | A picture of the finished classroom |
| 8 | Sensory room model: bubble tube, mats, fibre-optic lights | A picture of the finished room |
| 9 | Both rooms in 3D, and moving between them | Both rooms in the browser |
| 10 | The five main places, by touch | Tap a symbol, go there, see its words |
| 11 | **Walk around:** an on-screen joystick on phones and tablets, and arrow keys or WASD with the mouse on a computer, with short picture instructions | Walk through the classroom yourself, without going through walls or tables |
| 12 | Calm corner, and a "Quiet" button on every pupil screen | Colours soften, and sound and movement stop |
| 13 | Art corner: look at the drawings | A pop-up of made-up drawings |
| 14 | Art corner: colour a picture | Pick a crayon, then a shape |
| 15 | **New first page:** the classroom fills the screen, with "Look around" on it and the five places underneath | You see the classroom as soon as it opens |
| 16 | **Mini game:** draw something, or build a picture from stamps, and pin it on the classroom board | Your picture on the wall, kept on that device |
| 17 | Sports corner: pictures of play, and a ball to bounce | A pop-up that moves only when pressed |
| 18 | **Mini game:** throw the basketball into the hoop | Press to throw. A miss rolls back for another go |
| 19 | **Mini game:** match the symbol, on the whiteboard | "Find the coat", which also helps pupils learn the five places |
| 20 | Working bubble tube, with slow colours and no flashing | Press to start, change colour and stop |
| 21 | Stand-in peg photo and captioned sensory room video | Both open from their places. The video never plays by itself |
| 22 | Full keyboard use | Everything works without a mouse, with a clear outline |
| 23 | Single-switch use: choices light up in turn and one key picks | Everything works with only the space bar |
| 24 | Helper settings: scanning speed, switch key, symbols only, less movement | Changes apply at once and are remembered |
| 25 | Small server that saves changes and keeps older versions | A saved change survives a restart. A broken one is refused |
| 26 | Teacher page: change words | Edit a sentence and see it on the pupil's page |
| 27 | Teacher page: change symbols and photos | Uploads are shrunk and their location data removed |
| 28 | Teacher page: Preview, Publish and Undo | Put back an older version in one step |
| 29 | Lighter and faster on older iPads, with a no-3D fallback | Before and after numbers |
| 30 | Full tests and accessibility fixes | All tests pass |
| 31 | Technical note, Part C, bonus answers 5 and 6, and "challenge the brief" | The written work |
| 32 | README, and an explanation of the finished code | Someone new can run and understand it |

**Rules for walking around:** the joystick is only for phones and tablets, and a large computer screen shows the keys and mouse instead. Walking starts only when chosen. You can look around but never upside down, walk at a gentle speed, and never pass through walls or furniture. One press always goes back to the whole room.

**Rules for the mini games:** no timer, no score and no way to lose. Nothing flashes or makes a sound unless it's pressed. Each one works by touch, keyboard and single switch, and the "Quiet" button always leads out. They are extras, so they stay inside the classroom and off the first page.

Only one pop-up opens at a time, and only when pressed. Pop-ups work by touch, keyboard and single switch. Teachers can hide the calm corner if the real room doesn't have one.

## Problems already spotted in the brief

1. The sensory room text is written for professionals, not pupils.
2. The video has no captions or audio description.
3. Pupils' photos above pegs are a privacy risk in something shared with families. We use made-up pictures only.
4. ARASAAC symbols are for non-commercial use, and Kitebox is a company. A real product should ask first.
5. Pupils may already use a different symbol set, so teachers can upload their own.
6. "My table" doesn't say which table, and seating changes each term.
7. "Press the button" promises something, so the button has to work.

## What gets downloaded

- Code packages from npm, about 250 MB on the computer by the end. They are not in the repo.
- The Nunito font, from npm. SIL Open Font License.
- About 40 ARASAAC symbols, about 1 MB. CC BY-NC-SA.

## To check by hand

- Part A: try a symbol communication tool.
- A real phone or iPad, after commits 23 and 29.
