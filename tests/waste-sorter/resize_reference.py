"""Writes resize_reference.json: what Python's preprocessing makes of a test pattern.

These are the independent expected values for edge-cases.test.ts. Run with the packages in requirements.txt of the waste-sorter repository:
    python tests/waste-sorter/resize_reference.py
"""
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image
from torchvision.transforms import v2

# Edge cases: one pixel, very thin, very long, just around 224, and a large photo.
SIZES = [(1, 1), (2, 3000), (3000, 2), (223, 224), (224, 225), (225, 224), (17, 4000), (5000, 3750), (800, 800)]
transform = v2.Compose([
    v2.Resize(224, interpolation=v2.InterpolationMode.BILINEAR, antialias=True),
    v2.CenterCrop(224),
])
rows = []
for width, height in SIZES:
    x, y, c = np.meshgrid(np.arange(width), np.arange(height), np.arange(3))
    pixels = ((x * 7 + y * 13 + c * 50 + (x * y) % 31 * 5) & 255).astype(np.uint8)
    result = np.asarray(transform(Image.fromarray(pixels)))
    assert result.shape == (224, 224, 3), (width, height, result.shape)
    rows.append([width, height, hashlib.sha256(result.tobytes()).hexdigest()])
target = Path(__file__).with_name("resize_reference.json")
target.write_text(json.dumps(rows, indent=1) + "\n", encoding="utf-8")
print(f"{len(rows)} fingerprints -> {target}")
