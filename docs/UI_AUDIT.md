# Sticker Studio UI audit

24 December 2026 | M5 | Single editor route at /

The review covered the page and layout, the editor controller, the component tree and shared styles. The API route has no independent user interface.

| Area | Finding | Change |
| --- | --- | --- |
| Mobile navigation | At 320 px the header overflowed by 227 px and tools by 171 px. At 390 px the overflows were 157 and 149 px. | Two-row project controls, responsive tool grid and compact landscape rail. Both controls fit at 320 and 390 px in Chrome. |
| Workspace | A fixed 660 px mobile section pushed properties below the viewport. | The canvas shares available height with a collapsible inspector. Short landscape layouts reserve space beside the canvas. Closing properties restores the full preview. |
| Starting work | Idle zoom controls and unavailable editing tools competed with upload. | Custom sticker illustration, file-drop feedback, clear upload and A4 actions, contextual controls and physical print guidance. |
| Editing | Selection states relied on color. Panels could retain unrelated scroll positions. | Pressed states, keyboard selection, stronger focus outlines, panel scroll reset and larger controls. Scoped canvas layout rules keep the background controls independent. |
| Projects | New and open could silently replace edits. | Confirm before discarding changes. Cancel preserved the test artwork. |
| Dialogs | Background actions and keyboard shortcuts could interfere with the dialog. | Inert editor background, focus containment and restoration, Escape handling and scrolling for short screens. |
| Export | A4 downloads were below sticker options and the heading excluded SVG. | Sheet and sticker actions have separate groups. Advanced PNG options expand on demand. Spacing conflicts have explicit guidance. |

## Verification

Headless Chrome with Playwright against the local dev server. Sample artwork and intercepted API responses isolated the browser checks from saved projects. Exercised A4 mode, Select, Mask, Outline, Arrange, Layers, custom size, export, help, library, crop, enhance and extraction. Checked horizontal overflow in the shell, panel rows and dialogs, reverse Tab and Escape. Separately checked focus return at ten sizes. The populated sweep used these CSS pixel dimensions across iterations.

- 320 x 568, 390 x 844, 568 x 320, 720 x 540, 721 x 820
- 768 x 1024, 820 x 1180, 844 x 390, 850 x 600, 851 x 600, 932 x 430
- 1024 x 768, 1366 x 768, 1440 x 900, 1920 x 1080, 2560 x 1080

This is layout and interaction coverage. Real touch gestures, virtual keyboards, screen readers, Safari, Firefox, exported file contents and physical print fidelity still need dedicated checks. On compact screens the status strip may scroll horizontally and the inspector can temporarily hide zoom controls. Close properties to restore them.
