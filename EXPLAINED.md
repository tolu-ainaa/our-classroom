# How Our Classroom works

A walkthrough of the finished code, for someone learning three.js. Read it with the app open beside you.

## The short version

It is a small website with a small server. The first page is a still picture with buttons. When somebody opens a place, the page downloads three.js and a room, and draws it on a `<canvas>`. The buttons are ordinary HTML. They tell the 3D what to do, and the 3D tells them when it has stopped moving.

```
teacher.html ──> server/ ──> saved/0001.json, 0002.json…
                    │  the newest words, put inside the page
                    ▼
index.html + src/ui/ ── pages, buttons, one switch
        │  "go to the pegs", "throw the ball", "walk forward"
        ▼
src/scene/ ── camera, rooms, lights, drawing
src/play/  ── the rules of each game, with no 3D in them
```

## three.js in five ideas

1. **Scene, camera, renderer.** The scene holds the objects. The camera is where you look from. The renderer draws what the camera sees. All three meet in [room-view.ts](src/scene/room-view.ts).
2. **Coordinates.** Every position is `(x, y, z)` in metres: x is left to right, y is up, z is back to front. `(0, 0, 0)` is the middle of each room's floor. We look from the low z end, so **a place with a low x is on the right of the screen**. That is why the pegs, at x = -3, are on the right.
3. **Materials need light.** A model with no light is black. We use a soft light from everywhere (`HemisphereLight`) and a sun that casts shadows (`DirectionalLight`).
4. **Models have named parts.** Blender saves each room as a `.glb` file. The code finds parts by name, such as `getObjectByName('whiteboard')`, and hangs a pupil's drawing there.
5. **Drawing costs battery.** Most examples draw 60 times a second forever. We draw only when something changed.

## Follow one tap

A pupil taps **My peg** on the first page.

1. The button is a link to `#pegs`, so the address changes. That is all it does.
2. [views.ts](src/ui/views.ts) hears the change. It hides the first page, shows the place page, fills in the words and moves the keyboard's place to the heading.
3. It calls `showStage()` in [stage.ts](src/ui/stage.ts), which moves the one shared canvas into this page. The first time, it also downloads the 3D code.
4. `go()` in [room-view.ts](src/scene/room-view.ts) loads the classroom, if it isn't loaded, and shows the whole room.
5. [framing.ts](src/scene/framing.ts) works out where the camera must stand so that all the pegs fit, on a tall phone or a wide laptop.
6. `travel()` moves the camera there a little at a time, starting and stopping gently.
7. When it stops, `onStill` tells the page. On Look around, that is when the symbols appear over each place.

Going **Back** is the browser's own back, so the phone's back button does the same thing.

## Follow one change by a teacher

1. The form in [form.ts](src/teacher/form.ts) runs `checkContent()`. If something is wrong, it says so beside the box.
2. **Preview** keeps the change in this browser tab only ([draft.ts](src/content/draft.ts)), and opens the real pupil page with it.
3. **Publish** sends it to the server. [api.ts](server/api.ts) checks it came from this computer.
4. [store.ts](server/store.ts) runs the same `checkContent()` again, because a server should never trust what it is sent. Then it writes a new file, and leaves the old ones alone.
5. When a pupil next opens a page, the server puts the newest words inside it. [content.ts](src/content/content.ts) reads them.

## Where things are

| Folder | What is in it |
| --- | --- |
| [src/ui/](src/ui) | The pupils' pages. Each `.ts` file looks after one page or button, and most have a `.css` file with the same name |
| [src/scene/](src/scene) | Everything three.js |
| [src/play/](src/play) | The rules of the games, the bubbles and the switch scanning. No screen and no 3D, so they are quick to test |
| [src/content/](src/content) | The words, the checks, the settings, and what is saved on a device |
| [src/teacher/](src/teacher) | The teacher page: list, form, preview and older versions |
| [server/](server) | Shows the site, saves changes and keeps the pictures |
| [models/](models) | Python scripts that build the two rooms in Blender |
| [tools/](tools) | Jobs for developers, such as checking the words and making the models smaller |
| [e2e/](e2e) | Tests that use the finished pages in a real browser. The other tests sit beside the code they test |

Inside `src/scene/`, these are the ones to read:

| File | What it does |
| --- | --- |
| [room-view.ts](src/scene/room-view.ts) | The heart of the 3D: loads rooms, moves the camera, draws |
| [framing.ts](src/scene/framing.ts) | Where the camera stands for each view |
| [walking.ts](src/scene/walking.ts), [floor-plan.ts](src/scene/floor-plan.ts) | Walking, and where there is room to walk |
| [games.ts](src/scene/games.ts) | Runs the basketball and the bubbles, a step at a time |
| [sharpness.ts](src/scene/sharpness.ts) | Draws fewer dots on a slow device while the view moves |
| [flat-view.ts](src/scene/flat-view.ts) | Does the same job as `room-view.ts` with still pictures, when there is no 3D |

## Five pieces worth reading slowly

### Giving up when something newer has started

Loading and moving take time, and pupils change their minds. Every request takes a number, and each new one raises it:

```ts
const request = ++latest;
const isLatest = () => request === latest;
// ...later, after every wait:
if (!isLatest()) return;
```

Without this, pressing **Toilet** and then **Back** quickly could bring the toilet back by itself. Look for `latest`, `request` and `mine`: the same idea is in the 3D, the page and the ball.

### Moving gently

In `travel()`, `part` goes from 0 to 1 as time passes. This line turns a steady movement into one that starts and stops softly:

```ts
amount = part * part * (3 - 2 * part);
```

At 0 it gives 0, at 0.5 it gives 0.5, and at 1 it gives 1. Near both ends it changes slowly. The camera's position is then part of the way between two views.

### Not walking through walls

[floor-plan.ts](src/scene/floor-plan.ts) looks at every triangle in the model. If it is between ankle and head height, the floor under it is blocked. The result is a grid of 5 cm squares: free, or not.

[walking.ts](src/scene/walking.ts) then tries each direction by itself:

```ts
if (isFree(x + moveX, z)) x += moveX;
if (isFree(x, z + moveZ)) z += moveZ;
```

Because they are separate, somebody walking into a wall at an angle slides along it and doesn't get stuck. Moving a table in Blender needs no change here.

### One switch

[scan.ts](src/play/scan.ts) is the part that decides what lights up next. It doesn't know what a button is, or what time it is. It has `tick()` for "move on" and `press()` for "the switch".

[one-switch.ts](src/ui/one-switch.ts) does the rest: it finds the buttons on the page, keeps the time and listens for the key. Splitting them means the rules can be tested in a moment, with no browser and no waiting.

A hold can only be told from a press by waiting. So with "Hold for Quiet" on, a press counts when the switch is **let go**.

### A version that can't be half saved

In `write()` in [store.ts](server/store.ts), the words go into a spare file first, `0007.json.part`. Only when that is safely on the disk is it renamed to `0007.json`. Renaming happens all at once, so a power cut leaves either the whole new version or none of it.

## Try changing something

Each takes a few minutes. Save your work with `git commit` first, and run `npm test` afterwards.

1. **Easy:** change a name in [classroom.json](content/classroom.json) to something far too long. Run `npm run check-content` and read the message.
2. **Easy:** make the camera slower. In [room-view.ts](src/scene/room-view.ts), change `TRAVEL_MS` from 2200 to 6000, and the `200` in `travel()` to 800. The first is the longest a trip can take, and the second is the time for each metre. How does it feel?
3. **Easy:** add a colour to `TUBE_COLOURS` in [bubbles.ts](src/play/bubbles.ts). The button finds it by itself.
4. **Medium:** look at the pegs from further round: change the last number of `look` for `pegs` in [framing.ts](src/scene/framing.ts) from 0.3 to 0.8. Which test complains, and why would a still picture care?
5. **Harder:** make one-switch use speak. Each choice sends an event called `lit` when it lights up. Listen for it, and read out its name with `speechSynthesis`. Then ask yourself what should happen when **Hear it** is already talking.

## Questions you should be able to answer

- **Why not React?** Only one page shows at a time and few parts change, so plain TypeScript is smaller and easier to follow. With many parts that depend on each other, I would choose differently.
- **Why are the symbols HTML and not 3D objects?** Touch, keyboard, switch and screen readers work with real buttons, and the buttons stay big enough to press. `find()` in `room-view.ts` works out where to put them.
- **Why does the address change for every page?** The back button works, a link can go straight to a place, and refreshing stays where you are.
- **Why is the camera on set paths?** Nobody can get lost, and one switch can do everything. Walking is there for those who want it.
- **What stops a teacher breaking the page?** The same checks run in the form and on the server, old versions are never changed, and positions aren't in the words at all.
- **What happens if 3D fails?** Still pictures of the same views take over. Everything but walking works.
- **Why is there a server at all?** Families have to see a teacher's change on their own phones. Saving in the teacher's browser would only change that one computer.
- **Is it safe to put online?** Not for teachers yet. There are no logins, so only the computer running it can make changes.
- **What isn't proven?** Real iPads, real switches, screen readers, and above all whether it helps pupils.
