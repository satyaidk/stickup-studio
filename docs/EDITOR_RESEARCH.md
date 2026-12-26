# How makers design, arrange and print stickers

Research notes • 24 December 2026 • [Prioritized roadmap](EDITOR_ROADMAP.md)

## Decision in brief

Give beginners three recognizable starting points. **Make a sticker** opens artwork, **Extract a sheet** opens a scan review, and **Design a sheet** opens page setup. All three should land in the same editable project. An experienced maker should be able to skip the guidance, enter exact dimensions, apply a saved print profile, and export a page range.

The most important distinction is between **what gets edited together**, **what gets printed together** and **what gets cut together**. Consider a logo, the words “Thank you” and two stars. The maker might want four editable elements, one printed sticker and one closed outer cut. Duplicating the sticker 20 times should create 20 cuts. Moving the 20 copies as a group should leave the cut count unchanged.

## Evidence and scope

I compared first-party product instructions, two suppliers' production specifications and accessibility guidance with the working tree on stage at bc3f99c including the pending editor changes. I ran local Chrome interaction probes with intercepted API calls and generated scanner fixtures in memory. The observations below distinguish published behavior, local results and proposed designs. This was a documentation review of other products. It did not include paid-product trials, physical cutter tests or user interviews. Availability by plan and platform can change.

## What to learn from other editors

| Workflow | Published behavior | Decision for Sticker Studio |
| --- | --- | --- |
| Canva pages | [Page management](https://www.canva.com/help/manage-pages/) distinguishes scrolling, thumbnails and a grid. [Page and element locks](https://www.canva.com/help/lock-and-unlock-elements/) protect content. | Keep the existing strip for short jobs. Add a large overview for comparing pages, naming them, moving ranges, locking masters and choosing output. Reuse page identities across views. |
| Canva object editing | [Layers](https://www.canva.com/en_gb/help/finding-and-arranging-layers/) expose obscured objects. [Groups](https://www.canva.com/help/layer-group-align/) allow editing inside a selection. [Frames](https://www.canva.com/help/using-frames/) constrain image placement. | Show an outline of the artwork, text and decorations inside each sticker. Support entering and leaving a group, replacing a photo without moving the frame and selecting through overlap via Layers. |
| Canva discoverability | [Keyboard controls](https://www.canva.com/help/canva-keyboard-shortcuts/) cover canvas navigation and editing. [Text effects](https://www.canva.com/help/text-effects/) expose effects with adjustable controls. | Keep visible commands, add search by task and show shortcuts next to actions. Offer a few editable text treatments with undo and reset. |
| Canva recovery and localization | [Version history](https://www.canva.com/help/version-history/) allows recovery. [Translation](https://www.canva.com/help/translate-canva-designs/) can preserve a source page and adapt direction. | Start with local recovery and revision copies. Test mixed scripts and right-to-left text before considering translation. A translated copy should preserve the original design. |
| Canva output | [Margins and bleed](https://www.canva.com/help/margins-bleed-crop-marks/) support print preparation. [Selection download](https://www.canva.com/help/download-selection/) separates selected artwork from the document. | Show exactly which pages or stickers will export. Distinguish paper crop marks from sticker cut contours. Give an actual-size proof and an explicit asset-only export. |
| Photoshop | [Non-destructive workflows](https://helpx.adobe.com/photoshop/desktop/create-manage-layers/create-layer-compositions/non-destructive-editing-techniques.html) keep transforms, adjustments, masks and filters editable. [Feathering](https://helpx.adobe.com/uk/photoshop/desktop/make-selections/refine-modify-selections/define-feathered-edges.html) softens an edge. [Perspective crop](https://helpx.adobe.com/photoshop/desktop/crop-resize-transform/crop-straighten/transform-perspective-while-cropping.html) corrects angled captures. | Keep the original linked. Store the crop, matte, refinements and effects separately. Offer light, dark and actual background previews. A soft printed edge should not force a wavy cut. |
| Illustrator layout | [Artboard commands](https://helpx.adobe.com/illustrator/desktop/create-manage-artboards/organize-manage-artboards/use-artboard-context-menu.html), [key-object alignment](https://helpx.adobe.com/illustrator/desktop/manage-objects/arrange-objects/align-and-distribute-objects.html) and [PDF artboard ranges](https://helpx.adobe.com/illustrator/desktop/save-and-export/export-files-to-different-formats/save-and-export-adobe-pdf-files.html) support precise production. | Pick an anchor before aligning. Distinguish page, printable area, selection and fixed reference object. Allow exact edge gaps in mm. Page order and print order must agree. |
| Illustrator and Inkscape paths | [Offset Path](https://helpx.adobe.com/ph_en/illustrator/desktop/manage-objects/edit-objects/offset-duplicate-objects.html) controls distance and joins. [Compound shapes](https://helpx.adobe.com/illustrator/desktop/manage-objects/reshape-transform-objects/create-compound-shapes-with-pathfinder.html) combine geometry. [Image Trace](https://helpx.adobe.com/illustrator/desktop/manage-objects/traces-mockups-symbols/image-trace-presets.html) and [Inkscape tracing](https://inkscape-manuals.readthedocs.io/en/latest/tracing-an-image.html) expose tradeoffs in detail. | Start with outside-only contours, join choice, offset, gap closing and minimum island size. Preview paths over print at final scale. Keep vectorizing a logo separate from finding its cut boundary. |
| InDesign and Photoshop print | [Preflight](https://helpx.adobe.com/indesign/desktop/print/preflight/configure-and-use-the-preflight-panel.html) locates document errors. [Color management](https://helpx.adobe.com/photoshop/desktop/print/print-with-color-management.html) depends on the conversion workflow and printer profile. | Make the check results clickable. Report actual color handling. Keep generic RGB output available. Require a tested profile and workflow for color-managed claims. |
| Cricut Design Space | [Create Sticker](https://help.cricut.com/hc/en-us/articles/19366738622359-How-to-use-Create-Sticker-in-Design-Space) combines artwork, offset and cut choices. [Attach](https://help.cricut.com/hc/en-us/articles/360009380514-How-to-use-Attach-in-Design-Space) retains placement. [Print Then Cut](https://help.cricut.com/hc/en-us/articles/360009387274-How-to-Print-Then-Cut-in-Design-Space) describes printable layers and the integrated workflow. | Offer separate actions for keeping placement, making one sticker and sharing a cut boundary. Keep source layers reversible. A file export cannot set blade depth or guarantee kiss cuts. |
| Silhouette Studio | [Basic Edition features](https://silhouetteamerica.freshdesk.com/support/solutions/articles/35000273382) describe automatic tracing along PNG transparency and an option to disable it. | Detect usable alpha first and show resulting outlines. Let users disable tracing and retain printed content without a cut. |
| Avery and Adobe Express | [Avery Edit One / Edit All](https://www.avery.com/help/article/edit-one-or-edit-all-each-label-different-or-every-label-the-same) distinguishes shared formatting from individual edits. [Express bulk creation](https://helpx.adobe.com/express/web/bulk-create-and-automate/bulk-create.html) generates variations from data. | Start with one design, quantity and fill sheet. Later bind names, prices or artwork to rows. Preview outliers, overflow and missing data before generating pages. |
| Figma and Procreate | [Component instances](https://help.figma.com/hc/en-us/articles/360038662654-Guide-to-components-in-Figma/) inherit changes with overrides. [QuickShape](https://help.procreate.com/procreate/handbook/guides/quickshape) cleans up hand-drawn geometry. | Make linked copies explicit and offer detach. Begin drawing with circles, rectangles and editable curves. Gesture-based shape recognition can wait for stylus research. |

## A real production conflict

These instructions apply to particular products. Recheck the selected provider and material before releasing a preset.

| Source | Published constraints | Consequence |
| --- | --- | --- |
| [StickerApp multiple kiss cuts](https://stickerapp.com/support/stickers/products/sticker-sheet/multiple-kiss-cuts-on-one-sheet) | Individual closed cutlines, 2 mm spacing, 2 mm to sheet edge, 2 mm bleed and minimum 10 × 10 mm. The provider also recommends extra safety spacing. | Treat required limits, recommended safety and bleed as separate settings. Verify how the provider handles adjacent bleeds before automating. |
| [Sticker Mule sticker sheet spacing](https://www.stickermule.com/faqs/stickermule/how-much-space-is-required-between-each-image-on-a-sticker-sheet) | 0.25 in between designs and minimum 0.75 × 0.75 in per design, equivalent to 6.35 mm and 19.05 × 19.05 mm. | A 15 mm square at 3 mm spacing misses both of these requirements. It meets the preceding provider's minimum size and spacing only. |
| [Cricut usable area](https://help.cricut.com/hc/en-us/articles/360009429814-How-large-can-I-Print-Then-Cut) and [calibration](https://help.cricut.com/hc/en-us/articles/360009424974-Calibrating-your-machine-for-Print-Then-Cut) | Sensor marks reserve a nonrectangular area. Calibration is part of the physical workflow. | A4 with a 5 mm inset does not establish machine compatibility. Keep the vendor's registration and cutting steps in its supported workflow until tested. |
| [Avery printing guidance](https://www.avery.com/blog/what-kind-of-printer-do-i-need-for-printing-labels/) | Actual-size printing avoids unintended scaling. | Provide a plain-paper calibration sheet. Distinguish an incorrectly scaled print from a correctly scaled print shifted on paper. |

For a 50 mm round sticker with a 2 mm printed border inside the finished edge, the inner artwork is 46 mm across. A separate 2 mm bleed beyond the cut requires a 54 mm print extent. Neither changes the 50 mm cut. At 300 PPI, 50 mm is about 591 pixels. An original with 300 usable pixels across that same 50 mm yields about 152 native PPI regardless of resampling. Use this as a teaching example, not a universal print recipe.

## Local interaction probes

Chrome, current working tree, synthetic artwork, intercepted storage and rendering. These observations do not measure how often a problem occurs.

| Reproduction | Observed result | Proposed contract |
| --- | --- | --- |
| Upload once, rename the project, blur the field, press Undo. | Title reverted and artwork count went from one to zero. Rename bypasses normal history in [editor.tsx](../app/editor.tsx). | One rename gets one undo step. Undoing it retains the upload. |
| Duplicate artwork, check both rows in Layers, press Delete with checkbox focus, then blur and press Delete. | Two remained while the checkbox had focus. After blur, only one was removed. [ScopePicker](../app/components/ScopePicker.tsx) supports batch effects while several controller actions use the active item. | Keep form controls safe, show a visible “Delete 2 stickers” action and make keyboard behavior depend on explicit editor focus. One Undo restores both. |
| Add a blank second A4 page, select Single, return to A4, then Undo. | Single showed “Make a sticker” and no page controls. Undo returned to Single instead of the previous artwork edit. No page loss was established. | Treat focusing a sticker as navigation. Keep the page breadcrumb and a clear way back. Empty pages should offer “Add artwork to page 2”. |

Code-review risks to verify next include single-file handling on drop in [Studio](../app/components/Studio.tsx), silent input reversion in [Field](../app/components/Field.tsx), editing after page switches, delayed requests after changing selection, per-page scope labels, and [thumbnail](../app/components/PageBar.tsx) differences from final masks and effects. These are not additional browser findings.

## Scanner experiment

All fixtures represent 12 intended stickers. The values below are candidate counts from [regions.py](../services/image-service/regions.py), not accuracy percentages.

| Generated sheet | Separate | Detail | Join | Interpretation |
| --- | ---: | ---: | ---: | --- |
| Solid disks | 12 | 12 | 12 | Baseline |
| Very pale disks | 0 | 12 | 0 | Offer a detail retry when the first pass finds nothing |
| Touching pairs | 6 | 6 | 6 | Each pair needs separation |
| Two rectangular pieces per design | 24 | 24 | 12 | Joining helps this particular gap |
| Detached decorative dot above each disk | 24 | 24 | 24 | Intent cannot reliably be inferred from distance |
| White rim on white | 12 | 12 | 12 | Measured box was 153 × 153 instead of intended 169 × 169 |
| Vertical patterned paper | 4 | 4 | 4 | Found tall background regions |
| Thin printed frame | 12 | 12 | 12 | Existing frame suppression worked here |

To reproduce, use a 900 × 700 white RGBA image and Pillow inclusive drawing coordinates. For n from 0 to 11, use x = 30 + 220 × (n mod 4) and y = 40 + 220 × floor(n / 4). Draw a #533688 ellipse through (x + 168, y + 168). Vary one condition per sheet. Pale uses #fff4ff. Touching moves odd indices 52 px left. Split replaces each disk with two full-height rectangles at relative x ranges 0–78 and 85–168. The dot spans (75, −29) to (93, −11) relative to the disk origin. Rim uses an 8 px white inner outline. Pattern draws #d9e5fa vertical bands 24 px wide every 50 px behind the disks. The 2 px black frame runs from (3,3) to (895,695). Call regions with auto, detail and group.

**The design implication** is that a visual boundary and a desired cut are different inputs. Identical white pixels cannot tell us where the maker intended white paper to end. Ask for the intended border or finished size and show the reconstructed cut as an editable proposal. Store manual fixes independently of a rescan.

Test [marker-based watershed](https://docs.opencv.org/4.13.0/d3/db4/tutorial_py_watershed.html) for touching objects with two user-placed seeds. Compare against a simple drawn divider on the same examples. Test [four-point perspective correction](https://docs.opencv.org/4.9.0/dd/d52/tutorial_js_geometric_transformations.html) on photographed sheets with known dimensions. Reject guesses about real-world size when neither page dimensions nor a scale reference are supplied.

## Limits of the evidence

Two forum reports suggest interview topics around [cut depth and operations](https://www.reddit.com/r/cricut/comments/1v57zrj) and [incorrectly scaled registration marks](https://www.reddit.com/r/Printing/comments/1yrd96m/). These anecdotes establish neither prevalence nor root cause. The synthetic scanner results also cannot predict performance on real stickers. The next evidence should come from consenting makers, representative sheets and measured output.
