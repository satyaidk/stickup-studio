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
