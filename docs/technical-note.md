# Technical note

## How it's put together

Our Classroom has pages for pupils, a page for teachers, and a small server that saves changes. It's written in TypeScript and built with Vite. The 3D uses three.js directly, with no React, because each page has few moving parts.

- **The places work without 3D.** The first page is a still picture of the classroom with five picture buttons under it. Each place has its symbol, name and words as ordinary HTML, so touch, keyboards and screen readers all use the same buttons.
- **The 3D is an extra layer.** Its code is only downloaded when somebody opens a room or a place. One drawing area is shared by every page, so going from place to place doesn't load the room again.
- **The camera follows set paths.** A pupil presses a picture and is taken there, so nobody can get lost. Walking freely is a separate choice. The app works out where there is room to walk from the shapes in the model.
- **One switch uses the same buttons.** They light up in turn, and one key picks.
- **The rooms come from Blender scripts.** None of the ready-made classrooms I looked at had the right places in it.

One rule settled most arguments: when two choices conflicted, the more predictable one won.

## How teachers update content

A teacher opens a web page, presses **Change** beside a place, and edits its name, words, symbol or photo. They **Preview** the real pupil page, then **Publish**. **Undo** and **Older versions** put things back. There is no code and no file to edit. They can also leave out the calm corner, if the real room doesn't have one.

- Mistakes are explained beside the box, before the preview opens.
- Photos are made smaller in the browser, and the location saved inside them is removed.
- Families see the change at the same address, the next time they open the page.

**Limits:** only the computer running the server can make changes, which is safe for a prototype. A school would need logins and a hosted server. Teachers can't move furniture or add a place, so a big change to the room still needs a developer.

## Loading and running well on an older school iPad

The oldest iPads I planned for are the iPad Air 2 and iPad mini 4, which stop at iPadOS 15.

| | Before tuning | Now |
| --- | --- | --- |
| First page, everything it downloads | 506 KB | 289 KB |
| First page, time to load | 0.9 s | 0.6 s |
| Bubble tube on a very slow screen | 10 pictures a second | 31 pictures a second |

These were measured in Chrome on a slowed-down laptop, **not on an iPad**.

- **Small models.** Both rooms together are about 320 KB and 31,000 triangles, in plain colours with no picture files.
- **Drawn only when something changes.** A still room uses almost no battery, and each room's shadows are drawn once.
- **Fewer dots while moving.** A slow device draws a moving view less sharply, then sharpens it when it stops.
- **Code an old iPad can read.** The build rewrites newer code, and a test catches newer styles.
- **A way to manage without 3D.** If 3D fails, still pictures take over. Everything except walking still works.

## What would change if the rooms were Gaussian splats

A splat is a cloud of soft, coloured blobs made from photos or video. It would show the real room, which matters here: some pupils may not see that a plain model and their classroom are the same place. But it has no surfaces and no separate objects.

| Now | With a splat |
| --- | --- |
| Both models are about 320 KB | Probably many MB, even in a compressed format. One published example goes from about 250 MB to 25 MB. I would set a size limit, and show a still picture first |
| three.js draws the room itself | It needs an extra library, such as Spark, to draw splats |
| The app finds the walls and furniture in the model | There is nothing solid to find. I would keep a simple, invisible model for walking |
| The camera can go anywhere | It must stay near where the photos were taken, or the picture breaks up |
| The bubble tube, ball and whiteboard change | A splat is one frozen moment. These would stay as models placed inside it |
| Our lamps light the room | The light is fixed when it's captured |
| Made-up pictures above the pegs | Real names and faces must be taken down **before** capture, then checked for afterwards |
| A teacher can't change the room | Still true. When furniture moves, somebody has to capture it again |

Many see-through layers are slow to draw, so I wouldn't expect an older iPad to cope. It would get still pictures taken from the splat, using the no-3D version that already exists. The words, symbols, switch use and teacher page would stay as they are.

## What I would do next

1. Watch pupils and teachers use it, with the school's agreement.
2. Try it on a real older iPad, with a real switch and a screen reader.
3. Add school logins and a hosted server.
4. Add the families' languages, with recorded voices. See [Part C](families-and-english.md).

This took much longer than the brief's four hours. In four hours I would have built the five places, one-switch use and the teacher page, and left out walking, drawing and the games.
