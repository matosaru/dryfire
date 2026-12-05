# Bottom language selector — CHG-072

**Branch:** `b`  
**Approval:** [CHG-072](approval-log.md#chg-072--move-language-selection-to-bottom-navigation-2026-12-05)  
**Design proposal:** [three mobile concepts](../design/proposals/language-switcher-mockups.svg)  
**Scope:** Add the selected language to the shared app bottom bar. Keep header branding/BETA unchanged. Reuse device-local preference persistence and localized app paths; make no SEO canonical, sitemap or public marketing-route changes.

## Tickets and estimate

Estimates are active Codex engineering hours. Ranges include focused testing and review for the ticket. Assumes the current language preference APIs and route mapping remain reusable.

| Ticket | Work and completion criteria | Likely | Range | Status | Actual |
| --- | --- | ---: | ---: | --- | --- |
| LSW-01 | Record approved behavior in requirements/design/approval records and update the screen registry as needed | 0.6 h | 0.4–0.8 h | Done | Not tracked |
| LSW-02 | Add the shared fifth Language control to server/native and React-owned chrome; preserve the active screen when changing locale; disable it with locked navigation | 1.2 h | 1.0–1.6 h | Done | Not tracked |
| LSW-03 | Add EN/DE/NL labels and tests for locale choice, persistence handoff, selected code, accessibility and fallback/lock state | 1.0 h | 0.8–1.3 h | Done | Not tracked |
| LSW-04 | Update current visual references, generate/check docs, run full acceptance and report branch/release status | 1.0 h | 0.8–1.4 h | In progress: b CI/timing gate pending | Not tracked |
| **Total** | **Implementation and b acceptance; no main promotion** | **3.8 h** | **3.0–5.1 h** | **Candidate ready for b; CI pending** | **Not tracked** |

## Acceptance checks

- Every functional app screen shows four route destinations and one language selector in the fixed bottom bar; the header and BETA badge stay unchanged.
- The active supported locale is visible as EN, DE or NL. The selector has the accessible name translated to the active locale and endonym options English, Deutsch and Nederlands.
- Choosing a language uses the existing device preference write, updates translated shell/page copy, and maps the current app screen to its language-prefixed URL. English uses the unprefixed URL.
- Unsupported locale values cannot be selected; existing invalid stored values continue to normalize to English.
- The selector is disabled while navigation is locked. Existing tab destinations, `aria-current`, safety/capture guards, local data and SEO metadata remain unchanged.
- Unit, integration, smoke, coverage, both-edition build/artifact, pinned mobile Chromium visual capture for each app page type, and unchanged timing gates must pass for release. Version is already bumped once to **0.8.15** for this candidate; do not bump it again for CHG-072.

## Progress

- 2026-12-05: User selected bottom placement after reviewing three concepts and directed implementation. Requirements, shared chrome, EN/DE/NL selector, persistence/navigation tests, versioned 0.8.15 candidate and docs are complete. Verification: 199 Jest suites / 1,385 tests, coverage ratchet, 16 smoke tests, typecheck/lint/architecture, public and preview artifact verification and payload limits pass; 26 mobile Chromium page captures and the locale-navigation interaction pass. Local timing comparison is pending because a baseline build could not be produced from the detached worktree; verify the unchanged timing gate in b CI. Push b candidate, then report observed CI; no main merge or deployment.
