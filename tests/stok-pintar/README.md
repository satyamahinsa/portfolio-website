# StokPintar page tests

Tests of `src/components/stok-pintar`. They have their own packages, so the site itself needs nothing extra. Run them from this folder:

```sh
npm install
npm test        # the order rule, monthly figures, and the dashboard's controls
```

- `react`, `react-dom`, and `lucide-react` in `package.json` must have the same versions as in the site.
- `src/components/stok-pintar/dashboard.json` is a copy of `reports/dashboard.json` in the [stok-pintar](https://github.com/satyamahinsa/stok-pintar) project, which writes it with SQL. Copy it again after a new export; do not edit it by hand.
