"""Builds the classroom: a made-up room, because no free model had the right places in it.

Run it with `npm run models`, which passes in the room size from src/rooms.ts.

The room is open at the front and has no ceiling, like a doll's house, so the camera can
always see in. The camera stands at the front (low z) looking towards the back wall, which
puts high x on the LEFT of the picture. Walls are cream, and bright colour marks the places
pupils need to find, in the same colours as their buttons in src/ui/board.css.
"""

import argparse
import sys
from collections import defaultdict
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
from kit import (  # noqa: E402
    add, ball, box, export_glb, half_dome, marker, material, preview_sign, render_picture, ring, soft_box,
    start_empty_scene, turn, turned,
)

parser = argparse.ArgumentParser()
parser.add_argument("--width", type=float, required=True)
parser.add_argument("--depth", type=float, required=True)
parser.add_argument("--height", type=float, required=True)
parser.add_argument("--out", required=True)
parser.add_argument("--preview", help="folder for test pictures")
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])

# The inside faces of the walls sit exactly on these numbers. Thickness goes outwards.
X, Z, TOP = args.width / 2, args.depth / 2, args.height
WALL = 0.14

start_empty_scene()

cream = material("wall", "#f7f1e4")
wall_top = material("wall-top", "#ddd0b8")
floor = material("floor", "#e6dccb", roughness=0.7)
white = material("white", "#fffdf7", roughness=0.6)
wood = material("wood", "#d9b27c", roughness=0.7)
grey = material("legs", "#8d93a1", roughness=0.5)
sky = material("sky", "#cfe9f7", glow=0.35)

blue, blue_dark = material("pegs-light", "#b5d4f4"), material("pegs-dark", "#185fa5")
amber, amber_dark = material("table-light", "#fac775"), material("table-dark", "#c27a1e")
green, green_dark = material("toilet-light", "#9fe1cb"), material("toilet-dark", "#0f6e56")
purple, purple_dark = material("sensory-light", "#cecbf6"), material("sensory-dark", "#534ab7")
coral, sunny = material("coral", "#ee8f76"), material("sunny", "#f4b942")

# --- The room ---------------------------------------------------------------------------

add("floor", floor, box((-X - WALL, -0.12, -Z), (X + WALL, 0, Z + WALL)))

# A window in the left wall, for daylight and a familiar landmark.
WINDOW = {"back": 1.35, "front": -0.45, "sill": 1.0, "top": 2.2}
add(
    "walls",
    cream,
    box((-X - WALL, 0, Z), (X + WALL, TOP, Z + WALL)),  # back
    box((-X - WALL, 0, -Z), (-X, TOP, Z)),  # right of the picture
    # left of the picture, around the window
    box((X, 0, -Z), (X + WALL, TOP, WINDOW["front"])),
    box((X, 0, WINDOW["back"]), (X + WALL, TOP, Z)),
    box((X, 0, WINDOW["front"]), (X + WALL, WINDOW["sill"], WINDOW["back"])),
    box((X, WINDOW["top"], WINDOW["front"]), (X + WALL, TOP, WINDOW["back"])),
)
add(
    "wall-tops",
    wall_top,
    soft_box((-X - WALL - 0.03, TOP, Z - 0.03), (X + WALL + 0.03, TOP + 0.07, Z + WALL + 0.03)),
    soft_box((-X - WALL - 0.03, TOP, -Z - 0.03), (-X + 0.03, TOP + 0.07, Z)),
    soft_box((X - 0.03, TOP, -Z - 0.03), (X + WALL + 0.03, TOP + 0.07, Z)),
)
middle = (WINDOW["front"] + WINDOW["back"]) / 2
add("window-sky", sky, box((X + 0.09, WINDOW["sill"], WINDOW["front"]), (X + 0.12, WINDOW["top"], WINDOW["back"])))
add(
    "window-frame",
    white,
    soft_box((X - 0.05, WINDOW["top"] - 0.02, WINDOW["front"] - 0.08), (X + 0.1, WINDOW["top"] + 0.08, WINDOW["back"] + 0.08)),
    soft_box((X - 0.14, WINDOW["sill"] - 0.07, WINDOW["front"] - 0.12), (X + 0.1, WINDOW["sill"] + 0.02, WINDOW["back"] + 0.12)),
    soft_box((X - 0.04, WINDOW["sill"] - 0.03, WINDOW["front"] - 0.07), (X + 0.1, WINDOW["top"] + 0.04, WINDOW["front"] + 0.02)),
    soft_box((X - 0.04, WINDOW["sill"] - 0.03, WINDOW["back"] - 0.02), (X + 0.1, WINDOW["top"] + 0.04, WINDOW["back"] + 0.07)),
    soft_box((X + 0.02, WINDOW["sill"], middle - 0.03), (X + 0.08, WINDOW["top"], middle + 0.03), 0.01),
)

# --- My peg: the right wall, towards the back -------------------------------------------

PEGS = [1.16 + 0.42 * i for i in range(5)]  # z of each peg, either side of the place at z = 2
add("pegs-board", blue, soft_box((-X, 0.98, 0.9), (-X + 0.05, 2.16, 3.1), 0.04))
add(
    "pegs-hooks",
    blue_dark,
    soft_box((-X + 0.04, 1.42, 0.98), (-X + 0.09, 1.53, 3.02), 0.02),
    *(turned((-X + 0.08, 1.475, z), [(0, 0.022), (0.09, 0.022), (0.1, 0.045), (0.14, 0.04)], "x", 12) for z in PEGS),
)
# A frame for a photo above each peg, with a made-up face. Never a real pupil.
add("pegs-frames", white, *(soft_box((-X + 0.04, 1.68, z - 0.15), (-X + 0.075, 2.02, z + 0.15), 0.03) for z in PEGS))
add(
    "pegs-faces",
    blue_dark,
    *(turned((-X + 0.07, 1.9, z), [(0, 0.055), (0.015, 0.05)], "x", 14) for z in PEGS),
    *(turned((-X + 0.07, 1.765, z), [(0, 0.1), (0.015, 0.095)], "x", 18, squash=(0.5, 1)) for z in PEGS),
)


def coat(z):
    """A puffy coat hanging from the peg at z, seen from the room."""
    x = -X + 0.17
    body = [(-0.56, 0.1), (-0.55, 0.125), (-0.4, 0.128), (-0.385, 0.116), (-0.37, 0.126), (-0.23, 0.124),
            (-0.215, 0.112), (-0.2, 0.122), (-0.07, 0.112), (-0.03, 0.08), (0, 0.045)]
    sleeve = [(-0.4, 0.03), (-0.39, 0.043), (-0.27, 0.046), (-0.26, 0.04), (-0.25, 0.046), (-0.06, 0.048), (-0.01, 0.03)]
    hood = [(-0.07, 0.05), (-0.03, 0.085), (0.03, 0.085), (0.07, 0.05)]
    arms = [
        turn(turned((x, 1.38, z + side * 0.115), sleeve, sides=8), side * -11, (x, 1.38, z + side * 0.115), "x")
        for side in (-1, 1)
    ]
    return turned((x, 1.43, z), body, sides=12, squash=(0.6, 1)), turned((x, 1.42, z), hood, sides=10, squash=(0.7, 1)), *arms


def bag(z):
    """A small school bag standing on the bench."""
    x = -X + 0.24
    return (
        soft_box((x - 0.09, 0.45, z - 0.13), (x + 0.07, 0.77, z + 0.13), 0.06, 3),
        soft_box((x + 0.05, 0.48, z - 0.09), (x + 0.11, 0.62, z + 0.09), 0.03),
    )


add("pegs-coats-blue", blue_dark, *coat(PEGS[0]), *coat(PEGS[3]), *bag(PEGS[2]))
add("pegs-coats-coral", coral, *coat(PEGS[1]), *bag(PEGS[3]))
add("pegs-coats-sunny", sunny, *coat(PEGS[4]), *bag(PEGS[0]))  # the peg at z = 2 is free: "My peg"
add("pegs-zips", white, *(soft_box((-X + 0.235, 0.9, PEGS[i] - 0.007), (-X + 0.252, 1.33, PEGS[i] + 0.007), 0.004, 1) for i in (0, 1, 3, 4)))
add(
    "pegs-bench",
    wood,
    soft_box((-X, 0.38, 0.9), (-X + 0.42, 0.45, 3.1), 0.025),
    *(soft_box((-X, 0, z - 0.03), (-X + 0.38, 0.39, z + 0.03), 0.015) for z in (0.96, 2.0, 3.04)),
)

# --- My table: the middle of the room, and two quieter tables -----------------------------

SEAT, TABLE = 0.38, 0.64  # heights that suit ages 6 to 12


def chair(x, z, facing):
    """Returns (plastic parts, leg parts). `facing` is in degrees; 0 faces the back wall."""
    back = soft_box((x - 0.18, SEAT + 0.1, z - 0.21), (x + 0.18, SEAT + 0.38, z - 0.16), 0.05, 1)
    seat = soft_box((x - 0.19, SEAT - 0.03, z - 0.18), (x + 0.19, SEAT + 0.02, z + 0.19), 0.04, 1)
    feet = [(x + dx, z + dz) for dx in (-0.15, 0.15) for dz in (-0.17, 0.15)]
    legs = [turned((fx, 0, fz), [(0, 0.016), (SEAT, 0.016)], sides=6) for fx, fz in feet]
    legs += [turned((x + dx, SEAT, z - 0.185), [(-0.02, 0.014), (0.2, 0.014)], sides=6) for dx in (-0.12, 0.12)]
    return [turn(p, facing, (x, 0, z)) for p in (seat, back)], [turn(p, facing, (x, 0, z)) for p in legs]


def legs_for(x, z, reach_x, reach_z):
    return [
        turned((x + dx, 0, z + dz), [(0, 0.028), (TABLE - 0.04, 0.034)], sides=10)
        for dx in (-reach_x, reach_x)
        for dz in (-reach_z, reach_z)
    ]


main_chairs = [chair(x, z, facing) for x in (-0.38, 0.38) for z, facing in ((-0.68, 0), (0.68, 180))]
add("table-top", amber, soft_box((-0.8, TABLE - 0.05, -0.5), (0.8, TABLE, 0.5), 0.14, 4))
add("table-chairs", amber_dark, *(p for plastic, _ in main_chairs for p in plastic))

QUIET_TABLES = [(-2.3, 0.35), (2.3, 0.35)]
quiet_chairs = [chair(x, z + dz, facing) for x, z in QUIET_TABLES for dz, facing in ((-0.62, 0), (0.62, 180))]
round_top = [(TABLE - 0.05, 0.46), (TABLE - 0.035, 0.49), (TABLE - 0.015, 0.49), (TABLE, 0.47)]
add(
    "quiet-tables",
    white,
    *(turned((x, 0, z), round_top, sides=28) for x, z in QUIET_TABLES),
)
add("quiet-chairs", wood, *(p for plastic, _ in quiet_chairs for p in plastic))
add(
    "furniture-legs",
    grey,
    *legs_for(0, 0, 0.68, 0.38),
    *(leg for x, z in QUIET_TABLES for leg in legs_for(x, z, 0.3, 0.3)),
    *(leg for _, legs in (*main_chairs, *quiet_chairs) for leg in legs),
)

# --- The two doors. Both are 1 m wide, so a wheelchair fits --------------------------------

DOOR_TOP = 2.08


def door_frame(at, wall):
    """The frame and chunky handle. `wall` says which wall: "left" (high x) or "back" (high z)."""

    def piece(side, low, high, out, back, radius=0.03):
        """`side` is measured along the wall from the middle of the door, `out` into the room."""
        if wall == "left":
            return soft_box((X - out, low, at + side[0]), (X - back, high, at + side[1]), radius)
        return soft_box((at + side[0], low, Z - out), (at + side[1], high, Z - back), radius)

    return (
        piece((-0.6, -0.5), 0, DOOR_TOP + 0.05, 0.08, -0.02),
        piece((0.5, 0.6), 0, DOOR_TOP + 0.05, 0.08, -0.02),
        # A little bigger than the sides, because two faces in the same spot would flicker.
        piece((-0.62, 0.62), DOOR_TOP, DOOR_TOP + 0.11, 0.09, -0.03),
        piece((-0.42, -0.37), 0.95, 1.25, 0.11, 0.07, 0.018),
        piece((-0.41, -0.38), 0.98, 1.02, 0.08, 0.03, 0.005),
        piece((-0.41, -0.38), 1.18, 1.22, 0.08, 0.03, 0.005),
    )


# Toilet: the left wall, at the back.
T = 2.5
add("toilet-door", green, soft_box((X - 0.04, 0.01, T - 0.5), (X + 0.02, DOOR_TOP, T + 0.5), 0.02))
add(
    "toilet-frame",
    green_dark,
    *door_frame(T, "left"),
)
add("toilet-sign", white, soft_box((X - 0.06, 1.3, T - 0.2), (X - 0.03, 1.7, T + 0.2), 0.04))

# Sensory room: the back wall, on the left. The round window hints at the calm light inside.
S = 2.35
add("sensory-door", purple, soft_box((S - 0.5, 0.01, Z - 0.04), (S + 0.5, DOOR_TOP, Z + 0.02), 0.02))
add(
    "sensory-frame",
    purple_dark,
    *door_frame(S, "back"),
    turned((S, 1.5, Z), [(-0.065, 0.2), (-0.065, 0.235), (-0.03, 0.25)], "z", 28),
)
add("sensory-window", sky, turned((S, 1.5, Z), [(-0.075, 0.19), (-0.06, 0.19)], "z", 28))

# A darker strip along the walls shows where the floor ends, which helps people with low vision.
EDGE, HIGH = 0.025, 0.11
add(
    "skirting",
    wood,
    box((-X, 0, Z - EDGE), (S - 0.6, HIGH, Z)),
    box((S + 0.6, 0, Z - EDGE), (X, HIGH, Z)),
    box((-X, 0, -Z), (-X + EDGE, HIGH, Z - EDGE)),
    box((X - EDGE, 0, -Z), (X, HIGH, T - 0.6)),
    box((X - EDGE, 0, T + 0.6), (X, HIGH, Z - EDGE)),
)

# --- The back wall: whiteboard and bookshelf ------------------------------------------------

add("whiteboard", white, soft_box((-1.95, 0.95, Z - 0.035), (-0.35, 2.05, Z - 0.005), 0.02))
add(
    "whiteboard-frame",
    wood,
    soft_box((-2.02, 2.05, Z - 0.05), (-0.28, 2.12, Z), 0.02),
    soft_box((-2.02, 0.88, Z - 0.05), (-0.28, 0.95, Z), 0.02),
    soft_box((-2.01, 0.9, Z - 0.045), (-1.94, 2.1, Z + 0.01), 0.02),
    soft_box((-0.36, 0.9, Z - 0.045), (-0.29, 2.1, Z + 0.01), 0.02),
    soft_box((-1.7, 0.85, Z - 0.14), (-0.6, 0.885, Z), 0.015),  # a shelf for pens
)

SHELF_LEFT, SHELF_RIGHT, SHELF_FRONT = -2.25, -3.25, Z - 0.32
add(
    "bookshelf",
    wood,
    *(soft_box((SHELF_RIGHT, y, SHELF_FRONT), (SHELF_LEFT, y + 0.05, Z), 0.02) for y in (0.04, 0.5, 0.96)),
    soft_box((SHELF_RIGHT - 0.02, 0, SHELF_FRONT - 0.01), (SHELF_RIGHT + 0.03, 1.04, Z + 0.01), 0.02),
    soft_box((SHELF_LEFT - 0.03, 0, SHELF_FRONT - 0.01), (SHELF_LEFT + 0.02, 1.04, Z + 0.01), 0.02),
)
# Books, standing in a row on each shelf. Sizes follow a pattern, so every build is the same.
books = {"coral": [], "sunny": [], "blue": [], "green": []}
for bottom in (0.09, 0.55):
    x, number = SHELF_RIGHT + 0.08, 0
    while x < SHELF_LEFT - 0.16:
        thick, tall = 0.045 + 0.012 * (number % 3), 0.25 + 0.035 * (number * 2 % 4)
        colour = list(books)[(number + (bottom > 0.3)) % 4]
        books[colour].append(soft_box((x, bottom, Z - 0.26), (x + thick, bottom + tall, Z - 0.05), 0.01, 1))
        x, number = x + thick + 0.006, number + 1
for (colour, parts), mat in zip(books.items(), (coral, sunny, blue_dark, green_dark)):
    add(f"books-{colour}", mat, *parts)

# --- Picture timetable: the back wall, above the calm corner -------------------------------

# Five cards, read from left to right. They are blank here. The app puts a symbol on each one,
# at the markers, so a teacher can change the day without changing this model.
CARD, CARD_Y = 0.3, 1.93
CARDS = [1.34 - 0.345 * i for i in range(5)]  # first card on the left of the picture, so highest x
add("timetable-board", wood, soft_box((CARDS[-1] - 0.21, CARD_Y - 0.21, Z - 0.03), (CARDS[0] + 0.21, CARD_Y + 0.21, Z + 0.01), 0.04))
add(
    "timetable-cards",
    white,
    *(soft_box((x - CARD / 2, CARD_Y - CARD / 2, Z - 0.05), (x + CARD / 2, CARD_Y + CARD / 2, Z - 0.02), 0.03) for x in CARDS),
)
for number, x in enumerate(CARDS, 1):
    marker(f"timetable-slot-{number}", (x, CARD_Y, Z - 0.055))
marker("toilet-sign-slot", (X - 0.065, 1.5, T))

# --- Calm corner: the back wall, between the sensory room door and the whiteboard ----------

# Quiet colours, one soft shape to sit inside, and open at the front so an adult can always see in.
calm, calm_soft = material("calm", "#b4d1d6"), material("calm-soft", "#dfe8e6")
oat, plum = material("oat", "#d8c8b4"), material("plum", "#a99bb8")
CALM = (0.65, 0, 2.62)
add("calm-pod", calm, half_dome(CALM, 0.8, 1.42, 0.08))
add("calm-rug", calm_soft, turned((CALM[0], 0, 2.35), [(0, 0.84), (0.015, 0.84), (0.022, 0.82)], sides=40))
beanbag = [(0.02, 0.24), (0.06, 0.32), (0.16, 0.36), (0.27, 0.33), (0.36, 0.25), (0.4, 0.15), (0.385, 0.06), (0.38, 0.01)]
add("calm-beanbag", plum, turned((CALM[0] - 0.2, 0, 2.72), beanbag, sides=22))
add(
    "calm-cushions",
    oat,
    turn(soft_box((CALM[0] + 0.17, 0.03, 2.6), (CALM[0] + 0.53, 0.39, 2.73), 0.06, 3), -14, (CALM[0] + 0.35, 0.03, 2.65), "x"),
    soft_box((CALM[0] + 0.08, 0.02, 2.2), (CALM[0] + 0.46, 0.13, 2.52), 0.05, 3),
)
# Ear defenders, ready to pick up, on the cushion.
EARS = (CALM[0] + 0.27, 0.19, 2.36)
add(
    "calm-ear-defenders",
    blue_dark,
    ring(EARS, 0.085, 0.012, "z", (0, 180), sides=14),
    *(turned((EARS[0] + side * 0.085, EARS[1], EARS[2]), [(-0.025, 0.045), (0, 0.055), (0.025, 0.045)], "x", 14) for side in (-1, 1)),
)

# --- Art corner: the front left ------------------------------------------------------------

paint = defaultdict(list)  # colour name -> parts, so each colour is joined into one object
ART = (2.75, -2.0)
add("art-rug", material("art-rug", "#f5ddd2"), turned((ART[0], 0, ART[1]), [(0, 1.05), (0.015, 1.05), (0.022, 1.03)], sides=44))
ART_TOP = 0.58
add("art-table", white, soft_box((ART[0] - 0.5, ART_TOP - 0.05, ART[1] - 0.32), (ART[0] + 0.5, ART_TOP, ART[1] + 0.32), 0.1, 4))
add(
    "art-stools",
    coral,
    *(turned((ART[0] + dx, 0, ART[1] - 0.56), [(0.02, 0.15), (0.05, 0.16), (0.31, 0.13), (0.35, 0.15), (0.37, 0.13)], sides=20) for dx in (-0.25, 0.25)),
)
add(
    "art-legs",
    grey,
    *(turned((ART[0] + dx, 0, ART[1] + dz), [(0, 0.026), (ART_TOP - 0.04, 0.03)], sides=10) for dx in (-0.4, 0.4) for dz in (-0.23, 0.23)),
)


def crayon(at, lean=0, lying=False):
    x, y, z = at
    shape = turned(at, [(0, 0.02), (0.15, 0.02), (0.155, 0.014), (0.19, 0.005)], sides=10)
    return turn(shape, 90 if lying else lean, (x, y, z), "z")


CRAYONS = ["coral", "sunny", "blue", "green", "purple"]
POT = (ART[0] + 0.28, ART_TOP, ART[1] + 0.1)
add("art-pot", wood, turned(POT, [(0, 0.075), (0.02, 0.085), (0.11, 0.085), (0.12, 0.08)], sides=18))
for i, colour in enumerate(CRAYONS):
    offset = 0.045 * (i - 2) / 2
    paint[colour].append(crayon((POT[0] + offset, POT[1] + 0.05, POT[2] + 0.02 * (i % 2)), lean=-7 * (i - 2)))
paint["coral"].append(crayon((ART[0] - 0.02, ART_TOP + 0.02, ART[1] - 0.2), lying=True))
paint["green"].append(crayon((ART[0] - 0.1, ART_TOP + 0.02, ART[1] + 0.2), lying=True))

# Made-up drawings. Each shape sits on a sheet of paper, `across` and `up` from its middle.
papers = [box((ART[0] - 0.36, ART_TOP, ART[1] - 0.2), (ART[0] - 0.06, ART_TOP + 0.004, ART[1] + 0.02))]


def draw_picture(subject, on_paper, line):
    """`on_paper(a, b, c, d)` makes a flat block; `line(a, b, radius, sweep)` makes a curve,
    a round "dot" or a triangular "roof"."""
    if subject == "house":
        paint["coral"].append(on_paper(-0.1, -0.14, 0.1, 0.03))
        paint["blue"].append(line(0, 0.075, 0.1, "roof"))
        paint["sunny"] += [on_paper(-0.03, -0.14, 0.03, -0.04), line(0.15, 0.15, 0.032, "dot")]
    elif subject == "rainbow":
        for colour, radius in (("coral", 0.15), ("sunny", 0.12), ("green", 0.09), ("blue", 0.06)):
            paint[colour].append(line(0, -0.07, radius, (0, 180)))
    elif subject == "flower":
        paint["green"].append(on_paper(-0.01, -0.16, 0.01, 0.02))
        paint["purple"] += [line(0.05 * a, 0.05 + 0.05 * b, 0.032, "dot") for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))]
        paint["sunny"].append(line(0, 0.05, 0.032, "dot"))
    elif subject == "balloons":
        for colour, a, b in (("coral", -0.09, 0.05), ("sunny", 0, 0.11), ("green", 0.09, 0.05)):
            paint[colour].append(line(a, b, 0.045, "dot"))
            paint["blue"].append(on_paper(a - 0.004, -0.15, a + 0.004, b - 0.04))


def wall_drawing(subject, z, y):
    """Pinned to the left wall, where the picture's right is towards the back (high z)."""
    papers.append(box((X - 0.012, y - 0.2, z - 0.22), (X, y + 0.2, z + 0.22)))

    def on_paper(a, b, c, d):
        return box((X - 0.018, y + b, z + a), (X - 0.01, y + d, z + c))

    def line(a, b, radius, sweep):
        if sweep in ("dot", "roof"):
            shape, squash = (3, (0.6, 1.4)) if sweep == "roof" else (14, (1, 1))
            return turned((X - 0.018, y + b, z + a), [(0, radius), (0.008, radius)], "x", shape, squash)
        return ring((X - 0.012, y + b, z + a), radius, 0.011, "x", sweep, 16, 4)

    draw_picture(subject, on_paper, line)


for subject, z in (("balloons", -2.6), ("house", -1.95), ("flower", -1.3)):
    wall_drawing(subject, z, 1.5)

# An easel facing the front, so one drawing can be seen from the first view of the room.
EASEL = (3.35, -1.0)
HINGE = (EASEL[0], 0, EASEL[1])


def easel(part):
    return turn(turn(part, 10, (EASEL[0], 0.75, EASEL[1]), "x"), -14, HINGE)


add(
    "art-easel",
    wood,
    *(easel(soft_box((EASEL[0] + dx - 0.025, 0.02, EASEL[1]), (EASEL[0] + dx + 0.025, 1.4, EASEL[1] + 0.04), 0.015)) for dx in (-0.33, 0.33)),
    easel(soft_box((EASEL[0] - 0.38, 0.62, EASEL[1] - 0.07), (EASEL[0] + 0.38, 0.66, EASEL[1] + 0.03), 0.015)),
    turn(turn(soft_box((EASEL[0] - 0.025, 0.05, EASEL[1] + 0.1), (EASEL[0] + 0.025, 1.2, EASEL[1] + 0.14), 0.015), -16, (EASEL[0], 1.2, EASEL[1] + 0.12), "x"), -14, HINGE),
)
add("art-easel-board", white, easel(soft_box((EASEL[0] - 0.37, 0.66, EASEL[1] - 0.03), (EASEL[0] + 0.37, 1.32, EASEL[1]), 0.02)))


def easel_paper(a, b, c, d):  # the picture's right is towards low x
    return easel(box((EASEL[0] - c * 1.5, 1.0 + b * 1.5, EASEL[1] - 0.037), (EASEL[0] - a * 1.5, 1.0 + d * 1.5, EASEL[1] - 0.029)))


def easel_line(a, b, radius, sweep):
    at = (EASEL[0] - a * 1.5, 1.0 + b * 1.5, EASEL[1] - 0.038)
    if sweep == "dot":
        return easel(turned(at, [(0, radius * 1.5), (0.008, radius * 1.5)], "z", 16))
    return easel(ring(at, radius * 1.5, 0.018, "z", sweep, 18, 4))


draw_picture("rainbow", easel_paper, easel_line)
add("art-paper", white, *papers)

# --- Sports corner: the front right ----------------------------------------------------------

# Kept well forward, so the hoop never hides the pegs from the first view.
SPORT = (-2.85, -2.3)
add("sports-mat", material("sports-mat", "#f7e0a3"), soft_box((SPORT[0] - 1.0, 0, SPORT[1] - 0.95), (SPORT[0] + 1.0, 0.022, SPORT[1] + 0.95), 0.01, 1))
HOOP = (SPORT[0] - 0.25, 1.5, SPORT[1] + 0.2)  # middle of the ring, low enough for a 6 year old
BOARD_Z = HOOP[2] + 0.24
orange = material("basketball", "#e07a2e")
add(
    "sports-hoop-board",
    white,
    soft_box((HOOP[0] - 0.38, HOOP[1] - 0.08, BOARD_Z), (HOOP[0] + 0.38, HOOP[1] + 0.46, BOARD_Z + 0.04), 0.05, 3),
    # the net: slanting strings that get narrower
    *(
        turn(
            turn(turned((HOOP[0] + 0.18, HOOP[1], HOOP[2]), [(-0.28, 0.006), (0, 0.006)], sides=5), -16, (HOOP[0] + 0.18, HOOP[1], HOOP[2]), "z"),
            36 * i,
            HOOP,
        )
        for i in range(10)
    ),
    ring((HOOP[0], HOOP[1] - 0.14, HOOP[2]), 0.142, 0.005, sides=20, round_sides=3),
    ring((HOOP[0], HOOP[1] - 0.27, HOOP[2]), 0.105, 0.005, sides=20, round_sides=3),
)
add(
    "sports-hoop-ring",
    orange,
    ring(HOOP, 0.19, 0.014),
    soft_box((HOOP[0] - 0.05, HOOP[1] - 0.04, HOOP[2] + 0.18), (HOOP[0] + 0.05, HOOP[1] + 0.02, BOARD_Z + 0.01), 0.01, 1),
    # the square on the board
    soft_box((HOOP[0] - 0.14, HOOP[1] + 0.1, BOARD_Z - 0.006), (HOOP[0] + 0.14, HOOP[1] + 0.12, BOARD_Z + 0.01), 0.003, 1),
    soft_box((HOOP[0] - 0.14, HOOP[1] + 0.29, BOARD_Z - 0.006), (HOOP[0] + 0.14, HOOP[1] + 0.31, BOARD_Z + 0.01), 0.003, 1),
    soft_box((HOOP[0] - 0.14, HOOP[1] + 0.105, BOARD_Z - 0.005), (HOOP[0] - 0.12, HOOP[1] + 0.305, BOARD_Z + 0.01), 0.003, 1),
    soft_box((HOOP[0] + 0.12, HOOP[1] + 0.105, BOARD_Z - 0.005), (HOOP[0] + 0.14, HOOP[1] + 0.305, BOARD_Z + 0.01), 0.003, 1),
)
add(
    "sports-hoop-stand",
    grey,
    turned((HOOP[0], 0, BOARD_Z + 0.09), [(0.05, 0.035), (HOOP[1] + 0.3, 0.035)], sides=12),
    soft_box((HOOP[0] - 0.3, 0.02, BOARD_Z - 0.12), (HOOP[0] + 0.3, 0.1, BOARD_Z + 0.3), 0.04),
)

# One ball on its own, because the app will move it. The rest stay in the crate.
BALL = (SPORT[0] + 0.15, 0.022 + 0.12, SPORT[1] - 0.35)


def ball_lines(at, radius):
    return (ring(at, radius, 0.004, axis, sides=24, round_sides=3) for axis in "xyz")


add("sports-ball", orange, ball(BALL, 0.12, 22))
add("sports-ball-lines", material("ball-lines", "#5b3317"), *ball_lines(BALL, 0.12))
marker("hoop-middle", HOOP)

CRATE = (SPORT[0] + 0.72, SPORT[1] + 0.62)
add(
    "sports-crate",
    wood,
    *(soft_box((CRATE[0] - 0.24, y, CRATE[1] + dz - 0.012), (CRATE[0] + 0.24, y + 0.08, CRATE[1] + dz + 0.012), 0.008, 1) for y in (0.04, 0.16) for dz in (-0.18, 0.18)),
    *(soft_box((CRATE[0] + dx - 0.012, y, CRATE[1] - 0.17), (CRATE[0] + dx + 0.012, y + 0.08, CRATE[1] + 0.17), 0.008, 1) for y in (0.04, 0.16) for dx in (-0.23, 0.23)),
    box((CRATE[0] - 0.22, 0.03, CRATE[1] - 0.17), (CRATE[0] + 0.22, 0.05, CRATE[1] + 0.17)),
)
paint["blue"].append(ball((CRATE[0] - 0.1, 0.2, CRATE[1]), 0.11, 14))
paint["coral"].append(ball((CRATE[0] + 0.11, 0.18, CRATE[1] + 0.03), 0.095, 14))
CONES = [(SPORT[0] - 0.7, SPORT[1] - 0.6), (SPORT[0] - 0.25, SPORT[1] - 0.72), (SPORT[0] + 0.7, SPORT[1] - 0.65)]
for (x, z), colour in zip(CONES, ("coral", "blue", "green")):
    paint[colour].append(turned((x, 0.022, z), [(0, 0.11), (0.02, 0.11), (0.025, 0.075), (0.22, 0.022), (0.23, 0.01)], sides=18))

for colour, mat in (("coral", coral), ("sunny", sunny), ("blue", blue_dark), ("green", green_dark), ("purple", purple_dark)):
    add(f"corners-{colour}", mat, *paint[colour])

export_glb(args.out)

if args.preview:
    folder = Path(args.preview)
    symbols = Path(__file__).parent.parent / "public" / "symbols"
    for x, symbol in zip(CARDS, ("coat", "draw", "lunch", "play", "home")):  # an example day
        preview_sign(str(symbols / f"{symbol}.png"), (x, CARD_Y, Z - 0.053), CARD * 0.84)

    views = {
        "classroom": ((0, 5.4, -10.2), (0, 0.75, 0.2), (1280, 900), 46),
        "classroom-art": ((1.0, 1.9, -4.4), (3.2, 0.75, -1.2), (960, 720), 62),
        "classroom-sports": ((-1.3, 1.9, -5.3), (-3.0, 0.8, -1.7), (960, 720), 58),
        "classroom-calm": ((0.65, 1.7, -0.9), (0.65, 1.1, 3.0), (960, 720), 50),
    }
    for name, (camera_at, look_at, size, view) in views.items():
        render_picture(str(folder / f"{name}.jpg"), camera_at, look_at, size, view)
