"""Write resize_reference.json: what Python's preprocessing makes of a test pattern, which resize.test.ts must match exactly.

Run it in the food-calorie-estimator project:
    .venv/Scripts/python <this file>
"""

import hashlib
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path.cwd()))
from src.recognize import preprocess

# Usual photos, very small and very thin ones, and sizes just around 256.
SIZES = [(512, 384), (384, 512), (4032, 3024), (255, 256), (256, 257), (1, 1), (75, 200), (227, 1000), (301, 299), (1280, 257)]
rows = []
for width, height in SIZES:
    x, y, c = np.meshgrid(np.arange(width), np.arange(height), np.arange(3))
    pattern = ((x * 7 + y * 13 + c * 50 + (x * y) % 31 * 5) & 255).astype(np.uint8)
    square = preprocess(Image.fromarray(pattern), 256, 224, [0] * 3, [1] * 3)[0].transpose(1, 2, 0)
    rows.append([width, height, hashlib.sha256(np.round(square * 255).astype(np.uint8).tobytes()).hexdigest()])
lines = ",\n".join(json.dumps(r) for r in rows)
Path(__file__).with_suffix(".json").write_text(f"[\n{lines}\n]\n", encoding="utf-8", newline="\n")
print(len(rows), "sizes")
