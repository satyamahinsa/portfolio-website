"""Write public/models/online-gambling-poster-classification/ from the models of the desktop app.

Needs the online-gambling-poster-classification project with its trained model, and:
    pip install easyocr transformers onnx onnxruntime
    python export_models.py <project folder>

- detector.onnx and reader.onnx are EasyOCR's own models (CRAFT and latin_g2). Their weights are stored in 8 bits.
- classifier.onnx.* is the fine-tuned XLM-RoBERTa in 4 bits. Cleaned text only has a to z and 0 to 9, so word pieces with
  other characters can never occur and are left out. It is cut into pieces because Cloudflare serves files up to 25 MiB.
"""

import hashlib
import json
import re
import sys
import tempfile
from pathlib import Path

import easyocr
import numpy as np
import onnx
import torch
from onnx import helper, numpy_helper
from onnxruntime.quantization import QuantFormat
from onnxruntime.quantization.matmul_nbits_quantizer import DefaultWeightOnlyQuantConfig, MatMulNBitsQuantizer
from transformers import AutoConfig, XLMRobertaForSequenceClassification, XLMRobertaTokenizerFast

PROJECT = Path(sys.argv[1])
OUT = Path(__file__).parents[2] / "public/models/online-gambling-poster-classification"
PIECE = 24_000_000
CANVAS = 480  # the longest side of the picture the detector sees
work = Path(tempfile.mkdtemp())


def export(module, example, name, inputs, outputs, axes):
    module.eval()
    torch.onnx.export(module, example, str(work / name), opset_version=17, input_names=inputs, output_names=outputs, dynamic_axes=axes, dynamo=False)
    return onnx.load(work / name)


def store_in_8_bits(model):
    """The runtime turns the weights back into decimals, so only the download gets smaller."""
    graph = model.graph
    users = {name: (node.op_type) for node in graph.node for name in node.input}
    nodes = []
    for tensor in list(graph.initializer):
        weights = numpy_helper.to_array(tensor)
        axis = {"Conv": 0, "MatMul": weights.ndim - 1, "LSTM": 1}.get(users[tensor.name])
        if weights.dtype != np.float32 or weights.size < 2048 or weights.ndim < 2 or axis is None:
            continue
        scale = np.maximum(np.abs(weights).max(axis=tuple(i for i in range(weights.ndim) if i != axis)), 1e-9) / 127
        shape = [-1 if i == axis else 1 for i in range(weights.ndim)]
        small = np.clip(np.round(weights / scale.reshape(shape)), -127, 127).astype(np.int8)
        parts = [f"{tensor.name}_{part}" for part in ("weights", "scale", "zero")]
        graph.initializer.remove(tensor)
        graph.initializer.extend(numpy_helper.from_array(a, n) for a, n in zip((small, scale.astype(np.float32), np.zeros_like(scale, np.int8)), parts))
        nodes.append(helper.make_node("DequantizeLinear", parts, [tensor.name], axis=axis))
    for i, node in enumerate(nodes):
        graph.node.insert(i, node)
    onnx.checker.check_model(model)
    return model


def pack_word_table(model, block=32):
    """Store the word table in 4 bits with standard operations only: the browser's runtime has no 4-bit table lookup of its own."""
    graph = model.graph
    table = next(t for t in graph.initializer if t.name.endswith("word_embeddings.weight"))
    node = next(n for n in graph.node if n.op_type == "Gather" and n.input[0] == table.name)
    weights = numpy_helper.to_array(table)
    rows, width = weights.shape
    blocks = weights.reshape(rows, width // block, block)
    largest = np.take_along_axis(blocks, np.abs(blocks).argmax(2)[..., None], 2)
    scale = np.where(largest == 0, 1, largest / -8).astype(np.float32)
    codes = (np.clip(np.round(blocks / scale), -8, 7) + 8).astype(np.uint8).reshape(rows, width)
    constants = {
        "table_codes": codes[:, ::2] | codes[:, 1::2] << 4,
        "table_scale": scale,
        "table_four": np.array(4, np.uint8),
        "table_eight": np.array(8, np.float32),
        "table_last": np.array([-1], np.int64),
        "table_blocks": np.array([0, 0, width // block, block], np.int64),
        "table_width": np.array([0, 0, width], np.int64),
    }
    make = helper.make_node
    nodes = [
        make("Gather", ["table_codes", node.input[1]], ["t_pairs"]),
        make("BitShift", ["t_pairs", "table_four"], ["t_up"], direction="LEFT"),
        make("BitShift", ["t_up", "table_four"], ["t_even"], direction="RIGHT"),
        make("BitShift", ["t_pairs", "table_four"], ["t_odd"], direction="RIGHT"),
        make("Unsqueeze", ["t_even", "table_last"], ["t_even1"]),
        make("Unsqueeze", ["t_odd", "table_last"], ["t_odd1"]),
        make("Concat", ["t_even1", "t_odd1"], ["t_codes"], axis=-1),
        make("Reshape", ["t_codes", "table_blocks"], ["t_blocks"]),
        make("Cast", ["t_blocks"], ["t_float"], to=onnx.TensorProto.FLOAT),
        make("Sub", ["t_float", "table_eight"], ["t_signed"]),
        make("Gather", ["table_scale", node.input[1]], ["t_scale"]),
        make("Mul", ["t_signed", "t_scale"], ["t_values"]),
        make("Reshape", ["t_values", "table_width"], [node.output[0]]),
    ]
    at = list(graph.node).index(node)
    graph.node.remove(node)
    graph.initializer.remove(table)
    for i, new in enumerate(nodes):
        graph.node.insert(at + i, new)
    graph.initializer.extend(numpy_helper.from_array(value, name) for name, value in constants.items())
    return model


class Detector(torch.nn.Module):
    def __init__(self, craft):
        super().__init__()
        self.craft = craft

    def forward(self, image):
        return self.craft(image)[0]


class Reader(torch.nn.Module):
    def __init__(self, network):
        super().__init__()
        self.network = network

    def forward(self, image):
        # The mean replaces AdaptiveAvgPool2d((None, 1)), which can't be exported for lines of any width.
        features = self.network.FeatureExtraction(image).permute(0, 3, 1, 2).mean(3)
        return self.network.Prediction(self.network.SequenceModeling(features).contiguous())


class Classifier(torch.nn.Module):
    def __init__(self, model):
        super().__init__()
        self.model = model

    def forward(self, ids):  # one text at a time, so nothing is padded
        return self.model(input_ids=ids, attention_mask=torch.ones_like(ids)).logits.softmax(1)[:, 1]


ocr = easyocr.Reader(["id", "en"], gpu=False, verbose=False, quantize=False)
detector = store_in_8_bits(
    export(Detector(ocr.detector), torch.randn(1, 3, 320, 256), "detector.onnx", ["image"], ["maps"], {"image": {2: "h", 3: "w"}, "maps": {1: "h2", 2: "w2"}})
)
reader = store_in_8_bits(
    export(Reader(ocr.recognizer), torch.randn(1, 1, 64, 320), "reader.onnx", ["image"], ["scores"], {"image": {3: "w"}, "scores": {1: "steps"}})
)

pieces = json.loads(XLMRobertaTokenizerFast.from_pretrained("xlm-roberta-base").backend_tokenizer.to_str())["model"]["vocab"]
kept = [0, 1, 2, 3] + [i for i, (piece, _) in enumerate(pieces) if i > 3 and re.fullmatch("▁?[a-z0-9]*", piece)]
model = XLMRobertaForSequenceClassification(AutoConfig.from_pretrained("xlm-roberta-base", num_labels=2, attn_implementation="eager"))
model.load_state_dict(torch.load(PROJECT / "models/best_xlm_roberta_optuna_20.pt", map_location="cpu", weights_only=True))
words = torch.nn.Embedding(len(kept), model.config.hidden_size, padding_idx=1)
words.weight.data = model.roberta.embeddings.word_embeddings.weight.data[kept].clone()
model.roberta.embeddings.word_embeddings = words
large = export(Classifier(model), torch.tensor([[0, *range(50, 70), 2]]), "classifier.onnx", ["ids"], ["p"], {"ids": {1: "tokens"}})
settings = DefaultWeightOnlyQuantConfig(
    block_size=32, is_symmetric=True, accuracy_level=4, quant_format=QuantFormat.QOperator
)
quantizer = MatMulNBitsQuantizer(pack_word_table(large), algo_config=settings)
quantizer.process()

contents = {
    "detector": ("detector.onnx", detector.SerializeToString()),
    "reader": ("reader.onnx", reader.SerializeToString()),
    "classifier": ("classifier.onnx", quantizer.model.model.SerializeToString()),
    "vocabulary": ("vocabulary.txt", "\n".join(f"{pieces[i][0]} {pieces[i][1]:.6g}" for i in kept[4:]).encode()),
}
OUT.mkdir(parents=True, exist_ok=True)
files = {}
for part, (name, data) in contents.items():
    cuts = [data[i : i + PIECE] for i in range(0, len(data), PIECE)]
    names = [name] if len(cuts) == 1 else [f"{name}.{i + 1}" for i in range(len(cuts))]
    for piece_name, cut in zip(names, cuts):
        (OUT / piece_name).write_bytes(cut)
    files[part] = {"names": names, "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}
    print(part, names, round(len(data) / 1e6, 1), "MB")
metadata = {
    "canvas": CANVAS,
    "mean": [0.485, 0.456, 0.406],
    "std": [0.229, 0.224, 0.225],
    "characters": ocr.character,
    "allowed": "".join(sorted(set(ocr.character) & set(ocr.lang_char))),
    "files": files,
}
(OUT / "model.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2), encoding="utf-8")
