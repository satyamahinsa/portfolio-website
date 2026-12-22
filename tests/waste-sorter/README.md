# Waste Sorter page tests

Tests of `src/components/waste-sorter`. They have their own packages, so the site itself needs nothing extra. Run them from this folder:

```sh
npm install
npm test        # throw physics, photo resizing, predictions, file checks, result panel, unusual inputs
npm run e2e     # both modes in Edge, unusual files, privacy, and 200 photos compared with Python
node speed.mjs  # how long one photo takes on this device
node shots.mjs <folder>   # screenshots for a visual check
```

- All commands except `npm test` need the site running on port 3000 (`npm run dev` in the root folder). Set `SITE_URL` for another address.
- The comparison with Python, the timing, and the screenshots use 200 validation photos that are not in git. They come from `stage4_outputs.zip` of the [waste-sorter](https://github.com/satyamahinsa/waste-sorter) repository. Put them in `parity/` here, or set `PARITY_DIR`. Without them, the tests that need them are skipped.
