## Task 3: Our Classroom

**Company:** Kitebox Learning Technology
**Client:** Brookfield Lane School (a special school for pupils aged 4 to 19)

### Context

Kitebox builds accessible digital tools for special schools. New pupils, and pupils returning after long absences, can find changes in their environment very difficult. Brookfield Lane wants a 3D preview of a classroom and its sensory room that teachers can share with families and use in lessons, and that teachers keep up to date themselves when the room changes, without asking a developer.

### The scenario

The preview will be used on classroom touchscreens and school iPads, and at home on family phones. Pupils have moderate to severe learning disabilities; some are non-speaking, some use symbols to communicate, and some use a single switch or a keyboard rather than touch. Teachers and teaching assistants will update the content during the school year, often on a school laptop at the end of the day. Pupils need to find familiar places (their peg, their table, the sensory room, the toilet); teachers need to change words, symbols and photos quickly.

### What's supplied

| Asset | Source | Notes |
| --- | --- | --- |
| Classroom | Search Sketchfab for "classroom", downloadable, CC licence | Check the licence. Or a Blender stand-in |
| Sensory room | Build a simple room in Blender with a bubble tube, soft mats and fibre-optic lights | Stand-in for a future scan |
| Symbols | ARASAAC pictograms (arasaac.org) | Licensed CC BY-NC-SA: check the terms and credit them |
| Content pack | Below | Supplied by the class teacher |

### Content pack

| id | Rough position (x, y, z) | Text for pupils | Text for teachers and families | Symbol | Media |
| --- | --- | --- | --- | --- | --- |
| pegs | (-3.0, 1.2, 2.0) | Coat and bag here. | Each peg has the pupil's photo above it. | coat | Photo |
| table | (0, 0.8, 0) | My table. | Seating changes each term. | table | None |
| toilet | (3.5, 1.0, 2.5) | Toilet. | Changing facilities are next door. | toilet | None |
| sensory-room | (sensory, 0, 1.0, 0) | Sensory room for proprioceptive input and regulation as part of my sensory diet. | Pupils use the sensory room on a timetable agreed with their therapist. | sensory room | Video tour, no captions or audio description |
| bubble-tube | (sensory, 1.2, 1.0, -1.0) | Bubble tube. Press the button. | The bubble tube changes colour. | bubbles | None |

### The task

You have about **4 hours**. You won't be able to do everything well in that time, and that's deliberate: we want to see what you prioritise and why.

**Part A, warm-up (about 30 minutes).** Find a free symbol-supported reading or communication tool online, or a video of one being used. What makes it work for its users, and what would you borrow for a 3D experience? Nothing to submit.

**Part B, the build (about 2.5 hours).** Build a prototype showing the classroom and the sensory room, with symbol-supported points of interest, that a pupil can use with touch, a keyboard, or a single switch (you can simulate a switch with one key). Teachers must be able to change the words, symbols and photos without editing code. Include a **technical note of no more than 2 pages** covering: how it's put together; how teachers update content; how you'd make it load and run well on an older school iPad; and what would change if the rooms were Gaussian splats.

**Part C, designing for a specific group (about 45 minutes).** Some families of pupils have limited literacy in English, including parents who don't read English at all. Write up to 1 page: what would you want to know, what would you design differently, and what would you deliberately leave out?

**Bonus (optional).** Answer any 2:
1. A teacher captures the classroom as a splat on a phone during the holidays. What's your process from raw capture to something on the school iPads?
2. The capture includes children's names and photos on the wall displays. How would you remove or blur them in a splat?
3. How would you let a teacher place a new point of interest on a splat without any 3D skills?
4. How could object detection help label a splat of the classroom automatically, and where would it go wrong?
5. How would you design scanning for single-switch users in a 3D scene?
6. How would you store teacher edits so they can't break the experience?

**Challenge the brief.** Tell us anything in this brief, or the content pack, that you think is wrong for these users.

### What to send

A link to a private Git repo with your normal commit history, a README with run instructions, any sketches, the technical note and the Part C write-up.

### Ground rules

- AI coding assistants are allowed. Tell us how you used them. You must be able to explain and change any part of your code live.
- Please keep this brief confidential.
- Use what's provided. If you replace an asset, explain why.

