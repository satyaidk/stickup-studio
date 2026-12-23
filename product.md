## 1. Product definition

**Working name:** Sticker Studio (name can change later)

**Product promise:** Turn a photo, image, or sticker sheet into clean, individually editable stickers and export them at the correct physical size for home or professional printing.

**Target users:** Hobby sticker makers, students, journal and scrapbook creators, small creators, teachers, and people who want to print a few custom stickers without paying for a broad design-suite subscription.

**Core differentiation:** This is not a general-purpose Canva clone. It is a focused sticker workflow: upload → isolate → clean → outline → edit → arrange → quality-check → print.

**Product principles:**
- Hobby-first and affordable. The MVP must not depend on paid AI APIs or a subscription.
- Local-first during development. A user should be able to run the app locally with clear setup instructions.
- Do not promise that every low-resolution image can become true 4K artwork. Inspect source quality and explain limitations.
- Keep original assets unchanged. Every edit is non-destructive and reversible.
- Provide human correction controls whenever automatic detection is uncertain.
- Never silently upscale, crop, resize, or convert colour in a way that changes the user's intended output.
- Respect copyright. Users must have rights or permission to use uploaded and exported artwork. Do not scrape or redistribute Pinterest images.

## 2. Main user journeys

### Journey A — Make one sticker from an image
1. User uploads PNG, JPG, JPEG, or WebP.
2. App displays image dimensions, file size, transparency status, and initial print-quality estimate.
3. User chooses automatic background removal or manual selection.
4. App creates a transparent cutout and lets the user refine the mask with erase/restore brush tools.
5. User adjusts crop, padding, smoothing, and outline colour/thickness.
6. User sets physical size in mm, cm, or inches.
7. App previews actual-size print quality and warns about insufficient effective PPI.
8. User exports transparent PNG, SVG where appropriate, or a one-sticker PDF.

### Journey B — Extract one sticker from a sticker pack/sheet
1. User uploads a sticker sheet or image containing multiple designs.
2. App detects likely sticker regions and displays selectable previews.
3. User selects one sticker, several stickers, or all stickers.
4. App extracts each region into an independent transparent asset.
5. User can correct boundaries manually if the scan is imperfect.
6. Each extracted asset becomes a separate object in the editor/library.

Detection must support multiple strategies:
- Transparent PNG: alpha-channel connected components and contour extraction.
- Flat/solid background: background estimation, thresholding, connected components, and contour extraction.
- Complex background or touching objects: optional AI segmentation and user-guided selection.
- Manual fallback: rectangle crop, freehand polygon, brush mask, and foreground/background clicks.

Do not promise perfect one-click segmentation. Closely touching stickers, shadows, textured backgrounds, low contrast, and overlapping artwork may require manual correction.

### Journey C — Design a sticker sheet
1. User selects A4, A5, Letter, or custom page dimensions.
2. User adds stickers from uploads or extracted assets.
3. User moves, rotates, scales, duplicates, aligns, distributes, layers, and deletes stickers.
4. User configures sticker spacing, page margins, outline, bleed, and cutline visibility.
5. App offers a basic grid/auto-arrange option and manual layout.
6. User checks the sheet at actual print size and reviews print warnings.
7. User exports print-ready PDF, high-resolution PNG, and/or SVG.

### Journey D — Improve image quality
1. App reports original pixel dimensions and predicted PPI at the selected print size.
2. User can choose no enhancement, conventional resampling, or optional AI upscaling.
3. AI enhancement is an opt-in operation. Show before/after previews and do not overwrite the source.
4. Recalculate effective PPI after processing, but label AI-upscaled resolution separately from native source resolution.
5. Warn that generative/super-resolution models can invent or alter details and cannot guarantee faithful recovery.

## 3. Scope and phased delivery

### Phase 0 — Project foundation
- Inspect the repository and existing code before changing anything.
- Create all required product, design, architecture, agent, and handoff documentation.
- Agree API contracts and data models before splitting implementation across agents.
- Add linting, formatting, type checking, Python tests, frontend tests, and a sample-image fixture set.

### Phase 1 — MVP (must work end-to-end)
- Next.js application shell and focused sticker editor UI.
- Upload one image and display it on an editable canvas.
- Crop, move, rotate, resize, duplicate, delete, layer order, undo/redo.
- Background removal with a non-AI fallback where possible, plus manual mask correction.
- Automatic outline from a transparent alpha mask: white, black, custom colour, thickness, rounded/smooth edge controls.
- Individual sticker export as transparent PNG at a selected physical size and target PPI.
- A4 sticker-sheet canvas with basic manual layout and export.
- Print-quality checks and a print settings/help panel.
- Save and reopen a project locally.

### Phase 2 — Extraction and advanced print workflow
- Multi-sticker sheet detection and selectable segmentation results.
- Manual correction of segmentation and individual crop extraction.
- Separate artwork outline and machine cutline layers.
- Bleed and safe-area settings per printer preset.
- Vector cutline output and print-ready PDF with physical page dimensions.
- SVG export for vector-capable elements.
- CMYK conversion when a valid target ICC profile is supplied and the export pipeline supports it.
- Export validation report.

### Phase 3 — Advanced/optional features
- Optional SAM/SAM 2 point-prompt segmentation.
- Optional Real-ESRGAN or another locally hosted upscaling model, subject to full model/weight/dependency licence review.
- Sticker sheet auto-packing/nesting with collision and minimum-spacing checks.
- Custom templates, reusable sticker libraries, and project thumbnails.
- PWA/offline capabilities and optional cloud sync only after the local product is stable.

### Explicit non-goals for the first MVP
- A full Canva replacement.
- Social feeds, public sticker marketplace, or Pinterest scraping.
- Paid generation APIs as a required dependency.
- Online checkout, fulfilment, shipping, or print-house integrations.
- Guaranteed one-click separation of overlapping stickers.
- Guaranteed colour matching across all printers and papers.


## Acceptance
For MVP pass journeys A and C with PNG, manual layout, flat backgrounds and editable crops. Reopen a saved project and compare export geometry. PDF and vector outputs follow in M5.