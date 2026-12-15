# Research Articles in Astroinformatics

A static, responsive literature catalogue generated from `../InvestigationPMS.xlsx`.

The site contains 101 numbered article records and the tracker’s ten columns: No., Title, Link, Research Questions, Targets, Data, Method, Experimental Results, Limitations, and Further Research. Empty tracker cells are labeled as not recorded. Category labels, including PMS, support browsing and are inferred from each record’s title and investigation text; they are not classifications reported by the papers.

To preview locally, open `index.html` directly or run `python3 -m http.server 8000` in this folder and open `http://localhost:8000`. The page reads `papers-data.js` so it also works when opened as a local `file://` page. `papers.json` is the editable data copy; regenerate `papers-data.js` after changing it.

To publish on GitHub Pages, push this folder as a repository root (or place these files at your repository root), then choose **Deploy from a branch** and the root folder in the repository’s Pages settings. No build step or API key is required.
