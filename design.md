## 4. UX and editor layout

Create a clean, premium but approachable studio. Avoid an overly complex professional graphics-app interface.

### Main editor layout
- **Top bar:** project name, save status, undo, redo, zoom controls, help, export.
- **Left tool rail:** Select, Upload, Extract, Background, Outline, Text, Shapes, Arrange, Templates.
- **Center workspace:** canvas/page with checkerboard transparency for single stickers; page preview for sheets; rulers/guides as optional overlays.
- **Right properties panel:** context-sensitive controls for selected object, image quality, dimensions, outline, spacing, alignment, and layer settings.
- **Bottom status area:** zoom, page dimensions, selection size, effective PPI, and warnings.

### UX requirements
- Make the first action obvious: Upload image or Start a sticker sheet.
- Explain printing terms in plain language with short tooltips.
- Keep advanced settings collapsed by default.
- Always show physical units and distinguish screen zoom from real print size.
- Use keyboard shortcuts for common actions, but keep visible buttons for beginners.
- Use accessible labels, focus states, keyboard operation, and adequate contrast.
- Provide clear loading/progress states for image processing and exports.
- Keep a visible original/processed comparison for background removal and upscaling.


Use ink #212035 on white, violet #6845ef actions, pale lavender dotted pasteboard, 12 px radii and system sans. Reuse numeric fields, icon buttons, tabs and dialogs. Collapse panels below 850px. Empty workspace offers upload, selection exposes properties, pending work disables submission, errors retain the document. Label icons and preserve keyboard focus.