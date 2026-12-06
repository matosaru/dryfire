# Working context

Updated 2026-12-06. Active request: resolve the outstanding NAV-LOCALE-REC-01 GitHub failures. Work on `b`; preserve `main`. The user requires GitHub `b` Actions for builds and verification. Full source and status history: [implementation history](../implementation-history.md).

- **Done:** Latest run `47681273194` validates and builds; public screenshots and both WebKit performance jobs pass. The public Chromium comparison is slower by about 30 ms cold / 8 ms warm; preview Chromium is slower by about 30 ms cold / 22 ms warm. Preview Drills and History React-handoff screenshots fail in eight cases. No merge or release; version `0.8.15`.
- **Fixes prepared locally:** Pass `CAPABILITIES.advancedGraphs` into the initial Drills React mount so Full preview copy survives handoff; ensure the lazily owned ProgressContent stylesheet loads when `progressView` first renders its native chart, before React upgrade; added regression assertions.
- **Checks:** `docs:generate` completes; `docs:check` exits successfully but flags source-review fingerprints for `src/main.js` and `src/optional/progressView.js`. `git diff --check` passes. No local build/browser test used.
- **Next:** review minimal diff and commit/push to `b`; inspect GitHub screenshots, payload and performance results. If screenshot failures remain, use the job's annotated data to identify exact changed pixels. Continue timing diagnosis without changing original runtime thresholds or baselines. Do not merge while any required gate fails.
- **Estimate:** 20–40 minutes for first GitHub validation/follow-up, plus 2–4 active engineering hours to isolate and fix the Chromium timing regression. Active time not tracked. No claim that these local fixes are verified.
