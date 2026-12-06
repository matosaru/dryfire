# Working context

Updated 2026-12-06. Active request: resolve the outstanding NAV-LOCALE-REC-01 GitHub failures. Work on `b`; preserve `main`. The user requires GitHub `b` Actions for builds and verification. Full source and status history: [implementation history](../implementation-history.md).

- **Done:** `b` commit `2faec2c` run `47690770343`: validation, public screenshots, and both WebKit performance jobs pass. Preview screenshots exposed two test/product issues: Full-edition native Drills copy can be set before locale loading and stay as a missing-message marker, and CSS validation incorrectly assumed a particular Vite stylesheet filename. Both are corrected locally: refresh native sequence copy after localization and verify actual SVG stroke styling at the History handoff.
- **Open:** Chromium performance jobs for `47690770343` are still running. Previous Chromium regressions remain unconfirmed until those results arrive. No merge or release; version `0.8.15`.
- **Checks:** The prior `b` run’s preview tests failed before screenshot equality because they asserted a guessed stylesheet filename and captured a transient missing-message marker. Current changes add visible-copy and computed-style regression checks. No local browser/build run; continue using GitHub Actions on `b`.
- **Next:** Refresh documentation fingerprints, push the correction to `b`, then follow its GitHub screenshot/performance results. Keep timing gates and screenshot baselines unchanged; do not merge while required checks fail.
- **Estimate:** About 20–40 minutes for next GitHub acceptance and any screenshot follow-up; if Chromium remains outside the existing timing thresholds, 2–4 active engineering hours to isolate and fix it. Active time not tracked.
