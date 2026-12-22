"""Write parity/: 200 validation photos and Python's probabilities for them, for parity.e2e.ts. Not in git (dataset photos).

Run it in the food-calorie-estimator project, which needs the Food-101 zip:
    .venv/Scripts/python <this file>
"""

import json
import sys
import zipfile
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path.cwd()))
from src import evaluate101 as ev
from src import food101 as fd
from src.paths import MODELS
from src.recognize import Recognizer

out = Path(__file__).with_name("parity")
out.mkdir(exist_ok=True)
model = Recognizer(MODELS / "classifier.onnx")
ids = sorted(np.random.default_rng(0).choice(ev.photos("val"), 200, replace=False).tolist())
rows = []
with zipfile.ZipFile(fd.ZIP) as z:
    for i in ids:
        name = i.replace("/", "-") + ".jpg"
        (out / name).write_bytes(z.read(f"images/{i}.jpg"))
        rows.append({"file": name, "label": i.split("/")[0], "probabilities": model.probs(fd.read(z, i)).tolist()})
(out / "expected.json").write_text(json.dumps(rows), encoding="utf-8")
print(len(rows), "photos")
