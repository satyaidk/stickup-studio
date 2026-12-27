## 7. Physical print math and export requirements

### Resolution math
- `pixels = (millimetres / 25.4) * targetPPI`
- `effectivePPI = sourcePixels / printedSizeInInches`
- For a square 50 mm sticker at 300 PPI: approximately 591 × 591 pixels.
- For A4 at 300 PPI: approximately 2480 × 3508 pixels.
- Explain that 4K is a pixel dimension, not a guarantee of print quality. A 4096-pixel image printed very large can still have low effective PPI.

Use 300 PPI as a sensible default target for small, detailed stickers, while allowing a printer-specific preset to override it. Printer and substrate requirements can vary.

### Export formats
- Transparent PNG for individual raster stickers.
- SVG for vector artwork, paths, text converted/embedded appropriately, and cutlines where applicable.
- PDF for sticker sheets and physical-size print documents. Maintain real page dimensions, vector text/shapes/cutlines where possible, and embedded raster artwork at sufficient effective resolution.
- Optional JPEG only for users who explicitly want a flattened image/background.

### Print preparation settings
- Sheet size: A4, A5, Letter, or custom width/height.
- Orientation: portrait/landscape.
- Margins, inter-sticker spacing, bleed, safe area, and cutline offset.
- Target PPI, image interpolation, and output dimensions.
- Background: transparent or chosen paper/background colour where applicable.
- Optional cutline layer with configurable named spot colour convention and stroke width.
- Optional ICC profile conversion when a valid output profile is supplied and the conversion pipeline is verified.
- Export validation summary: page size, output dimensions, effective PPI range, colour mode/profile, bleed, cutline path count, and warnings.

### Important printer-specific caveat
There is no single universal sticker-print specification. Use 300 PPI as the default quality target, but allow the print provider's requirements to override it. Some providers specify CMYK, closed vector cutlines, named spot colours, spacing, and bleed; others have different templates. Make print presets configurable and label them by provider/profile. Never assume every print shop interprets a generic magenta line as a cutline.

### Home-printer help panel
Provide practical instructions, not a claim that the browser can control every printer:
1. Choose the correct paper size and sticker-paper media type in the printer driver.
2. Select the highest appropriate print quality/photo quality setting supported by that printer and paper.
3. Print at 100% / Actual size; turn off Fit to page or automatic scaling when exact dimensions matter.
4. Check colour settings and use the printer/paper ICC profile when available.
5. Print a test page on plain paper and measure sticker dimensions before using expensive sticker paper.
6. Allow ink to dry and follow the paper manufacturer's handling instructions.


## Current production exports

Print single-sticker PDFs and multipage sheet PDFs at actual size. The PDF page boxes are specified in points at 72 points per inch. Raster artwork is rendered at the chosen PPI and embedded at its intended physical scale. Transparency is composited onto white in PDF. PNG retains transparency and density metadata.

The SVG with artwork contains an embedded PNG in Artwork and separately editable paths in CutContour. Use the cutline-only SVG when sending geometry to a cutter. The optional convex enclosure can enclose otherwise transparent gaps. Sheet PDF finishing options are documented below.

### Sheet PDF finishing

Open PDF print options to add independent bleed, vector cutlines, and generic corner registration marks. Bleed extends the nearest edge color up to 3 mm beyond the selected trim path while keeping interior holes. The PDF checks enough space on each sheet before exporting and retains the chosen page size and sticker placements.

Cut paths are vector strokes in a spot separation named CutContour. Some software renders that separation as magenta. Check separations before printing and use the cutline-only SVG if the cutter requires it. Generic corner marks provide a visual alignment reference. Cutter-specific registration patterns and physical printer and cutter proofing are still required.
