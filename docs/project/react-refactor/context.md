# Working context

Updated 2026-12-01. Current task: repair the localization candidate’s failing GitHub Actions run; user authorized fixes and earlier directed that the candidate be pushed to `b`. Keep `main` untouched. Source plan and localization history are in [implementation history](../implementation-history.md) and [localization plan](../localization-plan.md).

- **Diagnosis:** CI runs `46542195392` and `46544537934` failed guide-return screenshot coverage because a stale `focusout` could overwrite the repetitions value (`17`) with the React-retained default (`10`). All validation and performance jobs passed; screenshots failed in Chromium.
- **Fix in progress:** explicit input/change edits are now protected from later blur/focusout values; blur/focusout remain a fallback for fields without captured edits. A regression test reproduces the stale-focusout ordering.
- **Verified locally:** practice-controller Jest suite 66/66; rebuilt preview guide runtime in Chromium 20/20 repeated cases; runtime lint, typecheck, docs review/generate/check, and whitespace checks pass. Version remains `0.8.13`.
- **Next:** commit and push the second correction to `localisation` and `b`; require the full GitHub Actions run, then confirm whether the tested `b` artifact deploys to `dryfire-dev`. Do not report deployment until the deployment run succeeds. GitHub Actions variable visibility returned HTTP 403, so deployment enablement is not verified.
