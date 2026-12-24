## 12. Quality, security, and testing

### Image-processing tests
- Transparent PNG with one object.
- Transparent PNG with multiple disconnected objects.
- Flat white and flat coloured backgrounds.
- Dark object on dark background and light object on light background.
- Soft shadows, holes, thin strokes, hair/fur-like edges.
- Two touching or overlapping stickers.
- Very large image and decompression-bomb-like input.
- EXIF-rotated JPEG.
- Corrupt file and mismatched extension/MIME type.

### Print tests
- mm/inch conversion and rounding.
- 300 PPI pixel calculation for individual sticker sizes and A4/A5/Letter sheets.
- Effective PPI warning after resize and after AI upscale.
- Bleed extends beyond cutline; safe area stays inside cutline.
- Cutline is closed, separate from artwork, and has the configured stroke/spot-colour metadata.
- PDF page dimensions match the selected physical sheet size.
- PNG transparency is preserved.
- SVG contains valid paths and has no broken references.

### Editor tests
- Upload, select, transform, layer order, duplicate, delete, undo/redo.
- Save, reload, and maintain object dimensions/positions.
- Export matches editor geometry at real physical dimensions.
- Large exports fail gracefully with a useful error rather than a blank image.

### Security and reliability
- Validate decoded image dimensions and size limits on server.
- Sanitize SVG before accepting or reusing it; do not inject untrusted SVG into the DOM.
- Prevent path traversal and arbitrary filesystem reads.
- Use safe temporary-file handling and cleanup.
- Do not expose local service ports or unrestricted CORS in a deployed environment.
- Avoid logging uploaded image contents or personal metadata unnecessarily.
- Add clear error handling and cancellation for processing jobs.


## Phase 1 Chrome regressions
Run npm.cmd run dev at repository root. With Chrome installed and Playwright resolvable from Node, run node tests/browser/editor.cjs in a second terminal. STUDIO_URL overrides the default http://127.0.0.1:3000 and CHROME_CHANNEL selects another installed Chromium channel. The script intercepts API calls and uses the welcome illustration for a synthetic upload. It tests frontend interactions separately from tests/routes.mjs, which exercises local storage and Python. Browser tests are separate from npm.cmd run check.

After npm.cmd run build, run node tests/browser/recovery.cjs with Playwright resolvable and Chrome installed. It starts an isolated production server on a random localhost port using a temporary STUDIO_DATA folder. It covers recovery after reload, separate copies, version history, stale-tab conflicts, draft retry and project switch failures. tests/routes.mjs also tests sequencing and conditional discard.
