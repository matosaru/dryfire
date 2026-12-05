# Application localization refactor plan — CHG-070

**Status:** LOC-10 implementation is on `b` at version **0.8.14**. The first versioned CI run found a public WebKit p95 navigation regression and the expected About-page version screenshot change. Startup now reads the saved locale and library concurrently; the About screenshot baseline is updated and reviewed. Revalidation is pending; `main` is unchanged.
**Scope requested:** English remains the default; add English, German and Dutch; put user-facing copy in page-and-language YAML files plus one shared common-message file; support parameterized messages; allow language selection in Settings; preserve correct SEO; require tests to pass. Visual tests are required for the English release only.

## Follow-up ticket — LOC-10 Returning locale at site root (2026-12-05)

**Request:** persist the Settings language across browser restarts; when `/` is opened, route to the saved `/de/` or `/nl/`; store a return to English; replace unsupported saved values with English. The English canonical URL and explicit locale path behavior remain intact.

| Work item | Estimate before implementation | Result |
| --- | ---: | --- |
| L10 Verify Settings writes supported choices, including English | 0.8 h (0.6–1.0 h) | Existing persistence confirmed; English-switch regression added |
| L20 Resolve saved locale on `/`, preserving explicit locale paths | 1.0 h (0.8–1.3 h) | Implemented and covered |
| L30 Regression coverage for defaults, stored choices, invalid values and URL precedence | 1.1 h (0.8–1.4 h) | Implemented; focused and full suites pass |
| L40 Update requirements/history, verify and publish to `b` | 0.8 h (0.6–1.0 h) | First candidate CI passed as run 47506242795. Versioned CI 47507461304 exposed a WebKit p95 navigation regression and a version-related public screenshot difference; startup was parallelized and the About screenshot baseline updated. Final CI and merge are pending |
| **Total** | **3.7 h (2.8–4.7 h)** | **Implementation complete; release validation in progress**; original estimate was high because the Settings persistence path already existed |

Release/version bump remains part of the accepted feature release workflow, after acceptance on `b`; this implementation does not change `main`.

## Final acceptance status (2026-11-21)

These estimates are active Codex engineering hours, not elapsed calendar time. They include each ticket's implementation and focused tests; LOC-09 includes full integration/acceptance fixes and release preparation. They exclude fluent German/Dutch copy review by a human and the user's hands-on browser/device testing. Estimates assume the current route/build architecture remains usable and no data migration is required.

| Ticket | Status | Remaining likely | Remaining range | Main uncertainty |
| --- | --- | ---: | ---: | --- |
| LOC-01 Inventory | Done | 0 h | 0 h | Ownership inventory plus `localization:complete` static-copy audit pass |
| LOC-02 Requirements and SEO schema | Done | 0 h | 0 h | Approved route, fallback, message, and SEO contract |
| LOC-03 YAML catalogs and validation | Done | 0 h | 0 h | Compiler, schema parity, generated-file checks, and release completeness gate are in place |
| LOC-04 Locale runtime and persistence | Done | 0 h | 0 h | Browser reload restores selected locale and preserves local profile/history data |
| LOC-05 Settings and shared chrome | Done | 0 h | 0 h | Settings selector, shared shell labels, and locale-switch tests pass |
| LOC-06 Page and feature localization | Done | 0 h | 0 h | All required app/public/manual copy has EN/DE/NL catalogs; remaining source audit checks pass |
| LOC-07 Localized SEO routes | Done | 0 h | 0 h | Public artifact verifies 42 canonical pages across 14 route identities with sitemap, hreflang, canonical and robots checks |
| LOC-08 Tests and accessibility/overflow checks | Done | 0 h | 0 h | English-only pinned visual suite and cross-locale interaction/overflow checks pass |
| LOC-09 Full validation and candidate | Done on feature branch | 0 h | 0 h | User verification against the intended deployed worker is still separate |
| **Remaining corrective engineering estimate** |  | **0 h** | **0 h** | Live-build identity and owner browser acceptance are external checks; release approval remains with the owner |

The earlier feature increments are recorded below; cumulative effort before explicit timers began is not reconstructible. Catalog completeness, public route generation/SEO and the final pinned visual/docs gates pass. The exact pinned Playwright image was used for English screenshot validation, while separate German/Dutch runtime assertions cover locale switching and retained setup state.

## Reopened runtime localization findings and tickets — 2026-11-21

The owner's screenshots show German header/navigation and portions of Settings, proving the language selection loads German at least for some owners. Settings still shows `0 learned samples · 0 calibration samples…`; Practice shows its mode title, guide link, setup labels, sound labels and numeric hints in English. This is a mixed-owner/runtime refresh defect, not evidence that the German catalog is empty. The current URL is cropped and the deployed build identity is unknown, so a stale deployment/cache must also be ruled out before attributing every pixel to the current feature commit.

| Ticket | Work and current diagnosis | Estimate (likely; range) |
| --- | --- | ---: |
| L10 Build identity and reproduction | **Partial:** reproduced the mixed-locale retained setup locally on this feature branch and confirmed the app version is 0.8.0. The screenshot’s worker URL is cropped, so its deployed build cannot be correlated yet. | 0.25 h (0–0.5 h) |
| L11 Retained page locale refresh | **Done:** retained native setup forms refresh in place on locale changes and navigation; controls, drafts and listeners remain intact. | 0 h |
| L12 Settings dynamic copy | **Done:** dynamic gun/sample, device and reset summaries are recomputed from current state and catalog after locale changes. | 0 h |
| L13 Practice and Sequence retained content | **Done:** stable mode/sound IDs drive translated headings and steps; retained setup labels/options and guide copy refresh correctly. | 0 h |
| L14 Cross-screen locale regression coverage | **Done:** browser assertions cover Settings, Practice and Sequence across German/Dutch, including form draft retention; English-only visual baselines remain unchanged. | 0 h |
| L15 Full candidate and docs acceptance | **Done:** Jest 1,319/1,319, smoke 16/16, typecheck, both linters, architecture, localization, docs, public/preview artifacts, and pinned visual 181 passed / 38 skipped / 0 failed. | 0 h |
| **Total remaining** | **Engineering work** | **0 h** |

These are forward estimates only. Time spent on this analysis/documentation update was not tracked; do not count it as implementation time. Fluent German/Dutch review and the owner's final browser/device acceptance are outside the engineering estimate. The user-requested policy remains: visual screenshots are English-only; German/Dutch correctness must be covered by runtime/unit/accessibility assertions.

## Final runtime completion pass — 2026-11-29

| Ticket | Summary | Status |
| --- | --- | --- |
| LOC-16 Static locale catalog ownership | Install the selected generated catalog before static app/manual rendering so default and localized SSR never emits translation-key sentinels. | Done; covered by template parity and localized public route tests. |
| LOC-17 Public stylesheet ownership | Generate public documents using the CSS linked from the app entry HTML, not Rollup's unstable first CSS asset (which may be a lazy page stylesheet). | Done; public mobile screenshots pass after rebuild. |
| LOC-18 First-render feature edition state | Pass edition-owned custom-drill visibility into the first React Drills render; fix offline tests to import only `.js` assets. | Done; covered by Drills unit test and edition/offline browser tests. |
| LOC-19 Final acceptance and branch update | Run full unit, localization, architecture, docs, build/artifact and pinned English Chromium checks; push completed feature to `localisation` only. | In progress pending preview/public artifact verification and push. |

Validation: Jest **196 suites / 1,336 tests**, typecheck, `localization:complete`, architecture verification, both linters, smoke **16/16**, docs check, focused browser reruns, and pinned full Chromium **112 passed / 5 skipped / 0 failed**. Preview/public artifact and profile checks are completing. Version stays **0.8.0** until the feature is complete; this update does not change `b` or `main`.

**Tracked corrective increment — 2026-11-21:** Fixed locale refresh for retained Settings, Practice and Sequence copy, including labels created before their lazy React owners mount. Added retained-form and end-to-end German/Dutch assertions for summaries, titles, setup labels, sound steps, route changes and draft preservation. Full validation passes: Jest **189 suites / 1,319 tests**, smoke **16/16**, typecheck, both linters, architecture, localization completeness, docs, public and preview artifacts; pinned visual suite **181 passed / 38 skipped / 0 failed**. Regenerated the 10 English guide animations from the pinned browser. Active elapsed time is approximately **45 minutes (0.75 h)**, including verification waits. Live version/deployment correlation remains unverified because the screenshot URL is cropped. No version bump, release or deployment; `b` and `main` remain unchanged.

**Tracked increment — 2026-11-20:** Added a static-source audit to the localization completeness gate for raw visible JSX text, accessible labels, application-level English fallback copy, direct DOM text assignments and legacy text-node helpers; only approved product/brand literal text is allowlisted. Localized Practice/Sequence initial review-shell titles, routed the Practice latest-result fallback through common catalog labels, and removed a dead English-only About summary helper. The bridge test now reads About copy from YAML. Regenerated and visually reviewed the 10 English guide exports in the pinned Playwright image; refreshed and checked the source manifest. Full Jest passes **188 suites / 1,299 tests**, smoke **16/16**, typecheck, component/runtime lint, architecture, localization completeness, `docs:check`, public/preview builds and distribution checks pass. Pinned visual suite: **179 passed, 38 skipped, 0 failed**. Active elapsed time approximately **24m (0.40 h)**, 20:02–20:26 UTC. Remaining forecast is **11.75 h (4.95–17.75 h)**; user-owned fluent translation review and device acceptance remain separate. No version bump, merge, release or deployment; `b` and `main` remain unchanged.

**Tracked increment — 2026-11-20:** Microphone interruption, disconnection, mute and input-timeout failures now use stable codes for EN/DE/NL display, retaining English diagnostics only; the capture monitor suppresses duplicate errors during teardown. Sound Check attempt-count validation now maps to its localized EN/DE/NL guidance by stable code. Focused audio, Sound Check and translation checks pass (**22 tests / 3 suites**), `localization:complete`, typecheck, runtime lint and documentation verification pass. Active time approximately **5m (0.08 h)**, 20:36–20:41 UTC. LOC-06 remaining is **9.67 h (3.92–13.92 h)**; total feature remaining is **11.67 h (4.87–17.67 h)**. No release/version change; `b` and `main` remain unchanged.

**Tracked increment — 2026-11-20:** Sound Check analysis feedback now stores a stable code and is translated again after locale changes; unknown causes receive localized recovery guidance instead of raw diagnostic text. The global error presenter likewise uses a localized fallback for unmapped failures while logging original diagnostics. German/Dutch controller and fallback coverage passes; focused tests: **19 tests / 2 suites**; typecheck, runtime lint and catalog/source completeness pass. Active time approximately **4m (0.07 h)**, 20:47–20:51 UTC. LOC-06 remaining is **9.60 h (3.85–13.85 h)**; total feature remaining is **11.60 h (4.80–17.60 h)**. No release/version change; `b` and `main` remain unchanged.

**Tracked increment — 2026-11-20:** Moved app no-JavaScript guidance, guide example fallback label, and generated 404 copy into public-site EN/DE/NL YAML. Locale-specific not-found content stays `noindex`; localized no-JavaScript guidance points to matching About and Help routes. Added fallback-template coverage (4 tests, 1 suite). Focused tests and full localization completeness pass. Active elapsed time approximately **6m (0.10 h)**, 20:51–20:57 UTC. LOC-01 remaining estimate is **0.65 h (0.3–1.0 h)**; LOC-06 is **9.45 h (3.7–13.7 h)**; total feature remaining is **11.35 h (4.55–17.20 h)**. No version bump, release, merge or deployment; `b` and `main` remain unchanged.

**Validation follow-up — 2026-11-20:** Full Jest passes **189 suites / 1,313 tests**, smoke **16/16**, localization completeness/source audit, typecheck, both linters, architecture, docs, public and preview builds/artifact checks, and build-profile verification pass. Exact pinned Playwright Docker suite passes **179 tests, 38 skipped, 0 failed**. A separate host Chromium run is noncanonical and had screenshot mismatches; its run is superseded by the exact pinned image. Active time for fallback implementation and validation totals approximately **15m (0.25 h)**, 20:51–21:06 UTC. LOC-06 remaining is **9.20 h (3.45–13.45 h)** and total remaining is **11.10 h (4.30–16.95 h)**. No version bump, release, merge, deployment, or change to `b`/`main`.

**Tracked increment — 2026-11-20:** Added a static-source audit to the localization completeness gate for raw visible JSX text, accessible labels, application-level English fallback copy, direct DOM text assignments and legacy text-node helpers; only approved product/brand literal text is allowlisted. Localized Practice/Sequence initial review-shell titles, routed the Practice latest-result fallback through common catalog labels, and removed a dead English-only About summary helper. The bridge test now reads About copy from YAML. Regenerated and visually reviewed the 10 English guide exports in the pinned Playwright image; refreshed and checked the source manifest. Full Jest passes **188 suites / 1,299 tests**, smoke **16/16**, typecheck, component/runtime lint, architecture, localization completeness, `docs:check`, public/preview builds and distribution checks pass. Pinned visual suite: **179 passed, 38 skipped, 0 failed**. Active elapsed time approximately **24m (0.40 h)**, 20:02–20:26 UTC. Remaining forecast is **11.75 h (4.95–17.75 h)**; user-owned fluent translation review and device acceptance remain separate. No version bump, merge, release or deployment; `b` and `main` remain unchanged.

**Tracked increment — 2026-11-20:** Fixed a delayed React mount that mislabeled an existing custom drill as a new drill; History's React verification matrix now uses localized sound names while retaining stable IDs for data and correctness; refreshed the English first-gun disclosure and corrected a missing cue-message space. Updated the corresponding unit/browser assertions and reviewed the changed History screenshot. Regenerated and visually reviewed all 10 English practice-guide examples with the pinned Playwright image; refreshed the guide exports and manifest, removed a stale source fingerprint for a deleted component file, and regenerated/check-verified the screen documentation. Full Jest passes **187 suites / 1,292 tests**, smoke **16/16**, typecheck, component/runtime lint, architecture, complete catalogs and `docs:check` pass. Pinned visual suite: **179 passed, 38 skipped, 0 failed**. Public SEO artifacts verify 42 canonical pages across 14 routes; preview distribution and build profile verify. Active elapsed time was approximately **31m (0.52 h)**, 19:24–19:55 UTC. LOC-04/07/08 are now done; remaining forecast is **12.49 h (5.49–18.74 h)**. No version bump, merge, release or deployment; changes remain on the feature branch.

**Tracked increment — 2026-11-20:** Added stable localization codes and shared EN/DE/NL messages for stale event/session records and invalid training data, preserving diagnostic messages for storage callers. Focused persistence/localization tests pass **60 tests / 3 suites**; full Jest passes **186 suites / 1,282 tests**, smoke **16/16**, typecheck, both linters, architecture, and catalog completeness pass. Public and preview builds plus `verify:dist` pass; public output verifies 42 canonical pages across 14 routes. Actual active time **5m 41s (0.09 h)**, 18:18:26–18:24:07 UTC. LOC-06 remaining is **10.40 h (4.65–14.65 h)**; feature remaining is **20.98 h (10.23–34.48 h)**. Visual/docs evidence gates are still open; the feature branch only was changed, with no version bump, release, merge or deployment; `b` and `main` unchanged.

**Tracked increment — 2026-11-20:** Practice Guide lazy-load recovery now reports a stable `GUIDE_UNAVAILABLE` code so localized feedback does not depend on matching English error text. Focused bridge/localization tests pass **19 tests / 2 suites**; typecheck, runtime lint and catalog completeness pass. Actual active time **32s (<0.01 h)**, 18:25:59–18:26:31 UTC. LOC-06 remaining is **10.39 h (4.64–14.64 h)**; total remaining is **20.97 h (10.22–34.47 h)**. Feature branch only; no version bump, release, merge or deployment; `b` and `main` unchanged.

**Tracked increment — 2026-11-20:** Audio analysis/capture failures now carry stable codes for quiet/short/distorted samples, unavailable microphone/browser capabilities, permission denial, missing input and stopped listening. Localized feedback no longer depends solely on exact English diagnostic matching. Focused tests pass **30 tests / 3 suites**; typecheck, runtime lint and catalog completeness pass. Actual active time **1m 59s (0.03 h)**, 18:26:31–18:28:30 UTC. LOC-06 remaining is **10.36 h (4.61–14.61 h)**; total remaining is **20.94 h (10.19–34.44 h)**. Feature branch only; no version bump, release, merge or deployment; `b` and `main` unchanged.

**Tracked increment — 2026-11-20:** Navigation locking, unsaved Practice results and History chart-load failures now use stable codes and shared catalog copy. Added German/Dutch translation assertions and navigation guard coverage. Focused tests pass **13 tests / 2 suites**; full Jest **186 suites / 1,284 tests**, smoke **16/16**, typecheck, both linters, architecture, locale completeness, public/preview builds and artifact verification pass. Actual active time **5m 22s (0.09 h)**, 18:28:30–18:33:52 UTC. LOC-06 remaining is **10.27 h (4.52–14.52 h)**; total remaining is **20.85 h (10.10–34.35 h)**. Feature branch only; no version bump, release, merge or deployment; `b` and `main` unchanged.

**Tracked increment — 2026-11-20:** Local database availability/blocking/transaction errors and saved-session write conflicts now carry stable codes with actionable EN/DE/NL copy. Focused tests pass **52 tests / 3 suites**; full Jest passes **186 suites / 1,285 tests**, smoke **16/16**, architecture, both linters, typecheck, locale completeness, public/preview builds and artifact verification pass. Actual active time **5m 14s (0.09 h)**, 18:33:52–18:39:06 UTC. LOC-06 remaining is **10.13 h (4.38–14.38 h)**; total remaining is **20.71 h (9.96–34.21 h)**. Feature branch only; no version bump, release, merge or deployment; `b` and `main` unchanged.

**Tracked increment — 2026-11-20:** Sound Check's invalid-attempt and incomplete-export guards now carry stable error codes and use EN/DE/NL status messages. Focused tests pass **11 tests / 2 suites**; full Jest passes **186 suites / 1,286 tests**, smoke **16/16**, architecture, both linters, typecheck, locale completeness, public/preview builds and artifact verification pass. Actual active time **2m 59s (0.05 h)**, 18:39:06–18:42:05 UTC. LOC-06 remaining is **10.08 h (4.33–14.33 h)**; total remaining is **20.66 h (9.91–34.16 h)**. Feature branch only; no version bump, release, merge or deployment; `b` and `main` unchanged.

**Tracked increment — 2026-11-20:** The saved audio-processing preference notice now uses a stable Settings YAML key in English, German and Dutch instead of a hardcoded English string in the coordinator. Focused tests pass **10 tests / 2 suites**; catalog completeness, typecheck, both linters, full Jest (**186 suites / 1,287 tests**), smoke (**16/16**), architecture, public/preview builds and both distribution checks pass. Actual active time **3m 06s (0.05 h)**, 18:45:34–18:48:40 UTC. LOC-06 remaining is **10.03 h (4.28–14.28 h)**; total remaining is **20.61 h (9.86–34.11 h)**. Feature branch only; no version bump, release, merge or deployment; `b` and `main` unchanged.

**Tracked increment — 2026-11-20:** Replaced hardcoded empty gun-context and Free Listening selector labels with existing localized YAML messages. Focused locale/Live Listen tests pass **8 tests / 2 suites**; full Jest passes **186 suites / 1,288 tests**; smoke (**16/16**), typecheck, both linters, architecture, catalog completeness and public/preview builds plus artifact checks pass. Actual active time **3m 02s (0.05 h)**, 18:50:00–18:53:02 UTC. LOC-06 remaining is **9.98 h (4.23–14.23 h)**; total remaining is **20.56 h (9.81–34.06 h)**. Feature branch only; no version bump, release, merge or deployment; `b` and `main` unchanged.

**Tracked increment — 2026-11-20:** Removed the English-only default labels from the shared email-copy control; it now resolves its button, hint and success/fallback status directly from the Contact YAML catalog on both app and public Contact pages. German/Dutch clipboard success and fallback tests pass (**2 tests**); full Jest passes **187 suites / 1,290 tests**, smoke **16/16**, catalog completeness, typecheck, component lint and public/preview builds/artifact verification pass. Actual active time **3m 47s (0.06 h)**, 18:53:02–18:56:49 UTC. LOC-06 remaining is **9.92 h (4.17–14.17 h)**; total remaining is **20.50 h (9.75–34.00 h)**. Feature branch only; no version bump, release, merge or deployment; `b` and `main` unchanged.

**Tracked increment — 2026-11-20:** Sound Check microphone/readiness status now reuses the shared audio-status translator instead of matching a second set of English strings to sound-check keys. Locale refresh preserves and retranslates the current audio status. Focused tests pass **13 tests / 2 suites**; full Jest passes **187 suites / 1,290 tests**, smoke **16/16**, typecheck, runtime lint, architecture, catalog completeness, public/preview builds and distribution checks pass. Actual active time **1m 50s (0.03 h)**, 19:15:27–19:17:17 UTC. LOC-06 remaining is **9.89 h (4.14–14.14 h)**; total remaining is **20.47 h (9.72–33.97 h)**. Feature branch only; no version bump, release, merge or deployment; `b` and `main` unchanged.

**Tracked increment — 2026-11-20:** Live Listen panel/status copy and shared safety/gun/startup shell copy moved to English, German and Dutch YAML with React/native fallbacks and locale coverage. Focused tests pass **17 tests / 7 suites**; localization completeness, typecheck, component/runtime lint and architecture checks pass. Elapsed time **20m 03s (0.33 h)**, 14:45:04–15:05:07 UTC. LOC-01 scan is still open (remaining latest estimate 1.5 h); LOC-06 remaining forecast is now **11.75 h (6–16 h)**. Feature remaining forecast is **23 h (12.25–36.5 h)**. Remaining hardcoded Practice latest-result and Progress chart/table fallbacks are inventoried for follow-up. No version bump or release; `b` and `main` unchanged.

**Tracked increment — 2026-11-20:** History progress charts and the Practice latest-result empty fallback now use locale messages in native and React renderers. Chart comparison content, metric/table labels, dates and numeric formatting are covered for German; English frozen DOM parity is exact. Focused suites pass **31 tests / 4 suites**, and the full Jest suite passes **186 suites / 1,266 tests**. Actual elapsed time **15m 52s (0.26 h)**, 15:05:07–15:20:59 UTC. LOC-06 remaining estimate is now **11.5 h (5.75–15.75 h)**; feature remaining forecast is **22.75 h (12–36.25 h)**. Public and preview builds and `verify:dist -- --edition=public|preview` now pass against commit `28b44b2`; the public SEO artifact check confirms 42 canonical pages across 14 routes. `docs:check` remains blocked by pre-existing stale reviewed screenshots/GIF/source fingerprints, requiring pinned-browser review; no visual evidence was refreshed. No version bump/release; `b`/`main` unchanged.

**Tracked increment — 2026-11-20:** Localized the shared privacy/footer disclosure and Practice/Sequence native review empty states. English DOM parity, German/Dutch shell tests, and focused session-state tests pass (**56 tests / 4 suites**); full Jest passes **186 suites / 1,266 tests**. Typecheck, both linters, architecture and localization completeness pass; public and preview builds and artifact verification pass, including 42 public canonical pages. Actual elapsed time **4m 33s (0.08 h)**, 15:20:59–15:25:32 UTC. No estimate adjustment (small shared-copy slice); feature remains at **22.75 h (12–36.25 h)**. No version bump or release; `b`/`main` unchanged.

**Tracked increment — 2026-11-20:** Localized History progress headings, comparison/time-range labels and choices, trend disclosure, plus the retained-recognition-limit setting label in EN/DE/NL YAML. Stable controls/IDs and private chart boundary remain unchanged. Focused tests pass **12 tests / 2 suites**; localization completeness, typecheck, component/runtime lint, architecture and whitespace checks pass. Actual active time **5m 48s (0.10 h)**, 15:25:32–15:31:20 UTC. LOC-06 remaining estimate is **11.25 h (5.5–15.5 h)**; total feature remaining is **22.5 h (11.75–36 h)**. No version bump/release; `b`/`main` unchanged.

**Tracked increment — 2026-11-20:** Localized private preview mode controls and dynamic status in Settings, plus edition-specific Sequence description using locale-aware catalog selection. Existing preview capability/storage behavior, stable mode state, and drill IDs are unchanged. Focused tests pass **17 tests / 4 suites**; full Jest passes **1,269 tests / 186 suites**, smoke **16/16**, typecheck, both linters, localization completeness, architecture, and public/preview builds plus artifact checks pass. Actual active time **8m 38s (0.14 h)**, 17:08:23–17:17:01 UTC. LOC-06 remaining estimate is **11.1 h (5.35–15.35 h)**; total feature estimate is **22.35 h (11.6–35.85 h)**. No version bump/release; `b`/`main` unchanged.

**Tracked increment — 2026-11-20:** Routed the Sequence run empty-result and review retry-save labels through shared localized messages in the live controller and animated guide fallback. Focused session/controller/guide tests pass **43 tests / 3 suites**; typecheck, runtime lint, localization completeness, architecture and public/preview build/artifact checks pass. Actual active time **3m 33s (0.06 h)**, 17:19:42–17:23:15 UTC. LOC-06 remaining estimate is **11.04 h (5.29–15.29 h)**; total remaining is **22.29 h (11.54–35.79 h)**. No version bump/release; `b`/`main` unchanged.

**Tracked increment — 2026-11-20:** Fixed History’s retained static copy so filter controls and retained-results setting labels refresh when the selected locale changes while History stays mounted. Added German-to-Dutch live-switch coverage. Focused tests pass **17 tests / 3 suites**; typecheck and component lint pass. Actual active time **2m 17s (0.04 h)**, 17:23:15–17:25:32 UTC. LOC-06 remaining estimate is **11 h (5.25–15.25 h)**; total feature remaining is **22.25 h (11.5–35.75 h)**. No version bump/release; `b`/`main` unchanged.

## Proposed behavior and technical decisions

- Keep English as the explicit default for new and existing installations. Do not silently select a language from browser settings.
- Persist the selected language as a device-wide preference with the existing settings and backup/restore behavior. Changing language must not reset, migrate destructively, or split saved guns, learned sounds, presets, or history.
- Store copy in locale-specific YAML resources, for example `home.messages.en.yaml`, `home.messages.de.yaml`, and `home.messages.nl.yaml`, with one `common.messages.<locale>.yaml` per language for shared navigation, controls, statuses, and common actions. Use stable message keys, not translated text as identifiers.
- Support named interpolation parameters (for example `session.completed: "{{count}} repetitions complete"`). Define escaping, missing-parameter behavior, plural rules and locale formatting centrally; never treat translation values as HTML.
- Public English URLs stay unchanged. Proposed German and Dutch public URLs use `/de/` and `/nl/` prefixes. Locale selection on app-only paths should preserve the current route when a localized equivalent exists; otherwise go to the localized app home with a brief accessible explanation.
- Build each public language route as crawlable initial HTML with translated title, description and page content. Emit self-canonical URLs and reciprocal `hreflang` alternates (`en`, `de`, `nl`, and `x-default`) only for routes translated and published in all listed languages. Keep operational/private app routes out of the sitemap and `noindex`, consistent with current SEO policy. Sitemap and SEO tests cover every emitted localized public URL.
- Treat English as a complete required locale. German and Dutch are also complete for release; missing keys fail validation/CI instead of silently shipping mixed-language pages. Runtime can retain a defensive English fallback for malformed/unavailable resources, with an observable development warning.
- Keep exact localized page captures out of scope: run the existing visual suite once in English. German/Dutch receive functional, accessibility, metadata, routing, and overflow checks without pixel baselines.

## URL structure proposal

Use the current English URLs unchanged and add a locale prefix for German and Dutch. Keep slugs stable and untranslated so links remain recognizable and route identity does not depend on translation wording. The path locale is authoritative: a direct `/de/...` URL renders German and updates the saved language preference to German; `/nl/...` does the same for Dutch. Other unprefixed existing URLs mean English and set English. Exception: opening the unprefixed root `/` honors a saved German or Dutch preference and redirects to `/de/` or `/nl/`; missing/invalid saved values resolve to English, and invalid values are replaced with `en`. Choosing English in Settings stores `en`. Changing the Settings language navigates to the equivalent route in the selected locale, then persists that choice. Existing English bookmarks continue to open English except the personalized root behavior above.

| Page | English (existing) | German | Dutch |
| --- | --- | --- | --- |
| App / public home | `/` | `/de/` | `/nl/` |
| Practice mode directory | `/practice-modes/` | `/de/practice-modes/` | `/nl/practice-modes/` |
| Single trigger press guide | `/single-trigger-press-guide/` | `/de/single-trigger-press-guide/` | `/nl/single-trigger-press-guide/` |
| Repeated trigger press guide | `/repeated-trigger-press-guide/` | `/de/repeated-trigger-press-guide/` | `/nl/repeated-trigger-press-guide/` |
| Par-time practice guide | `/par-time-practice-guide/` | `/de/par-time-practice-guide/` | `/nl/par-time-practice-guide/` |
| Trigger control guide | `/trigger-control-guide/` | `/de/trigger-control-guide/` | `/nl/trigger-control-guide/` |
| Rack slide → trigger pull guide | `/rack-slide-trigger-pull-guide/` | `/de/rack-slide-trigger-pull-guide/` | `/nl/rack-slide-trigger-pull-guide/` |
| Magazine change → trigger pull guide | `/magazine-change-trigger-pull-guide/` | `/de/magazine-change-trigger-pull-guide/` | `/nl/magazine-change-trigger-pull-guide/` |
| Draw → magazine change → trigger pull guide | `/draw-magazine-change-trigger-pull-guide/` | `/de/draw-magazine-change-trigger-pull-guide/` | `/nl/draw-magazine-change-trigger-pull-guide/` |
| Sequence drills guide | `/sequence-drills-guide/` | `/de/sequence-drills-guide/` | `/nl/sequence-drills-guide/` |
| Trigger-click calibration guide | `/trigger-click-calibration-guide/` | `/de/trigger-click-calibration-guide/` | `/nl/trigger-click-calibration-guide/` |
| Help | `/help/` | `/de/help/` | `/nl/help/` |
| About | `/about/` | `/de/about/` | `/nl/about/` |
| Contact | `/contact/` | `/de/contact/` | `/nl/contact/` |
| Learn sounds | `/learn/` | `/de/learn/` | `/nl/learn/` |
| Drills | `/drills/` | `/de/drills/` | `/nl/drills/` |
| Live Listen | `/live-listen/` | `/de/live-listen/` | `/nl/live-listen/` |
| History | `/history/` | `/de/history/` | `/nl/history/` |
| Settings | `/settings/` | `/de/settings/` | `/nl/settings/` |

Additional existing app routes use the same prefix rule, for example `/gun-setup/` → `/de/gun-setup/`, `/sound-check/` → `/de/sound-check/`, `/trigger-control/` → `/de/trigger-control/`, `/rack-slide-trigger-pull/` → `/de/rack-slide-trigger-pull/`, and `/custom-sequence/` → `/de/custom-sequence/` (with corresponding `/nl/` equivalents). This covers all routes in `offlineAppPaths()`; no route is translated by renaming its stable slug.

The same prefix rule applies to every stable app route, including gun setup, Sound Check, practice configuration, sequence setup, and guide routes. Do not put gun names, saved preset IDs, session IDs, or other personal data in the URL. Existing unprefixed paths remain valid English routes; no redirect of those URLs is proposed. All non-public app routes remain `noindex` and excluded from sitemap output regardless of locale.

SEO rules for public pages:

- `/` and each current unprefixed public URL remain the English canonical URLs.
- A translated public route has a self-canonical, for example `/de/about/` canonicalizes to `https://easydryfire.com/de/about/`.
- Each translated route emits reciprocal `hreflang="en"`, `hreflang="de"`, and `hreflang="nl"` alternates plus `hreflang="x-default"` pointing to English, but only where all three translations are complete and published.
- `html[lang]`, title, description, Open Graph locale, and visible page content all match the route locale.
- The XML sitemap lists the existing English public routes and their completed German/Dutch equivalents. It never lists noindex app-only routes, preview hosts, query strings, or incomplete translations.

This approved proposal preserves current English SEO paths and makes locale explicit in copied/shared links. LOC-02 recorded its requirements and SEO contract.

## Resource and code folder proposal

Keep localization infrastructure separate from page components and put all message text in YAML. Suggested structure:

```text
apps/web/src/localization/
  runtime.ts                       # locale state, interpolation, plurals, Intl formatting
  generated/catalog.<locale>.ts    # build output; generated from YAML and git-ignored
  messages/
    common.messages.<locale>.yaml  # shared navigation, actions, dialogs, statuses
    home.messages.<locale>.yaml
    learn.messages.<locale>.yaml
    sound-check.messages.<locale>.yaml
    settings.messages.<locale>.yaml
    drills.messages.<locale>.yaml
    ...

src/locales.js                     # supported locales and English default

tools/localization/
  catalogs.mjs                     # YAML syntax, key parity, parameters, HTML checks
  compile-catalogs.mjs             # deterministic TypeScript generation

site/
  routes.js                         # stable route identities and slug structure only
  ...build/prerender code...        # obtains page SEO copy from locale catalogs
```

The catalog set maps to actual screen/page types rather than every individual route instance. Sequence variants can share a `sequence` catalog with parameterized drill names where appropriate; unique public guide titles/descriptions remain per stable guide identity. Common copy belongs only in `common.messages.<locale>.yaml`; avoid duplicate keys in page files. All visible text, accessibility names, validation/error text, manuals and SEO title/description fields are catalog values. The route registry retains structural IDs, slugs, flags and message-key references, not English prose.

LOC-03 uses deterministic build-time catalog generation from YAML. This preserves offline use and static SEO generation without runtime network requests. Catalog files currently live directly in `apps/web/src/localization/messages/`; generated TypeScript modules are build artifacts and ignored by Git. `npm run localization:complete` is the final gate that rejects empty namespaces after LOC-06 fills them.

### Expected existing-file changes

- `src/appPaths.js` (or the replacement route adapter): parse/build locale-prefixed equivalents while preserving every current unprefixed English path and legacy redirect.
- `site/routes.js` and localized prerender/build scripts: store stable route IDs and message-key references; generate localized initial HTML and locale-correct SEO output.
- `apps/web/src/app/*` and `apps/web/src/pages/*`: read localized messages from the shared API; remove embedded user-facing copy as each page batch is migrated.
- `apps/web/src/pages/SettingsPage/*`, `src/preferenceCoordinator.js`, and storage/backup schema: persist and restore the selected locale with backwards-compatible English defaults.
- `tools/localization/*`, existing tests under `apps/web/src/**`, `tests/**`, and SEO/build verification: add schema, route, interaction, accessibility and artifact assertions for three locales. Keep image reference files and screenshot execution in English only.
- `docs/requirements/`, `docs/design/`, `docs/architecture/screen-map.json`, `docs/architecture/site-tree.md`, and project history: record approved behavior, affected routes/screens and verified delivery state.

Do not rename or move existing page components to introduce localization; the new `localization/` and `tools/localization/` folders are additive. Route/build ownership changes are limited to locale selection, message lookup and SEO output.

## One-sentence ticket summaries

| Ticket | Summary |
| --- | --- |
| LOC-01 | Inventory all user-facing copy and map each string, route, and dynamic value to a single YAML owner. |
| LOC-02 | Define the locale, message, fallback, routing, and SEO rules before implementation begins. |
| LOC-03 | Load English, German, and Dutch YAML catalogs and reject syntax, key, parameter, or unsafe-content errors. |
| LOC-04 | Implement locale selection, formatting, persistence, and safe switching while preserving saved training data and active work. |
| LOC-05 | Add an accessible Settings language selector and localize shared navigation, controls, statuses, and dialogs. |
| LOC-06 | Move remaining page, feature, help, manual, safety, and error copy into complete English, German, and Dutch catalogs. |
| LOC-07 | Build localized public pages with correct document language, canonical, hreflang, social metadata, and sitemap entries. |
| LOC-08 | Test catalog completeness, runtime switching, data preservation, accessibility, routing, and SEO output. |
| LOC-09 | Run acceptance gates, fix failures, bump the version once, and prepare a validated release candidate. |

## Implementation progress record — 2026-11-17

| Ticket | Current evidence and remaining work |
| --- | --- |
| LOC-01 | The screen-to-namespace ownership inventory exists; key-level source mapping and the unowned-copy scan remain. |
| LOC-02 | Approved locale defaults, route rules, YAML schema, SEO behavior, and exclusions are documented in the requirements and this plan. |
| LOC-03 | Deterministic YAML compilation, three-locale key/placeholder validation, HTML rejection, generated-file freshness checks, and a release-only non-empty-namespace gate are implemented. |
| LOC-04 | Locale normalization, safe interpolation/plurals, formatting, device preference persistence, and switching are implemented. Unit coverage now exercises locale-prefixed Back/Forward restoration and confirms changing language does not write gun-training data; browser-level preference persistence acceptance remains. |
| LOC-05 | The Settings selector, static Settings copy, shared header/navigation, and dynamic audio/vibration status strings use YAML. Remaining common controls/dialog feedback still need an inventory pass. |
| LOC-06 | Initial EN/DE/NL catalogs/tests cover Sound Check, History, Guns, Gun Setup, and prior migrated surfaces. Practice and Sequence setup shells, Practice Guide shared labels, and public Help body now use YAML. Controller-owned setup/run/review and guide details, other public pages, Help/manual completion, and source-scan coverage remain. |
| LOC-07 | Public English/German/Dutch pages, locale metadata, self-canonicals, reciprocal hreflang and sitemap are generated; public build and `verify:dist` pass. Live edge behavior is not verified. |
| LOC-08 | Catalog, locale-specific History, Live Listen, public-page and controller tests exist; broad overflow/accessibility review and pinned visual acceptance remain. |
| LOC-09 | Jest, typecheck, lint, architecture, smoke, public build and distribution/SEO checks pass. Docs and visual evidence remain blocked; no version bump or release candidate yet. |

Learn Sounds now also localizes SoundCard progress summaries, controls, accessible names/alt text and trigger-profile guidance in both the React page and its retained native fallback. German runtime tests cover the translated controls and profile message. This migrates that surface but does not close LOC-01's full source-copy inventory.

Practice and Sequence run/review pages now also load their shared fixed interface labels from the common EN/DE/NL YAML catalog, including control labels, empty states, meter captions, progress accessibility labels, and locale-aware detected-value formatting. Dynamic phase announcements, session review summaries, and detailed per-repetition result cards now use localized copy, dates, numbers and time formatting. Locale-switch tests cover run/review announcements and result details in all three languages while preserving the English guide-fragment contract.

## Implementation progress record — 2026-11-20

Localized Live Listen readiness/controller status copy and saved-session/history date, number, status and deletion copy; History verification options now respond to the active locale; additional common gun/setup/sample messages and custom-drill catalog labels use YAML. Public SEO prerenders 42 canonical pages across 14 routes (English, German and Dutch), with locale metadata, reciprocal hreflang and sitemap entries. Practice and Sequence setup, run, review and result-detail copy plus Learn Sounds profile/card copy are localized. Full Jest passes **183 suites / 1,245 tests**; typecheck, both linters, architecture, localization completeness, smoke (**16/16**), public build and `verify:dist` pass. The pinned Chromium download remains blocked by HTTP 403, and documentation/visual review is open. No version bump or release; work remains on the feature branch.

**Tracked increment — 2026-11-20:** LOC-06 session announcements, review summaries, and per-repetition details localization took **20m 24s (0.34 active hours)**, measured from 13:14:42 to 13:35:06 UTC. Timing is wall-clock elapsed for this focused work session, including test runs. This is the first complete measurement; earlier feature effort was not logged. Based on this slice, LOC-06's remaining forecast is 14 h (8–19 h), and total remaining effort is 27 h (14.5–41 h). Future increments will be timed individually to improve estimates.

**Tracked increment — 2026-11-20:** LOC-04 added regression tests for locale URL history and for preserving gun-level training data during a device-language change; focused tests pass (10 tests across preference and navigation suites). Elapsed time was **1m 46s (0.03 h)**, 13:35:54–13:37:40 UTC. LOC-04's remaining estimate is now 0.75 h (0.25–1.5 h), primarily for browser-level persistence/history acceptance; total remaining forecast is 26.75 h (14.25–40.5 h).

## Implementation progress record — 2026-11-19

Settings live audio/vibration feedback now uses parameterized EN/DE/NL YAML messages. The React Settings handoff carries status strings as state instead of mutating React-owned text nodes; regression coverage verifies status survives locale-driven rerenders. Shared Drill Setup primitives accept localized labels, and Practice/Sequence setup shells now use their respective EN/DE/NL catalogs. Locale-switch tests cover both pages. Full Jest passes **181 suites / 1,215 tests**; smoke passes **16 checks**; public build and `verify:dist` pass; component lint and typecheck pass. The English Chromium drill-setup workflow passes at 320 px and 390 px using system Chromium. The pinned Playwright Chromium executable is absent, so canonical pinned visual acceptance remains unverified. `localization:complete` still stops at the not-yet-migrated Practice Guide namespace; `docs:check` reports stale guide/source evidence predating this increment. Actual active time is not tracked. No version bump, merge, or deployment; work remains on the feature branch.

Practice Guide shell strings and the public Help article body have since been moved into EN/DE/NL YAML, with locale tests for each. The Practice Guide's per-mode instructional data and other public-page copy remain English. The focused guide/help tests pass 20 tests; typecheck, component lint, localization consistency, public build, and `verify:dist` pass. `localization:complete` now reaches the empty `public-site` namespace, confirming the next incomplete catalog; catalog release readiness is still blocked. Actual time not tracked; no release or version bump.

Implementation time was not measured. Most recent full test run passed **1,200 tests across 181 suites**. `npm run lint:components`, `npm run lint:runtime`, `npm run typecheck`, and `npm run verify:architecture` pass. Build, `verify:dist`, and smoke (16/16) passed after Settings migration. `npm run localization:complete` fails as expected because `home.messages.en.yaml` and most other page catalogs are empty. `npm run docs:check` remains failing on stale visual/GIF evidence, source fingerprints, and site-tree/SEO inventories; those baselines have not been reviewed or regenerated for localization. No version bump, commit, push, merge, or deployment has occurred.

## Ticket sequence

### LOC-01 — Message inventory and translation ownership

**Recommended model:** `gpt-6.1-terra`, medium reasoning. Use it for broad source inventory and ownership mapping; reserve frontier reasoning for conflicts discovered in routing/SEO design.

Inventory every user-facing string across React pages/components, retained native templates/controllers, accessibility labels, validation/errors, browser prompts, help/manual content and SEO metadata. Map each string to a page namespace or the shared namespace; identify generated/user-provided text that must remain data rather than translation copy. Record route-to-page ownership and flag strings that need parameters or plural forms.

**Acceptance:** inventory covers every user-visible screen/state and initial public HTML; each string has one stable key/owner; no translation scope is inferred from technical identifiers or user data. Produce translation-ready English source copy and a German/Dutch completeness checklist.

### LOC-02 — Localization requirements, SEO policy and resource schema

**Recommended model:** `gpt-6-astra`, high reasoning. This step reconciles route identity, crawl/index rules, saved preference precedence and translation completeness before approval.

Turn this plan into the approved CHG-070 requirement and design notes. Define supported locale tags, key naming, interpolation/plural semantics, accessible language selector behavior, fallback/error policy, public URL mapping, hreflang/canonical behavior, and SEO sitemap inclusion rules. Review affected screens in `screen-map.json` and update the architecture/site tree.

**Acceptance:** documented before/after behavior, data ownership, test matrix, all impacted screens/routes and explicit approval recorded. No application code changes before this requirement/design revision is approved.

### LOC-03 — YAML loading, schema validation and message catalog

**Recommended model:** `gpt-6.1-terra`, high reasoning. This is a cross-cutting build/runtime boundary where safe parsing, key validation, static output and offline behavior must agree.

Add page-scoped English/German/Dutch YAML message files and the three common files. Add a constrained YAML loader/catalog that validates locale, key shape, duplicate keys, placeholders and prohibited HTML. Decide and document whether Vite imports YAML through a maintained plugin or a deterministic build-time catalog generator; validate all YAML at build/CI time.

**Acceptance:** examples follow the requested naming (`home.messages.en.yaml`); every page catalog uses stable keys; build fails with file/key diagnostics on malformed YAML, duplicate/missing keys, mismatched interpolation parameters or invalid locale tags; all three locales resolve every required key.

### LOC-04 — Locale runtime and persistence

**Recommended model:** `gpt-6.1-terra`, high reasoning. It touches settings persistence, backups, navigation, active capture guards and page lifetimes.

Implement the shared locale service: default to English, load the selected locale, format locale-aware numbers/dates where the app presents them, interpolate named parameters safely, support plural forms, and persist selection with current device preferences and backups. Integrate updates without page reload where safe, while preserving form drafts, route context and active-work guards.

**Acceptance:** existing/missing/invalid saved language resolves to English; supported selection survives refresh and compatible backup/restore; no saved training data changes; changing locale during active capture/session follows existing safety/navigation locks; missing data is detectable and does not crash the app.

### LOC-05 — Settings language control and shared chrome

**Recommended model:** `gpt-6.1-sol`, medium reasoning. The component work follows settled APIs and can use the efficient implementation model, with accessibility review in LOC-08.

Add an accessible Language selector in Settings (English, Deutsch, Nederlands), with the selected value announced and persisted. Localize header, navigation, shared buttons, status/empty/error states, and common dialogs through the shared catalog. Keep Settings selector usable while language changes.

**Acceptance:** keyboard and assistive technology can identify and operate the selector; current value is correct after load; all shared shell strings update; screen readers receive sensible native language metadata (`lang`) after switching; saved app data and focus/drafts remain intact.

### LOC-06 — Localize page and feature copy

**Recommended model:** `gpt-6.1-sol`, medium reasoning for wiring page batches; use `gpt-6-astra`, high reasoning for terminology decisions, plural rules and consistency review across English source copy. German/Dutch translation quality should receive fluent human review before release; automated completeness is not proof of translation accuracy.

Move all inventory strings into page-keyed YAML catalogs and route-specific shared messages. Cover Home, Learn, Drills, Practice/Sequence setup and run/review, Live Listen, Sound Check, History, Guns/Gun Setup, Settings, About/Contact/Help/guides, safety, confirmation/error dialogs, and retained legacy/native islands. Remove duplicate hardcoded copy only after each consumer has catalog coverage.

**Acceptance:** no user-facing hardcoded English remains outside the English catalogs, approved brand/product terms, user-generated content, protocol/browser-owned text, and explicitly documented exceptions; all pages render completely in all three languages; long German labels wrap without clipped controls or lost actions.

### LOC-07 — Localized routes and SEO metadata

**Recommended model:** `gpt-6-astra`, high reasoning for implementation design/review because canonical/hreflang/sitemap errors can create site-wide indexing problems. Use `gpt-6.1-terra`, medium reasoning for mechanical route/catalog wiring after the rules are fixed.

Extend the route registry/build prerendering to emit translated public pages under proposed `/de/` and `/nl/` paths while preserving all current English paths. Translate each public page’s title, description, headings and copy; emit correct document language, self-canonical, Open Graph locale, and reciprocal `hreflang` links. Include only actual translated canonical pages in the XML sitemap; preserve robots/noindex rules for operational pages and preview origins.

**Acceptance:** direct-load, refresh and navigation work on every localized public page; all localized routes return the intended page and metadata without JavaScript where current SEO architecture requires it; each route has exactly one matching canonical; hreflang alternates are reciprocal and never point to missing translations; sitemap has no duplicate, query, preview or noindex URLs; legacy English URLs retain their current behavior.

### LOC-08 — Translation and SEO test coverage

**Recommended model:** `gpt-6.1-terra`, high reasoning for test-matrix design and edge-case discovery; have a separate `gpt-6.1-sol`, high-reasoning review inspect whether assertions truly cover the accepted contract.

Add automated catalog/schema checks; runtime interpolation/plural/fallback tests; locale persistence and backup tests; route/switcher/navigation tests; locale-aware document `lang`, title, description, canonical, hreflang, Open Graph and sitemap tests; English/German/Dutch completeness checks; and functional checks for all page types and active-work/data-preservation guards. Add German/Dutch narrow-screen overflow and accessible-name assertions without screenshot comparisons.

**Acceptance:** every message key resolves in all supported locales, parameter contracts match, public metadata is unique/correct, all expected paths are present, app-only paths remain noindex, language switching preserves app data, and functional/accessibility tests cover all three locales.

### LOC-09 — Full validation and release candidate

**Recommended model:** `gpt-6.1-sol`, medium reasoning for running the prescribed checks and fixing routine failures; escalate multi-area or performance regressions to `gpt-6-astra`, high reasoning. Use a separate `gpt-6.1-terra`, medium-reasoning validation pass to review evidence and release readiness independently from implementation.

Run the complete repository acceptance gate from a clean candidate: dependency lock/install check; smoke and full unit suites; coverage ratchet; typecheck, lint, architecture and documentation checks; public and preview builds/artifact verification; integration/browser functionality across all locales; English-only visual suite in the one configured browser and mobile viewport; unchanged pinned performance gates; route/SEO artifact checks. Fix failures before versioning or publication.

**Acceptance:** all required checks are green; no non-English visual suite is added; English screenshots show no unintended change or are deliberately reviewed/updated; the unchanged performance gate passes; localized SEO output is inspected; the release version is bumped once for the completed feature and reported with the release commit/PR and observed deployment status.

## Dependencies and release order

`LOC-01 → LOC-02 → LOC-03 → LOC-04 → LOC-05 → LOC-06 → LOC-07 → LOC-08 → LOC-09`.

LOC-05 and LOC-06 can be split into page batches after LOC-04, but every batch must remain integrated with the shared catalog and pass the focused catalog/runtime tests. Do not create a releasable partial locale: English, German and Dutch must be complete together. Keep SEO route generation after translated public copy and metadata exist, so the sitemap cannot list untranslated or absent pages.

## Explicit exclusions

- No machine translation service or runtime network dependency.
- No language auto-detection or account-level/cloud synchronization.
- No translation of saved user-generated names, custom preset names, or historical content stored as user data; format surrounding UI in the selected language.
- No visual screenshot baselines for German or Dutch. Functional, accessibility, metadata, and responsive overflow tests still apply.
- No guarantee of search-engine indexing; valid metadata and sitemap submission are signals, not indexing guarantees.

## Current state

Execution is authorized by the user's “Looks good, proceed” instruction and the follow-up to continue all remaining tickets. The user directed feature work and plans to stay on a feature branch, with `b` and `main` unchanged; the current branch is `codex/environment-recovery-2026-11-19`. All LOC tickets remain open until their acceptance criteria are met. Preserve unrelated working-tree changes.

## Latest validation checkpoint — 2026-11-20

**Done ticket summaries:** LOC-02 defines the approved locale/SEO contract; LOC-03 compiles and validates complete EN/DE/NL YAML catalogs and now gates raw static UI literals; LOC-04 implements locale runtime, persistence and safe route switching while preserving local data; LOC-07 produces and verifies localized public SEO routes; LOC-08 verifies locale behavior, accessibility, overflow and the English visual suite.

**Validation:** full Jest passes **189 suites / 1,313 tests**; smoke 16/16, component/runtime lint, TypeScript, architecture ownership (50 packages / 14 mappings), `localization:complete`, and `docs:check` pass. Public and preview builds plus matching-edition artifact verification pass; the public SEO output contains 42 canonical pages across 14 routes. Exact pinned Chromium/WebKit visual suite: **179 passed, 38 skipped, 0 failed**. Latest localized fallback and audio/Sound Check error-code coverage is green. No live deployment was performed.

**Remaining ticket summaries:** LOC-01 completes the key-level source ownership map and audits remaining native/template/controller literals (0.65 h; 0.3–1.0 h); LOC-05 finishes shared-message ownership and locale-interaction coverage (0.75 h; 0.3–1.5 h); LOC-06 audits and migrates remaining app, public and manual content (9.20 h; 3.45–13.45 h); LOC-09 runs clean-candidate acceptance and bumps the version once after the open tickets pass (0.5 h; 0.25–1 h). Combined remaining forecast: **11.10 active Codex hours (4.30–16.95 h range)**, excluding fluent human translation review and owner device acceptance.

No version has been bumped and CHG-070 is not releasable. `b` and `main` remain unchanged. Do not publish localized SEO paths until LOC-06/07 prove their content complete; retain noindex for incomplete localized app routes.


**Tracked increment — 2026-11-20:** localized the retained Custom Drill Editor in EN/DE/NL drill/common catalogs. The app-owned host now responds to locale changes while a saved drill is open, including translated sound names and accessible action labels; the shared UI package remains app-independent. English prerender parity and native fallback/rollback behavior are preserved. Active elapsed time was approximately **16m 33s (0.28 h)**, measured from the editor work's 13:39:48 UTC start marker through 13:56:21 UTC; timing includes focused and full test/build validation. Focused tests pass (22 tests), full Jest passes (183 suites / 1,248 tests), typecheck, component lint, architecture, localization completeness, smoke (16/16), public build/verification and preview build/verification pass. `docs:check` remains blocked by existing stale guide GIF/source-review fingerprints. LOC-06 remaining estimate is 13.5 h (7.5–18); total remaining is 26.25 h (13.75–39.5). No version bump or release.

**Tracked increment — 2026-11-20:** moved animated Practice Guide frame copy, counters, timing numbers, simulated microphone states, and play/pause controls into EN/DE/NL catalogs. Added German/Dutch assertions for frame text, sequence sound labels, decimal separators, and accessible control names; English native/React illustration parity remains covered. Active elapsed time was **10m 51s (0.18 h)**, measured from 13:58:17 to 14:09:08 UTC including validation and this record. Focused tests pass (40 tests across 3 suites); full Jest passes **184 suites / 1,252 tests**; localization completeness, typecheck, component lint, architecture, smoke (16/16), and sequential public/preview build plus artifact verification pass. `docs:check` remains blocked by pre-existing stale guide GIF and source-review fingerprints; no reviewed media was regenerated. LOC-06 remaining estimate is 13 h (7–17.5); total remaining is **25.75 h (13.25–39)**. No version bump, release, or changes to `b`/`main`.

**Tracked increment — 2026-11-20:** source review found English-only Learn calibration category names, descriptions, counts, and actions in the shared UI package and its native fallback. Moved these into Learn EN/DE/NL YAML; the UI package now receives localized labels from the owning app. Added locale-switch checks for React and native fallback paths and removed the duplicate English copy helper. Reconstructed elapsed time: approximately **11m 22s (0.19 h)** from the 14:09:08 UTC checkpoint through 14:20:30 UTC, including focused/full validation. Focused tests pass (18 tests across 4 suites); full Jest passes **184 suites / 1,256 tests**; typecheck, lint, architecture, smoke (16/16), localization completeness, and public/preview builds plus artifact checks pass. LOC-06 remaining estimate is 12.5 h (6.5–17); total remaining is **25.25 h (12.75–38.5)**. `docs:check` remains blocked by earlier stale guide media/source fingerprints. No version bump, release, or changes to `b`/`main`.

**Tracked increment — 2026-11-20:** localized Trigger Press and Sequence drill card descriptions, built-in sequence titles, and Start Drill/Edit actions across EN/DE/NL. React and native fallback renderers now share YAML-owned labels; UI primitives receive messages through props, and saved user-defined preset names remain user data. Added locale-switch coverage and a focused native fallback test for translated cards and stable mode IDs. Active elapsed time was **18m 47s (0.31 h)**, measured from 14:20:30 to 14:39:17 UTC, including focused/full validation. Focused tests pass (26 tests across 8 suites); full Jest passes **185 suites / 1,258 tests**; typecheck, component/runtime lint, architecture, smoke (16/16), localization completeness, and public/preview builds plus explicit matching-edition artifact checks pass. LOC-06 remaining estimate is 12.25 h (6.25–16.75); total remaining is **24 h (12.5–38.25)**. `docs:check` remains blocked by stale guide media/source fingerprints and site inventory. No version bump, release, or changes to `b`/`main`.
