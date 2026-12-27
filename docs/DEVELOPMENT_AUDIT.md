# StickUp Studio development audit

Baseline: `prod` at `076020f`, audited 2026-12-26. The checkout contains no README. Read AGENTS.md and CLAUDE.md for repository rules, and use the API, editor, print, deployment and Railway guides alongside the source. Historical handoff entries capture earlier builds and deployments.

## Architecture at the baseline

| Area | Current implementation |
| --- | --- |
| Editor | Next.js 16, React 19, TypeScript, CSS and Lucide. The editor provider coordinates the DOM workspace, pointer handling, selection and document history. Canvas and Surface render HTML images and overlays. DesignDialog edits a separate layered design spec. |
| Data | Zod v1 schemas in app/model.ts. UUIDs identify assets, sticker placements, groups and projects. The active sheet lives at the root and inactive sheets live in otherPages. Imported bytes and normalized PNGs are separate files. Design edits store a new PNG plus the editable spec. |
| Service | app/api/[action]/route.ts validates and dispatches requests. Next manages SQLite and artwork files. The local Python worker reads JSON or an asset ID on stdin, uses Pillow, OpenCV and NumPy, and returns JSON, PNG or SVG. Sharp provides a second upload path on serverless hosts. |
| Coordinates | Placements and dimensions use millimetres with center anchors. Crops and manual masks use normalized fractions. Detection uses oriented source pixels. Python raster scale is PPI / 25.4. SVG declares mm with a pixel-space viewBox. The DOM uses CSS pixels and zoom. PDF points do not yet exist in this pipeline. |
| Hosting | Docker and Compose bundle Node 24, Python 3.11 and fonts. Railway uses one service and a persistent /data volume. The repository records public deployment as root and a shared library. Actual deployed state and restart persistence require current verification. |

## Feature inventory at the baseline

IMPLEMENTED refers to the specified subset supported by source and automated checks. PARTIALLY IMPLEMENTED means the broader product requirement still has gaps.

| Area | Status | Evidence and gaps |
| --- | --- | --- |
| PNG, JPEG and WebP import | IMPLEMENTED | File picker/drop paths, byte and pixel limits, EXIF normalization, alpha, immutable originals and normalized PNG. Route, worker and serverless tests cover import and retrieval. |
| Editor transforms and history | PARTIALLY IMPLEMENTED | Selection, drag, rotate, crop, resize, duplication, removal, zoom and undo/redo exist. Geometry and browser tests cover basic behavior. Horizontal/vertical flip and full pointer, keyboard and touch parity are missing or unverified. |
| Background and mask editing | PARTIALLY IMPLEMENTED | Background estimation, sample-based color removal, erasing, restoration, trim and feather. Background tests cover controlled inputs. Hair, translucent edges and difficult photographs need broader fixtures. |
| Visible artwork borders | PARTIALLY IMPLEMENTED | Alpha-based border and second outer ring with independent color and thickness. Preview/render tests exist. Inner outline and generic shape clipping are missing. |
| Machine cutline | PARTIALLY IMPLEMENTED | Separate proof overlay and downloadable closed SVG paths. Contour tests cover smooth curves, corners and disconnected parts. No independent physical offset, minimum gap validation or die-cut/kiss-cut production modes. |
| Sticker extraction | PARTIALLY IMPLEMENTED | Auto/background and alpha scan modes, bridge and component separation, joined regions, adjustable boxes, lasso, selected preview and mask corrections. Tests exercise gradients, transparent sources, touching contours and intervening artwork. Invalid detections remain possible on real scans. |
| Editable text and shapes | BROKEN | Existing tests reproduce full-size padding on text-only art, missing exact outline color and a contradictory square transparency expectation. Duplicated raster paths and same-frame rotation clipping need attention. |
| Mixed media composition | PARTIALLY IMPLEMENTED | Persists a text/shape base and up to 12 editable overlays. Imported image layers, stable layer IDs, free workspace bounds, local transform history and unified silhouette for separated objects are missing. |
| Sheet layout | PARTIALLY IMPLEMENTED | A4 portrait, multiple editable pages, alignment, guides, spacing and automatic packing. Placement tests exercise bounds and group geometry. A3, A5, Letter, custom dimensions, landscape, adjustable margins and independent bleed/safe zones are missing. |
| Quality and enhancement | PARTIALLY IMPLEMENTED | Effective source PPI, configurable target, compare preview, noise reduction, sharpening, deblur and HD/4K resampling. Brightness, contrast and color controls are missing. |
| PNG production export | IMPLEMENTED | Single sticker and active A4 page. Integration checks cover 50 mm at 300 PPI (591 px), A4 raster size and transparency. Check external printer handling of PNG density separately. |
| Artwork SVG | NOT IMPLEMENTED | SVG is currently machine geometry only. |
| Print PDF | NOT IMPLEMENTED | No PDF route or exporter, PDF page sizing, multipage output or registration marks. |
| Export preflight | PARTIALLY IMPLEMENTED | Effective PPI guidance, page overlap/clearance checks and worker output caps. No full asset, bleed, cutline and per-page physical validation report. |
| Project persistence and recovery | PARTIALLY IMPLEMENTED | Save/open, rename through save, save a copy, draft autosave, revision conflicts and archived snapshots. Draft discard exists. Saved project deletion and retained asset cleanup are missing. |
| Public user isolation | NOT IMPLEMENTED | APIs share assets, projects, drafts and versions. UUID validation and origin checks do not establish authorization. |
| Current deployment and device behavior | NEEDS VERIFICATION | Run Docker persistence and low-privilege checks, deployment smoke tests, keyboard and touch flows, and a print/cutting-machine proof against a named revision. |

## Engineering findings

- The designer has three shape drawing paths, including an unreachable branch. Separate the base and layer sizing policies from shape drawing and keep existing saved PNGs authoritative until a user edits the design.
- A4 constants and conversion rules appear in packing, schema, workspace, print panels and Python. Before adding page formats, define one persisted page specification with default A4 for old projects and cross-language geometry fixtures.
- The Python worker and Sharp fallback duplicate normalization. Preserve both host modes while expanding parity tests for image modes, EXIF and animation rejection.
- Editor state combines interaction, history, API calls and document changes. Extract pure operations when a regression needs a focused test. Preserve version-one defaults and revision semantics.
- Synchronous worker startup blocks the Next process. Repeated previews and large rasters multiply CPU and memory cost. Measure preview latency and peak memory and then introduce bounded concurrency and cancellation. Track preview and contour-cache retention.
- The body-size check after arrayBuffer can allocate the full request when the request is streamed or length is missing. Bound reads before buffering. Non-upload requests currently reject missing Content-Length. Verify both through the real HTTP interface.
- Require authentication and ownership before public multi-user operation. Until then restrict the shared service to trusted users. Back up the complete data volume and verify UID 1000 can write it before removing any temporary root override.
- Asset IDs and schema checks constrain file paths. Only raster formats are imported and SVG is generated internally. Do not enable arbitrary SVG import without sanitization and resource limits.

## Stabilization delivered in this PR

- The baseline build and 18 Node tests passed. The baseline Python suite had 30 passes, five design failures and one skipped live API test.
- Standalone text artwork now uses the measured ink bounds with a one-pixel transparent edge. Shape and layer drawing share one implementation. The revised outline and layer tests check actual color counts and top-left ink placement.
- Streamed project and artwork requests can omit Content-Length. Requests above the existing byte limits stop reading when they cross the limit. The route regression checks early cancellation and the existing save, render and recovery paths without that header.
- The production build, all 18 Node tests and all 36 Python tests, including the live API check, passed after the changes. See the [developer guide](DEVELOPMENT_GUIDE.md) for reproduction.

## Phase 1 editor and library update

- Flip controls reflect sticker artwork in local axes. The editor keeps crop and mask data in source coordinates. Exports reflect the masked artwork before rotating it.
- The library has recoverable Trash. A restored project keeps its ID and assets. Revision checks prevent stale writes and stale Trash operations.
- Remaining editor verification includes touch handling, assistive technology and workflows with real projects larger than the synthetic fixtures.

## Phase 2 extraction update

- The scan mode for narrow connections can split up to four substantial regions. Older projects retain the previous scan mode and source coordinates. Dense overlaps and difficult scans still need manual correction and a broader fixture set.

## Phase 3–5 implementation increment

- Photo layers use normalized source assets and retain editable placement with text and shapes. A transparent composition frame supports the combined artwork.
- Cut jobs can use an independent exterior offset and a single convex path. Printed artwork stays unchanged.
- A4, A5, A3, Letter and custom sheets support project-wide dimensions, orientation and margin. Older projects retain their A4 defaults.
- Single-sticker and multipage raster PDFs use physical dimensions. Artwork SVG includes a separate CutContour group. PDF vector cutlines, registration marks, bleed, and cutter and printer proofing remain open.
- Shared storage still requires authenticated access and project ownership before public multi-user release.

## Print finishing and worker hardening

- Sheet PDFs support optional edge bleed, generic corner marks, and a vector CutContour spot separation. Preflight validates clearance without changing page geometry.
- Python jobs run asynchronously with bounded concurrency, queue limits and a deadline. Storage requests do not wait behind image jobs.
- Cutter-specific registration, physical print proofs, and private project ownership remain open.

## Release access controls

- Deployments can require browser sign-in and assign separate storage to each provisioned account. Projects, drafts, archives, Trash, image files and worker reads all use that account's directory. Private API responses use no-store.
- Shared local mode remains available for trusted use. Public deployments should enable fail-closed authentication and migrate useful legacy data only after confirming ownership. See [Private workspaces](PRIVATE_WORKSPACES.md).
- Railway activation and validation, and calibrated printer and cutter proofs, remain open.

## Verification gaps and order of work

1. **Phase 0**. Rebuild from pinned dependencies, record the Node and Python baselines and fix focused regressions before expanding functionality.
2. **Phase 1**. Exercise upload, transforms and save/reopen through the editor. Harden request intake, verify stale saves and recovery, then add remaining editor operations while preserving old documents.
3. **Phase 2**. Compare extraction and removal against representative labeled scans and photographs. Add preview cancellation and verify users can correct missed, joined and split regions.
4. **Phase 3**. Add stable mixed media objects and unclipped composition. Define how disconnected objects become one manufacturable silhouette. Verify independent border and cutline settings through export.
5. **Phase 4**. Validate configurable paper against rotation and overflow in larger projects. Add independent bleed and safe area settings.
6. **Phase 5**. Verify print geometry against physical output and cutter imports. Add registration marks and an option for vector cutlines in PDF.
7. **Phase 6**. Adopt a reproducible browser runner in CI, verify all six user journeys, measure large projects and enforce private project access before any public release. Verify Docker and Railway persistence with a backed-up volume.

Existing Node tests cover models, sizing, page history, packing, route integration and serverless import. Python covers masks, segmentation, rendering, enhancement and design. Browser scripts cover recovery, selection, mobile design, extraction and preview/export parity, but are outside npm run check. Automated checks cover photo composition, convex cut geometry, SVG dimensions and PDF page boxes. Cutter compatibility and physical print acceptance still require equipment tests.
