"""Count the results of evaluate.py and write evaluation.json for the page."""

import json
from pathlib import Path

HERE = Path(__file__).parent
rows = [row for file in sorted(HERE.glob("results-*.json")) for row in json.loads(file.read_text(encoding="utf-8"))]
assert len(rows) == 500, f"{len(rows)} of 500 posters"
# A poster without readable text gets no answer on the page, which counts as wrong here.
silent = sum(r["p"] is None for r in rows)
caught = sum(r["gambling"] == 1 and r["p"] is not None and r["p"] > 0.5 for r in rows)
false_alarms = sum(r["gambling"] == 0 and (r["p"] is None or r["p"] > 0.5) for r in rows)
summary = {"posters": len(rows), "gambling": sum(r["gambling"] for r in rows), "caught": caught, "false_alarms": false_alarms}
out = HERE.parents[1] / "src/components/online-gambling-poster-classification/evaluation.json"
out.write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
print(summary, "without text:", silent)
