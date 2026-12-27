# Editor maintenance

Paths are relative to app/. Start with page.tsx and components/Studio.tsx for the mounted UI.

| Change | Files | How to check |
| --- | --- | --- |
| Save, selection, undo and keyboard commands | editor.tsx | Change one object, undo, redo and reopen a saved copy |
| Navigation and layout | components/Header, ToolRail, Toolbar, Workspace and StatusBar | Test both sheet and single modes |
| Placement and transform controls | components/Canvas, Surface.tsx, components/Handles, geometry.ts, packing.ts | Run node --test tests/geometry.mjs tests/packing.mjs from the repository root |
| Properties | components/Inspector, StickerInfo, Field and individual Panel files | Check numeric values with Enter and blur |
| Crop or extract | Selection.tsx, geometry.ts and services/image-service/regions.py | Drag all four edges and check that only the intended axis changes |
| Enhancement | Enhance.tsx and services/image-service/enhance.py | Compare at 2× and check transparency against a checkerboard |
| Export and quality | components/ExportPanel, PrintSettings, model.ts and services/image-service/render.py | Verify long edge and PNG density in tests/routes.mjs |
| Sheet background | components/SheetBackground, components/ArrangePanel, components/Canvas and model.ts | Switch between transparent and solid, then inspect the A4 PNG corner alpha/color |

## Adding a tool

Register its button in ToolRail. Use Inspector for persistent properties or Dialogs for a temporary preview. Keep temporary edits in component state and commit once on pointer release or Apply. Use the editor's edit function for one object and change for project snapshots. Both must preserve asset IDs. Validate new saved fields in model.ts, with defaults or optional fields for existing projects.

## Print cleanup

Noise reduction and sharpening are opt-in per sticker, with a batch option. Original pixels and masks remain intact. The comparison omits borders and cut guides. Check fine lettering at increased zoom before applying a strong preset. For an existing print template choose the regular PNG with its target PPI. HD and 4K set the selected sticker's longest output edge to 1920 and 3840 pixels and adjust the density metadata. Neither adds genuine source detail. Some print software ignores density, so verify the physical size with a test print.

## Selection and print finishing
Use Shift-click or Layers checkboxes. The last selected item is current. ScopePicker and scope.ts implement current, selected and all targets for OutlinePanel and Enhance. Outline edits are immediate. Copy current style also copies the guide and smoothing. If borders need more room, enable auto-arrange and retry. This may move unselected stickers without changing their style. The printed outline surrounds the printed border. The exterior cut path remains separate. Preview requests group up to eight items.

Sticker art and Small text use channel-wise recovery. Photo presets process luminance. detail.py extends colors from the nearest visible pixel, filters noise, applies damped Richardson-Lucy deconvolution and limits sharpening with local morphology. Start with a small radius for lettering. High settings can introduce halos. This is a local algorithm, independent of proprietary AI weights.
References: https://helpx.adobe.com/photoshop/desktop/effects-filters/smart-filters/sharpen-controls-with-smart-sharpen.html and https://docs.topazlabs.com/topaz-gigapixel/enhancements/ai-models/core-models and https://scikit-image.org/docs/stable/auto_examples/filters/plot_deconvolution.html

## Batch feedback and contours
BatchProgress.tsx and batch.css contain the original SVG helper and reduced-motion fallback. editor.tsx validates candidate snapshots, then previews.ts populates a short-lived cache in groups of up to six. Completion counts changed stickers whose previews have been received. Failed requests leave the prior document in place. A no-op creates no progress dialog.

curves.py computes Euclidean offsets from alpha and smooths the distance field before coloring the two rings. Smooth borders and cut paths is enabled by default for new stickers. Cubic handles are limited near corners, with a straight-line fallback for sharp turns or when smoothing is off. Cut proof and vector exports use the same curve generator. Uploaded artwork is never rewritten. See https://potrace.sourceforge.net/potrace.pdf for the concept of separating corners and curves and https://docs.opencv.org/2.4.13.7/modules/imgproc/doc/structural_analysis_and_shape_descriptors.html for contour simplification.

## Sticker actions and exact size
Click or press Enter for the quick toolbar. Right-click, Shift+F10 or More actions opens the expanded menu. See components/StickerActions.tsx, Canvas.tsx, Surface.tsx and editor.tsx. The clipboard is local to the editor tab. CustomSize.tsx uses sizing.ts to subtract fixed borders before proportional scaling. Finished size includes transparent padding and is measured before rotation. Placement checks use rotated bounds. Reference https://www.canva.com/help/add-elements/

## A4 pages and extraction
Choose A4 sheet in the editor. Add page inserts a blank sheet after the current one, inheriting spacing and background. New A4 project in the header starts a separate project. Pages shows or hides a thumbnail strip. Select a thumbnail to edit it, or use the arrows beside the page number. The plus at the end appends a sheet.

Select the page count or Manage sheet pages to duplicate, move or delete pages. The trash icon on each thumbnail deletes that page. Delete on a focused thumbnail targets the page, and Ctrl+D or Cmd+D duplicates it. Nonempty pages require confirmation. The last page stays in the document. Undo and Redo include page edits. The thumbnail strip is a layout reference using source crops, not a color or effects proof. Page interaction reference [Canva page management](https://www.canva.com/help/manage-pages/).

Save keeps all pages in one project. The target PPI applies across pages. Sticker edits, selection and layout operate on the current page. Export offers the active page PNG or cutlines separately from selected artwork. Switch pages for another export.

In Extract, start with Separate stickers. Try Find faint or small details for pale ink, or Join nearby pieces for fragmented lettering. Choose a contour or use the list. Clear Include in batch for unwanted regions. The single action applies one design. Batch extraction replaces the source and lays out that page again, inserting more sheets when necessary. Switch scan mode before excluding designs, as a new scan resets the selection. For merged designs, draw a box and open Exact crop in pixels. Turn off background isolation to keep the full rectangle. The source file is preserved.

## Phase 1 selection and history
On a sheet, Shift-click or use the Layers checkboxes to extend the selection. Ctrl+A or Cmd+A selects the page artwork when editing the canvas. Drag the selection together or nudge with arrow keys (1 mm, or 5 mm with Shift). A blocked move leaves the whole set unchanged. Click blank paper or press Escape to deselect. Page export remains available. Keyboard commands leave inputs and page navigation controls alone.

Use Copy, Duplicate or Delete on a selection. Blank pages offer Paste after copying. Copies retain relative placement when space permits. The placement fallback may arrange copies separately to fit. A failed placement adds nothing. Edit only sticker returns to individual settings. Crop and mask are single-object actions.

Single focuses one sticker in an A4 project. Back to A4 returns to the page. The page bar stays available and the view changes do not consume Undo. Rename commits on blur or Enter. Escape cancels a name draft. History retains the document and selected IDs before and after an edit, including which sheet was edited.

## Phase 1 local drafts and versions

After a committed edit, wait for Draft saved in the header. Autosave targets a separate recovery draft on this installation, usually after 800 ms of inactivity. While editing continuously it attempts a write about every four seconds. A refresh before the first acknowledgment or a crash during a write can lose recent edits. Temporary gestures, uncommitted input and open dialog settings are not project edits. A failed draft shows a retry action. Switching projects with unsaved edits requires a successful recovery write.

Open project lists recovery drafts separately from manual saves. Review recovery drafts is also offered on startup when drafts exist. Open a draft to work on a copy and save it explicitly when ready. The original draft remains available until removed using its trash button and confirmation. Save (Ctrl+S or Cmd+S) updates the current saved project and clears its active editing draft. History beside a project opens earlier saves as independent copies. The displayed archive time is when an older save was superseded. Save a copy in Open project switches to a separate saved project with fresh undo history. This also resolves a two-tab save conflict.

These records reference the installation's local artwork. They do not replace a backup of the SQLite database and asset files. Earlier saves currently have no automatic expiration.

## A4 layers

Choose Layers to name a sticker, move it forward or back, or select several with the checkboxes. Ctrl/Cmd+G groups the current selection. Add Shift to ungroup. A group moves as one unit. Grouping several groups combines them into one level. Copies receive independent group IDs.

Use the eye and padlock for the whole group or a single ungrouped sticker. Hidden layers keep their place and disappear from the sheet, thumbnails and A4 exports. Locked layers print normally and stay out of editing selections. Auto-arrange keeps grouped, locked and hidden artwork in place.

Align one unit to the printable page or several to their shared bounds. Space X and Space Y distribute three or more units with equal gaps, including rotated borders. If alignment conflicts with another sticker or the minimum gap, the editor leaves the layout intact.

## Precision placement

On an A4 sheet, open Arrange. Enter X and Y in millimeters from the top left of the page to the center of the sticker or selection, then choose Apply position. The selection stays together. The editor rejects positions that break the print margin or minimum spacing.

Snap while dragging is enabled by default. Pink lines show alignment with page margins, page centers, other visible stickers, spacing and custom guides. Hold Alt while dragging to bypass snapping. Keyboard nudges and numeric positioning bypass it automatically.

Enable Show mm rulers to click a position along the top or left ruler. Use Add guide for a decimal coordinate. A vertical line uses X from the left, a horizontal line uses Y from the top. Click a guide tag to remove it. Undo restores removed guides. Hiding custom guides also disables snapping to them.

Each page holds up to 40 guides. New and duplicated pages inherit the current guides and can then be edited independently. Guide locations are saved with the project. Display and snapping switches last for the current session. Rulers and guides are omitted from PNG and SVG output.

## Create text and shape stickers

Choose Design or Create with text and shapes. Pick Text only for transparent lettering. For a plain shape, clear the text and select a shape. A combined label can hold up to five lines and 160 characters. Use line breaks to control wrapping. Alignment positions shorter lines relative to the longest line. Text size is relative to the space inside the shape.

Set the longest artwork side in mm before adding. Select one design and choose Edit design in Properties to change it later. Updating the source clears pixel masks and crops. Undo restores the previous artwork. The outline and rotation stay in place. Text and its shape form one sticker. Saved artwork prints from the stored PNG even if the local fonts change.

## Layered sticker designs

Open Design and choose a base shape or transparent text. The base defines the sticker frame. Add text and Add shape create independent layers above it. Choose an entry in Design layer to edit it. Drag across the preview or use Horizontal and Vertical to move the selected layer through the available space. Zero aligns the layer to the left or top and 100 aligns it to the right or bottom. Size is a percentage of the largest fit after rotation. Layers stay inside the rectangular frame and can extend past curved edges.

Up to 12 extra layers can be moved forward or backward, hidden, duplicated and deleted. A hidden layer remains editable and is omitted from rendered artwork. Lettering effects provide all caps and text outlines. All caps preserves the original typed text. Choose a palette, the color target and a swatch. Project reuses colors from existing designs across the project's pages. Add sticker or Update sticker saves the composition as one sheet item. Undo on the sheet reverts the whole edit.

### Text-only artwork

A standalone Text only design renders to the visible lettering bounds with one transparent pixel around the edge. This reduces blank space in the sticker preview and makes the initial size reflect the lettering. Designs with layers still render into their existing composition frame. Saved artwork continues to use its existing asset until an edit creates a new one.

### Flip artwork and manage saved projects

Select a sticker and open Properties to flip it horizontally or vertically in its own axes. Rotate and resize handles stay in place. Crop and extraction continue to edit the source orientation. Mask brushes can be used on the mirrored canvas. Undo and redo record flips like other artwork edits.

The Open project library can move saved projects to Trash and restore them with their history. Trash keeps editable artwork and original assets. An open project stays in the editor when moved to Trash. Restore and reopen it to resume editing that save, or use Save a copy to preserve the open edits separately.

### Split stickers joined by narrow connections

In Extract, choose Split narrow connections when two to four nearby designs are connected by thin artwork. The mode proposes boundaries on the original sheet. Inspect the regions before extracting, then join or redraw them if a connection belongs to a single design. Previously saved extraction settings keep their original behavior.

### Photo composition, cut clearance and paper

In Design, choose a Transparent base and add an image, text or shapes. An image layer retains its uploaded asset and can be moved, resized, rotated, hidden, duplicated and reordered. Save and reopen the design to edit those layers again. Photo layers contribute to the effective PPI estimate. The final design uses the selected composition frame.

In Outline, set the cut offset in millimetres. Use One path around all artwork for a convex enclosure around separate elements. This may enclose empty space between distant elements. The printed border stays independent of the cut path.

Under Print settings on a sheet, choose A4, A5, A3, Letter or custom paper and set orientation and margin. Applying paper settings keeps physical sticker sizes and rearranges movable stickers if necessary. A change that cannot fit every page is rejected. Remove guides outside the new dimensions before applying a smaller size. Export offers artwork-only PDF, artwork with cutlines in SVG, and separate cutline SVGs.

### Finish a sheet PDF

In Export, open PDF print options before downloading all pages. Choose a bleed width to extend edge color, turn on generic corner registration marks, or include a vector CutContour spot separation. The options apply to this export. Keep enough space between stickers for bleed and use actual-size printing to preserve dimensions.
