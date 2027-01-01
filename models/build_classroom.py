"""Builds the classroom: a made-up room, because no free model had the right places in it.

Run it with `npm run models`, which passes in the room size from src/rooms.ts.

The room is open at the front and has no ceiling, like a doll's house, so the camera can
always see in. The camera stands at the front (low z) looking towards the back wall, which
puts high x on the LEFT of the picture. Walls are cream, and bright colour marks the places
pupils need to find, in the same colours as their buttons in src/ui/board.css.
"""

import argparse
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
from kit import add, box, export_glb, material, render_picture, soft_box, start_empty_scene, turn, turned  # noqa: E402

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
        turn(turned((x, 1.38, z + side * 0.115), sleeve, sides=10), side * -11, (x, 1.38, z + side * 0.115), "x")
        for side in (-1, 1)
    ]
    return turned((x, 1.43, z), body, sides=16, squash=(0.6, 1)), turned((x, 1.42, z), hood, sides=14, squash=(0.7, 1)), *arms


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
    back = soft_box((x - 0.18, SEAT + 0.1, z - 0.21), (x + 0.18, SEAT + 0.38, z - 0.16), 0.05)
    seat = soft_box((x - 0.19, SEAT - 0.03, z - 0.18), (x + 0.19, SEAT + 0.02, z + 0.19), 0.04)
    feet = [(x + dx, z + dz) for dx in (-0.15, 0.15) for dz in (-0.17, 0.15)]
    legs = [turned((fx, 0, fz), [(0, 0.016), (SEAT, 0.016)], sides=8) for fx, fz in feet]
    legs += [turned((x + dx, SEAT, z - 0.185), [(-0.02, 0.014), (0.2, 0.014)], sides=8) for dx in (-0.12, 0.12)]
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

export_glb(args.out)

if args.preview:
    folder = Path(args.preview)
    render_picture(str(folder / "classroom.jpg"), (0, 5.4, -10.2), (0, 0.75, 0.2), (1280, 900), view=42)
    render_picture(str(folder / "classroom-phone.jpg"), (0, 7.5, -15.5), (0, 1.0, 0.4), (750, 1000), view=42)
    render_picture(str(folder / "classroom-pegs.jpg"), (-1.0, 1.5, 1.2), (-4, 1.15, 2.05), view=68)
    render_picture(str(folder / "classroom-doors.jpg"), (0.6, 1.6, -0.6), (3.2, 1.15, 3.2), view=72)
