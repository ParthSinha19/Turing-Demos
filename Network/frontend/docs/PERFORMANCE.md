# Performance and device checks

## Rendering budgets
Four self-contained licensed GLBs total approximately 287 KB: village house 49,516 bytes; city building 79,936 bytes; trees 56,868 bytes; truck 101,412 bytes. Audio is a short licensed UI feedback recording. Assets are hosted via project asset pointers; no runtime third-party model/HDR fetches. One small procedural canvas texture supplies water detail. Shared cached models are cloned per instance; geometry remains shared.

One Canvas is retained between menus and missions. Scene code is lazily loaded; individual GLB instances suspend locally while ground, lighting and controls remain visible. No postprocessing or physics dependency is added. Local Lightformers provide image-based lighting at 64px resolution. Material colours use the global token palette.

## Quality settings
| Setting | Pixel ratio | Shadows | Shadow size | Antialias |
| --- | --- | --- | --- | --- |
| High | 1–1.5 | on | 1024 | on |
| Medium (default) | 1 | on | 512 | on |
| Low | 1 | off | none | off |

Animations use delta clamped at 0.05s; camera/marker damping is frame-rate independent. Reduced motion disables menu rotation and snaps camera/marker transitions. Event playback timer pacing is independent of render speed. Feedback voices capped at four. Audio pauses scheduling when the document is hidden. Settings are session-local and intentionally not persisted.

## Actual checks
Desktop and mobile initial scenes rendered with SwiftShader. Harness reported movement (2.4% desktop / 6.5% mobile changed pixels in the initial pass), no page errors and no failed requests. Browser screenshots verified licensed models visible and mobile framing corrected. Automated adapter tests pass. These checks prove rendering and wiring, not a hardware frame-rate claim.

## Must check on school hardware
Open the preview on an ordinary school laptop/tablet, change Settings → Scene quality through Low/Medium/High, rotate/pan/zoom and play a mission. Measure frame rate with browser performance tools; draw-call/triangle counts were not benchmarked here and are not claimed below a specific limit. Check touch gestures and screen orientation on a real tablet. Enable sound and click/play: speaker volume and subjective audio quality were not heard in the sandbox. Test reduced motion and top-down/isometric presets. Check Safari/Firefox on actual devices; only Chromium was exercised.

Three.js/drei currently emit upstream Clock and shadow-map deprecation warnings; no page exceptions were observed.
