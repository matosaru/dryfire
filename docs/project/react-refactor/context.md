# Working context

Updated 2026-12-01. Current task: repair the localization candidate’s failing GitHub Actions run; user authorized fixes and earlier directed that the candidate be pushed to `b`. Keep `main` untouched. Source plan and localization history are in [implementation history](../implementation-history.md) and [localization plan](../localization-plan.md).

- **Diagnosis:** `b` CI run `46542195392` at `7e8f740` failed only the preview screenshot matrix. Chromium guide-return coverage restored `practiceRepetitions` as `10` instead of edited `17`. Validation, public screenshots, and all four performance jobs passed.
- **Fix in progress:** retain event-captured values for edited setup controls, synchronize untouched controls from the live retained form at guide handoff, and cover both behaviors in `practiceController.test.js`.
- **Verified locally:** practice-controller Jest suite 64/64; guide runtime in Chromium 20/20 repeated cases; runtime lint, typecheck, and whitespace checks pass. Version remains `0.8.13`.
- **Next:** commit and push to `localisation` and `b`; require the full GitHub Actions run, then confirm whether the tested `b` artifact deploys to `dryfire-dev`. Do not report deployment until the deployment run succeeds. GitHub Actions variable visibility returned HTTP 403, so the deployment enablement setting is not verified.
