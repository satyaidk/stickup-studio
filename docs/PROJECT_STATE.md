# Sticker Studio - 2026-12-24
M0 foundation done for local Windows development. M1 editor and local projects done for the exercised workflow. M2 masks, M3 borders, M4 PNG sizing done for tested fixtures. M5 in progress. Detection, manual rectangular extraction, single and A4 exterior SVG paths and layout are implemented. PDF, bleed, profiles and cutter calibration not started. M6 optional AI not started.
See HANDOFF.md for checks, risk and next actions. See decisions/001.md and API_CONTRACTS.md for implementation choices.
2026-12-24 editor update: local print cleanup, HD/4K PNG sizes, component refactor, four-edge cropping and rotation controls done. See EDITOR.md and HANDOFF.md. AI remains optional and unimplemented.
2026-12-24 Scoped edits and local deblur implemented. See HANDOFF and EDITOR for settings and verification.
2026-12-24 Batch progress and automatic smooth outlines implemented. M5 continues. See EDITOR for controls and HANDOFF for checks.
2026-12-24 Floating actions, editor clipboard and custom finished size implemented and verified. See HANDOFF.md.
2026-12-24 Repository layout consolidated: Next.js app and npm project files now live at root; Python image processing remains in services/. Local SQLite, artwork, and originals moved intact from apps/web/data to root data/. See HANDOFF.md for verified root commands and current working-tree state.
