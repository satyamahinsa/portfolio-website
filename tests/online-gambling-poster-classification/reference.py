"""Write reference.json: what the Python tools make of a few texts and shapes, for reading.test.ts.

    python reference.py <project folder>
"""

import json
import sys
from pathlib import Path

import numpy as np
from easyocr.craft_utils import getDetBoxes
from easyocr.utils import group_text_box
from PIL import Image

sys.dont_write_bytecode = True
sys.path.insert(0, sys.argv[1])
from modules.text_preprocessing import clean_text  # noqa: E402

TEXTS = [
    "SITUS SL0T GACORRI hari ini! Bomus new member 100%",
    "Kunjungi https://example.com/promo atau www.example.org sekarang",
    "daftar di contoh.xyz, bukan contoh.id. Info 0812-0000-0000",
    "Ｆｕｌｌ ｗｉｄｔｈ ½ ﬁne a 1ok 10k x2y",
    "Café déjà-vu contoh.comé",
    "  \n\t  ",
    "100 % !!! 7",
]
# Rectangles on a map of 200 x 120 cells: x, y, width, height, and by how much each row moves right (a tilt).
SHAPES = [(10, 10, 40, 9, 0), (58, 10, 30, 9, 0), (12, 40, 60, 14, 0), (150, 42, 30, 12, 0), (30, 75, 50, 8, 1), (120, 90, 3, 2, 0)]


def maps():
    letters = np.zeros((120, 200), np.float32)
    for x, y, w, h, tilt in SHAPES:
        for row in range(h):
            letters[y + row, x + row * tilt : x + row * tilt + w] = 0.9
    return letters


letters = maps()
words, _, _ = getDetBoxes(letters.copy(), np.zeros_like(letters), 0.5, 0.4, 0.4)
words = [np.array(w * 2).astype(np.int32) for w in words]  # the map has half the size of the picture
flat, tilted = group_text_box([w.reshape(-1) for w in words], 0.1, 0.5, 0.5, 0.5, 0.1, True)
gray = np.random.default_rng(1).integers(0, 256, (12, 17), np.uint8)
reference = {
    "clean": [{"text": t, "clean": clean_text(t)} for t in TEXTS],
    "shapes": SHAPES,
    "words": [w.tolist() for w in words],
    "flat": [[int(v) for v in b] for b in flat],
    "tilted": [[[float(v) for v in p] for p in b] for b in tilted],
    "gray": {"width": 17, "height": 12, "data": gray.ravel().tolist()},
    "resized": {"width": 31, "height": 8, "data": np.asarray(Image.fromarray(gray).resize((31, 8), Image.BICUBIC)).ravel().tolist()},
}
Path(__file__).with_name("reference.json").write_text(json.dumps(reference, ensure_ascii=False) + "\n", encoding="utf-8")
