# 2026-12-24 - M5
Branch stage at 1b5ff9d with uncommitted editor, API, tests and docs changes. No commit or push made.
apps/web/app/Selection.tsx handles extraction and visual crops. Surface.tsx has four corner handles, stable scaling and immediate polygon previews. packing.ts protects page margins, rotation, borders and spacing. model.ts, page.tsx, style.css and api/[action]/route.ts integrate the workflow. Python regions.py and render.py detect, mask and trace.
Local development on Windows with Node 24, Python 3.11, Pillow, NumPy, OpenCV and pytest. From apps/web run npm.cmd run dev or npm.cmd run build then npm.cmd start. Browser http://127.0.0.1:3000. Optional STUDIO_DATA and STUDIO_PYTHON. SQLite and artwork under apps/web/data are local only.
Verification from apps/web: npm.cmd run check passed TypeScript, ESLint and four Node tests including routes.mjs and packing.mjs. npm.cmd run build passed. From root python -m pytest services -q --tb=short passed four and skipped the opt-in live test (STUDIO_TEST_API=1, prior loopback restriction). Ran node .cache/proof.mjs locally using existing template, checked 18 independent bounds and inspected PNG sheet and colored proof. Local script and user images excluded from Git. Added a new SQLite project Template - 18 editable stickers. Chrome confirmed library load, independent move, corner resize, single detection and extraction, Undo and restored saved state.
Remaining risks: tightly touching designs may merge, disconnected shapes may create several cuts, rectangular packing is conservative, preview processing can be slow for many borders. No physical print or cutter test.
Next:
1. Add more automated pointer and crop tests for Selection.tsx and Surface.tsx.
2. Add adjustable contour offset and cutter-specific calibration in regions.py.
3. Add PDF and bleed validation in render.py and tests.

## 2026-12-24 editor update
Same stage branch and 1b5ff9d base. Uncommitted changes include components/, editor.tsx, apiClient.ts, Enhance.tsx, geometry.ts, Surface.tsx, Selection.tsx, model.ts, styling, route, render.py, enhance.py and tests. See EDITOR.md for ownership. No new runtime packages or variables.
From apps/web npm.cmd run check passed TypeScript, ESLint and six Node tests. npm.cmd run build succeeded. python -m pytest ../../services -q --tb=short passed six with one opt-in live HTTP test skipped. Python and direct handler tests cover filters, alpha, sizing, PNG density, saved settings and SVG. Existing sticker rendered 3840 x 3772 at 35 mm width. Chrome reopened the saved sheet in a new tab, dragged to 45 degrees, undid to zero and verified the finished enhancement comparison. Left cleanup unapplied. Production restarted with npm.cmd start.
Next: add browser automation for edge drags in Selection.tsx, batch preview requests in apiClient.ts for performance, and validate print scale and cut offset with physical test media. Conventional filters cannot recreate absent source detail.
