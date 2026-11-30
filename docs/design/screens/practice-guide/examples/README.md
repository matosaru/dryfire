# Current guide animation exports

CHG-045: these GIFs are exported at 1× timing from the actual working help component. The component compiles the same run/review templates and uses the same CSS/presentation as live practice. The levels/events are simulated; no microphone or saved session is created. The app plays its controlled DOM example, so GIF files do not add application download weight. Earlier proposal GIFs are historical.

Build public assets, export frames with `node tools/export-guide-examples.mjs --output /tmp/dryfire-guide-frames`, then encode using Python/Pillow: `python3 tools/encode-guide-examples.py /tmp/dryfire-guide-frames`. Use the pinned Chromium environment for reviewed exports; optional `GUIDE_EXPORT_BROWSER` is for local debugging only. Review animations/current screenshots, then commit media and the generated source/hash manifest together. `docs:check` rejects stale sources/media. Playback stops at Review; a viewer can reload to replay the exported GIF.

| Example | Animation |
| --- | --- |
| single | [single.gif](single.gif) |
| single early | [single-early.gif](single-early.gif) |
| repeated | [repeated.gif](repeated.gif) |
| par | [par.gif](par.gif) |
| control | [control.gif](control.gif) |
| sequence trigger only | [sequence-trigger-only.gif](sequence-trigger-only.gif) |
| sequence rack trigger | [sequence-rack-trigger.gif](sequence-rack-trigger.gif) |
| sequence mag trigger | [sequence-mag-trigger.gif](sequence-mag-trigger.gif) |
| sequence draw mag trigger | [sequence-draw-mag-trigger.gif](sequence-draw-mag-trigger.gif) |
| sequence custom | [sequence-custom.gif](sequence-custom.gif) |

CHG-047 regenerates these exports after the CSS composition refactor. The manifest now fingerprints every ordered component/global stylesheet. All frame counts, durations, dimensions and endpoints remain unchanged; five encodings have sparse reviewed color differences, and seven retain exact bytes. [Review evidence](../../../baselines/react-refactor-review.json) preserves comparison/source details without changing PNG references.

P6 shared run/review source extraction retains all encoded GIF bytes by [input-equivalence review](../../../baselines/p6-shared-session-review.json): the original and typed structures match across1,333 complete frames/all12 scenarios, CSS remains byte-identical, and representative poster/review pixels match in both themes. Only source ownership/compilation changes here; the active live/example rendering and engines remain unchanged. Future behavior or visual changes still require refreshed exports.

The subsequent [shared result-model review](../../../baselines/p6-result-presentation-review.json) retains the same encodings: native and prepared typed details reuse one pure formatting model, all original frame signatures remain unchanged, and both-edition pixel/workflow checks pass.

CHG-055: current exports cover four trigger practices, early Single and five unchanged sequence examples. Removed modes have no current media. The retained animation frame signatures remain checked against their pre-removal characterization; catalog/header copy is outside these animation frames.

The build now passes a 128-bit prefix of the full source digest to the retry-only guide recovery path, reducing startup JavaScript while the recovery module still validates the manifest's complete 256-bit digest. The guide rendering and styles are unchanged, so the reviewed GIF bytes remain identical; the manifest source fingerprints were refreshed for the two affected build/recovery files.

The practice setup draft handoff now restores native controls when React takes ownership of the retained setup form. This fixes a delayed-mount behavior and does not change the guide animations or visual design. The source fingerprints are refreshed while the reviewed GIF bytes remain unchanged.
