# Working context

Updated 2026-12-01. Current task: repair the localization candidate’s failing GitHub Actions run; user authorized fixes and earlier directed that the candidate be pushed to `b`. Keep `main` untouched. Source plan and localization history are in [implementation history](../implementation-history.md) and [localization plan](../localization-plan.md).

- **Diagnosis:** CI run `46729884259` failed both screenshot editions on guide return: edited repetitions `17` reverted to default `10`. Validation and all completed performance jobs passed. The previous fix still allowed a delayed numeric `change` event to replace an input-captured value.
- **Fix in progress:** numeric input edits are authoritative once captured; delayed `change`/blur/focusout events cannot overwrite them. Select and checkbox changes still synchronize. Added a unit regression test for delayed stale `change`.
- **Verified locally:** practice-controller Jest suite 68/68; rebuilt preview guide runtime in Chromium 10/10 repeated cases; runtime lint, typecheck, docs review/generate/check, and whitespace checks pass. Version remains `0.8.13`.
- **Next:** commit and push the correction to `localisation` and `b`; require the full GitHub Actions run. The prior candidate’s Cloudflare Workers Builds check failed and the deploy workflow was skipped. The external check exposed no diagnostic details, and deployment enablement is not verifiable through the available GitHub API access. Keep `main` untouched and do not report deployment until the deployment run succeeds.
