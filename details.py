"""Extract SAM component bounds and make tileable material maps for the walkable model."""
from pathlib import Path
import json

import cv2 as cv
import numpy as np

root = Path(__file__).resolve().parent
out = root / 'textures'
out.mkdir(exist_ok=True)
photo = cv.imread(str(root / 'color.jpg')).astype(float)
overlay = cv.imread(str(root / 'masks.png')).astype(float)
tint = overlay - .55 * photo
# Within one painted region the residual is constant to 8-bit rounding.
inside = (np.abs(tint[1:, 1:] - tint[1:, :-1]).max(2) < 1.1)
inside &= np.abs(tint[1:, 1:] - tint[:-1, 1:]).max(2) < 1.1
inside &= (overlay[1:, 1:] != photo[1:, 1:]).any(2)
_, _, stats, _ = cv.connectedComponentsWithStats(inside.astype('uint8'))
bounds = [[int(v) for v in row[:4]] for row in stats
          if row[4] > 24 and 95 < row[0] < 920 and row[1] < 700]
assert any(x < 406 < x+w and y < 466 < y+h for x, y, w, h in bounds)
(out / 'sam.json').write_text(json.dumps(bounds, separators=(',', ':')))

size = 768
rng = np.random.default_rng(43)
v, u = np.indices((size, size), dtype=np.float32) / size


def noise(width, height=None):
    height = height or width
    values = rng.standard_normal((height, width), dtype=np.float32)
    return cv.remap(values, u*width, v*height, cv.INTER_CUBIC, borderMode=cv.BORDER_WRAP)


def save(name, pixels):
    if pixels.ndim == 3:
        pixels = pixels[:, :, ::-1]
    assert cv.imwrite(str(out / f'{name}.jpg'), np.clip(pixels, 0, 255).astype('uint8'),
                      [cv.IMWRITE_JPEG_QUALITY, 91])


def mix(a, b, weight):
    t = np.clip(weight, 0, 1)[:, :, None]
    return a * (1 - t) + b * t


# Use the exposed plaster on the sunny gable, without projecting the baked windows.
ochre = np.percentile(photo[208:281, 860:881, ::-1], 75, axis=(0, 1))
grain = noise(size)
chips = noise(6)*.58 + noise(19)*.34 + noise(70)*.25 + noise(215)*.21 + grain*.17
wear = chips + (v**6 + (1-v)**9)*1.2 + .18*noise(63, 5)
wall = mix(ochre * [1.17, 1.1, .89], [230, 211, 169], (wear - .85)*4)
wall = mix(wall, [107, 101, 78], (wear - 1.22)*8)
wall = mix(wall, [81, 84, 52], v**11 + np.maximum(0, chips - 1.05)*.5)
save('lime', wall + (grain*8 + noise(110)*6 + noise(32)*5)[:, :, None])
save('mineral', 212 + 19*chips + grain*13 + noise(150)*9 - np.clip(chips-1, 0, 1)*85)
grain_y = (v + noise(5, 3)*.019 + noise(21, 8)*.002)*399
save('grain', 196 + noise(8, 103)*29 + noise(61, 510)*19 + np.sin(grain_y)*14 + grain*7)

waves = noise(11, 39) + noise(27, 95)*.53 + noise(59, 162)*.27
normal = np.stack([(np.roll(waves, 1, axis) - np.roll(waves, -1, axis))*.9
                   for axis in (1, 0)] + [np.ones_like(waves)], axis=2)
save('ripples', 127.5 + 127.5*normal/np.linalg.norm(normal, axis=2, keepdims=True))
