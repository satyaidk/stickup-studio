# StickUp Studio release checklist

## Code and deployment

1. Run the Release checks workflow on the proposed commit or run `bash scripts/release-check.sh` locally. Confirm the production build, live HTTP and Chromium suites pass. Save the generated print proof from the workflow.
2. Deploy the merged `stage` revision to a separate Railway service and volume. Follow the [Railway staging guide](RAILWAY.md). Verify readiness, the anonymous challenge, both test accounts, PDF export and persistence across redeploy.
3. Back up any existing production data before enabling private accounts or migrating a library. Confirm account ownership and write access on the non-root service before promoting.

## Printer and cutter proof

Generate the proof with `python scripts/make-print-proof.py .cache/print-proof`. Choose `--paper letter` for US Letter. Use a new output directory for each run.

| File | Check |
| --- | --- |
| print-actual-size.pdf | Print on matching paper at 100% or Actual size. Measure the blue square in both axes against the 50 × 50 mm target. Check all corner marks are visible. |
| inspect-bleed-and-spot.pdf | Inspect the CutContour spot separation and verify the 1 mm colored extension past the trim. Check the printer workflow suppresses the cut separation if needed. |
| cutter-outline.svg | Import without rescaling. Confirm one closed square in the expected place on the page, then perform a test cut with the target cutter and material. |
| sticker-50mm.png | Confirm 591 × 591 pixels and an approximately 50 mm image at 300 PPI. |

Record the app commit, driver, printer, cutter model and software, material, selected file, measured dimensions, and any alignment or scaling error. Compare the results with the tolerances required by the equipment or print provider. The included marks are generic corner marks. Choose and verify a manufacturer-specific registration pattern when the device requires one.

Assess the complete user journeys in the [development audit](DEVELOPMENT_AUDIT.md) before calling the full product complete. A passing digital proof does not establish physical printer or cutter compatibility.
