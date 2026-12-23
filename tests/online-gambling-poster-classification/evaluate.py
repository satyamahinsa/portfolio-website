"""Measure the models of the page on the 500 test posters and write results-*.json. summarize.py turns them into evaluation.json.

    python evaluate.py <project folder> <dataset folder> <csv with the extracted text> 0/3
    (the same with 1/3 and 2/3, at the same time to be quicker)
    python summarize.py

The split is the one the model was trained with. The steps are EasyOCR's own code, with the page's ONNX models inside.
"""

import csv
import json
import sys
from pathlib import Path

import cv2
import easyocr
import numpy as np
import onnxruntime as ort
import torch
from easyocr.craft_utils import adjustResultCoordinates, getDetBoxes
from easyocr.imgproc import normalizeMeanVariance, resize_aspect_ratio
from sklearn.model_selection import train_test_split

HERE = Path(__file__).parent
MODELS = HERE.parents[1] / "public/models/online-gambling-poster-classification"
project, dataset, table = map(Path, sys.argv[1:4])
part, parts = (int(v) for v in sys.argv[4].split("/"))  # to share the work between processes
sys.dont_write_bytecode = True
sys.path.insert(0, str(project))
from modules.text_preprocessing import clean_text  # noqa: E402

meta = json.loads((MODELS / "model.json").read_text(encoding="utf-8"))
options = ort.SessionOptions()
options.intra_op_num_threads = 3


def session(name):
    return ort.InferenceSession(b"".join((MODELS / f).read_bytes() for f in meta["files"][name]["names"]), options)


detector, reader, classifier = map(session, ("detector", "reader", "classifier"))
pieces = {}
for i, line in enumerate((MODELS / "vocabulary.txt").read_text(encoding="utf-8").split("\n")):
    piece, score = line.split(" ")
    pieces[piece] = (i + 4, float(score))


def tokens(text):
    ids = []
    for word in text.split():
        word = "▁" + word
        best = [(0.0, 0, 3)] + [(-1e9, 0, 3)] * len(word)
        for end in range(1, len(word) + 1):
            for start in range(max(0, end - 20), end):
                piece = pieces.get(word[start:end])
                if piece and best[start][0] + piece[1] > best[end][0]:
                    best[end] = (best[start][0] + piece[1], start, piece[0])
        end, own = len(word), []
        while end:
            own.append(best[end][2])
            end = best[end][1]
        ids += own[::-1]
    return [0, *ids[:126], 2]


class PageReader(torch.nn.Module):
    def forward(self, image, _):
        return torch.from_numpy(reader.run(None, {"image": image.numpy()})[0])


def find(_, image, canvas_size, **settings):
    small, ratio, _ = resize_aspect_ratio(image, canvas_size, cv2.INTER_LINEAR, 1.0)
    maps = detector.run(None, {"image": normalizeMeanVariance(small).transpose(2, 0, 1)[None]})[0][0]
    boxes, _, _ = getDetBoxes(maps[:, :, 0].copy(), maps[:, :, 1].copy(), settings["text_threshold"], settings["link_threshold"], settings["low_text"])
    return [[np.array(box).astype(np.int32).reshape(-1) for box in adjustResultCoordinates(boxes, 1 / ratio, 1 / ratio)]]


torch.set_num_threads(2)
ocr = easyocr.Reader(["id", "en"], gpu=False, verbose=False)
ocr.recognizer = PageReader()
ocr.get_textbox = find

rows = list(csv.DictReader(table.open(encoding="utf-8")))
labels = [int(r["label"]) for r in rows]
_, held = train_test_split(range(len(rows)), test_size=0.2, stratify=labels, random_state=42)
_, test = train_test_split(held, test_size=0.5, stratify=[labels[i] for i in held], random_state=42)

results = []
for i in test[part::parts]:
    file = dataset / f"iklan_{rows[i]['category']}" / rows[i]["filename"]
    lines = ocr.readtext(str(file), canvas_size=meta["canvas"], min_size=50, contrast_ths=0.05, adjust_contrast=0.7, text_threshold=0.5)
    text = clean_text(" ".join(line[1] for line in lines))
    p = float(classifier.run(None, {"ids": np.array([tokens(text)], np.int64)})[0][0]) if text else None
    results.append({"file": str(file), "gambling": labels[i], "text": text, "p": p})
(HERE / f"results-{part}.json").write_text(json.dumps(results), encoding="utf-8")
print(len(results), "posters")
