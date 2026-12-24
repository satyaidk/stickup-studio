# Sticker Studio - 2026-12-24
M0 foundation done for local Windows development. M1 editor and local projects done for the exercised workflow. M2 masks, M3 borders, M4 PNG sizing done for tested fixtures. M5 in progress. Detection, manual rectangular extraction, single and A4 exterior SVG paths and layout are implemented. PDF, bleed, profiles and cutter calibration not started. M6 optional AI not started.
See HANDOFF.md for checks, risk and next actions. See decisions/001.md and API_CONTRACTS.md for implementation choices.
2026-12-24 editor update: local print cleanup, HD/4K PNG sizes, component refactor, four-edge cropping and rotation controls done. See EDITOR.md and HANDOFF.md. AI remains optional and unimplemented.
2026-12-24 Scoped edits and local deblur implemented. See HANDOFF and EDITOR for settings and verification.
2026-12-24 Batch progress and automatic smooth outlines implemented. M5 continues. See EDITOR for controls and HANDOFF for checks.
2026-12-24 Floating actions, editor clipboard and custom finished size implemented and verified. See HANDOFF.md.
2026-12-24 Repository layout consolidated: Next.js app and npm project files now live at root; Python image processing remains in services/. Local SQLite, artwork, and originals moved intact from apps/web/data to root data/. See HANDOFF.md for verified root commands and current working-tree state.

## 2026-12-24 M5 tooling
On stage at b7ba0fc, installed Leonxlnx/taste-skill bada7b7 by archive after clone timeout. Verified .agents/skills/design-taste-frontend/SKILL.md and 15 nested manifests. Copied codex-skills/skills/frontend-design (cd9f49a) to ~/.agents/skills/frontend-design and verified all seven file hashes. Removed the clean codex-skills/ clone after rechecking the installed files. Both skills are discoverable. Both docs modified and project skill untracked. No app, API or environment changes.
Root npm.cmd run check passed types, lint and 11 tests. npm.cmd run build passed. python -m pytest services passed 12 with one skipped. Checks repeated after cleanup. Next review the project skill, start npm.cmd run dev with existing Node and Python dependencies, then check preserved projects in the library (data/).
