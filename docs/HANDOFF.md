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

## 2026-12-24 scoped effects
Same stage branch at 1b5ff9d, uncommitted. New scope.ts, ScopePicker, RingControls, previews.ts, detail.py and scope tests. Updated editor, canvas and layer selection, OutlinePanel, Enhance, geometry bounds, schemas, API and Python renderer. See EDITOR and API_CONTRACTS. No new setup.
apps/web npm.cmd run check passed 7 Node tests, lint and types. npm.cmd run build passed. After final limiter adjustment node --test tests/routes.mjs passed, root python -m pytest services -q --tb=short passed 8 with one opt-in HTTP test skipped. Local node .cache/batch.mjs checked 1/3/18 styles on saved sheet without writing to project. Visually inspected comparison and two printed rings. npm.cmd start running on 127.0.0.1:3000. UI selection gestures not browser-tested in this update.
Next: exercise multi-selection in browser, add visual regression fixtures for thin outlines, test calibration on physical media. Deconvolution is sensitive to source blur and does not reconstruct missing detail.

## 2026-12-24 batch progress and smooth contours
Stage at 1b5ff9d, changes uncommitted. Updated editor, previews, Feedback, Dialogs, ArrangePanel, OutlinePanel, Studio, regions and render. New BatchProgress.tsx, batch.css, curves.py, progress.mjs and test_curves.py. No additional environment or package requirements. See EDITOR.md for design and external references.
From apps/web npm.cmd run check passed TypeScript, lint and 9 tests. npm.cmd run build passed. Root python -m pytest services -q passed 11 with 1 opt-in HTTP test skipped. A4 regression in alpha_composite corrected and retested with node .cache/batch.mjs on 18 designs. Verified a static render of helper and 10/18 = 56 percent via React server rendering and inspected smooth-edge-proof.png. Motion timing not browser-tested. npm.cmd start restarted successfully.
Next: verify animated batch transitions on mobile, test dense art and physical cutter registration, evaluate preview cache memory on large projects. As before, no physical cut validation.

## 2026-12-24 context menu and finished size
Branch stage at 1b5ff9d, uncommitted work including StickerActions, CustomSize, sizing.ts and sizing.mjs. See EDITOR.md for controls. No new prerequisites. From apps/web npm.cmd run check passed lint, TypeScript and 11 tests. npm.cmd run build passed and npm.cmd start restarted. Root python -m pytest services -q passed 11, one opt-in HTTP test skipped. Chrome confirmed left and right clicks, 50 mm resize, Ctrl+C/V and undo. Original unsaved tab untouched. Copy is per-tab and sizing assumes the rectangular canvas before rotation. Next: test narrow mobile widths in sticker-actions.css, keyboard focus behavior in CustomSize.tsx and printer calibration in render.py.

## 2026-12-24 root layout
Moved the Next.js app, tests, npm manifests, and config files from apps/web to repository root. Moved apps/web/data intact to root data/ so SQLite projects, uploaded assets, and `.original` files remain available. Moved local ignored `.cache` and installed node_modules to root. Removed the empty apps directory and the old generated Next cache. Updated the image worker path in app/api/[action]/route.ts and root run instructions in AGENTS.md, CLAUDE.md, agent.md, ARCHITECTURE.md, and EDITOR.md.
Verified from repository root: `npm.cmd run check` passed TypeScript, ESLint, and all 11 Node tests; `npm.cmd run build` passed; `python -m pytest services` passed 12 and skipped 1 opt-in test. Root local run command: `npm.cmd run dev`; production: `npm.cmd run build` then `npm.cmd start`.
Current branch: stage at dc67bd7 before these uncommitted layout changes. No commit or push was made. Next: run `npm.cmd run dev` from root, open the local project library to confirm preserved projects, then commit the root layout change.

## 2026-12-24 M5 tooling
On stage at b7ba0fc, installed Leonxlnx/taste-skill bada7b7 by archive after clone timeout. Verified .agents/skills/design-taste-frontend/SKILL.md and 15 nested manifests. Copied codex-skills/skills/frontend-design (cd9f49a) to ~/.agents/skills/frontend-design and verified all seven file hashes. Removed the clean codex-skills/ clone after rechecking the installed files. Both skills are discoverable. Both docs modified and project skill untracked. No app, API or environment changes.
Root npm.cmd run check passed types, lint and 11 tests. npm.cmd run build passed. python -m pytest services passed 12 with one skipped. Checks repeated after cleanup. Next review the project skill, start npm.cmd run dev with existing Node and Python dependencies, then check preserved projects in the library (data/).
M5 follow-up on stage at b7ba0fc. Unstaged only the local design-taste-frontend skill. git check-ignore -v confirmed both the installed skill and root codex-skills/ clone are ignored. HEAD advanced to bc3f99c during checks and captured test-VjMu5N/ before test cleanup. Three tracked outputs now show as deleted. Include their removal with the new /test-??????/ rule and docs edits. Root npm.cmd run check and npm.cmd run build passed again. python -m pytest services passed 12 and skipped one.

## 2026-12-24 M5 editor UI audit
On stage at bc3f99c. Uncommitted changes in app/, including new app/studio.css, and docs. Existing .gitignore edits and test-VjMu5N deletions remain separate. Next regenerated next-env.d.ts during the build. No storage, pixel processing, physical unit, API or environment changes.
The single editor route now adapts its canvas, properties and tools to viewport size. See UI_AUDIT.md for findings and browser coverage. Root npm.cmd run check passed TypeScript, ESLint and 11 Node tests. npm.cmd run build passed. python -m pytest services passed 12 with one opt-in skip. With existing Node and Python dependencies run npm.cmd run dev from root. Next test touch handles in Surface.tsx and Selection.tsx on devices, verify real downloads from ExportPanel.tsx, then check printed measurements on A4.

## 2026-12-24 M5 multi-page A4 and extraction
Branch stage at bc3f99c. Uncommitted app, Python service, tests and docs changes, including new app/pages.ts, app/components/PageBar.tsx and tests/pages.mjs. Prior UI, .gitignore and test-VjMu5N deletions remain. No commit or push. See EDITOR.md and API_CONTRACTS.md for the page model, controls and scan modes. No new runtime settings. Run npm.cmd run dev at root with existing Node and Python dependencies.
Root npm.cmd run check passed TypeScript, lint and 13 Node tests. npm.cmd run build passed. python -m pytest services passed 16 with one skip. Generated fixtures covered pale art, close gutters, soft alpha, frame removal, JPEG and local crops. Chrome with isolated STUDIO_DATA verified a 450 px crop from 900 px halved 60 mm to 30 mm, twelve detections, eleven 85 mm stickers across two sheets, duplication, reorder, undo, redo, save, reopen and numbered PNG download. Final thumbnail and deletion checks passed on a separate browser run with simulated responses. Tested widths 320, 390, 568, 768, 851, 1024 and 1440. Cancel, confirm, last-page protection and undo verified.
Limits include touching artwork, patterned backgrounds, 2 MiB saved JSON, 50 items per page and active-page exports. Next validate real scanned art against services/image-service/test_regions.py, test touch crop and thumbnail controls on hardware, then check printed scale and registration from ExportPanel.tsx.

## 2026-12-24 M5 editor research and planning
Research only on stage at bc3f99c. New [research evidence](EDITOR_RESEARCH.md) and [proposed roadmap](EDITOR_ROADMAP.md) plus handoff additions are uncommitted. Existing app, service, tests, docs, .gitignore and generated test-file deletions remain separate. No application behavior, API, storage or environment changes in this phase. Next retains storage and Python processes pixels. No new dependencies. With existing Node and Python setup use npm.cmd run dev at root.
Compared published editor and print workflows. Chrome with intercepted API calls reproduced rename undo removing the upload, inconsistent selection deletion and Single hiding page context. Eight generated sheet probes exposed merged pairs, extra fragments and invisible white rims. These are synthetic results. User interviews, physical production checks and the proposed features remain outstanding.
Root npm.cmd run check passed TypeScript, lint and 13 Node tests. npm.cmd run build passed. python -m pytest services passed 16 with one opt-in skip. git diff --check passed with Windows line-ending warnings. Local links in both new documents resolve.
Next priorities when implementation resumes are to capture browser regression tests in tests/, agree selection and history behavior for app/editor.tsx and app/pages.ts, and prototype correction review for app/Selection.tsx against labeled examples in services/image-service/test_regions.py. See roadmap R1, R2 and S2.

## 2026-12-24 M5 editor reliability, first R1/R2 implementation
Branch stage at bc3f99c. Uncommitted app, tests and docs changes on top of prior pending UI, multi-page, service, research and .gitignore work and test-VjMu5N deletions. No commit or push. app/editor.tsx now records before/after project and selection snapshots. app/packing.ts, app/Surface.tsx, app/scope.ts and app/components/ handle group actions, blank-page paste, deselection, rename and focused sheet navigation. See EDITOR.md. No storage, pixel processing, API or physical-unit changes this phase.
At root npm.cmd run check passed types, ESLint and 14 Node tests. npm.cmd run build passed. python -m pytest services passed 16 with one opt-in skip. git diff --check passed with line-ending warnings. Three baseline browser failures reproduced before edits. All seven scenarios in node tests/browser/editor.cjs then passed with Chrome and cached Playwright on NODE_PATH. Browser probes used intercepted APIs and synthetic art. Layout inspected from 320 to 1440 px. Existing Node/Python setup and npm.cmd run dev from root remain sufficient. See TEST_PLAN.md for optional browser dependencies.
Remaining limits include fallback packing that may separate duplicates and no persistent draft recovery. Next verify group actions with physical touch and keyboard in tests/browser/editor.cjs, design R3 separate draft recovery in app/editor.tsx and app/api/[action]/route.ts, then prototype scan correction in app/Selection.tsx with labeled fixtures.

## R3 local recovery and save history | 2026-12-26

On stage at a474af0 plus an explicit SQLite rollback on revision conflict in app/api/[action]/route.ts. Next stores drafts and previous saves locally. Recovery and version history open independent copies. A failed draft write blocks project replacement until retry succeeds. No cloud backup or automatic version pruning.

Root verification passed with npm.cmd run check (TypeScript, lint, 14 Node tests), npm.cmd run build and python -m pytest services (16 passed, one skipped). Chrome passed all seven editor scenarios in node tests/browser/editor.cjs and the isolated SQLite flow in node tests/browser/recovery.cjs, including two-page reload, stale tab save as copy, history, failed writes, retry and project switching. Chrome required localhost access outside the sandbox. See TEST_PLAN.md for Playwright and NODE_PATH. Run npm.cmd run dev from root with existing Node and Python dependencies. No new configuration required.

Next label generated sheets in services/image-service tests, prototype split and merge corrections in app/Selection.tsx, then check group editing on physical touch hardware against tests/browser/editor.cjs.

## Extraction correction | 2026-12-26

On stage after R3, app/Selection.tsx supports adding missed boxes, updating batch bounds, splitting by percentage, joining two boxes and undoing corrections. Changing scan mode resets edits. The optional separate mode uses four-connected components in services/image-service/regions.py. Corrected boxes use sheet background removal or existing alpha in render.py. Originals and the chosen longest side in mm are preserved.

Root npm.cmd run check passed lint, types and 14 Node tests. npm.cmd run build passed. python -m pytest services passed 18 with one skipped. Generated tests cover exact corner contact and black on transparency. No browser or real scan validation of these new controls yet. Rectangles can include unrelated artwork. Start with npm.cmd run dev using existing Node and Python setup. No new configuration.
Next exercise the correction flow in tests/browser, add overlapping art fixtures in test_regions.py and support contour unions in render.py.

## Joined contours and selection preview | 2026-12-26

On stage, app/Selection.tsx previews selected outlines and joins detected pieces by saving the first region and up to 199 additional source boxes in joined. Python isolate combines their masks before cropping. PageBar uses cached outlines and Surface requests a rendered joined preview. Joining a manual box or splitting still produces rectangular corrections. Original assets and mm sizing remain intact.

Root npm.cmd run check passed TypeScript, lint and 14 Node tests. npm.cmd run build passed. python -m pytest services passed 19 with one skip, including a generated three-design sheet where the middle design stays transparent after joining the outer two. Chrome passed eight scenarios in tests/browser/editor.cjs with intercepted APIs including join, preview polygon count, split, undo and batch placement. git diff --check passed with line ending warnings. Run npm.cmd run dev with existing Node and Python setup.
Next exercise real scan uploads through tests/browser, retain masks across splits in app/Selection.tsx and test touching artwork in services/image-service/test_regions.py.

## Precision extraction | 2026-12-26

Stage after joined contours. app/Selection.tsx supports adding and redrawing freehand shapes. Straight splits retain detected, joined or lasso masks under the crop. app/model.ts stores normalized lasso points. Python render.py masks source alpha before brush strokes. Optional bridge scan mode in regions.py assigns original ink to two substantial cores separated by erosion.

Root npm.cmd run check passed TypeScript, lint and 14 Node tests. npm.cmd run build passed. python -m pytest services passed 21 with one skip, including pixel comparisons for joined splits, bridge coverage and partial alpha. Chrome passed eight intercepted scenarios in tests/browser/editor.cjs and both production flows in tests/browser/recovery.cjs. The new test uploaded a generated connected pair, scanned it, traced and split one shape, checked saved data in isolated SQLite, then requested a successful A4 render. Use npm.cmd run dev from root with the existing Node and Python setup. Browser prerequisites in TEST_PLAN.md.

Limitations include narrow waists that can look like two designs, manual joins marked whole box, and freehand loops retaining paper inside the outline. Next validate physical scans in services/image-service/test_regions.py, support unions of corrected pieces in render.py and exercise touch drawing in tests/browser.

## Background and edge refinement | 2026-12-26

Stage after precision extraction. MaskPanel and Surface support picking connected colors, trimming and feathering edges, brush radius and softness, a live stroke overlay and before/after on the same crop. Next saves optional mask settings in the project. Python cutout applies color samples within the crop, then refines edges before applying individual brush strokes. Restore uses original alpha. No new dependencies or environment settings. Start with npm.cmd run dev from root.

Root npm.cmd run check passed TypeScript, lint and 14 Node tests. npm.cmd run build passed. python -m pytest services passed 23 with one skipped. Chrome passed eight editor scenarios with intercepted APIs and three production scenarios against temporary SQLite in tests/browser/recovery.cjs. The new mask check verified saved settings and compared transparency at three locations in the canvas preview and individual PNG. Python tests cover enclosed colors, alpha barriers, crop bounds, edge trimming, feathering, soft erase, restore and original file integrity.

Generated art only. Color picking uses a fixed tolerance, not semantic object recognition. Next check rotated crops on touch hardware in tests/browser, evaluate actual paper shadows in services/image-service/test_background.py and improve mask feedback for complex backgrounds in app/components/MaskPanel.tsx.

## A4 layers and alignment | 2026-12-26

Stage. app/components/LayersPanel.tsx and app/editor.tsx now support names, locking, visibility, page-local grouping, independent group copies, Ctrl/Cmd+G and Shift to ungroup. app/packing.ts aligns rotated print bounds to margins or selection and distributes three or more units. Locked, hidden and grouped stickers remain fixed during auto-arrange. Hidden artwork reserves space. Next filters hidden items before Python renders the A4 PNG or SVG. See EDITOR.md. Start with npm.cmd run dev from root, no new configuration.

Root npm.cmd run check passed types, lint and 15 Node tests including geometry and hidden-layer export comparisons. npm.cmd run build passed. python -m pytest services passed 23 with one skip. Chrome passed nine editor scenarios with intercepted APIs. Three production flows passed in tests/browser/recovery.cjs. The fourth initially timed out matching a layer label containing group text, then passed in isolation after targeting the accessible checkbox name. Reopening via SQLite retained name, position, lock, visibility and group selection.

Groups have one level. Physical touch and print output remain unverified. Next check narrow-screen controls in app/components/LayersPanel.tsx, add live snapping guides in app/Surface.tsx and cover group moves across pages in tests/browser/editor.cjs.

## A4 precision placement | 2026-12-26

Stage after layers. app/packing.ts snaps rotated selection bounds to visible art, minimum spacing, page center, print margins and visible custom guides within five screen pixels. Arrange provides exact center coordinates, snap controls, ruler visibility and page-specific guides. app/components/Rulers.tsx supports click placement. app/pages.ts carries guides into new and duplicated sheets. View toggles are session settings. No new environment variables. Run npm.cmd run dev from root with existing Node and Python setup.

Root npm.cmd run check passed TypeScript, lint and 17 Node tests including byte comparisons of guided and unguided PNG and SVG output. npm.cmd run build passed. python -m pytest services passed 23 with one skip. Chrome passed ten intercepted editor scenarios including ruler placement, snapping, Alt bypass and undo. Four production scenarios passed against temporary SQLite, including a 55.25 mm guide on a blank second page preserved through recovery and saving a copy. Browser prerequisites are in TEST_PLAN.md.

Physical touch and print alignment remain unverified. Next check narrow screens in app/components/ArrangePanel.tsx, add drag repositioning for guides in app/components/Rulers.tsx and cover multi-page group transfers in tests/browser/editor.cjs.

## Editable text and shape stickers | 2026-12-26

Stage after precision placement. The new Design tool and welcome action open app/components/DesignDialog.tsx. Next validates design metadata and owns storage. services/image-service/design.py renders text or six shapes with optional lettering. Applying the preview stores a new immutable PNG plus editable settings. Updating preserves longest side, rotation and outline, resets masks and crops, and can be undone. Start with npm.cmd run dev from root. No new environment variables. Font rendering expects local Arial, Georgia and Courier New or their DejaVu fallbacks. See EDITOR.md and API_CONTRACTS.md.

Root npm.cmd run check passed lint, types and 17 Node tests. npm.cmd run build passed. python -m pytest services passed 32 with one skip. Nine new Python cases check type bounds and shape silhouettes. Chrome passed ten editor scenarios and all five production flows. The design flow used a 320 px viewport, accented multiline text, a 45 mm seal, save, reopen, edit, undo and A4 rendering with a plain star. An initial mask comparison sampled the original before preview completion. Waiting for the brush response and displayed image fixed the timing and the full production suite passed.

One text block and shape per sticker. Glyph coverage varies by installed font. Physical print and touch behavior remain unverified. Next cover missing glyph feedback in services/image-service/design.py, add reusable palettes in app/components/DesignDialog.tsx and plan multi-element composition in app/model.ts.

## Layered sticker composition | 2026-12-26

Stage after fa29aef. DesignDialog supports a base and up to 12 extra layers, placement, opacity, visibility, reordering, duplication, uppercase and lettering outlines. Three preset palettes and automatic project colors are available. Optional fields in app/model.ts preserve old projects. Python design.py composites within the base frame. See EDITOR.md and API_CONTRACTS.md. Run npm.cmd run dev from root with existing Node, Python and font prerequisites. No new configuration.

Root npm.cmd run check passed types, lint and 17 Node tests. npm.cmd run build passed locally. python -m pytest services passed 34 with one skip. Chrome passed ten editor scenarios and six production scenarios using temporary SQLite. The 320 px layered workflow reopened the saved composition, verified project colors and compared all decoded pixels of saved artwork against a fresh render.

Verified origin/prod 919e744 matches the pre-change stage tree and contains app and package.json at root. Vercel reported an obsolete apps/web root before build. No authenticated dashboard access, no remote setting change or deployment. Clear Root Directory in Vercel project settings and redeploy. Local SQLite and Python subprocess hosting still need production validation.

Extra elements use the rectangular base frame and can extend beyond rounded silhouettes. Sheet undo reverts a whole design update. Next add per-layer history and direct selection in app/components/DesignDialog.tsx, then test glyph fallback in services/image-service/test_design.py.

## Follow-up after deployment repair

Resume the next design phase with direct canvas element selection, draggable resize handles, per-layer undo and redo, and advanced text styling. Start in app/components/DesignDialog.tsx, app/model.ts and services/image-service/design.py. Preserve editable compositions and test pointer and keyboard editing.

## Vercel dependency repair | 2026-12-26

The newer prod 919e744 log reached npm install, superseding the earlier root-directory blocker. npm 11.21.1 reproduced Invalid Version with that commit's lockfile using npm install --dry-run --ignore-scripts --no-fund --no-audit --prefer-offline --os=linux --cpu=x64 --libc=glibc. The same command passed after replacing only package-lock.json. Registry regeneration repaired 28 incomplete optional Sharp and unrs-resolver entries and removed an extraneous external PostCSS path. Existing valid pinned versions are unchanged. A clean npm ci targeting Linux x64 glibc with scripts disabled installed 391 packages on Windows.

Root npm.cmd run check passed TypeScript, lint and 17 Node tests. npm.cmd run build passed. python -m pytest services passed 34 with one skip. No new environment variables. Use npm.cmd run dev at root. The fix is local on stage. Production needs the corrected package-lock.json and a new deployment. Verify runtime support for SQLite persistence and Python image processing separately. Resume the design follow-up above after deployment.

## Serverless uploads
Vercel and Lambda default to the OS temporary directory under stickup-studio. STUDIO_DATA overrides this and must be writable. Temporary uploads and SQLite records are instance-local and can disappear on cold starts. Use a persistent writable volume on a stateful host for durable saves. Serverless imports use Sharp. Design, extraction and exports still require the Python worker.

Verified upload, original bytes, PNG retrieval and drafts with an unwritable working directory and no Python executable. Local Next production HTTP round trips passed for generated JPEG and PNG sheets. The existing Node suite passed plus the separate serverless regression. The unchanged Python suite had 30 passes, one skip and five design failures involving text bounds, outlines and composition.

## Python deployment
See DEPLOYMENT.md for the single-container Next.js and Python setup with a Docker volume. The Node suite passed 18 tests. Local production requests exercised design, upload, detection, preview, single and sheet PNG, and SVG cutlines. The serverless-only configuration still lacks a Python runtime. Existing design test failures listed above remain separate from packaging.

## Railway readiness and upload history

PRs #4, #6 and #8 changed error reporting, handling of missing Content-Length and trailing slashes. The confirmed EROFS failure occurred before decoding. PR #10 changed serverless storage and import. PR #11 packages Python, fonts and persistent storage for the complete editor. The local Docker run generated text artwork, imported it, detected regions, returned previews, PNGs and SVG, and retrieved artwork after container replacement.

Follow the [Railway guide](RAILWAY.md) for branch selection, volume ownership, deployment checks, backups and rollback. Stage includes the Dockerfile as of d59cd95. Deploy from stage until the Docker changes reach prod. Railway itself has not been verified. The Docker workflow does not resolve the five previously recorded Python design test failures.

## 2026-12-26 Railway public link and storage
Production stickup-studio is public at https://stickup-studio-production.up.railway.app with no login, so the project library is shared with anyone who has the link. A volume is mounted at /data. RAILWAY_RUN_UID=0 is set and left on because the new volume is root-owned, so the app runs as root; this differs from the temporary override in RAILWAY.md. Verified through the public URL: home page 200, one 8x8 PNG upload 200 (leaves a test asset), project list 200. Python tools, persistence across a redeploy and volume backups were not checked. Next: add authentication, then restore the non-root user.

## 2026-12-26 Phase 0 audit and first Phase 1 reliability fix

Feature branch codex/studio-development-audit is based on prod 076020f. See [audit](DEVELOPMENT_AUDIT.md) and [guide](DEVELOPMENT_GUIDE.md). Changes are limited to the bounded API body reader, standalone text bounds, shared design raster code, test coverage and documentation. Existing design data and storage formats are compatible. No runtime dependencies were added.

Verification from the root with the Python virtual environment active:

- npm run check passed TypeScript, lint and 18 Node tests.
- npm run build passed.
- STUDIO_TEST_API=1 python -m pytest services -q passed 36 tests against a local production build.
- node tests/browser/editor.cjs passed ten subtests and the parent test. node tests/browser/recovery.cjs passed six tests with the installed Chromium. Both used disposable server storage.

Finish Phase 1 with flip behavior, transform consistency and saved-project lifecycle. Verify production volume permissions and access before introducing real user data. Release still requires unified mixed-media silhouettes, configurable paper and print-ready PDF. Railway production was outside this validation run.

## 2026-12-26 Phase 1 editor reliability and Phase 2 extraction increment

Branch codex/studio-development-audit extends the audit commit d50f557. See API_CONTRACTS.md for orientation, the additive project_trash table and revision rules, and the new bridge-multi scan mode. EDITOR.md and DEVELOPMENT_GUIDE.md cover use and verification. Existing saved crops, masks and scan modes retain their source coordinate system.

Verified with the repository's Python environment active and `STUDIO_DATA` pointing to a disposable directory. `npm run check` passed TypeScript, lint and 18 Node tests. `npm run build` passed. `STUDIO_TEST_API=1 python -m pytest services -q` passed 38 tests. With `STUDIO_BROWSER_EXECUTABLE=/usr/bin/chromium` and Playwright available, `node tests/browser/editor.cjs` passed ten scenarios and `node tests/browser/recovery.cjs` passed seven. No suite failures or skips in this final run.

Next priorities are broader real-scan fixtures and worker cancellation, editable mixed-media composition with unified silhouette geometry, then configurable pages and dimension-verified PDF. Public release still requires project ownership and deployment verification. This increment has no new environment variables and remains local for review.

## 2026-12-26 Phase 3–5 composition and print increment

Development branch codex/studio-development-audit extends e5023e3. Read DEVELOPMENT_AUDIT.md, API_CONTRACTS.md and PRINT_SPEC.md for the feature status and contract. Photos retain asset references and layer controls. Offset and convex cut geometry affect the cut guide and SVG, while printed artwork keeps its original silhouette. The optional project paper setting applies to all pages. Legacy projects retain A4 with a 5 mm margin.

With the local virtual environment active, npm run check passed type checking, lint and 18 Node tests. npm run build passed. STUDIO_TEST_API=1 python -m pytest services -q passed 40 tests against disposable production storage. node tests/browser/editor.cjs passed ten interaction scenarios. node tests/browser/recovery.cjs passed the seven existing tests. The new photo and PDF case passed on rerun after the test was corrected to read the downloaded file. PDF dimensions were checked with pdfinfo and the route integration suite. Refer to DEVELOPMENT_GUIDE.md for browser setup and reproduction.

Next work is independent bleed and PDF registration marks, proofing with real printers and cutter software, and private multi-user storage plus deployment verification. No runtime configuration changed. This increment uses the existing virtual environment and npm start setup and has no new dependencies.

## 2026-12-26 Phase 5 finishing and Phase 6 deployment checks

Branch codex/studio-development-audit extends 3fd210f. See PRINT_SPEC.md and API_CONTRACTS.md for PDF options, page clearance and the CutContour spot separation. ReportLab 4.5.1 is pinned in the existing worker requirements. No frontend dependency, environment setting, or storage schema was added. The bounded worker implementation is in app/imageWorker.ts.

From the root with the virtual environment active, npm run check passed TypeScript, lint and 18 Node tests, and npm run build passed. STUDIO_TEST_API=1 python -m pytest services -q passed 41 tests against disposable production storage. The Chromium editor and recovery suites passed ten and eight scenarios. pdfinfo and raster proofing verified two Letter pages, corner marks and bleed. The Node suite verified queue overload, cancellation and recovery.

The Docker build initially lacked trust for Cloud HTTPS package downloads. A session-only BuildKit CA mount preserved TLS verification and the build passed without changing the repository Dockerfile. A network-isolated container running as UID 1000 rendered text, imported artwork, saved a project and exported a decorated PDF. A replacement container read the project and normalized artwork from the same disposable volume. Railway and physical equipment were outside this verification run.

Next priorities are account ownership and authorization for public projects, calibrated print and cutter proofing, and cutter-specific registration modes. This increment remains on the local development branch.

## 2026-12-27 Phase 6 private workspaces

The local codex/private-workspaces branch starts from stage at 45a21a5. The entry page challenges through proxy.ts and each API handler authorizes storage through app/workspaceAccess.ts. With STUDIO_REQUIRE_AUTH=1, an absent or invalid STUDIO_ACCOUNTS setting returns 503. When configured, credentials select one account's directory. Set STUDIO_DATA to the usual persistent volume. Account digests and passwords are managed separately from that volume. No application dependencies changed.

With the existing virtual environment active, npm run check passed TypeScript, lint and 19 Node tests. npm run build passed. STUDIO_TEST_API=1 python -m pytest services -q passed 41 tests against disposable production storage. Chromium passed ten editor scenarios and nine recovery scenarios including sign-in and library isolation. A non-root Docker smoke test confirmed the login challenge, private cache policy, owner PDF access and account isolation across container replacement. The container build used the session CA as a build secret. See DEVELOPMENT_GUIDE.md and PRIVATE_WORKSPACES.md for setup and verification.

Next, validate private mode on Railway staging with disposable accounts and a backup before assigning any legacy library. Then run an actual-size printer proof and confirm CutContour and registration behavior on the intended cutter. No Railway settings changed, and this increment remains local until a PR is requested.

## 2026-12-27 Stage release PR preparation

The codex/private-workspaces branch contains the private workspace commit e848f65 and the release verification changes. /healthz checks configuration and storage without exposing account data or requiring sign-in. Set Railway's health check to /healthz. The GitHub workflow runs scripts/release-check.sh and publishes a disposable 50 mm proof for the physical checks in RELEASE_CHECKLIST.md. No application dependencies were added.

Verified with the existing virtual environment and Chromium active. bash scripts/release-check.sh passed npm run check, npm run build, 41 Python tests with the live API flag, ten editor scenarios and nine recovery scenarios. npm run check also passed the updated readiness assertions for 19 total Node tests. A non-root Docker build and disposable volume replacement confirmed readiness, private sign-in, owner export and cross-account isolation. The Cloud build mounted its CA as a BuildKit secret. The digital print proof dimensions and spot separation were checked independently.

For staging, deploy stage with STUDIO_REQUIRE_AUTH=1, STUDIO_ACCOUNTS and the usual writable STUDIO_DATA volume. No Railway credentials or staging deployment were available in the current workspace. Verify staging over HTTPS and perform physical printer and cutter checks before promoting. Use the device's documented registration workflow if generic marks do not apply.

## 2026-12-27 Desktop and mobile workspace redesign

The local codex/responsive-studio-ui branch starts from stage at 4847258. Welcome, Header, ToolRail, Workspace, Inspector and ExportPanel carry the workflow changes. studio-shell.css styles the responsive shell while retaining the existing editor dialogs and production logic. The [UI audit](UI_AUDIT.md) describes the behavior and coverage. No dependencies or environment settings changed.

With the existing Python environment and Chromium available, bash scripts/release-check.sh passed TypeScript, lint, 19 Node tests, the production build, 41 Python tests with the live API check, ten editor scenarios and ten recovery and touch scenarios. The touch test verifies that a small portrait screen keeps key actions reachable and that landscape still supports the properties panel. Desktop and mobile screenshots were captured locally. No deployment was changed.

Next UI checks are native Safari and Android touch behavior, virtual keyboards and screen-reader navigation. Railway staging and physical printer and cutter verification remain separate release tasks.
