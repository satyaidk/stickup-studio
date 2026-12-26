# Local architecture
Next App Router serves the UI and validates commands from the repository root. Node owns SQLite and immutable files under root data/. The Python worker lives under services/image-service and receives image-processing requests from the Next API route. Editor state uses mm and an ordered list with snapshot history. See decisions/001.md for offline adaptations.
## 6. Image-processing pipeline

### 6.1 Upload validation
- Accept a limited set of raster formats initially: PNG, JPEG, WebP.
- Verify file type from file contents, not only the extension or client MIME header.
- Enforce upload byte-size, decoded pixel-count, and dimension limits.
- Detect corrupt images and unsupported colour modes.
- Normalize EXIF orientation before processing.
- Preserve the original upload unmodified.
- Do not accept arbitrary remote URLs in the first MVP.

### 6.2 Background removal and mask generation
- Input: original image and selected processing mode.
- Output: transparent RGBA image, alpha mask, and confidence/quality metadata where available.
- Provide foreground/background brush correction and edge refinement.
- Preserve fine details such as hair, petals, fur, thin lines, and transparent objects as far as possible.
- For difficult images, explain that automatic removal needs manual refinement.

### 6.3 Multiple-sticker detection
- For transparent sheets, identify disconnected non-transparent regions.
- For simple backgrounds, estimate background colour from border regions, create a foreground mask, clean noise with morphology, then find connected components/contours.
- Filter components by minimum area and bounding-box size, but let users restore filtered items.
- Support nested contours/holes where relevant.
- For close/overlapping objects, offer interactive AI segmentation or manual polygon/brush selection rather than guessing.
- Return each region as a separate mask and bounding box with coordinates relative to the original source image.

### 6.4 Sticker outline generation
- Input should be the sticker alpha mask, not the RGB image background.
- Generate an expanded mask using dilation or a geometric buffer/offset operation.
- Visible outline area is the expanded mask minus the original mask.
- Support colour, thickness in physical units (mm) and preview units, smoothing, round joins/corners, and optional multiple outline rings.
- Preserve the original artwork and alpha edges.
- Handle holes, disconnected mask islands, and edge-touching artwork correctly.
- Make the outline editable and reversible.

### 6.5 Distinguish two separate things
- **Artwork border/outline:** the visible white/black/coloured border around the sticker design.
- **Cutline:** a separate vector path that defines where a cutting machine should cut. It must not be merged with or mistaken for the visible artwork outline.

### 6.6 Quality inspection and enhancement
- Record original width/height in pixels and selected print width/height in mm/inches.
- Calculate effective PPI independently for horizontal and vertical dimensions.
- Show clear statuses: good (target threshold met), warning (below target), and critical (very low quality). Make threshold configurable by print preset.
- Upscaling may create a larger pixel array but must not be represented as equivalent to native detail.
- Keep both original and enhanced assets and let the user compare them.
- Do not apply sharpening, denoising, or AI restoration automatically without user consent.

