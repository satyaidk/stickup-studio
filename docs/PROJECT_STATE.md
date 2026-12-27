# Sticker Studio - 2026-12-24
M0 foundation done for local Windows development. M1 editor and local projects done for the exercised workflow. M2 masks, M3 borders, M4 PNG sizing done for tested fixtures. M5 in progress. Detection, manual rectangular extraction, single and A4 exterior SVG paths and layout are implemented. PDF, bleed, profiles and cutter calibration not started. M6 optional AI not started.
See HANDOFF.md for checks, risk and next actions. See decisions/001.md and API_CONTRACTS.md for implementation choices.
2026-12-24 editor update: local print cleanup, HD/4K PNG sizes, component refactor, four-edge cropping and rotation controls done. See EDITOR.md and HANDOFF.md. AI remains optional and unimplemented.
2026-12-24 Scoped edits and local deblur implemented. See HANDOFF and EDITOR for settings and verification.
2026-12-24 Batch progress and automatic smooth outlines implemented. M5 continues. See EDITOR for controls and HANDOFF for checks.
2026-12-24 Floating actions, editor clipboard and custom finished size implemented and verified. See HANDOFF.md.
2026-12-24 Repository layout consolidated: Next.js app and npm project files now live at root; Python image processing remains in services/. Local SQLite, artwork, and originals moved intact from apps/web/data to root data/. See HANDOFF.md for verified root commands and current working-tree state.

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

## 2026-12-26 Development audit and stabilization

Audited production baseline 076020f on branch codex/studio-development-audit. The [audit](DEVELOPMENT_AUDIT.md) inventories capabilities, records release gaps and orders the milestones. The [developer guide](DEVELOPMENT_GUIDE.md) covers setup, testing and print checks.

Standalone text now uses tight bounds with a transparent edge. Shape rendering is shared across base and layers. Existing saved PNGs stay in use. API POST accepts streamed bodies without Content-Length and cancels reads at the existing limits. No application dependencies, storage schema or hosting settings changed.

Verified with Node 24.22.3, Python 3.12.14 and repository-pinned runtime dependencies. npm run check passed 18 tests plus TypeScript and lint. npm run build passed. STUDIO_TEST_API=1 python -m pytest services -q passed 36 tests. The editor suite passed all ten scenarios and the recovery suite passed all six. Testing used local disposable storage.

Continue Phase 1 with scene transforms and saved-project lifecycle. Public multi-user hosting remains gated on authentication and ownership. Mixed-media silhouettes, paper variants and PDF remain implementation milestones.

## 2026-12-26 Editor orientation, project Trash and extraction

The development branch now supports horizontal and vertical sticker flips, recoverable project Trash and separation of up to four designs joined by narrow connections. Flips are editable, undoable and persisted. The renderer mirrors before rotation. Trash preserves asset files and archive history, and revision checks reject stale changes. Existing saved scan modes keep their prior behavior.

Checks passed in the production build against disposable local data. npm run check passed TypeScript, lint and 18 Node tests. npm run build passed. STUDIO_TEST_API=1 python -m pytest services -q passed 38 tests. Installed Chromium passed ten editor interaction scenarios and seven recovery scenarios, including mirrored artwork and Trash, and multi-sticker detection through A4 export.

No dependencies or environment settings were added. The changes are local. The audit retains the remaining work for richer composition, page formats, print-ready PDF and private project access.

## 2026-12-26 Composition, paper and production export

Photos can now be imported as editable design layers alongside text and shapes. The cutline supports an independent physical offset and an optional convex outline around multiple parts. Sheet paper supports A4, A5, A3, Letter and custom sizes, orientation and margins. Single-sticker and multipage PDF export preserve physical dimensions, and artwork SVG places raster artwork and vector cut paths in separate groups.

Verified the production build, TypeScript, lint, 18 Node tests and 40 Python tests including the live API test. Chromium passed ten existing editor scenarios, seven recovery scenarios and the new photo-layer and multipage PDF download scenario. pdfinfo independently reported two 792 × 612 point Letter landscape pages. The Node tests verified the 50 mm single-sticker PDF page box and Letter PNG and SVG dimensions.

The increment adds no runtime dependencies or environment variables. It remains on the development branch. Bleed, registration marks, vector PDF cutlines, wider cutter and print proofs, and private project access remain open.

## 2026-12-26 PDF finishing and image worker limits

Sheet PDF can apply separate 0–3 mm edge bleed, vector CutContour spot paths, and optional generic corner marks. Preflight accounts for page margins and sticker clearance. Print geometry and the saved project remain unchanged. Python image processing runs asynchronously with a bounded queue and a 45-second deadline that includes queue time.

Verified the production build, TypeScript, lint, 18 Node tests, 41 Python tests with the live API check, and 18 Chromium scenarios. PDF verification included a two-page Letter proof, preserved dimensions, corner marks on both pages and edge bleed only where there was artwork. The Node suite checked the cutline separation and the worker queue's overload and cancellation behavior.

The worker now depends on ReportLab 4.5.1. Existing project files remain compatible. Physical print and cutter proofs, cutter-specific registration, and private project access remain outstanding.

A local Docker smoke test also passed on Python 3.11 as UID 1000. It exercised design rendering, upload, a decorated PDF, project save and retrieval of the project and PNG asset after container replacement against the same disposable volume. The Cloud CA was mounted for build-time TLS verification. No Railway environment was changed.

## 2026-12-27 Private workspace access

Private mode uses browser HTTP Basic authentication with administrator-generated passwords. Each account has a separate project database, drafts, archives, Trash, source artwork, normalized images and worker directory. Unauthorized requests are rejected before file access. Required-auth deployments fail closed when account configuration is missing or invalid. The local mode and existing data format remain compatible.

Verified a production build, TypeScript and lint, 19 Node tests, 41 Python tests with the live API check, and 19 Chromium scenarios. In an isolated Docker container, two test accounts retained separate project and artwork access after container replacement. The private app and API returned no-store responses. No public deployment was configured or migrated.

See [Private workspaces](PRIVATE_WORKSPACES.md) for setup, password rotation and assigning a legacy shared library to its owner. Public staging verification and physical printer and cutter checks remain open.

## 2026-12-27 Release verification and staging readiness

The stage-bound release increment adds private workspace isolation, a readiness endpoint at /healthz that supports authenticated deployments, a repeatable release-check script, CI for stage and prod PRs, and a generated 50 mm print proof. The release checklist covers Railway staging, account migration, and physical printer and cutter proofing.

The production build, TypeScript, lint, 19 Node tests, 41 Python tests with the live API check, and 19 browser scenarios passed. Digital proof checks confirmed an A4 PDF page, a 591 × 591 PNG, a correctly sized SVG with one closed cutter path, and a PDF CutContour spot separation. A private Docker service passed readiness, owner export and isolation across container replacement.

Railway staging configuration, calibrated physical proofing, and device-specific registration remain open. No production or staging settings were changed.

## 2026-12-27 Responsive editor refresh

The editor now has a focused welcome screen, grouped desktop tools, clearer Save and Export actions, and a compact phone dock with an expandable tool list. Sticker properties surface dimensions and common edits first. The export dialog groups print, image and cutting options. Existing rendering, file formats, storage and physical dimensions are unchanged.

The release-check script passed the production build, TypeScript, lint, 19 Node tests, 41 Python tests with the live API check, and 20 Chromium scenarios. One additional touch scenario verified crop, properties, export and viewport fit at 320 × 568, 390 × 844 and 844 × 390. Desktop and mobile screens were also reviewed visually. This is responsive web work tested with Chromium emulation. Safari and physical devices remain untested.
