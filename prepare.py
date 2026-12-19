"""Bake the four registered source images into a two-layer relief atlas."""
from pathlib import Path

import cv2 as cv
import numpy as np

root = Path(__file__).resolve().parent
output = root / "textures"
output.mkdir(exist_ok=True)
photo = cv.imread(str(root / "color.jpg"))
depth = cv.imread(str(root / "depth.png"), cv.IMREAD_GRAYSCALE)
overlay = cv.imread(str(root / "masks.png"))
assert photo.shape == overlay.shape == (768, 1024, 3) and depth.shape == (768, 1024)
y, x = np.indices(depth.shape, dtype=np.float32)


def polygon(points):
    return cv.fillPoly(np.zeros_like(depth), [np.int32(points)], 1).astype(bool)


def blur(a, radius):
    return cv.GaussianBlur(a.astype(np.float32), (0, 0), radius)


def save(name, image):
    assert cv.imwrite(str(output / name), np.clip(image, 0, 255).astype(np.uint8))


# Undo the photo contribution to SAM's 45% color overlay. Keep only the island.
tint = overlay[:, :, ::-1] - .55 * photo[:, :, ::-1]


def segment(rgb):
    return np.max(np.abs(tint - rgb), axis=2) < 1


_, components = cv.connectedComponents((~segment([62.7, 80.8, 32.8])).astype(np.uint8))
island = components == components[400, 400]
island[(y > 330) & (y < 520) & (x > 200) & (x < 800)] = True
island &= y < 708 - .498 * (x - 542)
island = cv.erode(island.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
# Keep the thin utility pole separate from the house across the canal.
gap = (x > 612) & (x < 662) & (y < 299)
pole = (np.abs(x - (641 - .065 * (y - 150))) < 3) & (y >= 150)
pole |= (x > 626) & (x < 654) & ((abs(y-165) < 2) | (abs(y-178) < 2))
tree = polygon([(611, 212), (618, 218), (616, 223), (625, 226), (622, 234),
                (632, 242), (627, 254), (618, 260), (616, 291), (611, 293)])
island[gap] = (pole | tree)[gap]
island |= np.hypot(x - 661, y - 252) < 8.5

# Separate the two near rooflines and porch so the alley can slide behind them.
alley = polygon([(351, 60), (672, 60), (653, 144), (658, 190), (649, 236),
                 (648, 270), (654, 296), (645, 301), (647, 325), (632, 346),
                 (609, 359), (626, 366), (625, 441), (610, 461), (675, 483),
                 (721, 502), (321, 502), (420, 440), (420, 219), (428, 207),
                 (424, 196), (352, 134)])
alley |= polygon([(633, 369), (660, 377), (659, 401), (632, 414)])
alley &= ~((np.hypot(x - 619, y - 378) < 8) | ((abs(x - 620) < 2) & (y > 360) & (y < 374)))
near = island & ~alley
far = island & alley
underlap = (cv.distanceTransform((~far).astype(np.uint8), cv.DIST_L2, 3) < 50) & near
underlap &= (y > 147 - .53 * (x - 367)) & ((x < 500) | (y > 294 + .32*(x-645)))
underlap &= (y < 502) & (x > 308)
back = cv.inpaint(photo, underlap.astype(np.uint8), 3, cv.INPAINT_NS)
# Extend the water under the porch with reflected patches of nearby water.
hidden_water = underlap & (x > 590) & (y > 315) & (y < 450)
back[hidden_water] = photo[(435 - (y % 29))[hidden_water].astype(int),
                           (620 - (x % 47))[hidden_water].astype(int)]
hidden_wall = underlap & (x < 420) & (y > 217) & (y < 420)
back[hidden_wall] = photo[y[hidden_wall].astype(int), (858 - x[hidden_wall]).astype(int)]


def relief(mask):
    # Normalize at cut edges so background depth never pulls the roof down.
    valid = mask & (depth > 54)
    return blur(depth * valid, 7) / np.maximum(.000001, blur(valid, 7))


# Regularize Depth Anything's softened corners against the visible wall planes.
def blend(a, b, weight):
    return a + (b - a) * np.clip(weight, 0, 1)


facade = np.where(x < 512, 205 - np.maximum((300-x)*.26, (x-300)*.38),
                  210 - np.maximum((805-x)*.24, (x-805)*.36))
facade -= .085 * (y - 230)
facade += .42 * np.minimum(0, y - 230 + .25 * np.minimum(abs(x-300), abs(x-805)))
front_z = blend(facade, relief(near), .26)
base = relief(island)
front_z = blend(front_z, base, (y - 431) / 55)
back_z = blend(relief(far), 122 + .14 * (y - 235) - .32 * (x - 440),
               (535 - x) / 85)
back_z = blend(back_z, 74, (x - 580) / 33)
back_z = blend(back_z, 104 + .14 * (y - 170), (428 - x) / 12)
back_z = blend(back_z, .69*y - 158, (y - 345 + .33*(x-625)) / 40)
back_z = blend(back_z, base, (y - 431) / 55)

# One channel controls both ripple strength and the three independent boat floats.
boats = segment([74.8, 63.5, 40.6]) | segment([96.7, 42.7, 10]) | segment([7.6, 102, 73])
boats = cv.morphologyEx(boats.astype(np.uint8), cv.MORPH_CLOSE, np.ones((5, 5), np.uint8))
boats = (boats > 0) & (y > 350) & (x > 320) & (x < 640)
assert all(boats[row, col] for row, col in [(480, 407), (491, 592), (382, 590)])
water = polygon([(310, 489), (460, 424), (500, 393), (546, 389), (621, 346),
                 (629, 353), (624, 442), (610, 463), (701, 493), (746, 501),
                 (542, 603), (318, 523)])
water &= ~polygon([(333, 511), (414, 485), (452, 498), (415, 519), (337, 531)])
water &= ~polygon([(649, 502), (693, 492), (717, 517), (663, 529)])
motion = blur(water, 2) * 120 * (1 - blur(boats, 3))
motion = np.maximum(motion, blur(cv.dilate(boats, np.ones((5, 5), np.uint8)), 1.2) * 255)


def atlas(front, rear):
    return np.concatenate([front, rear[:, 288:800]], axis=1)


def surface(z, mask):
    return cv.merge([motion, blur(mask, .65) * 255, z.astype(np.float32)])


overlap = cv.dilate(far.astype(np.uint8), np.ones((3, 3), np.uint8)) & near
save("surface.png", atlas(surface(front_z, near), surface(back_z, far | underlap | overlap)))
save("paint.webp", atlas(photo, back))

# Soft pools of light, individual lantern cores and backlit window openings.
spill, core, windows = np.zeros((3, *depth.shape), np.float32)
for cx, cy, r in [(317, 268, 8.7), (391, 245, 8), (324, 361, 8),
                  (391, 335, 8.5), (457, 321, 8), (661, 252, 8),
                  (790, 281, 9), (742, 410, 8), (619, 378, 6.5)]:
    d = np.hypot(x - cx, y - cy) / r
    core += np.clip((1.07 - d) * 9, 0, 1) * (1 - .34 * d)
    spill += .6 * np.exp(-d*d * .28) + .45 * np.exp(-d*d * .031)

for points in [
    [(225, 262), (246, 267), (246, 303), (225, 298)],
    [(339, 259), (345, 248), (362, 244), (361, 281), (339, 290)],
    [(330, 357), (350, 350), (349, 410), (331, 417)],
    [(363, 348), (384, 341), (384, 378), (363, 385)],
    [(458, 320), (481, 310), (480, 370), (458, 378)],
    [(536, 208), (541, 198), (550, 197), (550, 233), (536, 239)],
    [(562, 197), (568, 187), (577, 188), (577, 225), (562, 231)],
    [(585, 189), (590, 181), (599, 180), (599, 217), (585, 221)],
    [(560, 280), (577, 275), (577, 327), (560, 332)],
    [(722, 264), (747, 269), (747, 317), (722, 311)],
    [(766, 274), (779, 277), (779, 321), (766, 317)],
    [(839, 271), (847, 268), (847, 308), (839, 312)],
    [(715, 393), (740, 398), (740, 444), (715, 438)],
    [(829, 388), (842, 382), (842, 415), (829, 422)],
]:
    windows += polygon(points)

spill += .8 * blur(windows, 15)
light = cv.merge([blur(windows, .85), spill, core]) * 255
save("lights.png", atlas(light, light * (~underlap)[:, :, None]))

# Periodic noise for moving mist, fine water glints and film grain.
rng = np.random.default_rng(21)
noise = np.zeros((1024, 1024), np.float32)
for n in range(2, 11):
    tile = rng.normal(size=(2**n, 2**n)).astype(np.float32)
    u = np.arange(1024, dtype=np.float32) * (len(tile) / 1024)
    noise += cv.remap(tile, *np.meshgrid(u, u), cv.INTER_CUBIC,
                      borderMode=cv.BORDER_WRAP) * .68**(n - 2)
save("mist.webp", 128 + noise * 32)
