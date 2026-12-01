# Development checks

From the project folder, with Node.js installed:

```sh
node test.js
node test-adaptive.js
node test-simulation-parity.js
```

The optional browser smoke test requires Python and Playwright with Chromium.
It inlines the local scripts and styles because file URL navigation was blocked in the development environment.
It tests the Classic interface, Adaptive confirmations, undo, conflicting responses, validation,
expansion approval and rejection, precision collisions, percentages and mobile layout.

```sh
pip install playwright
python -m playwright install chromium
python tests/browser-smoke.py
```

To use an installed Chromium executable instead, set the `CHROMIUM_PATH` environment variable.
No dependencies are needed to use the website itself. These checks do not establish real-world
accuracy or verify GitHub Pages deployment.
