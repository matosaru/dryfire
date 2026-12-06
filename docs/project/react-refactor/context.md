# Working context

Updated 2026-12-06. Active request: resolve the outstanding NAV-LOCALE-REC-01 GitHub failures. Work on `b`; preserve `main`. The user requires GitHub `b` Actions for builds and verification. Full source and status history: [implementation history](../implementation-history.md).

- **Done:** `b` commit `7eeacd1` passed validation, public screenshots, and both WebKit timing jobs. Preview Drills handoff passed; History/Progress browser tests reached the computed-stroke assertions and failed only because CSS hex and computed RGB colors were compared literally. Those assertions now normalize through browser computed color.
- **Open:** Chromium timing on `7eeacd1` confirmed cold startup about 30 ms slower and warm about 8 ms slower. English’s static shell is already rendered, so startup now skips the redundant shell module import/rewrite for English. German/Dutch and later locale changes still refresh normally. This optimization and normalized assertions are local and unverified by CI.
- **Checks:** `7eeacd1` validation, public screenshots, WebKit public/preview passed. Full preview screenshot comparison stopped at the color-format assertion. No local build/browser test; use GitHub Actions on `b`.
- **Next:** Refresh documentation fingerprints, push to `b`, then inspect preview screenshots and Chromium timings. Keep thresholds/baselines unchanged; no merge while required checks fail.
- **Estimate:** 20–40 minutes for GitHub acceptance and screenshot follow-up; if Chromium remains outside existing limits, 2–4 active engineering hours to isolate and fix it. Active time not tracked.
