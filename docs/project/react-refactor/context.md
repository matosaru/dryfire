# Working context

Updated 2026-12-06. Active request: resolve the outstanding NAV-LOCALE-REC-01 GitHub failures. Work on `b`; preserve `main`. The user requires GitHub `b` Actions for builds and verification. Full source and status history: [implementation history](../implementation-history.md).

- **Done:** `b` commit `715ea84` passed validation, all 201 public screenshots, and all four Chromium/WebKit timing gates in both editions. The English-only shell skip restored startup timings within the existing thresholds. Preview Drills handoff passes.
- **Open:** Four preview History native-to-React screenshot comparisons still fail (dark/light × Chromium/WebKit) after chart stylesheet and computed-color checks pass. Added changed-pixel bounds and History text/height/landmark diagnostics; the next `b` run must identify the exact visual delta.
- **Checks:** GitHub `b` validation, public screenshots, and public/preview Chromium/WebKit performance pass. Do not update screenshots or timing limits to hide the failure. No local browser/build tests.
- **Next:** Push the History diagnostics and inspect their output, fix the remaining parity issue, then require a clean branch/PR run before main merge.
- **Estimate:** 20–40 minutes for the next diagnosis and acceptance cycle; active time not tracked.
