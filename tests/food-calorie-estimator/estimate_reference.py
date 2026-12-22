"""Write estimate_reference.json: the API's calories and macros for every dish, which estimate.test.ts must match.

Run it again when the nutrition table or src/nutrition.py changes, in the food-calorie-estimator project:
    .venv/Scripts/python <this file>
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path.cwd()))
from src import nutrition

cases = []
for class_id, food in nutrition.load_foods().items():
    for grams in {0, 57.5, food.portion_g or 333.3}:
        e = nutrition.estimate(food, grams)
        cases.append({"class_id": class_id, "per_100g": food.per_100g, "grams": grams,
                      "expected": {"low": e["kcal_low"], "high": e["kcal_high"], "protein": e["protein_g"],
                                   "fat": e["fat_g"], "carbs": e["carb_g"]}})
cases.sort(key=lambda c: (c["class_id"], c["grams"]))
lines = ",\n".join(json.dumps(c) for c in cases)
Path(__file__).with_suffix(".json").write_text(f"[\n{lines}\n]\n", encoding="utf-8", newline="\n")
print(len(cases), "cases")
