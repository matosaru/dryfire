# Functional requirements

Revision 1.28 · CHG-063 predictable audio learning/recognition / CHG-060 public SEO/routes / CHG-059 shared guide layout/catalog accents / CHG-058 shared drill configuration / CHG-044 contextual practice guides / CHG-041 shared Beta disclosure · 2026-11-01

CHG-027 starts [About](about.md) with email support; CHG-029 separates [Contact](contact.md) and refines the centered shared footer links in independent app screens. Suggested copy remains reviewable; broader CHG-026 implementations stay paused.

This is the single current functional index. Markdown requirements define behavior; [screen designs](../design/README.md) define layouts and provide actual visual evidence. Approval, implementation and deployment are tracked separately in the [project plan](../project/implementation-history.md).

| Specification | Authoritative scope | Current application status |
| --- | --- | --- |
| [Audio learning and recognition](audio-recognition-v3.md) | CHG-063 guided learning, ambient readiness, measurable decisions, louder testable cue and significance gates | Active on isolated feature branch; production behavior unchanged until evidence gates pass |
| [Page layout](page-layout.md) | Shared header/main/footer/fixed navigation across all screens, safe-area/scroll/readiness guards | Implemented with reusable templates; CHG-072 adds the approved bottom language selector; current capture acceptance and CI/publication in the delivery tracker |
| [Live Listen availability](live-listen-readiness.md) | Consistent navigation, capture readiness and visible reasons | Implemented CHG-053; all eight post-push CI jobs passed on b |
| [Shared drill setup](drill-setup-template.md) | Sequence-style form, numeric cards and sound list reused by four trigger modes | Implemented CHG-058; all eight pre-publication CI jobs passed, deployment separate |
| [Guide layout and accents](guide-layout.md) | Shared guide navigation, ordered sound lists, explicit catalog group colors | Implemented CHG-059; all eight pre-publication CI jobs passed, live deployment separate |
| [Public SEO and app URLs](public-seo.md) |11 public pages, per-page metadata/crawl files, readable guarded app paths and indexing policy | CHG-060 candidate; full acceptance/publication tracked separately |
| [Application localization](localization.md) | CHG-070 English/German/Dutch YAML messages, persisted language setting, localized public SEO and test gates | Approved; LOC-01–LOC-09 implementation in progress |
| [Release asset updates](release-cache-updates.md) | Release identity, atomic offline updates, safe multi-tab activation and preservation of local data | H2 specified; implementation pending |
| [Core](core.md) | Learning, recognition, safety, resets and navigation invariants | Implemented |
| [Branding](branding.md) | Dry Fire With Ease display name, DF / WITH EASE lockup, BETA status and shared copyright | Implemented |
| [Gun profiles](gun-profiles.md) | Names/types, up to five guns and independent owned data | Implemented, including CHG-019 Edit/type images and CHG-020 single-gun/all-owned-data deletion |
| [Drill sessions](drill-sessions.md) | Built-in/custom sequence editor, Configure / Run / Review | Implemented |
| [Practice modes](practice-modes.md) | Four discoverable trigger practices, four-mode support, current run/STOP/microphone behavior | Implemented |
| [Practice start timing](practice-start.md) | CHG-022 actual microphone readiness, early Single failures and louder cue | Implemented and pushed; source CI passes, device/deployment evidence in the delivery tracker |
| [Practice improvements and input limits](practice-improvements.md) | UPDATE-01–06 and LIMIT-01–03: automatic Single, charts, unknown filtering, screen history, safety modal and complete approved bounds | Implemented |
| [Persistence](persistence.md) | Local durability, migrations, backups and ownership | Implemented: schema 3 / backup 4; compatible backups and CHG-020 separate recognition/session clearing |
| [Settings](settings.md) | Browser-backed audio preferences, themes, CHG-030 white Dark primary text and supported vibration | Implemented; physical iPhone capability checks remain separate |
| [About](about.md) | Dedicated informational screen, local-data/recognition explanation and shared informational navigation | CHG-029 implemented and browser validated; publication/promotion in the delivery tracker |
| [Contact](contact.md) | Separate email-support screen and confirmed mailto address | CHG-029 implemented and browser validated; publication/promotion in the delivery tracker |
| [Build editions](build-editions.md) | CHG-032/034 two-gun public restrictions and CHG-035 private Free/Full simulation, retained full preview, CHG-036 branch profiles and old-data compatibility | Explicitly authorized; implementation/testing/publication in the delivery tracker |
| [Practice guides](practice-guides.md) | CHG-044 context-aware short manuals, shared subpage and controlled synthetic examples | Implemented locally; capture/publication evidence in the tracker |
| [Web commercial preparation](web-commercial.md) | Contact/SEO, review, simple Free/Pro, account/cloud recovery, billing, dev/production QA and later paid candidates | Planning/analysis requested; price/allocation/providers/data policies proposed; product features not implemented; native releases deferred |

CHG-020 is implemented locally with 270 Jest / 23 suites, 16 smoke/build/assets and 16 focused browser checks passing. Updated My Guns/History designs and the architecture cover the single-gun Delete and separate clear actions; source published in [`7240e2c`](https://github.com/matosaru/dryfire/commit/7240e2c); [GitHub Actions run 38144631311](https://github.com/matosaru/dryfire/actions/runs/38144631311) completed successfully; deployment/device evidence is tracked separately. Prior corrections are published in [`aacdb18`](https://github.com/matosaru/dryfire/commit/aacdb18), with 261 Jest / 22 suites, 16 smoke/build/assets and 11 focused browser checks passing locally. Prior source baseline: [`b29837a`](https://github.com/matosaru/dryfire/commit/b29837a). Its 257 Jest tests / 21 suites, 16 smoke checks, seven browser suites / 46 checks and GitHub CI passed. Local screenshots and CI do not establish Cloudflare deployment or physical microphone accuracy.

## Interpretation and maintenance

CHG-044 explicitly starts application implementation of the reviewed CHG-042/043 [practice guides](practice-guides.md). [Current screen designs](../design/screens/practice-guide/README.md) and the registry map the reusable guide; [earlier proposals](../design/proposals/practice-guides/README.md) remain historical review evidence.

- Keep stable requirement IDs; do not recycle them. A direct user instruction or explicit approval authorizes its documented scope. [Approval evidence](../project/approval-log.md) is append-only.
- Use [the change process](../project/change-process.md). Proposed assistant additions need approval before product implementation; existing approvals do not need to be requested again.
- Older delivered behavior remains in dated historical sections or [historical plans](history/chg-014-approved-plan.md), with explicit current overrides. It does not supersede current bounds or automatic Single behavior.
- [Site architecture](../architecture/site-tree.md) maps every functional screen/state to its specification and design. Update all affected documents together and run the documentation checks.
- Approval labels: **approved**, **requested**, **proposed**, **deferred**. Delivery labels: **not implemented**, **partial**, **implemented**. Report tests, push, deployment and device verification separately.

## Deferred scope

CHG-026 moves one-gun commercial limits, accounts/cloud recovery and later synchronization into the requested planning/analysis roadmap; the final rules and backend implementation remain proposed/unimplemented. Sharing, new gun-type sounds and camera/sensor movement analysis are later paid candidates. Raw-audio/video upload is not authorized. Native iPhone/Android release is explicitly deferred. CHG-019/020 resets/deletion remain implemented. CHG-027/029 start separate About and Contact screens inside the app; public Contact/SEO routes and production metadata remain unimplemented. CHG-032/034 explicitly starts the temporary two-gun public edition and retained full preview; other commercial implementations remain paused.
