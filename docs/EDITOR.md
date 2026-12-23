# Editor maintenance

Paths are relative to apps/web/app. Start with page.tsx and components/Studio.tsx for the mounted UI.

| Change | Files | How to check |
| --- | --- | --- |
| Save, selection, undo and keyboard commands | editor.tsx | Change one object, undo, redo and reopen a saved copy |
| Navigation and layout | components/Header, ToolRail, Toolbar, Workspace and StatusBar | Test both sheet and single modes |
| Placement and transform controls | components/Canvas, Surface.tsx, components/Handles, geometry.ts, packing.ts | Run node --test tests/geometry.mjs tests/packing.mjs from apps/web |
| Properties | components/Inspector, StickerInfo, Field and individual Panel files | Check numeric values with Enter and blur |
| Crop or extract | Selection.tsx, geometry.ts and services/image-service/regions.py | Drag all four edges and check that only the intended axis changes |
| Enhancement | Enhance.tsx and services/image-service/enhance.py | Compare at 2× and check transparency against a checkerboard |
| Export and quality | components/ExportPanel, PrintSettings, model.ts and services/image-service/render.py | Verify long edge and PNG density in tests/routes.mjs |

## Adding a tool

Register its button in ToolRail. Use Inspector for persistent properties or Dialogs for a temporary preview. Keep temporary edits in component state and commit once on pointer release or Apply. Use the editor's edit function for one object and change for project snapshots. Both must preserve asset IDs. Validate new saved fields in model.ts, with defaults or optional fields for existing projects.

## Print cleanup

Noise reduction and sharpening are opt-in per sticker, with a batch option. Original pixels and masks remain intact. The comparison omits borders and cut guides. Check fine lettering at increased zoom before applying a strong preset. For an existing print template choose the regular PNG with its target PPI. HD and 4K set the selected sticker's longest output edge to 1920 and 3840 pixels and adjust the density metadata. Neither adds genuine source detail. Some print software ignores density, so verify the physical size with a test print.
