# Our Classroom

A 3D preview of a special school classroom and its sensory room, designed for phones first and for pupils aged 6 to 12.

This is a practice project. The school and companies in [the brief](BRIEF.md) are fictional.

![The classroom from the front: two doors, a picture timetable, a calm corner, a whiteboard, pegs and tables, with an art corner and a sports corner](docs/pictures/classroom.jpg)

- **Pupils** see the classroom first, with picture buttons for five places: their peg, their table, the toilet, the sensory room and the bubble tube. Each goes to the real spot in a 3D room, with a symbol, a few words and "Hear it".
- **It works by touch, with a keyboard, or with a single switch.** "Quiet" on every page leads to a calm corner.
- **There is more to explore:** walking around, drawing, colouring, and small games with no timer and no score.
- **Teachers** change the words, symbols and photos on a simple page, see a preview, publish, and can undo it.

**New to the code?** Read [how it works](EXPLAINED.md). The choices behind it are in [the plan](PLAN.md), and the answers to the brief are in [the written work](#the-written-work).

## Run it

You need Node.js 22.18 or newer.

```sh
npm install
npm run dev
```

Then open http://localhost:5185.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app and reloads as you edit |
| `npm test` | Runs the quick tests |
| `npm run test:browser` | Runs the tests in a real Chrome |
| `npm run check-content` | Checks the words in `content/classroom.json` |
| `npm run symbols` | Downloads any symbol in the list that is missing |
| `npm run models` | Rebuilds the 3D models. Needs [Blender](https://www.blender.org) 5.1 |
| `npm run video -- <frames>` | Rebuilds the sensory room video from the frames that [tools/place-media.html](tools/place-media.html) takes. Needs Blender |
| `npm run build` | Checks types and builds the final site into `dist/` |
| `npm start` | Runs the finished site and saves changes. Run `npm run build` first |
| `npm start -- --host` | The same, and lets phones and tablets on the same Wi-Fi open it |

## Change the words and pictures

On the computer running Our Classroom, open **Settings** on the first page and press **Teachers: make changes**, or go to http://localhost:5185/teacher.html.

1. Press **Change** beside one of the five places, or the calm corner.
2. Type the new words, or choose a new symbol or photo. Each box says how many characters are left.
3. Press **Preview** to see the real page with your changes, in a frame the size of a phone. Nobody else can see it yet. **Keep editing** goes back, with everything still there.
4. Press **Publish**. Pupils see the change the next time they open or refresh a page.
5. If it isn't right, press **Undo**. **Older versions** lists every version, and **Put back** publishes one again in one press.

If something needs fixing, the page says what to change before the preview opens. It asks before you leave with changes you haven't published. Until then they are only in that browser tab, so closing it loses them. A name can have up to 16 characters, and no word in it can be longer than 10 letters, so it always fits on a button on a small phone.

**No calm corner in the real room?** Press **Change** beside "Calm corner", under the five places, and choose **No, leave it out**. It goes from the rooms and every picture. The "Quiet" button stays on every page, and opens a plain, soft page with the calm symbol.

**Symbols:** choose one of the 41 here, or a picture of your own. If pupils already know a symbol, use the same one.

**Photos:** any place can have one. Leave out pupils' faces and names, because families share the page. A new photo needs a new description, for people who can't see it. JPEG and PNG always work. Photos in the iPhone's HEIC format may not open on a Windows computer, so choose "Most Compatible" in the iPhone's camera settings.

- **Made smaller:** the longest side becomes 1200 pixels at most, so a 6 MB photo becomes about 200 KB. This happens in the browser, so the original never leaves the computer.
- **Location removed:** where and when it was taken, and the kind of phone, are left behind. The server checks again and takes out anything that is left.
- **Taking a photo away** hides it from phones and tablets straight away. The file stays in `saved/pictures`, so an older version can be put back. To delete it for good, such as when a family asks, delete that file.

The page uses the [GOV.UK Design System](https://design-system.service.gov.uk) for its forms and error messages, with our own font and header. This isn't a government service.

Until something is saved, pupils see the first words, in [content/classroom.json](content/classroom.json). Mistakes in that file show on screen with what to fix. **Once something has been saved, the saved words are shown instead,** so editing that file changes nothing on screen.

Every change from the school's own wording is explained in [docs/content-changes.md](docs/content-changes.md).

## How saving works

Both `npm run dev` and `npm start` save changes, and both use the same saved words.

- **Every save is a new file** in the `saved` folder: `0001.json`, `0002.json` and so on. Older ones are never changed, so there is always something to go back to. To keep a backup, copy that folder. It isn't in Git, because the words belong to the school.
- **Pictures** go in `saved/pictures`. One that was chosen but never saved is deleted after a day.
- **Undo and Put back also make a new file,** so they can be undone too.
- **A change with a mistake is refused,** and the answer says what to fix and where. Pupils keep seeing the words they had.
- **A power cut can't leave half a change.** If a file is damaged some other way, the server uses the one before it.
- **Two people can't wipe out each other's work.** If the words have changed since somebody opened them, their save is refused.
- **Only the computer running the server can save,** or see older versions. Phones and tablets can only look. A real school would need logins instead.

A saved change shows the next time a page is opened or refreshed. The code is in [server/](server), with no extra packages.

## Reading aloud

"Hear it" uses the voice built into the phone, tablet or computer, so there is nothing to download. It speaks only when pressed, and stops when somebody presses Stop, goes back or leaves the page. The voice is different on each device. If a device has no English voice, the button is hidden or says so.

## Symbols

The 41 symbols are at http://localhost:5185/symbols.html. To add one, find its number on [arasaac.org](https://arasaac.org), add it to [src/symbols/symbols.ts](src/symbols/symbols.ts) and run `npm run symbols`.

They are for non-profit use only. See [docs/credits.md](docs/credits.md).

## The room models

![The sensory room from the front: a bubble tube with a big yellow button, soft mats, a beanbag, a moon light and a cloud of fibre-optic lights](docs/pictures/sensory.jpg)

Made by two scripts, [models/build_classroom.py](models/build_classroom.py) and [models/build_sensory.py](models/build_sensory.py), so a change to a room is a change to a few numbers. Walls and floors are plain, and each place has the same colour as its button. The finished models are in `public/models`, so you only need Blender to change it. The timetable cards are blank in the model: the symbols in the picture are an example, and the app will add real ones. Add `-- --preview` to `npm run models` to save test pictures in `renders/`, or a room's name, such as `-- sensory`, to build only that one.

## Moving around

Each picture button on the board takes the camera to that place. "Look around" shows the whole classroom, with a symbol to press over each place, and one big button for the other room. The camera moves by itself along set paths, so nobody can get lost. **Walk** is for pupils who want to explore. On a phone or tablet, a joystick walks and turns, and sliding a thumb on the room looks around. On a computer there is no joystick: W, A, S and D walk, the arrow keys walk and turn, and holding and sliding the mouse looks around. Nobody can walk through walls or furniture: the app works out where there is room from the shapes in the model. Back always leaves in one press.

If the device is set to reduce motion, or a helper chooses less movement, the view fades instead of moving. The 3D code, about 165 KB, is only downloaded when somebody opens a room or a place.

## Tests and accessibility

`npm test` runs 435 quick tests of the code. `npm run test:browser` runs 58 tests in a real Chrome, which must be installed, on the finished pages. They take about two minutes, and use their own port and folders, so they never touch a school's words.

The browser tests check that:

- **A pupil can** reach a place and come back, look around, walk, draw, play each classroom game, and find "Quiet", by touch, by keyboard and with one switch.
- **The bubble tube, basketball and matching game** also work with 3D switched off.
- **A teacher can** change words, preview, publish and undo, and is told how to fix a mistake.
- **[axe](https://github.com/dequelabs/axe-core) finds no problems** on any page, against WCAG 2.2 level AA.
- **Everything fits and is big enough to press** at six screen sizes, at least 44 by 44 pixels, and when zoomed in to 200% and 400%. Nothing covers Back or Close.

Checking by eye as well found things that axe can't:

| Found | Fixed |
|---|---|
| Zoomed in to 400%, pages ran off the side and words split into single letters | The phone layout is used, and the page scrolls |
| In high contrast mode, nothing showed which crayon or tab was chosen | The chosen one is filled in |
| In high contrast mode, arrows turned into squares, and dark symbols could vanish on black | Arrows keep their shape, and symbols keep a white background |
| The room's name slid under "Quiet" when letters were spaced out | The name is a little smaller |
| The teacher page's heading and Back link weren't in a named part of the page | They are now, so screen readers can jump to them |

**Automatic checks can't prove a page is accessible.** It hasn't been tried with a real screen reader, a real switch or a pupil. Two things are known: the video's words are captions, and only a screen reader speaks them; and Page Up and Page Down look up and down while walking, but only screen readers are told.

## Older iPads, and no 3D

It is built for iPadOS 15.6 and later, which is as far as an iPad Air 2 or iPad mini 4 can go. It hasn't been tried on a real one yet.

| | Before | After |
|---|---|---|
| First page, everything it downloads | 506 KB | 289 KB |
| First page, time to load | 0.9 seconds | 0.6 seconds |
| Bubble tube on a very slow screen | 10 pictures a second | 31 pictures a second |
| Starts the 3D on iPadOS 15 | No: the code was too new | Should: the code is rewritten for it |

The times are the middle of three tries in Chrome on a laptop, slowed down 6 times, with a 10 Mbps connection. The very slow screen is the same laptop drawing without its graphics chip.

- **Pictures for other pages wait until they are needed,** so the first page opens sooner.
- **On a slow device, a moving view is drawn with fewer dots.** It is sharp again as soon as it stands still. Fast devices always stay sharp.
- **If a tablet drops the 3D** while another app is open, the room comes back by itself. If it can't, still pictures take over.
- **Without 3D, still pictures of the same views are used** ([flat-view.ts](src/scene/flat-view.ts)). The symbols, bubble tube, basketball, matching game and a pupil's own drawing all work on top of them. Only walking around needs 3D, so its button goes away. The 3D code isn't downloaded at all.
- **To use the still pictures on purpose,** such as on a very slow tablet, add `?no-3d` to the address: `http://localhost:5185/?no-3d`.

If a model or a view changes, take the still pictures again with [tools/still-pictures.html](tools/still-pictures.html), and the first page's with [tools/classroom-picture.html](tools/classroom-picture.html). Each says how, and how to take the ones with no calm corner. A test fails if a view has moved since they were taken.

## Using a keyboard

Everything works without a mouse or a finger. A dark and yellow ring shows where you are, and it is easy to see on light and dark colours.

| Key | What it does |
| --- | --- |
| Tab, and Shift + Tab | Goes to the next button, or the one before |
| Enter or Space | Presses the button |
| Escape | Goes back, or closes a pop-up |
| Arrow keys | Pick a crayon or a ball, change the picture, or walk and turn |
| W, A, S and D | Walk |
| Page Up and Page Down | Look up and down while walking |

To draw, go to the paper with Tab. The arrow keys move the crayon, and Space puts it down and lifts it. With stamps, Space puts one where the circle is.

## Using one switch

For pupils who use a single switch. A helper turns it on in **Settings**, on the first page. Switches made for tablets and computers act as a keyboard. Ours is the space bar to begin with, and a helper can change it to the key their switch sends.

- **One choice lights up at a time.** Each stays lit for 2 seconds to begin with, and the first on each page for half as long again. A helper can choose from 1 to 8 seconds. A press picks the one that is lit.
- **It carries on from the last press,** so pressing Next or Walk again is easy.
- **Crayons, stamps and pictures light up as one choice first.** A press goes inside, and it comes out by itself after one round. This keeps the wait short.
- **It rests after three rounds with no press,** and in the calm corner it only starts when somebody presses. The press that wakes it picks nothing.
- **Only one thing moves at a time.** It waits for the camera, and while a voice or video plays it stays on Stop or Pause.
- **A shaky double press counts once.**
- **Holding the switch down goes to "Quiet".** It takes a second and a half, and the "Quiet" button fills up meanwhile. The light waits while the switch is down, and a shorter press picks when it's let go. Some switch boxes send only a quick tap, however long they are held. With those, wait for "Quiet" to light up.

To draw, pick the paper, then an arrow. Each press draws a short line that way. To walk, there are three buttons: Walk, Left and Right. Touch, mouse and keyboard still work, so a helper can join in. The links for grown-ups don't light up.

## Settings for helpers

**Settings** is in the top corner of the first page. Each change works at once, and is remembered on that device only.

| Setting | What it does |
| --- | --- |
| One switch | Turns single-switch use on or off |
| Hold for Quiet | Turns holding the switch on or off. Off suits a pupil who often holds on by accident, and then a press picks as soon as the switch goes down |
| Seconds on each choice | 1, 2, 3, 5 or 8 |
| Switch key | Press **change**, then press the switch. Any key works, apart from Tab, Escape and keys such as Shift |
| Buttons show | **Symbols only** hides a word when a picture beside it says the same. Screen readers still read it. Words with no picture stay, such as answers in the games |
| Movement | **Less** makes the view fade instead of move, and shows the balls with still pictures. It is always on if the device already asks for it |

Settings never lights up for one switch, so a pupil can't change it by mistake.

## The "Quiet" button

It is in the same top corner of every page for pupils, and it comes first in the page's order for the Tab key. With one switch, holding the switch down for a second and a half goes straight there. It also lights up near the end of each round. It stops any reading aloud and any movement, and fades to the calm corner in softer colours, or to the calm symbol if the classroom has no calm corner. Nothing there moves, makes a sound or asks for anything, and there is no time limit. Back returns to the same page, and somebody who was walking carries on from the same spot.

## The written work

| | What it covers |
| --- | --- |
| [Technical note](docs/technical-note.md) | How it's built, how teachers update it, older iPads, and Gaussian splats |
| [Part C](docs/families-and-english.md) | Designing for families who read little or no English |
| [Bonus answers](docs/bonus-answers.md) | Scanning with one switch, and storing teachers' changes safely |
| [Challenging the brief](docs/challenge-the-brief.md) | What may be wrong for these pupils |
| [Changes to the school's words](docs/content-changes.md) | Every change, and questions for the school |

## What isn't done

- **It hasn't been tried** on a real iPad, with a real switch or screen reader, or by a pupil or teacher.
- **Only English.** [Part C](docs/families-and-english.md) says what families who don't read English would need.
- **No logins.** Only the computer running the server can make changes, so it isn't ready to go online for teachers.
- **Teachers can't move furniture, add a place, or turn off the extras,** such as the games.
- **The symbols are for non-profit use only.** A company would need permission from ARASAAC.

## Use of AI

Built with Claude Code, which wrote the code, the tests, the Blender scripts and the first drafts of the writing. The work was split into 32 planned commits, each started and looked at by me before the next. I chose the age range, the look, the phone-first approach, the first page, the mini games and the walking. No real pupil's picture, name or words were used.
