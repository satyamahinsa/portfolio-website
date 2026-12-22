# Food Calorie Estimator page tests

Tests of `src/components/food-calorie-estimator`. They have their own packages, so the site itself needs nothing extra. Run them from this folder:

```sh
npm install
npm test        # calorie math against the API, portions, guesses, errors, privacy, and the scan pause
npm run e2e     # upload, scan, and edit in Edge, on phone and desktop sizes
```

- `npm run e2e` needs the site on port 3000 (`npm run dev` in the root folder) and the estimator API on port 7860. Set `SITE_URL` for another site address. Screenshots go to `test-results/`.
- To start the API, run this in the food-calorie-estimator project: `.venv/Scripts/python -m uvicorn backend.app.main:app --port 7860 --no-access-log`
- The end-to-end test uploads one photo that is not in git. Put a food photo here as `sample.jpg`, or set `SAMPLE_PHOTO`. Notebook 05 of the project writes one to `data/processed/sample.jpg`. Without a photo, the test is skipped.
- `estimate_reference.json` holds the API's results for all 101 dishes. After a change to the nutrition table, write it again with `estimate_reference.py`.
- Set `PROJECT_DIR` to the food-calorie-estimator project to also check that `evaluation.json` is up to date. Without it, that test is skipped.
- `react`, `react-dom`, and `lucide-react` in `package.json` must have the same versions as in the site.

The model numbers on the page come from `evaluation.json`, which notebook 05 writes to `reports/` in the project. Copy the file; do not type numbers by hand.
