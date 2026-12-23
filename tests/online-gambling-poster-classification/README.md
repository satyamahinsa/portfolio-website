# Online Gambling Poster Classification page tests

Tests of `src/components/online-gambling-poster-classification`. They have their own packages, so the site itself needs nothing extra. Run them from this folder:

```sh
npm install
npm test        # the reading steps against Python, and the page's answers, errors, and cleanup
npm run e2e     # uploads and problems in Edge, and the same answers as Python on 60 test posters
```

- `npm run e2e` needs the site on port 3010 (`npm run dev -- -p 3010` in the root folder). Set `SITE_URL` for another address. Screenshots go to `test-results/`.
- The comparison with Python needs the dataset and is skipped without the `results-*.json` of `evaluate.py`. The dataset shows real brands, so it is never copied here.
- `reference.json` holds Python's results for `npm test`. Write it again with `reference.py`.
- `react`, `react-dom`, and `lucide-react` in `package.json` must have the same versions as in the site.

## After a new training

Run these in this order. The Python files say what they need at the top.

| Script | Writes |
| --- | --- |
| `export_models.py` | `public/models/online-gambling-poster-classification/`: the text detector and reader of EasyOCR and the trained XLM-RoBERTa, small enough for a browser |
| `evaluate.py`, then `summarize.py` | `evaluation.json`: the results shown on the page, measured on the 500 test posters |
| `hero.mjs` | `heroPoster.json`: what the page's own reader finds on the poster at the top of the page |

`posters.html` holds the drawn posters: the one at the top of the page (`slot`, saved as `hero.webp`) and those in `posters/`, which only the tests use. `node hero.mjs --draw` draws them again.
