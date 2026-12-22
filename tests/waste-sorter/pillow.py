"""Prints the fingerprints used in resize.test.ts.

Needs the package versions in requirements.txt of the
waste-sorter repository.
"""
import hashlib

import numpy as np
from PIL import Image
from torchvision.transforms import v2

SIZE = 224
SIZES = [(640, 480), (480, 640), (4032, 3024), (75, 200), (224, 224),
         (225, 1000), (301, 299), (1000, 227), (100, 90)]

# The evaluation preprocessing of notebooks 02 and 04, without the
# normalization.
transform = v2.Compose([
    v2.Resize(SIZE, interpolation=v2.InterpolationMode.BILINEAR,
              antialias=True),
    v2.CenterCrop(SIZE),
])
for width, height in SIZES:
    # The same test pattern as in resize.test.ts.
    x, y, c = np.meshgrid(np.arange(width), np.arange(height), np.arange(3))
    pixels = ((x * 7 + y * 13 + c * 50 + (x * y) % 31 * 5) & 255)
    result = np.asarray(transform(Image.fromarray(pixels.astype(np.uint8))))
    fingerprint = hashlib.sha256(result.tobytes()).hexdigest()
    print(f'  [{width}, {height}, "{fingerprint}"],')
