# Thailand Province Map Quiz

An interactive geography quiz for identifying all 77 provinces of Thailand, including Bangkok.

## Run locally

Open `index.html` in a modern browser, or serve this directory with any static web server. Browsers block `fetch` on `file://` pages, so serve the folder (for example `python3 -m http.server`).

The game downloads `data/map.json`, a compact build of `data/thailand-provinces.geojson` (every boundary point kept, about 75 KB compressed instead of 210 KB). After editing the GeoJSON run `node tools/build-map.js`.

## Tests

`node tests/e2e.js` runs browser tests on an emulated Android phone (needs [Playwright](https://playwright.dev) with Chromium).

## Geographic data and attribution

Province polygons are based on [GeoThai/boundaries](https://github.com/GeoThai/boundaries), specifically the `provinces.geojson` dataset at release `v2026.12.7` (77 province features, including Bangkok). The bundled copy is simplified for faster mobile loading and rendering while preserving all province features and identifiers. The source dataset is derived from OCHA COD-AB / Royal Thai Survey Department source lines and is published under **CC BY 3.0 IGO**. Attribution: **GeoThai, from OCHA COD-AB and the Royal Thai Survey Department**.

Province identifiers use the dataset's DOPA `code` property and names use `name_en`; the app validates that 77 unique province features load before enabling gameplay.

## Gameplay

- **Easy:** province name plus a regional clue.
- **Normal:** province name only.
- **Challenge:** identify all 77 provinces in a shuffled, no-repeat run.
- Each province allows three tries. Finding it on any try scores one point; after the third miss it is revealed and stays red.
- Map supports touch selection, pinch and button zoom, and drag-to-pan. Tapping a cluster of tiny provinces zooms in first.
- After a wrong answer the correct province is outlined.
- The results screen offers a map review, Play again and Main menu.

## Hosting

The project is deployed automatically to GitHub Pages whenever changes are pushed to `main`. Before the first deployment, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**. The workflow then publishes the repository root. After a successful Actions deployment, the game is available at:

`https://tarveritasoficial.github.io/ThaiInfoQuiz/`

You can also trigger a deployment manually from the repository's Actions tab using **Deploy Thailand Province Quiz**.

## Data note

Administrative boundaries are a simplified reference dataset. They are intended for educational gameplay, not cadastral or legal use.
