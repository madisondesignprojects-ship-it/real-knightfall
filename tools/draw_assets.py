#!/usr/bin/env python3
"""Knightfall Chapter 1 pixel-art assets — drawn entirely in code with PIL.
Warm morning palette, HD-2D (Sea of Stars / Octopath) direction.
All art is original; no downloaded or third-party assets."""
import os
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "sprites")
os.makedirs(OUT, exist_ok=True)

# ---------------- palette (warm morning light) ----------------
CREAM   = (242, 227, 198, 255)
CREAM_D = (226, 205, 168, 255)
WALL    = (244, 231, 204, 255)
WOOD    = (138, 90, 51, 255)
WOOD_D  = (110, 70, 38, 255)
WOOD_L  = (169, 113, 63, 255)
FLOOR_L = (200, 155, 106, 255)
FLOOR_D = (178, 132, 84, 255)
HAIR    = (107, 66, 35, 255)
HAIR_D  = (79, 47, 24, 255)
HAIR_MOM= (74, 48, 32, 255)
SKIN    = (242, 196, 155, 255)
SKIN_D  = (224, 170, 125, 255)
SHIRT   = (74, 127, 181, 255)
SHIRT_D = (52, 96, 140, 255)
JEANS   = (62, 90, 120, 255)
JEANS_D = (45, 66, 90, 255)
SHOE    = (90, 60, 35, 255)
SHOE_D  = (70, 45, 26, 255)
WHITE   = (245, 240, 225, 255)
EYE     = (40, 30, 25, 255)
DRESS   = (86, 130, 84, 255)   # mom's green dress
DRESS_D = (64, 100, 62, 255)
APRON   = (248, 244, 232, 255)
BLANKET = (178, 74, 52, 255)   # warm rust-red blanket
BLANKET_D=(140, 54, 38, 255)
GOLD    = (232, 178, 74, 255)
GOLD_D  = (200, 144, 44, 255)
YELLOW  = (242, 183, 5, 255)   # school bus
YELLOW_D= (214, 154, 0, 255)
BLACK   = (38, 32, 28, 255)
GREY    = (120, 118, 110, 255)
GREY_D  = (88, 86, 80, 255)
STEEL   = (196, 200, 202, 255)
STEEL_D = (150, 156, 160, 255)
GREEN   = (96, 148, 74, 255)
GREEN_D = (70, 116, 52, 255)
GREEN_L = (128, 178, 96, 255)
SKY     = (168, 205, 232, 255)
SUN     = (250, 214, 130, 255)
BLUE_COVER = (44, 62, 110, 255)
BLUE_COVER_D = (32, 46, 84, 255)

class C:
    """Small pixel-grid canvas."""
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.px = [[None] * w for _ in range(h)]
    def set(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[y][x] = c
    def rect(self, x, y, w, h, c):
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                self.set(xx, yy, c)
    def hline(self, x, y, w, c):
        self.rect(x, y, w, 1, c)
    def vline(self, x, y, h, c):
        self.rect(x, y, 1, h, c)
    def disc(self, cx, cy, r, c):
        for yy in range(cy - r, cy + r + 1):
            for xx in range(cx - r, cx + r + 1):
                if (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r:
                    self.set(xx, yy, c)
    def ring(self, cx, cy, r, c, t=1):
        for yy in range(cy - r - t, cy + r + t + 1):
            for xx in range(cx - r - t, cx + r + t + 1):
                d = ((xx - cx) ** 2 + (yy - cy) ** 2) ** 0.5
                if r - t < d <= r:
                    self.set(xx, yy, c)
    def save(self, name, scale):
        im = Image.new("RGBA", (self.w, self.h), (0, 0, 0, 0))
        for y in range(self.h):
            for x in range(self.w):
                if self.px[y][x]:
                    im.putpixel((x, y), self.px[y][x])
        im = im.resize((self.w * scale, self.h * scale), Image.NEAREST)
        im.save(os.path.join(OUT, name))
        return im.size

# ---------------- tiny 3x5 pixel font ----------------
FONT = {
 'A':(".#.","#.#","###","#.#","#.#"), 'B':("##.","#.#","##.","#.#","##."),
 'C':(".##","#..","#..","#..",".##"), 'F':("###","#..","##.","#..","#.."),
 'G':(".##","#..","#.#","#.#",".##"), 'H':("#.#","#.#","###","#.#","#.#"),
 'I':("###",".#.",".#.",".#.","###"), 'K':("#.#","#.#","##.","#.#","#.#"),
 'L':("#..","#..","#..","#..","###"), 'N':("#.#","###","###","#.#","#.#"),
 'O':(".#.","#.#","#.#","#.#",".#."), 'S':(".##","#..",".#.","..#","##."),
 'T':("###",".#.",".#.",".#.",".#."), 'U':("#.#","#.#","#.#","#.#","###"),
 '1':(".#.","##.",".#.",".#.","###"), '2':("##.","..#",".#.","#..","###"),
 '3':("##.","..#",".#.","..#","##."), '6':(".#.","#..","##.","#.#",".#."),
 '9':(".#.","#.#",".##","..#",".#."),
}
def text(cv, x, y, s, color, scale_x=1):
    """Draw text with the 3x5 font at grid coords."""
    cx = x
    for ch in s:
        g = FONT.get(ch)
        if g is None:
            cx += 4 * scale_x
            continue
        for r, row in enumerate(g):
            for cc, bit in enumerate(row):
                if bit == '#':
                    cv.rect(cx + cc * scale_x, y + r, scale_x, 1, color)
        cx += 4 * scale_x

# ---------------- characters ----------------
def boy(direc, frame):
    """Boy on a 16x24 grid. frame 0=stand, 1=left step, 2=right step."""
    cv = C(16, 24)
    # legs (jeans) — vary by frame
    if direc == 'down':
        if frame == 0:
            cv.rect(5, 15, 2, 7, JEANS); cv.rect(9, 15, 2, 7, JEANS)
            cv.rect(4, 22, 3, 2, SHOE);  cv.rect(9, 22, 3, 2, SHOE)
        elif frame == 1:  # left leg forward/down, right leg lifted
            cv.rect(4, 15, 2, 7, JEANS); cv.rect(9, 15, 2, 5, JEANS)
            cv.rect(3, 22, 3, 2, SHOE);  cv.rect(9, 20, 3, 2, SHOE)
        else:             # right leg forward/down, left leg lifted
            cv.rect(5, 15, 2, 5, JEANS); cv.rect(10, 15, 2, 7, JEANS)
            cv.rect(5, 20, 3, 2, SHOE);  cv.rect(10, 22, 3, 2, SHOE)
        # arms: sleeves + hands; swing opposite the legs
        arm_l = 13 if frame == 1 else 15
        arm_r = 15 if frame == 1 else 13
        cv.rect(3, 9, 2, 5, SHIRT); cv.rect(3, 14, 2, 1, SKIN)
        cv.rect(11, 9, 2, 5, SHIRT); cv.rect(11, 14, 2, 1, SKIN)
        if frame != 0:
            cv.rect(3, 14, 2, 1, SHIRT)  # hand tucked when swinging
            cv.set(3, arm_l, SKIN); cv.set(4, arm_l, SKIN)
            cv.set(11, arm_r, SKIN); cv.set(12, arm_r, SKIN)
        # torso
        cv.rect(5, 8, 6, 7, SHIRT)
        cv.rect(5, 8, 6, 1, SHIRT_D)          # collar shadow
        cv.rect(7, 9, 2, 5, SHIRT_D)          # shirt placket
        cv.set(7, 10, WHITE); cv.set(7, 12, WHITE)  # buttons
        cv.set(8, 10, WHITE); cv.set(8, 12, WHITE)
        # neck + head
        cv.rect(7, 7, 2, 1, SKIN)
        cv.rect(6, 5, 4, 3, SKIN)
        cv.set(6, 6, EYE); cv.set(9, 6, EYE)  # eyes
        cv.hline(7, 7, 2, SKIN_D)             # mouth
        # hair: cap + fringe
        cv.rect(6, 1, 4, 1, HAIR)
        cv.rect(5, 2, 6, 2, HAIR)
        cv.rect(5, 4, 1, 2, HAIR); cv.rect(10, 4, 1, 2, HAIR)
        cv.rect(6, 4, 1, 1, HAIR); cv.rect(9, 4, 1, 1, HAIR)
        cv.set(7, 4, HAIR_D); cv.set(8, 4, HAIR_D)
    elif direc == 'up':
        if frame == 0:
            cv.rect(5, 15, 2, 7, JEANS); cv.rect(9, 15, 2, 7, JEANS)
            cv.rect(4, 22, 3, 2, SHOE);  cv.rect(9, 22, 3, 2, SHOE)
        elif frame == 1:
            cv.rect(4, 15, 2, 7, JEANS); cv.rect(9, 15, 2, 5, JEANS)
            cv.rect(3, 22, 3, 2, SHOE);  cv.rect(9, 20, 3, 2, SHOE)
        else:
            cv.rect(5, 15, 2, 5, JEANS); cv.rect(10, 15, 2, 7, JEANS)
            cv.rect(5, 20, 3, 2, SHOE);  cv.rect(10, 22, 3, 2, SHOE)
        cv.rect(3, 9, 2, 5, SHIRT); cv.rect(3, 14, 2, 1, SKIN)
        cv.rect(11, 9, 2, 5, SHIRT); cv.rect(11, 14, 2, 1, SKIN)
        cv.rect(5, 8, 6, 7, SHIRT)
        cv.rect(5, 8, 6, 1, SHIRT_D)
        cv.rect(7, 9, 2, 4, SHIRT_D)          # back seam
        # back of head: full hair, no face
        cv.rect(6, 1, 4, 1, HAIR)
        cv.rect(5, 2, 6, 3, HAIR)
        cv.rect(5, 5, 6, 2, HAIR)
        cv.rect(6, 7, 4, 1, HAIR_D)           # nape shadow
        cv.rect(7, 7, 2, 1, SKIN)             # neck
    else:  # side, facing right
        if frame == 0:
            cv.rect(5, 15, 2, 7, JEANS); cv.rect(8, 15, 2, 7, JEANS)
            cv.rect(4, 22, 3, 2, SHOE);  cv.rect(8, 22, 4, 2, SHOE)
        elif frame == 1:  # front leg forward
            cv.rect(5, 15, 2, 5, JEANS); cv.rect(9, 15, 2, 7, JEANS)
            cv.rect(4, 20, 3, 2, SHOE);  cv.rect(9, 22, 4, 2, SHOE)
        else:             # back leg forward
            cv.rect(4, 15, 2, 7, JEANS); cv.rect(8, 15, 2, 5, JEANS)
            cv.rect(3, 22, 4, 2, SHOE);  cv.rect(8, 20, 3, 2, SHOE)
        # near arm swinging
        arm_y = 14 if frame == 1 else (12 if frame == 2 else 13)
        cv.rect(6, 9, 2, 4, SHIRT)
        cv.set(6, arm_y, SKIN); cv.set(7, arm_y, SKIN)
        # torso
        cv.rect(5, 8, 6, 7, SHIRT)
        cv.rect(5, 8, 6, 1, SHIRT_D)
        cv.set(9, 11, WHITE)                  # button
        # head in profile, facing right
        cv.rect(6, 5, 4, 3, SKIN)
        cv.set(10, 6, SKIN)                   # nose
        cv.set(9, 6, EYE)
        cv.set(10, 7, SKIN_D)                 # chin
        cv.rect(6, 1, 4, 1, HAIR)
        cv.rect(5, 2, 6, 2, HAIR)
        cv.rect(5, 4, 2, 2, HAIR)
        cv.set(10, 4, HAIR); cv.set(10, 5, HAIR_D)
    return cv

def mom(direc):
    """Mother, 16x24 grid. Apron, green dress, hair bun."""
    cv = C(16, 24)
    # dress (flared)
    cv.rect(5, 8, 6, 4, DRESS)
    cv.rect(4, 12, 8, 4, DRESS)
    cv.rect(4, 16, 8, 4, DRESS)
    cv.rect(3, 20, 10, 2, DRESS)
    cv.rect(4, 12, 8, 1, DRESS_D)            # waist seam
    # apron
    cv.rect(6, 9, 4, 10, APRON)
    cv.rect(6, 9, 4, 1, WHITE)
    cv.hline(6, 13, 4, (210, 205, 190, 255)) # apron tie line
    # legs / shoes
    cv.rect(5, 22, 2, 1, SKIN); cv.rect(9, 22, 2, 1, SKIN)
    cv.rect(4, 23, 3, 1, SHOE); cv.rect(9, 23, 3, 1, SHOE)
    # arms
    cv.rect(3, 9, 2, 5, DRESS); cv.rect(3, 14, 2, 1, SKIN)
    cv.rect(11, 9, 2, 5, DRESS); cv.rect(11, 14, 2, 1, SKIN)
    if direc == 'side':
        # turn body: apron edge, one arm forward
        cv.rect(11, 9, 2, 5, DRESS); cv.rect(11, 14, 2, 1, SKIN)
        cv.rect(3, 9, 2, 4, DRESS)
        cv.set(3, 13, SKIN); cv.set(4, 13, SKIN)
    # neck + head
    cv.rect(7, 7, 2, 1, SKIN)
    cv.rect(6, 5, 4, 3, SKIN)
    if direc == 'down':
        cv.set(6, 6, EYE); cv.set(9, 6, EYE)
        cv.hline(7, 7, 2, (190, 120, 110, 255))  # smile
    else:  # side profile facing right
        cv.set(10, 6, SKIN)
        cv.set(9, 6, EYE)
        cv.set(10, 7, SKIN_D)
    # hair + bun
    cv.rect(6, 1, 4, 1, HAIR_MOM)
    cv.rect(5, 2, 6, 2, HAIR_MOM)
    cv.rect(5, 4, 1, 2, HAIR_MOM); cv.rect(10, 4, 1, 2, HAIR_MOM)
    if direc == 'down':
        cv.rect(6, 4, 1, 1, HAIR_MOM); cv.rect(9, 4, 1, 1, HAIR_MOM)
    cv.disc(8, 0, 1, HAIR_MOM)               # bun
    cv.set(7, 0, HAIR_MOM); cv.set(9, 0, HAIR_MOM)
    return cv

def save_boy():
    for direc in ('down', 'up', 'side'):
        for f in range(3):
            cv = boy(direc, f)
            cv.save(f"boy_{direc}_{f}.png", 4)
    boy('down', 0).save("boy_idle_down.png", 4)
    mom('down').save("mom_down.png", 4)
    mom('side').save("mom_side.png", 4)

save_boy()
print("characters done")

# ---------------- bedroom / kitchen props ----------------
def bed():
    cv = C(48, 24)
    # headboard
    cv.rect(2, 2, 3, 14, WOOD_D)
    cv.rect(2, 2, 3, 2, WOOD)
    cv.rect(4, 4, 2, 2, WOOD)
    # frame + mattress
    cv.rect(2, 16, 44, 5, WOOD)
    cv.rect(2, 21, 3, 2, WOOD_D); cv.rect(43, 21, 3, 2, WOOD_D)
    cv.rect(5, 12, 41, 4, WHITE)                 # mattress
    cv.rect(5, 12, 41, 1, CREAM_D)
    # pillow
    cv.rect(6, 8, 10, 5, WHITE)
    cv.rect(6, 8, 10, 1, (225, 220, 205, 255))
    cv.rect(7, 10, 8, 1, (235, 230, 215, 255))
    # blanket: warm rust, folded top edge, covers lower 2/3
    cv.rect(16, 12, 30, 4, BLANKET)
    cv.rect(16, 12, 30, 1, BLANKET_D)
    cv.rect(16, 15, 30, 1, (196, 92, 66, 255))
    cv.rect(18, 13, 2, 2, (200, 100, 70, 255))  # fold highlight
    cv.rect(30, 13, 2, 2, (200, 100, 70, 255))
    cv.rect(16, 16, 30, 1, BLANKET_D)
    return cv

def alarm_clock():
    cv = C(16, 16)
    # bells + hammer
    cv.disc(5, 2, 2, STEEL_D); cv.disc(11, 2, 2, STEEL_D)
    cv.rect(7, 1, 2, 1, GOLD)
    cv.rect(4, 4, 2, 1, STEEL_D); cv.rect(10, 4, 2, 1, STEEL_D)
    # body
    cv.disc(8, 9, 6, (70, 62, 54, 255))
    cv.disc(8, 9, 5, CREAM)
    # face ticks
    for (x, y) in [(8,5),(8,13),(4,9),(12,9)]:
        cv.set(x, y, BLACK)
    # hands: 7:00 — hour hand up-left, minute hand up
    cv.set(8, 8, BLACK); cv.set(8, 7, BLACK); cv.set(8, 6, BLACK)
    cv.set(7, 8, BLACK); cv.set(6, 7, BLACK)
    cv.set(8, 9, GOLD_D)
    # feet
    cv.rect(5, 15, 2, 1, BLACK); cv.rect(9, 15, 2, 1, BLACK)
    return cv

def kitchen_table():
    cv = C(48, 28)
    # left chair
    cv.rect(1, 6, 2, 14, WOOD_D)
    cv.rect(1, 6, 7, 2, WOOD)
    cv.rect(1, 12, 7, 2, WOOD)
    cv.rect(2, 20, 2, 5, WOOD_D); cv.rect(6, 20, 2, 5, WOOD_D)
    cv.rect(1, 18, 7, 2, WOOD_L)
    # right chair (mirrored)
    cv.rect(45, 6, 2, 14, WOOD_D)
    cv.rect(40, 6, 7, 2, WOOD)
    cv.rect(40, 12, 7, 2, WOOD)
    cv.rect(40, 20, 2, 5, WOOD_D); cv.rect(44, 20, 2, 5, WOOD_D)
    cv.rect(40, 18, 7, 2, WOOD_L)
    # table top + legs
    cv.rect(10, 14, 28, 3, WOOD_L)
    cv.rect(10, 14, 28, 1, (188, 134, 80, 255))
    cv.rect(12, 17, 2, 9, WOOD_D); cv.rect(34, 17, 2, 9, WOOD_D)
    cv.rect(12, 25, 26, 1, WOOD_D)
    # placemats + a small vase with a flower
    cv.rect(14, 13, 8, 1, (196, 120, 110, 255))
    cv.rect(28, 13, 8, 1, (120, 150, 130, 255))
    cv.rect(23, 11, 2, 3, (90, 120, 150, 255))
    cv.set(23, 10, GREEN); cv.set(24, 10, (220, 120, 130, 255))
    return cv

def breakfast_plate():
    cv = C(24, 14)
    # plate (ellipse-ish) with a slightly darker rim so it reads on cream
    rim = (206, 198, 178, 255)
    for x in range(3, 21):
        cv.set(x, 5, rim); cv.set(x, 12, rim)
    cv.rect(2, 6, 20, 6, WHITE)
    cv.rect(4, 7, 16, 4, (232, 226, 210, 255))
    cv.rect(2, 6, 20, 1, (214, 206, 188, 255))
    # toast
    cv.rect(5, 6, 4, 5, (206, 150, 82, 255))
    cv.rect(5, 6, 4, 1, (232, 182, 110, 255))
    # fried egg
    cv.disc(14, 8, 3, WHITE)
    cv.disc(14, 8, 1, GOLD)
    cv.set(14, 8, (250, 200, 90, 255))
    # bacon strips
    cv.rect(18, 6, 2, 5, (168, 70, 55, 255))
    cv.set(18, 7, (200, 110, 85, 255)); cv.set(19, 9, (200, 110, 85, 255))
    # fork
    cv.rect(22, 5, 1, 7, STEEL)
    cv.set(22, 4, STEEL)
    return cv

def fridge():
    cv = C(24, 40)
    cv.rect(2, 1, 20, 38, (238, 236, 228, 255))
    cv.rect(2, 1, 20, 1, WHITE)
    cv.rect(2, 1, 1, 38, (214, 212, 202, 255))
    cv.rect(21, 1, 1, 38, (214, 212, 202, 255))
    # freezer split
    cv.hline(2, 13, 20, GREY)
    # handles
    cv.rect(17, 4, 2, 7, STEEL_D)
    cv.rect(17, 16, 2, 10, STEEL_D)
    # magnets + a kid's drawing
    cv.set(5, 5, (200, 80, 60, 255)); cv.set(9, 7, (80, 140, 200, 255))
    cv.set(12, 4, GOLD_D)
    cv.rect(5, 18, 6, 5, WHITE)
    cv.rect(6, 19, 4, 1, (220, 120, 90, 255))   # sun
    cv.rect(6, 21, 4, 1, GREEN)                 # grass line
    cv.set(13, 20, (90, 140, 200, 255))
    # feet
    cv.rect(3, 39, 3, 1, BLACK); cv.rect(18, 39, 3, 1, BLACK)
    return cv

def stove():
    cv = C(24, 32)
    cv.rect(2, 2, 20, 30, (238, 236, 228, 255))
    cv.rect(2, 2, 20, 1, WHITE)
    # cooktop
    cv.rect(2, 2, 20, 8, (60, 58, 54, 255))
    cv.disc(7, 6, 3, BLACK); cv.disc(7, 6, 2, (40, 38, 36, 255))
    cv.disc(17, 6, 3, BLACK); cv.disc(17, 6, 2, (40, 38, 36, 255))
    cv.set(7, 6, (90, 80, 70, 255)); cv.set(17, 6, (90, 80, 70, 255))
    # knobs
    for x in (6, 10, 14, 18):
        cv.set(x, 12, BLACK)
    # oven door + window
    cv.rect(4, 16, 16, 13, (210, 206, 196, 255))
    cv.rect(4, 16, 16, 1, GREY)
    cv.rect(7, 19, 10, 6, (70, 66, 60, 255))
    cv.rect(8, 20, 8, 4, (250, 190, 110, 255))  # warm oven glow
    cv.rect(4, 29, 16, 1, GREY)
    cv.rect(4, 15, 16, 1, STEEL_D)              # door handle
    return cv

def sink():
    cv = C(24, 24)
    # counter
    cv.rect(1, 10, 22, 3, WOOD_L)
    cv.rect(1, 10, 22, 1, (188, 134, 80, 255))
    # cabinet
    cv.rect(2, 13, 20, 10, WOOD)
    cv.rect(2, 13, 20, 1, WOOD_D)
    cv.vline(11, 13, 10, WOOD_D)
    cv.set(9, 17, GOLD_D); cv.set(14, 17, GOLD_D)
    # basin
    cv.rect(5, 6, 14, 5, STEEL)
    cv.rect(6, 7, 12, 3, (140, 170, 190, 255))
    cv.rect(6, 7, 12, 1, (180, 210, 228, 255))
    # faucet
    cv.rect(11, 1, 2, 5, STEEL_D)
    cv.rect(11, 1, 5, 2, STEEL_D)
    cv.set(15, 3, STEEL_D)
    # soap bottle + sponge
    cv.rect(20, 7, 2, 3, (90, 160, 120, 255))
    cv.rect(3, 8, 2, 2, GOLD)
    return cv

def book_knightfall():
    cv = C(48, 64)
    # pages edge on right
    cv.rect(2, 2, 44, 60, (232, 224, 200, 255))
    cv.rect(44, 4, 2, 56, (214, 204, 178, 255))
    # cover
    cv.rect(2, 2, 42, 60, BLUE_COVER)
    cv.rect(2, 2, 42, 1, (70, 92, 150, 255))
    cv.rect(2, 2, 2, 60, BLUE_COVER_D)          # spine
    # gold border
    cv.rect(6, 6, 34, 1, GOLD); cv.rect(6, 55, 34, 1, GOLD)
    cv.rect(6, 6, 1, 50, GOLD); cv.rect(39, 6, 1, 50, GOLD)
    # sword emblem: blade + crossguard + pommel
    cv.rect(21, 14, 2, 18, STEEL)
    cv.set(21, 13, STEEL); cv.set(22, 13, STEEL)
    cv.set(21, 12, (230, 235, 240, 255)); cv.set(22, 12, (230, 235, 240, 255))
    cv.rect(16, 32, 12, 2, GOLD)
    cv.rect(21, 34, 2, 5, WOOD_D)
    cv.disc(22, 40, 1, GOLD)
    # small sunburst behind sword
    for dx, dy in [(-6,-4),(-6,4),(6,-4),(6,4),(-8,0),(8,0)]:
        cv.set(22+dx, 24+dy, GOLD_D)
    # title in gold pixel font (clear of the gold border on both sides)
    text(cv, 8, 44, "KNIGHT", GOLD)
    text(cv, 12, 50, "FALL", GOLD)
    return cv

def bookshelf():
    cv = C(32, 40)
    cv.rect(1, 1, 30, 38, WOOD_D)
    cv.rect(2, 2, 28, 36, (96, 62, 34, 255))    # dark interior
    # shelves
    for y in (13, 24, 35):
        cv.rect(2, y, 28, 1, WOOD_L)
    # books: varied heights/colors on each shelf
    import random
    rnd = random.Random(7)
    cols = [(178,74,52,255),(74,127,181,255),(86,130,84,255),(200,160,60,255),
            (120,80,140,255),(200,110,90,255),(90,140,160,255),(150,90,60,255)]
    for shelf_top, shelf_bot in ((3, 13), (14, 24), (25, 35)):
        x = 3
        while x < 28:
            w = rnd.choice([2, 2, 3])
            h = rnd.randint(shelf_bot - shelf_top - 3, shelf_bot - shelf_top - 1)
            c = rnd.choice(cols)
            cv.rect(x, shelf_bot - h, w, h, c)
            hi = tuple(min(255, v + 45) for v in c[:3]) + (255,)
            cv.rect(x, shelf_bot - h, w, 1, hi)
            x += w + 1
    # the Knightfall book stands out, leaning on the middle shelf
    cv.rect(24, 17, 3, 7, BLUE_COVER)
    cv.rect(24, 17, 3, 1, GOLD)
    cv.set(28, 18, BLUE_COVER)                  # leaning tip
    return cv

bed().save("bed.png", 4)
alarm_clock().save("alarm_clock.png", 4)
kitchen_table().save("kitchen_table.png", 4)
breakfast_plate().save("breakfast_plate.png", 4)
fridge().save("fridge.png", 4)
stove().save("stove.png", 4)
sink().save("sink.png", 4)
book_knightfall().save("book_knightfall.png", 2)
bookshelf().save("bookshelf.png", 4)
print("props done")

# ---------------- outdoor ----------------
def bus_stop_sign():
    cv = C(16, 40)
    # pole
    cv.rect(7, 10, 2, 29, GREY_D)
    cv.rect(7, 10, 1, 29, GREY)
    cv.rect(6, 38, 4, 2, GREY_D)
    # sign board
    cv.rect(1, 1, 14, 9, (30, 80, 160, 255))
    cv.rect(1, 1, 14, 1, WHITE); cv.rect(1, 9, 14, 1, WHITE)
    cv.rect(1, 1, 1, 9, WHITE); cv.rect(14, 1, 1, 9, WHITE)
    # little bus glyph
    cv.rect(4, 3, 8, 4, WHITE)
    cv.rect(5, 4, 2, 1, (30, 80, 160, 255)); cv.rect(9, 4, 2, 1, (30, 80, 160, 255))
    cv.set(5, 7, BLACK); cv.set(11, 7, BLACK)
    return cv

def bus():
    cv = C(96, 32)
    # body
    cv.rect(2, 4, 92, 20, YELLOW)
    cv.rect(2, 4, 92, 1, (250, 205, 60, 255))
    cv.rect(2, 20, 92, 1, YELLOW_D)
    cv.rect(2, 22, 92, 2, BLACK)                 # rub rail
    # roof + front
    cv.rect(2, 4, 92, 2, YELLOW_D)
    cv.rect(88, 4, 6, 20, YELLOW)                # hood/nose
    cv.rect(88, 4, 6, 1, YELLOW_D)
    # windows
    for x in range(6, 82, 9):
        cv.rect(x, 7, 6, 7, (150, 195, 220, 255))
        cv.rect(x, 7, 6, 1, (200, 230, 245, 255))
    # windshield + driver
    cv.rect(89, 7, 4, 7, (150, 195, 220, 255))
    cv.rect(90, 9, 2, 3, SKIN)
    cv.set(90, 8, HAIR)
    # door (folding, front)
    cv.rect(80, 7, 6, 15, (220, 170, 10, 255))
    cv.vline(82, 7, 15, YELLOW_D)
    cv.rect(80, 7, 6, 1, (250, 205, 60, 255))
    # stop sign + lights
    cv.rect(84, 16, 4, 4, (200, 50, 40, 255))
    cv.set(85, 13, (250, 200, 60, 255)); cv.set(92, 13, (250, 200, 60, 255))
    # headlight + bumper
    cv.set(94, 18, (255, 240, 180, 255))
    cv.rect(1, 23, 94, 2, GREY_D)
    # wheels
    cv.disc(16, 26, 4, BLACK); cv.disc(16, 26, 2, GREY)
    cv.disc(76, 26, 4, BLACK); cv.disc(76, 26, 2, GREY)
    cv.set(16, 26, STEEL); cv.set(76, 26, STEEL)
    # "SCHOOL BUS" lettering
    text(cv, 10, 16, "SCHOOL BUS", BLACK)
    return cv

def tree():
    cv = C(32, 48)
    # trunk
    cv.rect(14, 30, 4, 16, WOOD_D)
    cv.rect(14, 30, 1, 16, WOOD)
    cv.rect(13, 38, 2, 4, WOOD_D); cv.rect(17, 40, 2, 4, WOOD_D)
    # foliage: layered discs
    cv.disc(16, 22, 11, GREEN_D)
    cv.disc(12, 18, 8, GREEN)
    cv.disc(20, 18, 8, GREEN)
    cv.disc(16, 12, 8, GREEN)
    cv.disc(13, 13, 4, GREEN_L)
    cv.disc(19, 10, 3, GREEN_L)
    cv.disc(10, 20, 3, GREEN_L)
    cv.disc(22, 21, 3, GREEN)
    # apples / blossom dots
    cv.set(12, 16, (220, 90, 70, 255)); cv.set(20, 15, (220, 90, 70, 255))
    cv.set(16, 20, (220, 90, 70, 255)); cv.set(9, 22, (220, 90, 70, 255))
    # roots shadow
    cv.rect(11, 46, 10, 1, (60, 90, 45, 255))
    return cv

def house_exterior():
    cv = C(64, 48)
    # sky handled by game; house body
    cv.rect(10, 20, 44, 24, CREAM)
    cv.rect(10, 20, 44, 1, (250, 238, 214, 255))
    cv.rect(10, 20, 1, 24, CREAM_D)
    cv.rect(53, 20, 1, 24, CREAM_D)
    # roof: narrow at the ridge, widening toward the eaves
    for i in range(12):
        w = 26 + 2 * i
        cv.hline(32 - w // 2, 9 + i, w, (150, 70, 55, 255))
    cv.rect(8, 20, 48, 1, (120, 52, 40, 255))
    cv.rect(6, 8, 52, 1, (120, 52, 40, 255))
    # chimney
    cv.rect(44, 2, 6, 8, (140, 90, 80, 255))
    cv.rect(43, 1, 8, 2, (110, 70, 60, 255))
    # door
    cv.rect(28, 30, 8, 14, WOOD)
    cv.rect(28, 30, 8, 1, WOOD_L)
    cv.rect(30, 32, 4, 5, WOOD_D)
    cv.set(34, 38, GOLD_D)
    cv.rect(27, 29, 10, 1, WOOD_D)
    # windows with warm morning light
    for wx in (14, 42):
        cv.rect(wx, 26, 10, 10, WHITE)
        cv.rect(wx + 1, 27, 8, 8, SUN)
        cv.rect(wx + 1, 27, 8, 2, (255, 228, 160, 255))
        cv.vline(wx + 5, 27, 8, WHITE)
        cv.hline(wx + 1, 30, 8, WHITE)
        cv.rect(wx - 1, 36, 12, 1, WOOD_L)
    # steps + bushes
    cv.rect(26, 44, 12, 2, GREY)
    cv.rect(24, 46, 16, 2, GREY_D)
    cv.disc(12, 42, 4, GREEN); cv.disc(13, 41, 2, GREEN_L)
    cv.disc(52, 42, 4, GREEN); cv.disc(51, 41, 2, GREEN_L)
    return cv

def door():
    cv = C(20, 40)
    cv.rect(1, 1, 18, 38, WOOD_D)               # frame
    cv.rect(3, 3, 14, 36, WOOD)
    cv.rect(3, 3, 14, 1, WOOD_L)
    # panels
    cv.rect(5, 6, 10, 12, WOOD_D)
    cv.rect(6, 7, 8, 10, WOOD)
    cv.rect(5, 22, 10, 12, WOOD_D)
    cv.rect(6, 23, 8, 10, WOOD)
    # knob
    cv.disc(14, 20, 1, GOLD)
    cv.set(13, 20, GOLD_D)
    return cv

def window():
    cv = C(24, 32)
    # frame + sill
    cv.rect(1, 1, 22, 28, WHITE)
    cv.rect(2, 2, 20, 26, (250, 214, 130, 255))  # morning sky glow
    # sky gradient: pale gold top -> soft blue bottom
    for y in range(2, 28):
        t = (y - 2) / 26
        r = int(250 + (168 - 250) * t)
        g = int(214 + (205 - 214) * t)
        b = int(130 + (232 - 130) * t)
        for x in range(2, 22):
            cv.set(x, y, (r, g, b, 255))
    # sun
    cv.disc(17, 8, 3, (255, 240, 180, 255))
    cv.disc(17, 8, 2, (255, 248, 210, 255))
    # distant rooftops
    cv.rect(2, 22, 8, 6, (150, 110, 90, 255))
    cv.rect(12, 24, 10, 4, (140, 105, 85, 255))
    # muntin bars
    cv.vline(11, 2, 26, WHITE); cv.vline(12, 2, 26, WHITE)
    cv.hline(2, 13, 20, WHITE); cv.hline(2, 14, 20, WHITE)
    cv.rect(2, 2, 20, 1, (230, 224, 205, 255))
    # sill
    cv.rect(0, 29, 24, 2, (228, 220, 200, 255))
    cv.rect(0, 31, 24, 1, (200, 190, 168, 255))
    return cv

def clock_face():
    cv = C(32, 32)
    cv.disc(16, 16, 14, (60, 55, 48, 255))      # rim
    cv.disc(16, 16, 13, WHITE)
    cv.disc(16, 16, 12, CREAM)
    # tick marks (no tick at 12 o'clock — the numeral sits there instead)
    for k in range(12):
        if k == 0:
            continue
        import math
        a = math.radians(k * 30)
        x1 = round(16 + 11 * math.sin(a)); y1 = round(16 - 11 * math.cos(a))
        x2 = round(16 + 9 * math.sin(a));  y2 = round(16 - 9 * math.cos(a))
        cv.set(x1, y1, BLACK); cv.set(x2, y2, BLACK)
        if k % 3 == 0:
            cv.set(round(16 + 10 * math.sin(a)), round(16 - 10 * math.cos(a)), BLACK)
    # numeral 12 only, up near the rim clear of the tick ring; the game draws the hands
    text(cv, 13, 5, "12", BLACK)
    cv.set(16, 16, GOLD_D)                      # centre pin
    return cv

bus_stop_sign().save("bus_stop_sign.png", 4)
bus().save("bus.png", 4)
tree().save("tree.png", 4)
house_exterior().save("house_exterior.png", 4)
door().save("door.png", 4)
window().save("window.png", 4)
clock_face().save("clock_face.png", 4)
print("outdoor done")

# ---------------- seamless tiles (16x16 grid, 4x upscale) ----------------
import math
def periodic_noise(x, y, seed):
    """Seamless noise: sum of sines with integer frequencies (period 16)."""
    v = (math.sin(2 * math.pi * (1 * x + 2 * y) / 16 + seed)
         + math.sin(2 * math.pi * (3 * x - 1 * y) / 16 + seed * 1.7)
         + math.sin(2 * math.pi * (2 * x + 3 * y) / 16 + seed * 2.3))
    return v / 3.0  # -1..1

def shade(base, amt):
    return tuple(max(0, min(255, int(c + amt))) for c in base[:3]) + (255,)

def tile_wood_floor():
    cv = C(16, 16)
    for y in range(16):
        plank = y // 8
        base = FLOOR_L if plank % 2 == 0 else FLOOR_D
        for x in range(16):
            n = periodic_noise(x, y, 1.3) * 10
            c = shade(base, n)
            # wood grain streaks along the plank
            if (x * 3 + y * 7) % 11 == 0:
                c = shade(base, -14)
            cv.set(x, y, c)
        # plank gap between the two boards
        if y == 7:
            cv.hline(0, y, 16, shade(base, -30))
        # one butt seam per plank, offset between planks (period 16 -> seamless)
        seam_x = (plank * 6 + 4) % 16
        cv.set(seam_x, y, shade(base, -30))
    return cv

def tile_carpet():
    cv = C(16, 16)
    base = (172, 96, 70, 255)
    for y in range(16):
        for x in range(16):
            n = periodic_noise(x, y, 4.1) * 9
            c = shade(base, n)
            # diamond weave, period 8 -> seamless
            if (x + y) % 8 == 0 or (x - y) % 8 == 0:
                c = shade(base, -22)
            cv.set(x, y, c)
    return cv

def tile_wall():
    cv = C(16, 16)
    for y in range(16):
        for x in range(16):
            n = periodic_noise(x, y, 2.7) * 6
            c = shade(WALL, n)
            if x % 8 == 0:  # faint vertical wallpaper stripe, period 8
                c = shade(WALL, -10)
            cv.set(x, y, c)
    return cv

def tile_grass():
    cv = C(16, 16)
    base = (110, 160, 82, 255)
    for y in range(16):
        for x in range(16):
            n = periodic_noise(x, y, 0.6) * 16
            c = shade(base, n)
            # little blade tufts on a period-4 lattice
            if (x * 5 + y * 3) % 7 == 0:
                c = shade(base, 22)
            elif (x * 3 + y * 5) % 11 == 0:
                c = shade(base, -20)
            cv.set(x, y, c)
    return cv

def tile_road():
    cv = C(16, 16)
    base = (74, 72, 70, 255)
    for y in range(16):
        for x in range(16):
            n = periodic_noise(x, y, 3.3) * 10
            c = shade(base, n)
            if (x * 7 + y * 11) % 13 == 0:
                c = shade(base, 18)
            cv.set(x, y, c)
    return cv

def tile_sidewalk():
    cv = C(16, 16)
    base = (178, 172, 158, 255)
    for y in range(16):
        for x in range(16):
            n = periodic_noise(x, y, 5.5) * 7
            c = shade(base, n)
            if x % 8 == 0 or y % 8 == 0:  # expansion joints, period 8
                c = shade(base, -26)
            cv.set(x, y, c)
    return cv

tile_wood_floor().save("tile_wood_floor.png", 4)
tile_carpet().save("tile_carpet.png", 4)
tile_wall().save("tile_wall.png", 4)
tile_grass().save("tile_grass.png", 4)
tile_road().save("tile_road.png", 4)
tile_sidewalk().save("tile_sidewalk.png", 4)
print("tiles done")

# ---------------- chapter 2: the created character ----------------
# Hero bases carry NO hair and NO eyes — those come from the tintable
# overlays below, so any chosen hairstyle / hair colour / eye shape /
# eye colour works without baked variants. Head geometry matches boy()
# exactly (rows 1-7, x 5-10), so overlays align on every frame.
DRESS_GIRL = (168, 82, 72, 255)
DRESS_GIRL_D = (132, 60, 52, 255)
HAIR_W = (255, 255, 255, 255)      # overlay white: tinted at runtime
HAIR_W_D = (208, 208, 208, 255)    # overlay shade

def hero_base(sex, direc, frame):
    """Created character on a 16x24 grid, no hair, no eyes. frame 0=stand,
    1=left step, 2=right step. Girl wears a flared dress; boy the blue
    shirt and jeans from Chapter 1."""
    cv = C(16, 24)
    is_girl = sex == 'girl'
    top = DRESS_GIRL if is_girl else SHIRT
    top_d = DRESS_GIRL_D if is_girl else SHIRT_D
    # legs — vary by frame (jeans for the boy, skin under the dress hem)
    leg_c = SKIN if is_girl else JEANS
    if direc == 'down':
        if frame == 0:
            cv.rect(5, 15, 2, 7, leg_c); cv.rect(9, 15, 2, 7, leg_c)
            cv.rect(4, 22, 3, 2, SHOE);  cv.rect(9, 22, 3, 2, SHOE)
        elif frame == 1:
            cv.rect(4, 15, 2, 7, leg_c); cv.rect(9, 15, 2, 5, leg_c)
            cv.rect(3, 22, 3, 2, SHOE);  cv.rect(9, 20, 3, 2, SHOE)
        else:
            cv.rect(5, 15, 2, 5, leg_c); cv.rect(10, 15, 2, 7, leg_c)
            cv.rect(5, 20, 3, 2, SHOE);  cv.rect(10, 22, 3, 2, SHOE)
        # arms
        cv.rect(3, 9, 2, 5, top); cv.rect(3, 14, 2, 1, SKIN)
        cv.rect(11, 9, 2, 5, top); cv.rect(11, 14, 2, 1, SKIN)
        if frame != 0:
            cv.rect(3, 14, 2, 1, top)
            arm_l = 13 if frame == 1 else 15
            arm_r = 15 if frame == 1 else 13
            cv.set(3, arm_l, SKIN); cv.set(4, arm_l, SKIN)
            cv.set(11, arm_r, SKIN); cv.set(12, arm_r, SKIN)
        # torso
        if is_girl:
            cv.rect(5, 8, 6, 4, top)
            cv.rect(4, 12, 8, 4, top)
            cv.rect(3, 16, 10, 4, top)
            cv.rect(4, 12, 8, 1, top_d)   # waist seam
        else:
            cv.rect(5, 8, 6, 7, top)
            cv.rect(5, 8, 6, 1, top_d)
            cv.rect(7, 9, 2, 5, top_d)
            cv.set(7, 10, WHITE); cv.set(7, 12, WHITE)
            cv.set(8, 10, WHITE); cv.set(8, 12, WHITE)
        # neck + head (no eyes, no hair — overlays add them)
        cv.rect(7, 7, 2, 1, SKIN)
        cv.rect(6, 5, 4, 3, SKIN)
        cv.hline(7, 7, 2, SKIN_D)          # mouth
    elif direc == 'up':
        if frame == 0:
            cv.rect(5, 15, 2, 7, leg_c); cv.rect(9, 15, 2, 7, leg_c)
            cv.rect(4, 22, 3, 2, SHOE);  cv.rect(9, 22, 3, 2, SHOE)
        elif frame == 1:
            cv.rect(4, 15, 2, 7, leg_c); cv.rect(9, 15, 2, 5, leg_c)
            cv.rect(3, 22, 3, 2, SHOE);  cv.rect(9, 20, 3, 2, SHOE)
        else:
            cv.rect(5, 15, 2, 5, leg_c); cv.rect(10, 15, 2, 7, leg_c)
            cv.rect(5, 20, 3, 2, SHOE);  cv.rect(10, 22, 3, 2, SHOE)
        cv.rect(3, 9, 2, 5, top); cv.rect(3, 14, 2, 1, SKIN)
        cv.rect(11, 9, 2, 5, top); cv.rect(11, 14, 2, 1, SKIN)
        if is_girl:
            cv.rect(5, 8, 6, 4, top)
            cv.rect(4, 12, 8, 4, top)
            cv.rect(3, 16, 10, 4, top)
            cv.rect(4, 12, 8, 1, top_d)
        else:
            cv.rect(5, 8, 6, 7, top)
            cv.rect(5, 8, 6, 1, top_d)
            cv.rect(7, 9, 2, 4, top_d)
        # back of head: bare skin (hair overlay covers it)
        cv.rect(6, 5, 4, 3, SKIN)
        cv.rect(7, 7, 2, 1, SKIN)          # neck
    else:  # side, facing right
        if frame == 0:
            cv.rect(5, 15, 2, 7, leg_c); cv.rect(8, 15, 2, 7, leg_c)
            cv.rect(4, 22, 3, 2, SHOE);  cv.rect(8, 22, 4, 2, SHOE)
        elif frame == 1:
            cv.rect(5, 15, 2, 5, leg_c); cv.rect(9, 15, 2, 7, leg_c)
            cv.rect(4, 20, 3, 2, SHOE);  cv.rect(9, 22, 4, 2, SHOE)
        else:
            cv.rect(4, 15, 2, 7, leg_c); cv.rect(8, 15, 2, 5, leg_c)
            cv.rect(3, 22, 4, 2, SHOE);  cv.rect(8, 20, 3, 2, SHOE)
        arm_y = 14 if frame == 1 else (12 if frame == 2 else 13)
        cv.rect(6, 9, 2, 4, top)
        cv.set(6, arm_y, SKIN); cv.set(7, arm_y, SKIN)
        if is_girl:
            cv.rect(5, 8, 6, 4, top)
            cv.rect(4, 12, 8, 4, top)
            cv.rect(3, 16, 10, 4, top)
            cv.rect(4, 12, 8, 1, top_d)
        else:
            cv.rect(5, 8, 6, 7, top)
            cv.rect(5, 8, 6, 1, top_d)
            cv.set(9, 11, WHITE)
        # head in profile, facing right (no eye — overlay adds it)
        cv.rect(6, 5, 4, 3, SKIN)
        cv.set(10, 6, SKIN)                # nose
        cv.set(10, 7, SKIN_D)              # chin
    return cv

def hair_overlay(style, direc):
    """Hair only, drawn white so Godot can tint it any colour at runtime.
    Same head geometry as hero_base, so it aligns on every frame."""
    cv = C(16, 24)
    if direc == 'down':
        cv.rect(6, 1, 4, 1, HAIR_W)
        cv.rect(5, 2, 6, 2, HAIR_W)
        cv.rect(5, 4, 1, 2, HAIR_W); cv.rect(10, 4, 1, 2, HAIR_W)
        cv.rect(6, 4, 1, 1, HAIR_W); cv.rect(9, 4, 1, 1, HAIR_W)
        cv.set(7, 4, HAIR_W_D); cv.set(8, 4, HAIR_W_D)
        if style == 'long':
            cv.rect(5, 4, 1, 7, HAIR_W); cv.rect(10, 4, 1, 7, HAIR_W)
        elif style == 'ponytail':
            cv.rect(11, 3, 2, 8, HAIR_W)
        elif style == 'bun':
            cv.disc(8, 0, 1, HAIR_W)
            cv.set(7, 0, HAIR_W); cv.set(9, 0, HAIR_W)
    elif direc == 'up':
        cv.rect(6, 1, 4, 1, HAIR_W)
        cv.rect(5, 2, 6, 3, HAIR_W)
        cv.rect(5, 5, 6, 2, HAIR_W)
        cv.rect(6, 7, 4, 1, HAIR_W_D)      # nape shadow
        if style == 'long':
            cv.rect(5, 7, 6, 3, HAIR_W)
        elif style == 'ponytail':
            cv.rect(11, 4, 2, 7, HAIR_W)
        elif style == 'bun':
            cv.disc(8, 0, 1, HAIR_W)
            cv.set(7, 0, HAIR_W); cv.set(9, 0, HAIR_W)
    else:  # side, facing right
        cv.rect(6, 1, 4, 1, HAIR_W)
        cv.rect(5, 2, 6, 2, HAIR_W)
        cv.rect(5, 4, 2, 2, HAIR_W)
        cv.set(10, 4, HAIR_W); cv.set(10, 5, HAIR_W_D)
        if style == 'long':
            cv.rect(3, 4, 2, 7, HAIR_W)
        elif style == 'ponytail':
            cv.rect(3, 4, 2, 8, HAIR_W)
        elif style == 'bun':
            cv.disc(8, 0, 1, HAIR_W)
            cv.set(7, 0, HAIR_W); cv.set(9, 0, HAIR_W)
    return cv

def eyes_overlay(shape, direc):
    """Eyes only, drawn white so Godot can tint them any colour."""
    cv = C(16, 24)
    if direc == 'down':
        # Eyes sit on the inner columns of the 4-wide face (x 6..9), with
        # skin on both sides, so they read as eyes on the face — not blocks
        # at the sides crowded by the hair.
        if shape == 'round':
            cv.set(7, 6, HAIR_W); cv.set(8, 6, HAIR_W)
        elif shape == 'wide':
            cv.rect(7, 5, 1, 2, HAIR_W); cv.rect(8, 5, 1, 2, HAIR_W)
        else:  # narrow: one horizontal dash across the face
            cv.rect(6, 6, 4, 1, HAIR_W)
    else:  # side profile, one eye
        if shape == 'round':
            cv.set(9, 6, HAIR_W)
        elif shape == 'wide':
            cv.rect(9, 5, 1, 2, HAIR_W)
        else:
            cv.rect(8, 6, 2, 1, HAIR_W)
    return cv

def tile_dirt_dark():
    cv = C(16, 16)
    base = (52, 38, 28, 255)
    for y in range(16):
        for x in range(16):
            n = periodic_noise(x, y, 6.7) * 8
            c = shade(base, n)
            if (x * 7 + y * 11) % 13 == 0:
                c = shade(base, -18)
            elif (x * 3 + y * 5) % 17 == 0:
                c = (92, 86, 76, 255)      # small stone
            cv.set(x, y, c)
    return cv

for _sex in ('boy', 'girl'):
    for _direc in ('down', 'up', 'side'):
        for _f in range(3):
            hero_base(_sex, _direc, _f).save(f"hero_{_sex}_{_direc}_{_f}.png", 4)
for _style in ('short', 'long', 'ponytail', 'bun'):
    for _direc in ('down', 'up', 'side'):
        hair_overlay(_style, _direc).save(f"hair_{_style}_{_direc}.png", 4)
for _shape in ('round', 'wide', 'narrow'):
    for _direc in ('down', 'side'):
        eyes_overlay(_shape, _direc).save(f"eyes_{_shape}_{_direc}.png", 4)
tile_dirt_dark().save("tile_dirt_dark.png", 4)
print("chapter 2 done")

# ---------------- verify ----------------
from PIL import Image as _Im
import collections
files = sorted(os.listdir(OUT))
print(f"{len(files)} files in {OUT}")
for f in files:
    if not f.endswith(".png"):
        continue
    p = os.path.join(OUT, f)
    im = _Im.open(p)
    im.load()
    bbox = im.getbbox()
    alpha = im.getchannel("A")
    opaque = sum(1 for v in alpha.getdata() if v > 0)
    print(f"{f:22s} {im.size[0]}x{im.size[1]}  opaque_px={opaque}  bbox={bbox}")
