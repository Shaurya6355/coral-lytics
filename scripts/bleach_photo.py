# Make a "bleached" version of a colourful coral photo.
# Warm (coral) pixels are lifted to a pale, slightly blue-tinted white,
# keeping their texture. Blue water stays as it is.
import sys
import numpy as np
from PIL import Image, ImageFilter

src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(np.float32) / 255
r, g, b = a[..., 0], a[..., 1], a[..., 2]
L = 0.299 * r + 0.587 * g + 0.114 * b

# Coral mask: warm or neutral pixels (red at least near blue). Water is strongly blue.
warm = np.clip((r - b + 0.10) / 0.22, 0, 1)
# Fade in from the waterline so the surface stays untouched.
h = a.shape[0]
y = np.linspace(0, 1, h)[:, None]
depth = np.clip((y - 0.30) / 0.12, 0, 1)
m = warm * depth
mask = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))
m = np.asarray(mask).astype(np.float32)[..., None] / 255

# Bleached colour: brighter luminance with local contrast kept, tinted by the water.
Lb = 0.58 + 0.50 * L
Lb = np.clip(Lb, 0, 1)[..., None]
tint = np.array([0.90, 0.96, 1.00], dtype=np.float32)
bleached = np.clip(Lb * tint, 0, 1)

res = a * (1 - m) + bleached * m
Image.fromarray((res * 255).astype(np.uint8)).save(out, quality=86)
