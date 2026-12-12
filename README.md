# Thailand Province Map Quiz

An interactive geography quiz for identifying all 77 provinces of Thailand, including Bangkok.

## Run locally

Open `index.html` in a modern browser, or serve this directory with any static web server. The map boundary file is loaded from a pinned GeoThai release CDN, so an internet connection is required to load the map.

## Geographic data and attribution

Province polygons are loaded from [GeoThai/boundaries](https://github.com/GeoThai/boundaries), specifically `provinces.geojson` (77 province features, including Bangkok). The dataset is derived from OCHA COD-AB / Royal Thai Survey Department source lines and is published under **CC BY 3.0 IGO**. The app pins release `v2026.12.7` so map geometry does not silently change. Attribution: **GeoThai, from OCHA COD-AB and the Royal Thai Survey Department**.

Province identifiers use the dataset's DOPA `code` property and names use `name_en`; the app validates that 77 unique province features load before enabling gameplay.

## Gameplay

- **Easy:** province name plus a regional clue.
- **Normal:** province name only.
- **Challenge:** identify all 77 provinces in a shuffled, no-repeat run.
- Correct answers award one point. Incorrect answers are recorded without subtracting points.
- Map supports touch selection, drag-to-pan and zoom controls.

## Hosting

The project is deployed automatically to GitHub Pages whenever changes are pushed to `main`. Before the first deployment, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**. The workflow then publishes the repository root. After a successful Actions deployment, the game is available at:

`https://tarveritasoficial.github.io/ThaiInfoQuiz/`

You can also trigger a deployment manually from the repository's Actions tab using **Deploy Thailand Province Quiz**.

## Data note

Administrative boundaries are a simplified reference dataset. They are intended for educational gameplay, not cadastral or legal use.
