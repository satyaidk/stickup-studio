# Develop and verify StickUp Studio

The [development audit](DEVELOPMENT_AUDIT.md) tracks current capabilities and the work remaining before release.

## Run locally

Use Node 24, Python 3.11 or a compatible newer interpreter, and DejaVu fonts on Linux. From the repository root in Bash, run:

```sh
npm ci
python -m venv .cache/venv
source .cache/venv/bin/activate
python -m pip install -r services/image-service/requirements.txt pytest
npm run dev
```

Open `http://127.0.0.1:3000`. For a disposable library, start the server with `STUDIO_DATA="$(mktemp -d)" npm run dev`. For normal local use, SQLite and artwork are saved under the repository's ignored `data/` directory. Set `STUDIO_PYTHON` to an absolute interpreter path if the server's PATH does not contain the virtual environment.

## Verify changes

- Run `npm run check` with the virtual environment active. It runs TypeScript, ESLint and the Node tests, including routes that invoke Python.
- Run `npm run build` and `python -m pytest services -q`. To include the live API regression, run `STUDIO_TEST_API=1 python -m pytest services -q` with a disposable server on port 3000.
- Run `node --test tests/browser/editor.cjs tests/browser/recovery.cjs` with Playwright available to Node and Chrome installed. The interaction suite uses the running server. The recovery suite starts its own isolated server from the production build. Set `STUDIO_BROWSER_EXECUTABLE` to an absolute path to a compatible installed Chromium if using the system browser.
- For a manual print check, import a transparent square, set its dimensions to 50 × 50 mm, select 300 PPI and download the PNG. Verify 591 × 591 pixels and inspect transparent corners with a rounded or circular silhouette. Export its SVG and verify the millimetre dimensions and separate closed cut path.
- For a project recovery check, flip an uploaded sticker, save and reopen it, then move the saved project to Trash and restore it. Check that the saved orientation and asset remain available.
- For an extraction check, use a sheet with several designs joined by thin connections. Select **Split narrow connections**, inspect the boundaries, correct one selection, and render the saved sheet.
- For a design regression check, create Text only artwork with an outline. Add it to the editor, save, reopen and edit it again. Check that the text stays editable and the original saved PNG remains available.

For a multipage print check, select Letter landscape under Print settings, add a second page, then select Download all pages as PDF. Verify that each page is 792 × 612 points and print at actual size. For an SVG check, export a two-part sticker using its convex cutline and offset. The combined SVG should contain an Artwork group and a single closed path under CutContour.

For persistent hosting, follow the [deployment instructions](DEPLOYMENT.md) and [Railway guide](RAILWAY.md). Restrict access to trusted users while project storage is shared.

Reinstall the worker requirements after updating to a build with PDF finishing. The worker uses pinned ReportLab for PDF vector paths, spot colors and corner marks. The BSD-licensed package supports the container's Python 3.11 and adds no browser code.

For a print finishing check, enable cutlines and corner marks in PDF print options and choose 1 mm bleed on a well-spaced sheet. Inspect the PDF at actual size, check the CutContour spot separation, and confirm the bleed and marks do not overlap other stickers. Check that export rejects a sheet with insufficient clearance.

For an isolated sign-in check, follow [Private workspaces](PRIVATE_WORKSPACES.md) using a disposable data directory. Start one server with two provisioned accounts, save an image project in one browser profile, then open Studio in a separate profile with the other account. The second profile should see its own library and should be unable to open the first account's project or artwork by ID.

On Linux or macOS, run `bash scripts/release-check.sh` with Python, pytest and Playwright available. It runs the production checks and starts a disposable server at a free loopback port for the live and browser suites. The release workflow repeats these checks on PRs to stage and prod. Run `python scripts/make-print-proof.py .cache/print-proof` to generate the equipment proof in a new directory. See the [release checklist](RELEASE_CHECKLIST.md) for the device checks.
