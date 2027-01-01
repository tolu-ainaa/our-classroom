"""Builds the sensory room: a stand-in until the real room can be scanned.

Run it with `npm run models`, which passes in the room size from src/rooms.ts.

Like the classroom, it is open at the front with no ceiling, and the camera looks from low z
towards the back wall, so high x is on the LEFT of the picture. The colours are dusky and
close together, so the lights are the brightest thing in the room without being harsh.
Nothing here moves or flashes. The app controls the lights, and only when somebody asks.
"""

import argparse
import math
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
from kit import (  # noqa: E402
    add, ball, box, export_glb, material, render_picture, ring, soft_box, start_empty_scene, turn, turned,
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

wall = material("wall", "#c9c5e8")
wall_top = material("wall-top", "#a39dd4")
floor = material("floor", "#bbb8d6")
pad_light, pad_dark = material("pad-light", "#dedbf5"), material("pad-dark", "#a5a0d8")
mist, oat = material("mist", "#a9c6cf"), material("oat", "#ded2c4")
pink, pink_dark = material("bubble-tube-light", "#f4c0d1"), material("bubble-tube-dark", "#993556")
button = material("button", "#ffc83d", roughness=0.5)  # the brightest solid thing in the room
white = material("white", "#fffdf7", roughness=0.6)

# --- The room ---------------------------------------------------------------------------

add("floor", floor, box((-X - WALL, -0.12, -Z), (X + WALL, 0, Z + WALL)))
add(
    "walls",
    wall,
    box((-X - WALL, 0, Z), (X + WALL, TOP, Z + WALL)),
    box((-X - WALL, 0, -Z), (-X, TOP, Z)),
    box((X, 0, -Z), (X + WALL, TOP, Z)),
)
add(
    "wall-tops",
    wall_top,
    soft_box((-X - WALL - 0.03, TOP, Z - 0.03), (X + WALL + 0.03, TOP + 0.07, Z + WALL + 0.03)),
    soft_box((-X - WALL - 0.03, TOP, -Z - 0.03), (-X + 0.03, TOP + 0.07, Z)),
    soft_box((X - 0.03, TOP, -Z - 0.03), (X + WALL + 0.03, TOP + 0.07, Z)),
)

# Padding around the back half of the walls, so it is safe to lean or push against.
PAD_TOP = 0.95
back_pads = [soft_box((-X + 0.07 + i * 0.772, 0.02, Z - 0.07), (-X + 0.07 + i * 0.772 + 0.76, PAD_TOP, Z + 0.01), 0.05) for i in range(5)]
side_pads = [
    soft_box((low, 0.02, z), (high, PAD_TOP, z + 0.93), 0.05)
    for low, high in ((-X - 0.01, -X + 0.07), (X - 0.07, X + 0.01))
    for z in (0.02, 0.97)
]
add("wall-pads-light", pad_light, *back_pads[::2], side_pads[0], side_pads[2])
add("wall-pads-dark", pad_dark, *back_pads[1::2], side_pads[1], side_pads[3])

# --- Soft mats: the back half. The front half stays clear for wheelchairs ------------------

MAT_FRONT, MAT = 0.15, 0.08
add("mats-mist", mist, soft_box((0.02, 0, MAT_FRONT), (X - 0.08, MAT, Z - 0.08), 0.035))
add("mats-oat", oat, soft_box((-X + 0.08, 0, MAT_FRONT), (-0.02, MAT, Z - 0.08), 0.035))

# A big beanbag and cushions to sink into.
BEANBAG = (0.95, MAT, 1.2)
beanbag = [(0.01, 0.34), (0.06, 0.46), (0.14, 0.51), (0.2, 0.52), (0.26, 0.51), (0.35, 0.46), (0.45, 0.36), (0.5, 0.2), (0.47, 0.08), (0.46, 0.01)]
add("soft-beanbag", pad_dark, turned(BEANBAG, beanbag, sides=26))
add(
    "soft-cushions",
    pad_light,
    turn(soft_box((-0.1, MAT, 1.5), (0.34, MAT + 0.42, 1.66), 0.07, 2), 14, (0.1, MAT, 1.6), "x"),
    soft_box((0.0, MAT, 0.55), (0.42, MAT + 0.14, 0.95), 0.06, 2),
)

# --- Bubble tube: front left, where the teacher's position says -------------------------------

TUBE = (1.2, 0, -1.0)
SEAT = 0.42  # a padded step to sit on, or to lean against from a wheelchair
TUBE_TOP, TUBE_WIDE = 1.95, 0.15
add("bubble-tube-seat", pink, turned(TUBE, [(0, 0.41), (0.04, 0.44), (SEAT - 0.07, 0.44), (SEAT - 0.02, 0.42), (SEAT, 0.37)], sides=32))
add(
    "bubble-tube-collars",
    pink_dark,
    turned(TUBE, [(SEAT - 0.01, 0.2), (SEAT + 0.06, 0.2), (SEAT + 0.09, 0.17)], sides=28),
    turned(TUBE, [(TUBE_TOP - 0.02, 0.17), (TUBE_TOP, 0.18), (TUBE_TOP + 0.05, 0.18), (TUBE_TOP + 0.08, 0.14)], sides=28),
)
# The water, its light and the bubbles are separate, so the app can change them one at a time.
add(
    "bubble-tube-water",
    material("bubble-tube-water", "#9fdcf2", roughness=0.15, glow=0.55, alpha=0.5),
    turned(TUBE, [(SEAT + 0.05, TUBE_WIDE), (TUBE_TOP, TUBE_WIDE)], sides=28),
)
bubbles = []
for i in range(26):  # the golden angle spreads them evenly without any randomness
    angle, height = i * 2.39996, SEAT + 0.16 + (TUBE_TOP - SEAT - 0.26) * i / 25
    reach = 0.035 + 0.055 * (i * 7 % 10) / 10
    at = (TUBE[0] + math.cos(angle) * reach, height, TUBE[2] + math.sin(angle) * reach)
    bubbles.append(ball(at, 0.016 + 0.005 * (i * 3 % 5), 8))
add("bubble-tube-bubbles", material("bubbles", "#ffffff", roughness=0.2, glow=0.8), *bubbles)

# One big button, on the front edge of the seat, tipped towards whoever is pressing it.
BUTTON = (TUBE[0], SEAT, TUBE[2] - 0.31)


def tipped(part):
    return turn(part, -28, BUTTON, "x")


add("bubble-tube-button-base", pink_dark, tipped(turned(BUTTON, [(0, 0.15), (0.045, 0.15), (0.055, 0.14)], sides=28)))
add("bubble-tube-button", button, tipped(turned(BUTTON, [(0.05, 0.12), (0.085, 0.115), (0.108, 0.085), (0.118, 0.03)], sides=28)))

# --- Fibre-optic lights: a soft cloud with slow "rain", back right ------------------------------

CLOUD = (-1.05, 2.12, 1.2)
puffs = [(0, 0.04, 0, 0.27), (0.28, -0.02, 0.02, 0.2), (-0.29, -0.01, 0, 0.21), (0.13, 0.02, -0.14, 0.2), (-0.14, 0, -0.15, 0.19), (0.05, 0, 0.17, 0.19), (-0.15, 0.02, 0.14, 0.18)]
add("fibre-cloud", material("cloud", "#f3f1fb", glow=0.25), *(ball((CLOUD[0] + x, CLOUD[1] + y, CLOUD[2] + z), r, 18) for x, y, z, r in puffs))
add("fibre-hanger", white, *(turned((CLOUD[0] + dx, CLOUD[1] + 0.1, Z - 0.02), [(-0.68, 0.012), (0, 0.012)], "z", 8) for dx in (-0.12, 0.12)))

strands = {"blue": [], "pink": [], "gold": []}
colours = {"blue": "#8fc7ff", "pink": "#f7a9cf", "gold": "#ffd98a"}
for i in range(30):
    angle, reach = i * 2.39996, 0.33 * math.sqrt((i + 0.5) / 30)
    x, z = CLOUD[0] + math.cos(angle) * reach * 1.15, CLOUD[2] + math.sin(angle) * reach * 0.8
    length = 1.3 + 0.1 * (i * 7 % 5)
    top = CLOUD[1] - 0.06
    parts = list(strands.values())[i % 3]
    parts.append(turned((x, top, z), [(-length, 0.0065), (0, 0.0065)], sides=5))
    parts.append(ball((x, top - length, z), 0.02, 8))
for colour, parts in strands.items():
    add(f"fibre-{colour}", material(f"fibre-{colour}", colours[colour], glow=1.3), *parts)

# A quiet moon on the back wall, as a landmark.
add("moon", material("moon", "#fff1cf", glow=0.7), turned((0.75, 1.75, Z - 0.05), [(0, 0.24), (0.02, 0.27), (0.05, 0.27)], "z", 36))
add("moon-ring", pad_light, ring((0.75, 1.75, Z - 0.02), 0.29, 0.02, "z", sides=36))

export_glb(args.out)

if args.preview:
    folder = Path(args.preview)
    views = {
        "sensory": ((0, 3.6, -6.6), (0, 0.85, 0.1), (1280, 900), 44),
        "sensory-tube": ((0.35, 1.35, -3.3), (1.15, 0.95, -0.9), (720, 960), 58),
        "sensory-lights": ((0.3, 1.3, -1.9), (-0.55, 0.95, 1.4), (960, 720), 62),
    }
    for name, (camera_at, look_at, size, view) in views.items():
        render_picture(str(folder / f"{name}.jpg"), camera_at, look_at, size, view, daylight=0.75)
