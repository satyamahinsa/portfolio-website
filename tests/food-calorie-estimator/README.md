# Food Calorie Estimator page tests

Tests of `src/components/food-calorie-estimator`. They have their own packages, so the site itself needs nothing extra. Run them from this folder:

```sh
npm install
npm test        # calorie math and photo resizing against Python, portions, guesses, errors, privacy, and the scan pause
npm run e2e     # upload, scan, and edit in Edge on phone and desktop sizes, and the same answers as Python on 200 photos
```

- `npm run e2e` needs the site on port 3000 (`npm run dev` in the root folder). Set `SITE_URL` for another address. Screenshots go to `test-results/`.
- The end-to-end tests use Food-101 photos that are not in git, and are skipped without them. `sample.jpg` is one food photo; notebook 05 of the food-calorie-estimator project writes one to `data/processed/sample.jpg`. `parity.py` writes the 200 photos.
- `estimate_reference.json` and `resize_reference.json` hold Python's results. Write them again with the scripts of the same name after a change to the nutrition table or to `src/recognize.py`.
- Set `PROJECT_DIR` to the food-calorie-estimator project to also check that the copied files below are up to date.
- `react`, `react-dom`, and `lucide-react` in `package.json` must have the same versions as in the site.

The page uses four files of the project. Copy them together; do not edit them by hand.

| In the project | In this repo |
| --- | --- |
| `models/classifier.onnx` | `public/models/food-calorie-estimator/model.onnx` |
| `models/classifier.json` | `public/models/food-calorie-estimator/model.json` |
| `data/nutrition/foods.json` | `src/components/food-calorie-estimator/foods.json` |
| `reports/evaluation.json` | `src/components/food-calorie-estimator/evaluation.json` |
