# Agent Core landing page

[Visit the Agent Core project showcase](https://trannamtrung1st.github.io/agent-core-landing/).

The `site/` directory contains the standalone page and its assets. Open `site/index.html` for a local preview or serve the directory with Python.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory site
```

## Tests

```sh
npm ci
npx playwright install chromium
npm test
```

To exercise a deployment, set `LANDING_TEST_URL` to its base URL with a trailing slash. GitHub Actions runs the tests and deploys `site/` to GitHub Pages on pushes to `main`. The workflow can also be run manually.

This repository is included as the `landing/` submodule in Agent Core. When a site change is ready, push the site commit here and update the submodule commit in Agent Core.
