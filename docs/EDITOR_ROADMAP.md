# Sticker Studio • Product and editor roadmap

24 December 2026 | Research proposal for the next planning cycle | [Evidence, sources and local tests](EDITOR_RESEARCH.md)

## What success looks like

A first-time maker can turn a phone photo into a correctly sized sticker, see where it will be cut, and fix the result without starting over. A shop can personalize a design, repeat it across multiple sheets and send a checked file to production. Both use the same project.

**First investment** — reliable selection, history, local recovery and page navigation. Begin collecting difficult scans and print samples in parallel. Build one complete design workflow before expanding the tool catalog.

**Keep** the current local project library, source files, physical units, mask brushes, exact sizing, A4 pagination, undoable page actions, PNG output and separate SVG cutlines. The editor already has these foundations. [Current controls](EDITOR.md) and [print requirements](PRINT_SPEC.md) are the baseline.

**Change** the assumption that one image is one finished sticker. A maker needs to combine a photo, lettering and a shape inside one cut. The current image-based [item schema](../app/model.ts) and [placement rules](../app/packing.ts) make this an architectural issue. Internal artwork should be free to overlap. Spacing checks belong between finished stickers on the sheet.

## Four workflows to design around

| Maker and task | Short path | Advanced options revealed on demand | Recovery |
| --- | --- | --- | --- |
| Beginner making a pet sticker | Upload → remove background → inspect fur → add border → set 50 mm finished width → save PNG | Brush hardness, edge cleanup, actual pixels and PPI | Compare original, restore ear, reset only the mask |
| Illustrator extracting a printed pack | Choose sheet → correct perspective → scan → review candidates → extract selected → arrange | Split, join, interior holes, border reconstruction, source scale and per-item overrides | Retain original, retry one area, undo a batch |
| Small shop making 36 personalized labels | Pick a 40 mm circle → add logo and name → fill sheet → proof → export pages | CSV binding, linked copies, variable text, skip used labels and copy counts | Flag the longest name, fix one row, regenerate affected labels |
| Experienced maker preparing a kiss-cut sheet | Choose output profile → add stickers and backing art → set cuts → inspect at size → export | Tool paths, safe zones, bleed, spot naming and registration exclusions | Jump to a broken contour, repair locally, rerun checks |

## Editor layout and behavior

| Area | Default | Expert controls |
| --- | --- | --- |
| Project header | Project name, local save state, undo, redo, help, export | Save a copy, revisions, keyboard help, command search, package project |
| Creation rail | Select, Upload, Text, Shapes, Draw, Templates and Layers | Asset collections, saved colors, styles and reusable sticker designs |
| Context toolbar | Only actions valid for the selection. An image gets Crop, Extract, Background and Enhance. A sticker gets Size, Border, Cut and Repeat. | Numeric transforms, alignment reference, spacing, effect presets and style transfer |
| Canvas | Paper and sticker boundary with a visible breadcrumb, zoom percentage and Fit | Rulers, guides, grid, snap toggles, print-only view, cut-only view, pixel view and proof backgrounds |
| Properties | First show what is selected, how many objects will change and finished size | Independently expandable artwork, geometry, effects, cut and production sections |
| Pages | Thumbnails, number, add, duplicate, delete, move and clear return to overview | Rename, drag reorder, page locks, multi-select, section names, copy into another project and range export |
| Status and checks | Selected count, dimensions, quality and actionable warnings | Native PPI range, path count, clipping, material usage, document colors and output limits |

Use a single interface with progressive disclosure. Put infrequent commands in search and the overflow menu. Keep critical tasks reachable without hover, double-click, right-click or keyboard shortcuts. On small screens, use a single expandable panel with a stable action area and a way to see the whole canvas. Preserve the selected object and zoom anchor when the keyboard or inspector opens.

**Selection rules**

- Click or tap selects one object. Shift-click and a visible Select multiple action extend selection. A tap on blank paper clears it. Escape leaves the innermost editing scope first.
- Show “3 stickers selected on page 2”. Commands operate on that set unless they name another target. Delete in a text field edits text. Delete on a thumbnail affects that page. Delete in the canvas affects the selected objects.
- Replace ambiguous “All” with “All 12 stickers on this page”. Whole-project changes need a separate choice and a preview of the affected pages. Do not silently include locked or hidden items.
- Keep grouping, linked copies, a single printed composite and a single cut as distinct operations. Show the resulting number of prints and cuts before applying them.

## Priorities and release gates

Priorities reflect risk of lost work, wrong output, blocked tasks and dependencies. They are planning judgments pending user testing. Each row is a candidate release slice with its own exit test. These stages do not replace the existing M5 milestone.

### 1. Make ordinary edits predictable

| ID | Work | Exit test |
| --- | --- | --- |
| R1 | Explicit page, sticker, inner element and text focus. One selection model for canvas, inspector, context menu and shortcuts. | Select two of three stickers. Duplicate, nudge and delete each affect exactly the intended set. Undo restores IDs, positions and order. |
| R2 | One history entry per committed edit. Coalesce drags, brush strokes and typing. Separate navigation, pan and zoom from document history. | Rename after upload, then Undo. The upload stays. Navigate three pages, zoom and Undo. The last content edit reverses on the correct page. |
| R3 | Save a separate recovery draft, show save progress and failure, restore after refresh, support Save as copy and retain the last explicit save. | Interrupt saving and reopen. Choose either the last good save or recoverable draft. A failed write cannot report “Saved”. |
| R4 | Make Single a focused view of artwork. Keep page identity, last selection and a Back to sheet action. Add stable page IDs and optional names before cross-page references. | Reorder, delete a different page and reopen. The same page and its artwork are shown. Empty pages retain project context. |
| R5 | Validate fields inline, import multiple files with a queue and per-file failures, add safe cancellation, retry and low-memory feedback. | A damaged file among five leaves four usable imports. Out-of-range input shows limits and retains typed text. Closing a pending tool cannot apply a late result to another object. |
| R6 | Expose all printable pages in export. First offer current, chosen or all pages as numbered PNGs in one archive, plus matched SVGs on request. | Pages 1 and 3 only produce the correct files in order. Blank, invalid or skipped pages are itemized. A failed page can retry without restarting the job. |

Start with R1 and R2. Write the three [browser regressions](EDITOR_RESEARCH.md#local-interaction-probes) before changing the editor. Inspect [controller](../app/editor.tsx), [page actions](../app/pages.ts), [page bar](../app/components/PageBar.tsx), [layers](../app/components/LayersPanel.tsx), [selection scope](../app/scope.ts) and [field validation](../app/components/Field.tsx). Keep this first change independent of new design primitives.

### 2. Make sheet extraction correctable

| ID | Work | Exit test |
| --- | --- | --- |
| S1 | Ask whether the source is transparent artwork, a scan or a camera photo. Offer straighten, rotate, four-corner correction and optional calibration by known length. | A skewed sheet can be straightened without resampling the original. Source coordinates survive reopen. Unknown physical size stays explicitly unknown. |
| S2 | Review candidate thumbnails with Include all, Clear, manual add, region retry, join pieces, divide a region and exclude debris. Preserve reviewed items across rescans. | Separate touching pairs, rejoin a dot and letter, discard dust and rescan one area without disturbing accepted designs. |
| S3 | Show original, mask, isolated print and cut outline. Offer erase, restore, brush size, tolerance, edge shift, smoothing, feather, keep holes and an editable border. | White eyes survive removal. A transparent hole appears in the print. A separate option decides whether the cutter follows that hole. |
| S4 | Preserve layouts during extraction. Default to new pages when existing arranged artwork would move. Preview replacement, page count, size and overflow. | A source on an already arranged page can be extracted without moving unrelated stickers. The 51st small item continues on a new page. One Undo restores the original structure. |
| S5 | Version the extraction recipe and persist approved outlines or masks as local artifacts with source references. | Reopening an approved design after a detector upgrade preserves its crop and contours. Reanalysis requires a deliberate action. |

Compare simple connected components, local background estimation, manual split and seeded segmentation on the same labeled set. Measure missed stickers, false detections, splits, merges, mask overlap, boundary error in mm when scale is known, seconds to correct and peak memory. Keep failures by source class. A single aggregate score can hide a poor camera-photo workflow.

### 3. Let people build original stickers

| ID | Work | Exit test |
| --- | --- | --- |
| D1 | A sticker contains editable text, bitmap and vector children. Support stacking, show/hide, rename, lock, multi-select, group, ungroup, duplicate, clipboard, flip, opacity and layer targeting. | A photograph, title and two overlapping stars remain editable after saving. They can share one exterior cut. The sheet packer treats them as one unit. |
| D2 | Text boxes with live font previews, size, weight, alignment, wrapping, line and letter spacing, fill, outline, shadow and curve. Later add type on paths and variable fonts. | Long names show overflow before export. Verify Tamil, Hindi, Arabic, accented Latin, CJK and mixed-direction samples. Missing fonts show a substitution choice. |
| D3 | Circle, oval, rounded rectangle, badge, star, line, editable stroke and fill, corner radius, gradients, image frames and replace image. Add pen, anchor editing, union, subtract and intersect after shape basics. | Replace a photo in a circle without altering the frame. A badge scales predictably. Removing an inner shape does not destroy source geometry. |
| D4 | Align to selection, reference object, page or printable area. Distribute by edge gap, use exact coordinates, guide snapping and keyboard increments. | Distribute mixed-size stickers at 3 mm clear distance. One locked object stays fixed. Report impossible arrangements before moving anything. |
| D5 | Reversible brightness, contrast, saturation, white balance, sharpen and saved treatments. Add pen smoothing, pressure and palettes after tablet trials. | Compare at actual pixels, reset one adjustment and preserve other changes. Upscaling never raises the reported native detail. |

**First creative release** — a round name label with editable text and a replaceable photo, repeated on one sheet. Use it to validate D1–D4, font metrics, selection scope, print size and outline generation together. Defer the complete drawing suite until that label works reliably.

### 4. Prepare reliable print and cut jobs

| ID | Work | Exit test |
| --- | --- | --- |
| P1 | Page setup for A4, A5, US Letter and custom sizes, portrait/landscape, margins, gaps, printable area, mm/cm/in and locale-safe entry. | The same 50 mm sticker remains 50 mm across paper changes. Rotation and page changes never silently scale it. |
| P2 | Quantity, fill sheet, rows/columns, labels with pitch and gutters, skip used positions, preserve locked placements, optional rotation and previewed nesting. | Produce exactly 36 labels. A repeated job can skip already used cells. Verify clearance on rotated parts and show unplaced items. |
| P3 | Separate visible border, cut offset, bleed, safe area and backing artwork. Support outer-only, interior cuts, no cut, round joins, minimum island size and bridges. | A backing illustration prints without cuts. Two decals with internal lettering each produce one exterior path. A ring can intentionally add its interior cut. |
| P4 | A preflight panel checks the chosen output range. Include missing assets, substituted type, clipped content, native PPI, invalid paths, bleed, page limits and locked conflicts. | Every error identifies a page and object, explains the consequence and offers a correction or jump. Errors on an excluded page do not block the selected page. |
| P5 | True-size multipage PDF, print artwork and matched vector paths with common origin, PDF boxes and optional production profile metadata. Separate customer proof from production files. | Reopen exports in an independent reader and compare page count, physical boxes, path closure, transforms, raster detail, fonts and color handling. No guide leaks into print. |
| P6 | Device and supplier profiles with source, version and validation date. Calibrate scale, horizontal/vertical shifts and registration separately. | Verify with plain paper, then real stock. Document printer, media, driver, cutter, profile and measured errors. Identify unsupported workflows explicitly. |

Start physical testing alongside D1. For a 100 mm calibration line that prints 97 mm, first check scaling and paper settings. For a correctly sized line shifted 2 mm, investigate origin or feed alignment. Scaling the artwork to solve the second problem would damage the design.

The project currently omits profiles in PNG output. Preserve source metadata separately, define the working color space and test conversions before offering ICC, CMYK or PDF/X presets. A printed magenta stroke does not substitute for a vendor-defined spot-color separation. [Supplier comparison and constraints](EDITOR_RESEARCH.md#a-real-production-conflict).

### 5. Speed up repeat production

| ID | Work | Exit test |
| --- | --- | --- |
| B1 | Saved sticker library, favorites, recent sizes, reusable borders, brand colors, templates and linked instances with explicit overrides. | Change the master border once. Linked copies update while a detached copy and overridden text remain unchanged. |
| B2 | CSV name and image mapping, quantity per row, validation, overflow review and regeneration of only affected rows. | Accents, commas, empty names, long words and duplicate filenames survive preview and export. A missing image identifies its row. |
| B3 | Searchable project thumbnails, versioned portable packages, missing asset relinking and an offline recovery guide. | Open on a second clean installation and reproduce dimensions, order, crops and cuts without overwriting the original. |
| B4 | Command search, keyboard remapping, saved workspaces, batch queues and cancellation. | Repeat a prior order using keyboard-only controls. Stop halfway and see exactly which artifacts are complete. |

Defer cloud accounts, live collaboration, marketplaces, automatic translation, generative imagery, third-party fulfillment and direct machine control. Reconsider assisted segmentation only when measured correction time on difficult examples justifies the model size, rights review, privacy expectations and hardware cost.

## Engineering decisions to settle before expanding scope

1. **Document identity.** Separate saved content, navigation and temporary pointer state. Add stable IDs for pages, sticker designs, placements and inner elements. Migrate a copy of a version-one project and retain a rollback path. Avoid baking the current page into unrelated render requests.
2. **Geometry.** Keep physical dimensions in mm, source masks in source coordinates, and viewport zoom independent. Derive screen and export transforms from the same test vectors. Remove repeated 210 × 297 constants across UI, packing and rendering when page setup ships.
3. **Storage.** Next owns project records, originals, recovery and derived file references. Python processes pixels and contours. Keep large masks and revisions out of inline JSON. Plan for the existing 2 MiB project request limit and 50 stickers per page before bulk generation.
4. **Rendering.** Establish one reference for text shaping and layout before enabling export. Prototype browser preview versus authoritative output using the actual font files and scripts. Keep final-size assets, previews and simplified thumbnails distinct. Resolve missing fonts explicitly.
5. **Performance.** Benchmark drag responsiveness, project load, preview latency and export memory with 1, 10 and 50 pages on lower-memory hardware. Render visible pages on demand, reuse unchanged assets and cancel stale work. Keep a small regression fixture for each reported failure.
6. **Accessibility.** Follow [WCAG 2.2 guidance](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) for focus visibility, alternatives to dragging and target sizing. Aim for 44 CSS px on frequent touch targets. Validate at 200% zoom, high contrast, reduced motion, keyboard only and with a screen reader. Test a phone with its software keyboard open.

## Research before committing to the larger build

| Round | Participants or material | Tasks and decision |
| --- | --- | --- |
| Baseline | Suggested first round of five beginners, three repeat sellers and two print or cutter operators. Include phone and keyboard users. | Observe without coaching. Ask each maker to describe what will change, print and cut before clicking. Record wrong turns, completion, recovery and terminology. |
| Extraction | A consented set of transparent art, faint scans, JPEG sheets, shadows, patterned backgrounds, high-gloss photos, touching shapes, detached text and white-on-white borders. | Annotate intended sticker groups and expected contours separately. Compare identical tasks across detector versions. Reserve unseen examples for validation. |
| Prototype | Low-cost prototypes of the focused editor, page overview and export checks. | Compare a beginner starting from the desired result against a maker using direct tools. Keep the simpler path if it reduces hesitation without adding expert steps. |
| Production | At least A4 and Letter setups, plain paper and sticker stock, plus supported cutter or print-shop samples where available. | Measure final width, placement, cut drift and clipping. Validate selected profiles individually before publishing compatibility. |

Proposed initial go/no-go criteria are zero lost artwork in scripted recovery tests, exact page and quantity counts, no unexpected cuts in reference jobs, and at least four of the first five beginners completing the basic label without coaching. The last threshold is a small usability checkpoint, not a population estimate. Set physical tolerances with the intended provider and equipment. Record time to first printable result and corrections per sheet before setting speed targets.

## First planning meeting

Review the three browser reproductions, choose a real label job and a difficult extraction job, and agree on the meaning of selection, page navigation and finished size. Then schedule R1–R2 and a small extraction review prototype. Revisit the remaining order after those tests. No production feature is implied by this roadmap.
